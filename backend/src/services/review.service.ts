import crypto from 'node:crypto';
import { ReviewRepository } from '../repositories/review.repository.js';
import type {
  CreateReviewPayload,
  CreateReviewResponse,
  GameReviewsResponse,
  UpdateReviewPayload,
  UpdateReviewResponse,
} from '../types/review.type.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/error-classes.util.js';

export class ReviewService {
  private readonly reviewRepository: ReviewRepository;

  public constructor(reviewRepository: ReviewRepository = new ReviewRepository()) {
    this.reviewRepository = reviewRepository;
  }

  private generateReviewId(): string {
    return `rev_${crypto.randomBytes(6).toString('hex')}`;
  }

  public async getGameReviews(gameId: string): Promise<GameReviewsResponse> {
    const exists = await this.reviewRepository.gameExists(gameId);
    if (!exists) {
      throw new NotFoundError('Game not found.');
    }

    const rows = await this.reviewRepository.findByGameId(gameId);
    const totalReviews = rows.length;
    const sumRating = rows.reduce((acc, row) => acc + Number(row.rating), 0);
    const averageRating =
      totalReviews > 0 ? Number((sumRating / totalReviews).toFixed(1)) : 0;

    return {
      averageRating,
      totalReviews,
      reviews: rows.map((row) => ({
        reviewId: row.review_id,
        username: row.username,
        rating: Number(row.rating),
        comment: row.comment,
        createdAt: row.created_at,
      })),
    };
  }

  public async createReview(
    gameId: string,
    userId: string,
    payload: CreateReviewPayload,
  ): Promise<CreateReviewResponse> {
    const exists = await this.reviewRepository.gameExists(gameId);
    if (!exists) {
      throw new NotFoundError('Game not found.');
    }

    const ownsGame = await this.reviewRepository.isGameOwnedByUser(userId, gameId);
    if (!ownsGame) {
      throw new ForbiddenError('You must own this game in your library before posting a review.');
    }

    const alreadyReviewed = await this.reviewRepository.hasUserReviewedGame(gameId, userId);
    if (alreadyReviewed) {
      throw new ConflictError('You have already reviewed this game.');
    }

    const reviewId = this.generateReviewId();
    const created = await this.reviewRepository.create(
      reviewId,
      gameId,
      userId,
      payload.rating,
      payload.comment,
    );

    return {
      reviewId: created.review_id,
      gameId: created.game_id,
      username: created.username,
      rating: Number(created.rating),
      comment: created.comment,
      createdAt: created.created_at,
    };
  }

  public async updateReview(
    gameId: string,
    reviewId: string,
    userId: string,
    payload: UpdateReviewPayload,
  ): Promise<UpdateReviewResponse> {
    const existing = await this.reviewRepository.findOwnerById(gameId, reviewId);
    if (!existing) {
      throw new NotFoundError('Review not found.');
    }

    if (existing.user_id !== userId) {
      throw new ForbiddenError('You can only edit your own review.');
    }

    const updated = await this.reviewRepository.update(
      reviewId,
      payload.rating,
      payload.comment,
    );
    if (!updated) {
      throw new NotFoundError('Review not found.');
    }

    return {
      reviewId: updated.review_id,
      rating: Number(updated.rating),
      comment: updated.comment,
    };
  }

  public async deleteReview(gameId: string, reviewId: string, userId: string): Promise<void> {
    const existing = await this.reviewRepository.findOwnerById(gameId, reviewId);
    if (!existing) {
      throw new NotFoundError('Review not found or unauthorized.');
    }

    if (existing.user_id !== userId) {
      throw new ForbiddenError('Review not found or unauthorized.');
    }

    await this.reviewRepository.delete(reviewId);
  }
}
