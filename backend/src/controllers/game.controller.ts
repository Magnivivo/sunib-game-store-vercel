import type { Request, Response } from 'express';
import { GameService } from '../services/game.service.js';
import type { GameListQuery } from '../types/game.type.js';

export class GameController {
  private readonly gameService: GameService;

  public constructor(gameService: GameService = new GameService()) {
    this.gameService = gameService;
  }

  public browseGames = async (req: Request, res: Response): Promise<void> => {
    const query = (req.validatedQuery ?? {}) as GameListQuery;
    const data = await this.gameService.browseGames(query, req.user?.userId);

    res.status(200).json({
      success: true,
      data,
    });
  };

  public getFeaturedGame = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.gameService.getFeaturedGame();

    res.status(200).json({
      success: true,
      data,
    });
  };

  public getGameDetails = async (req: Request, res: Response): Promise<void> => {
    const gameId = String(req.params.gameId ?? '');
    const data = await this.gameService.getGameDetails(gameId, req.user?.userId);

    res.status(200).json({
      success: true,
      data,
    });
  };
}
