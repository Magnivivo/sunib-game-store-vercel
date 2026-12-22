import { Router } from 'express';
import { GameController } from '../controllers/game.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class GameRoutes {
  private readonly router: Router;
  private readonly gameController: GameController;
  private readonly authMiddleware: AuthMiddleware;

  public constructor(
    gameController: GameController = new GameController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
  ) {
    this.router = Router();
    this.gameController = gameController;
    this.authMiddleware = authMiddleware;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      '/',
      this.authMiddleware.optionalAuthenticate(),
      ValidatorMiddleware.validateQuery(ValidationSchemas.gameListQuerySchema, {
        customMessage: 'Invalid filter or sort parameter.',
        includeErrorList: false,
      }),
      AsyncHandler.wrap(this.gameController.browseGames),
    );

    this.router.get(
      '/featured',
      this.authMiddleware.optionalAuthenticate(),
      AsyncHandler.wrap(this.gameController.getFeaturedGame),
    );

    this.router.get(
      '/:gameId',
      this.authMiddleware.optionalAuthenticate(),
      AsyncHandler.wrap(this.gameController.getGameDetails),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
