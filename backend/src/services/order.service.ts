import crypto from 'node:crypto';
import { OrderRepository } from '../repositories/order.repository.js';
import type {
  CheckoutPayload,
  CheckoutResponse,
  CheckoutSummaryResponse,
  OrderHistoryItem,
} from '../types/order.type.js';
import { ConflictError, NotFoundError } from '../utils/error-classes.util.js';

export class OrderService {
  private static readonly PLATFORM_FEE = 0;

  private readonly orderRepository: OrderRepository;

  public constructor(orderRepository: OrderRepository = new OrderRepository()) {
    this.orderRepository = orderRepository;
  }

  private generateOrderId(): string {
    return `ord_${crypto.randomBytes(6).toString('hex')}`;
  }

  public async getCheckoutSummary(
    userId: string,
    gameId: string,
  ): Promise<CheckoutSummaryResponse> {
    const game = await this.orderRepository.findGameForCheckout(gameId);
    if (!game) {
      throw new NotFoundError('Game not found.');
    }

    const isOwned = await this.orderRepository.isGameOwnedByUser(userId, gameId);
    if (isOwned) {
      throw new ConflictError('You already own this digital license.');
    }

    const pricing = OrderRepository.calculatePricing(game.price, game.discount_percent);
    const platformFee = OrderService.PLATFORM_FEE;

    return {
      gameId: game.game_id,
      title: game.title,
      publisherName: game.publisher_name,
      publisherCountry: game.publisher_country,
      licensePrice: pricing.licensePrice,
      discountPercent: pricing.discountPercent,
      discountAmount: pricing.discountAmount,
      taxRate: pricing.taxRate,
      taxAmount: pricing.taxAmount,
      platformFee,
      totalAmount: pricing.totalAmount + platformFee,
    };
  }

  public async checkout(userId: string, payload: CheckoutPayload): Promise<CheckoutResponse> {
    const orderId = this.generateOrderId();
    const txResult = await this.orderRepository.executeCheckoutTransaction(
      orderId,
      userId,
      payload.gameId,
      payload.paymentMethod,
      payload.paymentDetails ?? {},
      OrderService.PLATFORM_FEE,
    );

    return {
      orderId: txResult.order_id,
      gameId: txResult.game_id,
      gameTitle: txResult.game_title,
      licensePrice: Number(txResult.license_price),
      discountPercent: Number(txResult.discount_percent),
      taxAmount: Number(txResult.tax_amount),
      amountPaid: Number(txResult.amount_paid),
      paymentMethod: txResult.payment_method,
      paymentStatus: txResult.payment_status,
      purchasedAt: txResult.purchased_at,
    };
  }

  public async getOrderHistory(userId: string): Promise<OrderHistoryItem[]> {
    const rows = await this.orderRepository.findHistoryByUserId(userId);
    return rows.map((row) => ({
      orderId: row.order_id,
      gameId: row.game_id,
      gameTitle: row.game_title,
      publisherName: row.publisher_name,
      amountPaid: Number(row.amount_paid),
      paymentMethod: row.payment_method,
      status: row.payment_status,
      purchasedAt: row.purchased_at,
    }));
  }
}
