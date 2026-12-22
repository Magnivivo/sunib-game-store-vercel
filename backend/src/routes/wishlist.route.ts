import { Router } from 'express';
import { WishlistController } from '../controllers/wishlist.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class WishlistRoutes {
  private readonly router: Router;
  private readonly wishlistController: WishlistController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    wishlistController: WishlistController = new WishlistController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.wishlistController = wishlistController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      '/',
      this.authMiddleware.authenticate(),
      AsyncHandler.wrap(this.wishlistController.getWishlist),
    );

    this.router.post(
      '/',
      this.authMiddleware.authenticate(),
      ValidatorMiddleware.validateBody(ValidationSchemas.addWishlistSchema),
      AsyncHandler.wrap(this.wishlistController.addToWishlist),
    );

    this.router.delete(
      '/:gameId',
      this.authMiddleware.authenticate(),
      AsyncHandler.wrap(this.wishlistController.removeFromWishlist),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
