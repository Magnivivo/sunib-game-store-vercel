import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { DatabaseConfig } from '../config/database.js';
import type {
  CheckoutGameDbRow,
  OrderHistoryDbRow,
  PaymentDetails,
  PaymentMethod,
  PaymentStatus,
} from '../types/order.type.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/error-classes.util.js';

export interface CheckoutTransactionResult {
  order_id: string;
  game_id: string;
  game_title: string;
  license_price: number;
  discount_percent: number;
  tax_amount: number;
  amount_paid: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  purchased_at: string;
}

export class OrderRepository {
  public static readonly TAX_RATE = 0.11;
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public static calculatePricing(
    basePrice: number,
    discountPercent: number,
  ): {
    licensePrice: number;
    discountPercent: number;
    discountAmount: number;
    taxRate: number;
    taxAmount: number;
    totalAmount: number;
  } {
    const licensePrice = Number(basePrice);
    const normalizedDiscount = Math.max(0, Math.min(100, Number(discountPercent) || 0));
    if (licensePrice <= 0) {
      return {
        licensePrice: 0,
        discountPercent: normalizedDiscount,
        discountAmount: 0,
        taxRate: OrderRepository.TAX_RATE,
        taxAmount: 0,
        totalAmount: 0,
      };
    }

    const discountAmount = Math.round(((licensePrice * normalizedDiscount) / 100) * 100) / 100;
    const discountedPrice = licensePrice - discountAmount;
    const taxAmount = Math.round(discountedPrice * OrderRepository.TAX_RATE * 100) / 100;
    const totalAmount = Math.round((discountedPrice + taxAmount) * 100) / 100;

    return {
      licensePrice,
      discountPercent: normalizedDiscount,
      discountAmount,
      taxRate: OrderRepository.TAX_RATE,
      taxAmount,
      totalAmount,
    };
  }

  private resolveMethodNameCandidates(
    paymentMethod: PaymentMethod,
    paymentDetails: PaymentDetails,
    price: number,
  ): string[] {
    if (price === 0) {
      return ['Klaim Gratis', 'QRIS', 'GoPay', 'Credit Card'];
    }
    if (paymentMethod === 'credit_card') {
      return ['Credit Card'];
    }
    switch (paymentDetails.provider) {
      case 'QRIS':
        return ['QRIS', 'GoPay'];
      case 'OVO':
      case 'GoPay':
      default:
        return ['GoPay', 'QRIS'];
    }
  }

  public async findGameForCheckout(gameId: string): Promise<CheckoutGameDbRow | null> {
    const sql = `
      SELECT
        g.game_id,
        g.game_title AS title,
        p.publisher_name,
        p.publisher_province AS publisher_country,
        g.game_price::float AS price,
        COALESCE(
          (
            SELECT MAX(pb.discount_percent)::int
            FROM promo_banner pb
            WHERE pb.game_id = g.game_id
              AND pb.is_active = TRUE
              AND CURRENT_DATE BETWEEN pb.start_date AND pb.end_date
          ),
          0
        ) AS discount_percent
      FROM game g
      JOIN publisher p ON p.publisher_id = g.publisher_id
      WHERE g.game_id = $1
      LIMIT 1
    `;
    const result = await this.db.query<CheckoutGameDbRow>(sql, [gameId]);
    return result.rows[0] ?? null;
  }

  public async isGameOwnedByUser(userId: string, gameId: string): Promise<boolean> {
    const sql = `
      SELECT 1
      FROM game_library
      WHERE user_id = $1 AND game_id = $2
      LIMIT 1
    `;
    const result = await this.db.query(sql, [userId, gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async executeCheckoutTransaction(
    orderId: string,
    userId: string,
    gameId: string,
    paymentMethod: PaymentMethod,
    paymentDetails: PaymentDetails,
    platformFee: number,
  ): Promise<CheckoutTransactionResult> {
    const client: PoolClient = await this.db.getClient();
    try {
      await client.query('BEGIN');

      // 1. Fetch game, publisher metadata, and active promo discount
      const gameResult = await client.query<CheckoutGameDbRow>(
        `
          SELECT
            g.game_id,
            g.game_title AS title,
            p.publisher_name,
            p.publisher_province AS publisher_country,
            g.game_price::float AS price,
            COALESCE(
              (
                SELECT MAX(pb.discount_percent)::int
                FROM promo_banner pb
                WHERE pb.game_id = g.game_id
                  AND pb.is_active = TRUE
                  AND CURRENT_DATE BETWEEN pb.start_date AND pb.end_date
              ),
              0
            ) AS discount_percent
          FROM game g
          JOIN publisher p ON p.publisher_id = g.publisher_id
          WHERE g.game_id = $1
          LIMIT 1
        `,
        [gameId],
      );
      const game = gameResult.rows[0];
      if (!game) {
        throw new NotFoundError('Game not found.');
      }

      // 2. Prevent duplicate digital license purchase
      const ownedResult = await client.query(
        `
          SELECT 1
          FROM game_library
          WHERE user_id = $1 AND game_id = $2
          LIMIT 1
          FOR UPDATE
        `,
        [userId, gameId],
      );
      if (ownedResult.rowCount !== null && ownedResult.rowCount > 0) {
        throw new ConflictError('Invalid payment method or game already owned.');
      }

      // 3. Resolve active payment_method row from Neon
      const pricing = OrderRepository.calculatePricing(game.price, game.discount_percent);
      const methodCandidates = this.resolveMethodNameCandidates(
        paymentMethod,
        paymentDetails,
        pricing.licensePrice,
      );
      const methodResult = await client.query<{ method_id: string }>(
        `
          SELECT method_id
          FROM payment_method
          WHERE is_active = TRUE
            AND (method_name = ANY($1::varchar[]) OR method_id = $2)
          ORDER BY ARRAY_POSITION($1::varchar[], method_name) ASC NULLS LAST
          LIMIT 1
        `,
        [methodCandidates, paymentMethod],
      );
      const methodRow = methodResult.rows[0];
      if (!methodRow) {
        throw new BadRequestError('Invalid payment method or game already owned.');
      }

      // 4. Create order (trg_before_order_insert calculates identical discount + 11% tax on Neon)
      const orderResult = await client.query<{
        order_id: string;
        amount_paid: number;
        purchased_at: string;
      }>(
        `
          INSERT INTO order_table (order_id, user_id, game_id, total_amount, order_status)
          VALUES ($1, $2, $3, $4, 'Pending')
          RETURNING
            order_id,
            total_amount::float AS amount_paid,
            TO_CHAR(ordered_at, 'YYYY-MM-DD') AS purchased_at
        `,
        [orderId, userId, game.game_id, pricing.totalAmount + platformFee],
      );
      const orderRow = orderResult.rows[0];
      if (!orderRow) {
        throw new Error('Failed to create order record.');
      }

      // 5. Record successful payment (trg_after_payment_success marks Completed,
      //    adds to game_library, and deletes from wishlist on Neon)
      const paymentId = `pay_${crypto.randomBytes(6).toString('hex')}`;
      await client.query(
        `
          INSERT INTO payment (payment_id, order_id, method_id, payment_status)
          VALUES ($1, $2, $3, 'Success')
        `,
        [paymentId, orderId, methodRow.method_id],
      );

      // 6. Idempotent fallback steps for environments without DB triggers
      await client.query(
        `
          UPDATE order_table
          SET order_status = 'Completed'
          WHERE order_id = $1 AND order_status <> 'Completed'
        `,
        [orderId],
      );

      await client.query(
        `
          INSERT INTO game_library (library_id, user_id, game_id)
          VALUES ($1, $2, $3)
          ON CONFLICT (user_id, game_id) DO NOTHING
        `,
        [`LIB_${orderId}`, userId, game.game_id],
      );

      await client.query(
        `
          DELETE FROM wishlist
          WHERE user_id = $1 AND game_id = $2
        `,
        [userId, game.game_id],
      );

      await client.query('COMMIT');

      return {
        order_id: orderRow.order_id,
        game_id: game.game_id,
        game_title: game.title,
        license_price: pricing.licensePrice,
        discount_percent: pricing.discountPercent,
        tax_amount: pricing.taxAmount,
        amount_paid: Number(orderRow.amount_paid),
        payment_method: paymentMethod,
        payment_status: 'PAID',
        purchased_at: orderRow.purchased_at,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async findHistoryByUserId(userId: string): Promise<OrderHistoryDbRow[]> {
    const sql = `
      SELECT
        o.order_id,
        o.game_id,
        g.game_title,
        p.publisher_name,
        o.total_amount::float AS amount_paid,
        COALESCE(pm.method_name, 'Credit Card') AS payment_method,
        CASE
          WHEN o.order_status = 'Completed' THEN 'PAID'
          WHEN o.order_status = 'Cancelled' THEN 'FAILED'
          ELSE 'PENDING'
        END AS payment_status,
        TO_CHAR(o.ordered_at, 'YYYY-MM-DD') AS purchased_at
      FROM order_table o
      JOIN game g ON g.game_id = o.game_id
      JOIN publisher p ON p.publisher_id = g.publisher_id
      LEFT JOIN payment pay ON pay.order_id = o.order_id
      LEFT JOIN payment_method pm ON pm.method_id = pay.method_id
      WHERE o.user_id = $1
      ORDER BY o.ordered_at DESC, o.order_id DESC
    `;
    const result = await this.db.query<OrderHistoryDbRow>(sql, [userId]);
    return result.rows;
  }
}
