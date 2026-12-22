import type { Request, Response } from 'express';
import { ReviewService } from '../services/review.service.js';
import type { CreateReviewPayload, UpdateReviewPayload } from '../types/review.type.js';
import { UnauthorizedError } from '../utils/error-classes.util.js';

export class ReviewController {
  private readonly reviewService: ReviewService;

  public constructor(reviewService: ReviewService = new ReviewService()) {
    this.reviewService = reviewService;
  }

  public getGameReviews = async (req: Request, res: Response): Promise<void> => {
    const gameId = String(req.params.gameId ?? '');
    const data = await this.reviewService.getGameReviews(gameId);

    res.status(200).json({
      success: true,
      data,
    });
  };

  public createReview = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const gameId = String(req.params.gameId ?? '');
    const payload = req.body as CreateReviewPayload;
    const data = await this.reviewService.createReview(gameId, req.user.userId, payload);

    res.status(201).json({
      success: true,
      message: 'Review posted successfully.',
      data,
    });
  };

  public updateReview = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const gameId = String(req.params.gameId ?? '');
    const reviewId = String(req.params.reviewId ?? '');
    const payload = req.body as UpdateReviewPayload;
    const data = await this.reviewService.updateReview(
      gameId,
      reviewId,
      req.user.userId,
      payload,
    );

    res.status(200).json({
      success: true,
      message: 'Review updated successfully.',
      data,
    });
  };

  public deleteReview = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const gameId = String(req.params.gameId ?? '');
    const reviewId = String(req.params.reviewId ?? '');
    await this.reviewService.deleteReview(gameId, reviewId, req.user.userId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully.',
    });
  };
}
