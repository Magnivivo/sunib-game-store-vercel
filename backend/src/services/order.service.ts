import crypto from 'node:crypto';
import { OrderRepository } from '../repositories/order.repository.js';
import type {
  CheckoutPayload,
  CheckoutResponse,
  CheckoutSummaryResponse,
  OrderDetailResponse,
  OrderHistoryItem,
} from '../types/order.type.js';
import { ConflictError, NotFoundError } from '../utils/error-classes.util.js';
<<<<<<< HEAD
<<<<<<< HEAD
=======
import { resolveImageUrl } from '../utils/storage.util.js';
>>>>>>> upstream/main
=======
import { StorageUtil } from '../utils/storage.util.js';
>>>>>>> upstream/main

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
<<<<<<< HEAD
<<<<<<< HEAD
      thumbnailUrl: game.thumbnail_url,
=======
      thumbnailUrl: resolveImageUrl(game.thumbnail_url),
>>>>>>> upstream/main
=======
      thumbnailUrl: StorageUtil.resolveImageUrl(game.thumbnail_url),
>>>>>>> upstream/main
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
      discountAmount: Number(txResult.discount_amount),
      taxRate: Number(txResult.tax_rate),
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
<<<<<<< HEAD
<<<<<<< HEAD
      thumbnailUrl: row.thumbnail_url,
=======
      thumbnailUrl: resolveImageUrl(row.thumbnail_url),
>>>>>>> upstream/main
=======
      thumbnailUrl: StorageUtil.resolveImageUrl(row.thumbnail_url),
>>>>>>> upstream/main
      amountPaid: Number(row.amount_paid),
      paymentMethod: row.payment_method,
      status: row.payment_status,
      purchasedAt: row.purchased_at,
    }));
  }

  public async getOrderByGameId(
    userId: string,
    gameId: string,
  ): Promise<OrderDetailResponse> {
    const row = await this.orderRepository.findOrderDetailByUserAndGame(userId, gameId);
    if (!row) {
      throw new NotFoundError('Purchase record not found for this game.');
    }

    const licensePrice = Number(row.license_price);
    const amountPaid = Number(row.amount_paid);
    const taxRate = OrderRepository.TAX_RATE;

    // Derive exact historical discount & tax breakdown reconciled against stored Neon total_amount
    let discountPercent = Number(row.discount_percent) || 0;
    let discountAmount = 0;
    let taxAmount = 0;

    if (licensePrice > 0 && amountPaid > 0) {
      const preTaxFromPaid = Math.round((amountPaid / (1 + taxRate)) * 100) / 100;
      if (preTaxFromPaid <= licensePrice) {
        discountAmount = Math.max(0, Math.round((licensePrice - preTaxFromPaid) * 100) / 100);
        discountPercent = Math.round((discountAmount / licensePrice) * 100);
        taxAmount = Math.max(0, Math.round((amountPaid - preTaxFromPaid) * 100) / 100);
      } else {
        const computed = OrderRepository.calculatePricing(licensePrice, discountPercent);
        discountAmount = computed.discountAmount;
        taxAmount = Math.max(
          0,
          Math.round((amountPaid - (licensePrice - discountAmount)) * 100) / 100,
        );
      }
    }

    return {
      orderId: row.order_id,
      paymentId: row.payment_id,
      gameId: row.game_id,
      gameTitle: row.game_title,
      gameCategory: row.game_category,
<<<<<<< HEAD
<<<<<<< HEAD
      thumbnailUrl: row.thumbnail_url,
=======
      thumbnailUrl: resolveImageUrl(row.thumbnail_url),
>>>>>>> upstream/main
=======
      thumbnailUrl: StorageUtil.resolveImageUrl(row.thumbnail_url),
>>>>>>> upstream/main
      publisherId: row.publisher_id,
      publisherName: row.publisher_name,
      publisherCountry: row.publisher_country,
      licensePrice,
      discountPercent,
      discountAmount,
      taxRate,
      taxAmount,
      platformFee: OrderService.PLATFORM_FEE,
      amountPaid,
      paymentMethod: row.payment_method,
      status: row.payment_status,
      purchasedAt: row.purchased_at,
      paidAt: row.paid_at,
      buyerUsername: row.buyer_username,
      buyerEmail: row.buyer_email,
    };
  }
}
