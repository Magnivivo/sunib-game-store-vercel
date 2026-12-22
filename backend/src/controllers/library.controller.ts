import type { Request, Response } from 'express';
import { LibraryService } from '../services/library.service.js';
import { UnauthorizedError } from '../utils/error-classes.util.js';

export class LibraryController {
  private readonly libraryService: LibraryService;

  public constructor(libraryService: LibraryService = new LibraryService()) {
    this.libraryService = libraryService;
  }

  public getOwnedGames = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const query = (req.validatedQuery ?? {}) as { search?: string };
    const data = await this.libraryService.getOwnedGames(req.user.userId, query.search);

    res.status(200).json({
      success: true,
      data,
    });
  };

  public getOwnedGameDetail = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const gameId = String(req.params.gameId ?? '');
    const data = await this.libraryService.getOwnedGameDetail(req.user.userId, gameId);

    res.status(200).json({
      success: true,
      data,
    });
  };
}
