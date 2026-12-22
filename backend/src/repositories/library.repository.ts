import { DatabaseConfig } from '../config/database.js';
import type { LibraryDetailDbRow, LibraryListDbRow } from '../types/library.type.js';

export class LibraryRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async findOwnedGames(userId: string, search?: string): Promise<LibraryListDbRow[]> {
    const params: unknown[] = [userId];
    let searchCondition = '';

    if (search && search.trim().length > 0) {
      searchCondition = `AND (
        g.game_title ILIKE $2
        OR p.publisher_name ILIKE $2
        OR EXISTS (
          SELECT 1
          FROM game_category gc_s
          JOIN category c_s ON c_s.category_id = gc_s.category_id
          WHERE gc_s.game_id = g.game_id AND c_s.category_name ILIKE $2
        )
      )`;
      params.push(`%${search.trim()}%`);
    }

    const sql = `
      SELECT
        gl.game_id,
        g.game_title AS title,
        p.publisher_name,
        p.publisher_province AS publisher_country,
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
        'Ready'::varchar AS status,
        TO_CHAR(gl.library_added_at, 'YYYY-MM-DD') AS purchased_at
      FROM game_library gl
      JOIN game g ON g.game_id = gl.game_id
      JOIN publisher p ON p.publisher_id = g.publisher_id
      WHERE gl.user_id = $1
      ${searchCondition}
      ORDER BY gl.library_added_at DESC, g.game_title ASC
    `;
    const result = await this.db.query<LibraryListDbRow>(sql, params);
    return result.rows;
  }

  public async findOwnedGameDetail(
    userId: string,
    gameId: string,
  ): Promise<LibraryDetailDbRow | null> {
    const sql = `
      SELECT
        gl.game_id,
        g.game_title AS title,
        p.publisher_name,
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
        TO_CHAR(gl.library_added_at, 'YYYY-MM-DD') AS purchased_at,
        g.game_desc AS description,
        r.review_id,
        r.review_star AS review_rating,
        COALESCE(r.review_content, '') AS review_comment,
        sr.req_os AS os,
        sr.req_processor AS processor,
        sr.req_ram AS ram,
        sr.req_gpu AS gpu,
        sr.req_storage AS storage
      FROM game_library gl
      JOIN game g ON g.game_id = gl.game_id
      JOIN publisher p ON p.publisher_id = g.publisher_id
      LEFT JOIN review r ON r.game_id = g.game_id AND r.user_id = gl.user_id
      LEFT JOIN system_requirement sr ON sr.game_id = g.game_id
      WHERE gl.user_id = $1 AND gl.game_id = $2
      LIMIT 1
    `;
    const result = await this.db.query<LibraryDetailDbRow>(sql, [userId, gameId]);
    return result.rows[0] ?? null;
  }
}
