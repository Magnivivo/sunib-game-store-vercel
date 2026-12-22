import type { Request, Response } from 'express';
import { OrderService } from '../services/order.service.js';
import type { CheckoutPayload } from '../types/order.type.js';
import { UnauthorizedError } from '../utils/error-classes.util.js';

export class OrderController {
  private readonly orderService: OrderService;

  public constructor(orderService: OrderService = new OrderService()) {
    this.orderService = orderService;
  }

  public getCheckoutSummary = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const gameId = String(req.params.gameId ?? '');
    const data = await this.orderService.getCheckoutSummary(req.user.userId, gameId);

    res.status(200).json({
      success: true,
      data,
    });
  };

  public checkout = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const payload = req.body as CheckoutPayload;
    const data = await this.orderService.checkout(req.user.userId, payload);

    res.status(201).json({
      success: true,
      message: `Payment successful. ${data.gameTitle} has been added to your game library.`,
      data,
    });
  };

  public getOrderHistory = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const data = await this.orderService.getOrderHistory(req.user.userId);

    res.status(200).json({
      success: true,
      data,
    });
  };

  public getOrderByGameId = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const gameId = String(req.params.gameId ?? '');
    const data = await this.orderService.getOrderByGameId(req.user.userId, gameId);

    res.status(200).json({
      success: true,
      data,
    });
  };
}
