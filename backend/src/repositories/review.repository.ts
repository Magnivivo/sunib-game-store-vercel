import { DatabaseConfig } from '../config/database.js';
import type { ReviewDbRow, ReviewOwnerDbRow } from '../types/review.type.js';
import { ForbiddenError } from '../utils/error-classes.util.js';

export class ReviewRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async gameExists(gameId: string): Promise<boolean> {
    const result = await this.db.query('SELECT 1 FROM game WHERE game_id = $1 LIMIT 1', [gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async findByGameId(gameId: string): Promise<ReviewDbRow[]> {
    const sql = `
      SELECT
        r.review_id,
        r.game_id,
        r.user_id,
        u.username,
        r.review_star AS rating,
        COALESCE(r.review_content, '') AS comment,
        TO_CHAR(r.review_created_at, 'YYYY-MM-DD') AS created_at
      FROM review r
      JOIN user_table u ON u.user_id = r.user_id
      WHERE r.game_id = $1
      ORDER BY r.review_created_at DESC, r.review_id DESC
    `;
    const result = await this.db.query<ReviewDbRow>(sql, [gameId]);
    return result.rows;
  }

  public async isGameOwnedByUser(userId: string, gameId: string): Promise<boolean> {
    const sql = `
      SELECT 1
      FROM game_library
      WHERE user_id = $1 AND game_id = $2
      LIMIT 1
    `;
    const result = await this.db.query(sql, [userId, gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async hasUserReviewedGame(gameId: string, userId: string): Promise<boolean> {
    const sql = `
      SELECT 1
      FROM review
      WHERE game_id = $1 AND user_id = $2
      LIMIT 1
    `;
    const result = await this.db.query(sql, [gameId, userId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async create(
    reviewId: string,
    gameId: string,
    userId: string,
    rating: number,
    comment: string,
  ): Promise<ReviewDbRow> {
    const sql = `
      WITH inserted AS (
        INSERT INTO review (review_id, game_id, user_id, review_star, review_content)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING review_id, game_id, user_id, review_star, review_content, review_created_at
      )
      SELECT
        i.review_id,
        i.game_id,
        i.user_id,
        u.username,
        i.review_star AS rating,
        COALESCE(i.review_content, '') AS comment,
        TO_CHAR(i.review_created_at, 'YYYY-MM-DD') AS created_at
      FROM inserted i
      JOIN user_table u ON u.user_id = i.user_id
    `;
    try {
      const result = await this.db.query<ReviewDbRow>(sql, [
        reviewId,
        gameId,
        userId,
        rating,
        comment,
      ]);
      const row = result.rows[0];
      if (!row) {
        throw new Error('Failed to create review.');
      }
      return row;
    } catch (error) {
      const pgErr = error as { code?: string } | null;
      if (pgErr && pgErr.code === 'P0001') {
        throw new ForbiddenError('You must own this game in your library before posting a review.');
      }
      throw error;
    }
  }

  public async findOwnerById(
    gameId: string,
    reviewId: string,
  ): Promise<ReviewOwnerDbRow | null> {
    const sql = `
      SELECT review_id, game_id, user_id
      FROM review
      WHERE game_id = $1 AND review_id = $2
      LIMIT 1
    `;
    const result = await this.db.query<ReviewOwnerDbRow>(sql, [gameId, reviewId]);
    return result.rows[0] ?? null;
  }

  public async update(
    reviewId: string,
    rating: number,
    comment: string,
  ): Promise<{ review_id: string; rating: number; comment: string } | null> {
    const sql = `
      UPDATE review
      SET review_star = $2, review_content = $3
      WHERE review_id = $1
      RETURNING review_id, review_star AS rating, COALESCE(review_content, '') AS comment
    `;
    const result = await this.db.query<{
      review_id: string;
      rating: number;
      comment: string;
    }>(sql, [reviewId, rating, comment]);
    return result.rows[0] ?? null;
  }

  public async delete(reviewId: string): Promise<boolean> {
    const result = await this.db.query('DELETE FROM review WHERE review_id = $1', [reviewId]);
    return result.rowCount !== null && result.rowCount > 0;
  }
}
