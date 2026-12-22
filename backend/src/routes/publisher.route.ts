import { Router } from 'express';
import { PublisherController } from '../controllers/publisher.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';

export class PublisherRoutes {
  private readonly router: Router;
  private readonly publisherController: PublisherController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    publisherController: PublisherController = new PublisherController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.publisherController = publisherController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      '/',
      AsyncHandler.wrap(this.publisherController.listPublishers),
    );

    this.router.get(
      '/:publisherId',
      this.authMiddleware.optionalAuthenticate(),
      AsyncHandler.wrap(this.publisherController.getPublisherProfile),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
