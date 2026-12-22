import type { Request, Response } from 'express';
import { WishlistService } from '../services/wishlist.service.js';
import type { AddWishlistPayload } from '../types/wishlist.type.js';
import { UnauthorizedError } from '../utils/error-classes.util.js';

export class WishlistController {
  private readonly wishlistService: WishlistService;

  public constructor(wishlistService: WishlistService = new WishlistService()) {
    this.wishlistService = wishlistService;
  }

  public getWishlist = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const data = await this.wishlistService.getUserWishlist(req.user.userId);

    res.status(200).json({
      success: true,
      data,
    });
  };

  public addToWishlist = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const payload = req.body as AddWishlistPayload;
    const data = await this.wishlistService.addToWishlist(req.user.userId, payload);

    res.status(201).json({
      success: true,
      message: 'Game added to wishlist.',
      data,
    });
  };

  public removeFromWishlist = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const gameId = String(req.params.gameId ?? '');
    await this.wishlistService.removeFromWishlist(req.user.userId, gameId);

    res.status(200).json({
      success: true,
      message: 'Game removed from wishlist.',
    });
  };
}
