import { Router } from 'express';
import { UserDetailController } from '../controllers/user-detail.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class UserDetailRoutes {
  private readonly router: Router;
  private readonly userDetailController: UserDetailController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    userDetailController: UserDetailController = new UserDetailController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.userDetailController = userDetailController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      '/me',
      this.authMiddleware.authenticate({ requireVerified: false }),
      AsyncHandler.wrap(this.userDetailController.getAccountDetails),
    );

    this.router.put(
      '/me',
      this.authMiddleware.authenticate(),
      ValidatorMiddleware.validateBody(ValidationSchemas.updateUserProfileSchema, {
        customMessage: 'Username is already taken or input data is invalid.',
        includeErrorList: false,
      }),
      AsyncHandler.wrap(this.userDetailController.updateAccountDetails),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
