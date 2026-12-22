import { Router } from 'express';
import { ImageController } from '../controllers/image.controller.js';
import { AsyncHandler } from '../utils/async-handler.util.js';

export class ImageRoutes {
  private readonly router: Router;
  private readonly imageController: ImageController;

  public constructor(imageController: ImageController = new ImageController()) {
    this.router = Router();
    this.imageController = imageController;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get('/games', AsyncHandler.wrap(this.imageController.getAllGameImages));
    this.router.get('/games/:gameId', AsyncHandler.wrap(this.imageController.getGameImages));
    this.router.get(
      '/publishers/:publisherId',
      AsyncHandler.wrap(this.imageController.getPublisherImages),
    );
    this.router.get('/promos', AsyncHandler.wrap(this.imageController.getPromoBannerImages));
  }

  public getRouter(): Router {
    return this.router;
  }
}
