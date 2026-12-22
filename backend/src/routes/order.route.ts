import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class OrderRoutes {
  private readonly router: Router;
  private readonly orderController: OrderController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    orderController: OrderController = new OrderController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.orderController = orderController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      '/checkout/:gameId',
      this.authMiddleware.authenticate(),
      AsyncHandler.wrap(this.orderController.getCheckoutSummary),
    );

    this.router.post(
      '/checkout',
      this.authMiddleware.authenticate(),
      ValidatorMiddleware.validateBody(ValidationSchemas.checkoutSchema, {
        customMessage: 'Invalid payment method or game already owned.',
        includeErrorList: false,
      }),
      AsyncHandler.wrap(this.orderController.checkout),
    );

    this.router.get(
      '/history',
      this.authMiddleware.authenticate(),
      AsyncHandler.wrap(this.orderController.getOrderHistory),
    );

    this.router.get(
      '/games/:gameId',
      this.authMiddleware.authenticate(),
      AsyncHandler.wrap(this.orderController.getOrderByGameId),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
