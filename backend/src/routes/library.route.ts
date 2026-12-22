import { Router } from 'express';
import { LibraryController } from '../controllers/library.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class LibraryRoutes {
  private readonly router: Router;
  private readonly libraryController: LibraryController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    libraryController: LibraryController = new LibraryController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.libraryController = libraryController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      '/',
      this.authMiddleware.authenticate(),
      ValidatorMiddleware.validateQuery(ValidationSchemas.libraryQuerySchema),
      AsyncHandler.wrap(this.libraryController.getOwnedGames),
    );

    this.router.get(
      '/:gameId',
      this.authMiddleware.authenticate(),
      AsyncHandler.wrap(this.libraryController.getOwnedGameDetail),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
