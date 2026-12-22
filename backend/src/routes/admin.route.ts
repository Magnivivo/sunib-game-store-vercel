import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class AdminRoutes {
  private readonly router: Router;
  private readonly adminController: AdminController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    adminController: AdminController = new AdminController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.adminController = adminController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.post(
      '/games',
      this.authMiddleware.authenticate(),
      this.authMiddleware.requireAdmin('Admin access required.'),
      ValidatorMiddleware.validateBody(ValidationSchemas.adminCreateGameSchema),
      AsyncHandler.wrap(this.adminController.createGame),
    );

    this.router.put(
      '/games/:gameId',
      this.authMiddleware.authenticate(),
      this.authMiddleware.requireAdmin('Game not found or admin access required.'),
      ValidatorMiddleware.validateBody(ValidationSchemas.adminUpdateGameSchema),
      AsyncHandler.wrap(this.adminController.updateGame),
    );

    this.router.delete(
      '/games/:gameId',
      this.authMiddleware.authenticate(),
      this.authMiddleware.requireAdmin('Game not found or admin access required.'),
      AsyncHandler.wrap(this.adminController.deleteGame),
    );

    this.router.post(
      '/publishers',
      this.authMiddleware.authenticate(),
      this.authMiddleware.requireAdmin('Publisher already exists or admin access required.'),
      ValidatorMiddleware.validateBody(ValidationSchemas.adminCreatePublisherSchema),
      AsyncHandler.wrap(this.adminController.createPublisher),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
