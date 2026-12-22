import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { DatabaseConfig } from '../config/database.js';
import type {
  CheckoutGameDbRow,
  OrderDetailDbRow,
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
  discount_amount: number;
  tax_rate: number;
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

  /**
   * Mirrors Neon PostgreSQL `fn_calculate_price_with_tax(p_base_price, p_discount_percent, 0.11)`:
   *   v_discounted_price := ROUND(p_base_price - (p_base_price * discount / 100.0), 2)
   *   v_final_price      := ROUND(v_discounted_price + (v_discounted_price * 0.11), 2)
   */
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

    const discountedPrice =
      Math.round((licensePrice - (licensePrice * normalizedDiscount) / 100) * 100) / 100;
    const discountAmount = Math.round((licensePrice - discountedPrice) * 100) / 100;
    const totalAmount =
      Math.round((discountedPrice + discountedPrice * OrderRepository.TAX_RATE) * 100) / 100;
    const taxAmount = Math.round((totalAmount - discountedPrice) * 100) / 100;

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
        COALESCE(
          (
            SELECT gi.image_path
            FROM game_image gi
            WHERE gi.game_id = g.game_id
            ORDER BY gi.is_thumbnail DESC, gi.display_order ASC
            LIMIT 1
          ),
          '/assets/images/defaults/default-game-cover.jpg'
        ) AS thumbnail_url,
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

      // 1. Fetch game, publisher metadata, thumbnail, and active promo discount
      const gameResult = await client.query<CheckoutGameDbRow>(
        `
          SELECT
            g.game_id,
            g.game_title AS title,
            p.publisher_name,
            p.publisher_province AS publisher_country,
            COALESCE(
              (
                SELECT gi.image_path
                FROM game_image gi
                WHERE gi.game_id = g.game_id
                ORDER BY gi.is_thumbnail DESC, gi.display_order ASC
                LIMIT 1
              ),
              '/assets/images/defaults/default-game-cover.jpg'
            ) AS thumbnail_url,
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

      // 4. Create order — on Neon, `trg_before_order_insert` executes `fn_get_active_game_discount`
      //    and `fn_calculate_price_with_tax(base_price, discount, 0.11)` and writes the authoritative
      //    `total_amount`, which we read back via RETURNING.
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
            TO_CHAR(ordered_at, 'YYYY-MM-DD HH24:MI') AS purchased_at
        `,
        [orderId, userId, game.game_id, pricing.totalAmount + platformFee],
      );
      const orderRow = orderResult.rows[0];
      if (!orderRow) {
        throw new Error('Failed to create order record.');
      }

      // 5. Record successful payment (`trg_after_payment_success` marks Completed,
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

      // Reconcile taxAmount against Neon trigger's authoritative total_amount
      const authoritativeTotal = Number(orderRow.amount_paid);
      const discountedPrice = Math.round((pricing.licensePrice - pricing.discountAmount) * 100) / 100;
      const syncedTaxAmount =
        authoritativeTotal <= 0
          ? 0
          : Math.max(0, Math.round((authoritativeTotal - discountedPrice - platformFee) * 100) / 100);

      return {
        order_id: orderRow.order_id,
        game_id: game.game_id,
        game_title: game.title,
        license_price: pricing.licensePrice,
        discount_percent: pricing.discountPercent,
        discount_amount: pricing.discountAmount,
        tax_rate: pricing.taxRate,
        tax_amount: syncedTaxAmount,
        amount_paid: authoritativeTotal,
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
        COALESCE(
          (
            SELECT gi.image_path
            FROM game_image gi
            WHERE gi.game_id = g.game_id
            ORDER BY gi.is_thumbnail DESC, gi.display_order ASC
            LIMIT 1
          ),
          '/assets/images/defaults/default-game-cover.jpg'
        ) AS thumbnail_url,
        o.total_amount::float AS amount_paid,
        COALESCE(pm.method_name, 'Credit Card') AS payment_method,
        CASE
          WHEN o.order_status = 'Completed' THEN 'PAID'
          WHEN o.order_status = 'Cancelled' THEN 'FAILED'
          ELSE 'PENDING'
        END AS payment_status,
        TO_CHAR(o.ordered_at, 'YYYY-MM-DD HH24:MI') AS purchased_at
      FROM order_table o
      JOIN game g ON g.game_id = o.game_id
      JOIN publisher p ON p.publisher_id = g.publisher_id
      LEFT JOIN payment pay ON pay.order_id = o.order_id
      LEFT JOIN payment_method pm ON pm.method_id = pay.method_id
      WHERE o.user_id = $1
      ORDER BY o.ordered_at ASC, o.order_id ASC
    `;
    const result = await this.db.query<OrderHistoryDbRow>(sql, [userId]);
    return result.rows;
  }

  public async findOrderDetailByUserAndGame(
    userId: string,
    gameId: string,
  ): Promise<OrderDetailDbRow | null> {
    const sql = `
      SELECT
        o.order_id,
        pay.payment_id,
        o.game_id,
        g.game_title,
        COALESCE(
          (
            SELECT c.category_name
            FROM game_category gc
            JOIN category c ON c.category_id = gc.category_id
            WHERE gc.game_id = g.game_id
            ORDER BY c.category_name ASC
            LIMIT 1
          ),
          'Uncategorized'
        ) AS game_category,
        COALESCE(
          (
            SELECT gi.image_path
            FROM game_image gi
            WHERE gi.game_id = g.game_id
            ORDER BY gi.is_thumbnail DESC, gi.display_order ASC
            LIMIT 1
          ),
          '/assets/images/defaults/default-game-cover.jpg'
        ) AS thumbnail_url,
        p.publisher_id,
        p.publisher_name,
        p.publisher_province AS publisher_country,
        g.game_price::float AS license_price,
        COALESCE(
          (
            SELECT MAX(pb.discount_percent)::int
            FROM promo_banner pb
            WHERE pb.game_id = g.game_id
              AND pb.is_active = TRUE
              AND o.ordered_at::date BETWEEN pb.start_date AND pb.end_date
          ),
          0
        ) AS discount_percent,
        o.total_amount::float AS amount_paid,
        COALESCE(pm.method_name, 'Credit Card') AS payment_method,
        CASE
          WHEN o.order_status = 'Completed' THEN 'PAID'
          WHEN o.order_status = 'Cancelled' THEN 'FAILED'
          ELSE 'PENDING'
        END AS payment_status,
        TO_CHAR(o.ordered_at, 'YYYY-MM-DD HH24:MI') AS purchased_at,
        CASE
          WHEN pay.paid_at IS NOT NULL THEN TO_CHAR(pay.paid_at, 'YYYY-MM-DD HH24:MI')
          ELSE NULL
        END AS paid_at,
        u.username AS buyer_username,
        u.user_email AS buyer_email
      FROM order_table o
      JOIN game g ON g.game_id = o.game_id
      JOIN publisher p ON p.publisher_id = g.publisher_id
      JOIN user_table u ON u.user_id = o.user_id
      LEFT JOIN payment pay ON pay.order_id = o.order_id
      LEFT JOIN payment_method pm ON pm.method_id = pay.method_id
      WHERE o.user_id = $1 AND o.game_id = $2
      ORDER BY o.ordered_at DESC, o.order_id DESC
      LIMIT 1
    `;
    const result = await this.db.query<OrderDetailDbRow>(sql, [userId, gameId]);
    return result.rows[0] ?? null;
  }
}
