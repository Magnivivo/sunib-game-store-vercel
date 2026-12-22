import crypto from 'node:crypto';
import { DatabaseConfig } from '../config/database.js';
import type { WishlistDbRow } from '../types/wishlist.type.js';

export class WishlistRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async findByUserId(userId: string): Promise<WishlistDbRow[]> {
    const sql = `
      SELECT
        w.game_id,
        g.game_title AS title,
        COALESCE(
          (
            SELECT c.category_name
            FROM game_category gc
            JOIN category c ON c.category_id = gc.category_id
            WHERE gc.game_id = g.game_id
            ORDER BY c.category_name ASC
            LIMIT 1
          ),
          'Uncategorized'
        ) AS category,
        p.publisher_name,
        p.publisher_province AS publisher_country,
        g.game_price::float AS price,
        COALESCE(
          (
            SELECT MAX(pb.discount_percent)::int
            FROM promo_banner pb
            WHERE pb.game_id = g.game_id
              AND pb.is_active = TRUE
              AND CURRENT_DATE BETWEEN pb.start_date AND pb.end_date
          ),
          0
        ) AS discount_percent,
        COALESCE(
          (
            SELECT gi.image_path
            FROM game_image gi
            WHERE gi.game_id = g.game_id
            ORDER BY gi.is_thumbnail DESC, gi.display_order ASC
            LIMIT 1
          ),
          '/assets/images/defaults/default-game-cover.jpg'
        ) AS thumbnail_url,
        TO_CHAR(w.wishlist_added_at, 'YYYY-MM-DD') AS added_at
      FROM wishlist w
      JOIN game g ON g.game_id = w.game_id
      JOIN publisher p ON p.publisher_id = g.publisher_id
      WHERE w.user_id = $1
      ORDER BY w.wishlist_added_at DESC, g.game_title ASC
    `;
    const result = await this.db.query<WishlistDbRow>(sql, [userId]);
    return result.rows;
  }

  public async gameExists(gameId: string): Promise<boolean> {
    const result = await this.db.query('SELECT 1 FROM game WHERE game_id = $1 LIMIT 1', [gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async isInWishlistOrLibrary(userId: string, gameId: string): Promise<boolean> {
    const sql = `
      SELECT 1
      FROM wishlist
      WHERE user_id = $1 AND game_id = $2
      UNION ALL
      SELECT 1
      FROM game_library
      WHERE user_id = $1 AND game_id = $2
      LIMIT 1
    `;
    const result = await this.db.query(sql, [userId, gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async add(userId: string, gameId: string): Promise<{ game_id: string; added_at: string }> {
    const wishlistId = `wsh_${crypto.randomBytes(6).toString('hex')}`;
    const sql = `
      INSERT INTO wishlist (wishlist_id, user_id, game_id)
      VALUES ($1, $2, $3)
      RETURNING game_id, TO_CHAR(wishlist_added_at, 'YYYY-MM-DD') AS added_at
    `;
    const result = await this.db.query<{ game_id: string; added_at: string }>(sql, [
      wishlistId,
      userId,
      gameId,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('Failed to add game to wishlist.');
    }
    return row;
  }

  public async remove(userId: string, gameId: string): Promise<boolean> {
    const sql = `
      DELETE FROM wishlist
      WHERE user_id = $1 AND game_id = $2
    `;
    const result = await this.db.query(sql, [userId, gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }
}
