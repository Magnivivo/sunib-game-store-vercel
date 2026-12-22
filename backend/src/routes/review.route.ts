import { Router } from 'express';
import { ReviewController } from '../controllers/review.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class ReviewRoutes {
  private readonly router: Router;
  private readonly reviewController: ReviewController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    reviewController: ReviewController = new ReviewController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.reviewController = reviewController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      '/:gameId/reviews',
      AsyncHandler.wrap(this.reviewController.getGameReviews),
    );

    this.router.post(
      '/:gameId/reviews',
      this.authMiddleware.authenticate(),
      ValidatorMiddleware.validateBody(ValidationSchemas.createReviewSchema, {
        useFirstIssueAsMessage: true,
        includeErrorList: false,
      }),
      AsyncHandler.wrap(this.reviewController.createReview),
    );

    this.router.put(
      '/:gameId/reviews/:reviewId',
      this.authMiddleware.authenticate(),
      ValidatorMiddleware.validateBody(ValidationSchemas.updateReviewSchema, {
        useFirstIssueAsMessage: true,
        includeErrorList: false,
      }),
      AsyncHandler.wrap(this.reviewController.updateReview),
    );

    this.router.delete(
      '/:gameId/reviews/:reviewId',
      this.authMiddleware.authenticate(),
      AsyncHandler.wrap(this.reviewController.deleteReview),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
