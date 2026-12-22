import { DatabaseConfig } from '../config/database.js';
import type {
  FeaturedGameDbRow,
  GameDetailDbRow,
  GameImageDbRow,
  GameListDbRow,
  GameListQuery,
} from '../types/game.type.js';

export class GameRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async findAll(queryParams: GameListQuery, userId?: string): Promise<GameListDbRow[]> {
    const conditions: string[] = [];
    const values: unknown[] = [userId ?? null];
    let paramIndex = 2;

    if (queryParams.search && queryParams.search.trim().length > 0) {
      conditions.push(
        `(g.game_title ILIKE $${paramIndex} OR g.game_desc ILIKE $${paramIndex} OR p.publisher_name ILIKE $${paramIndex})`,
      );
      values.push(`%${queryParams.search.trim()}%`);
      paramIndex += 1;
    }

    if (
      queryParams.category &&
      queryParams.category.trim().length > 0 &&
      queryParams.category.trim().toLowerCase() !== 'all'
    ) {
      conditions.push(`EXISTS (
        SELECT 1
        FROM game_category gc_f
        JOIN category c_f ON c_f.category_id = gc_f.category_id
        WHERE gc_f.game_id = g.game_id AND LOWER(c_f.category_name) = LOWER($${paramIndex})
      )`);
      values.push(queryParams.category.trim());
      paramIndex += 1;
    }

    if (queryParams.price === 'free') {
      conditions.push('g.game_price = 0');
    } else if (queryParams.price === 'paid') {
      conditions.push('g.game_price > 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderByClause = 'ORDER BY average_rating DESC, review_count DESC, g.release_date DESC';
    switch (queryParams.sort) {
      case 'title_asc':
        orderByClause = 'ORDER BY g.game_title ASC, g.game_id ASC';
        break;
      case 'newest':
        orderByClause = 'ORDER BY g.release_date DESC, g.game_title ASC';
        break;
      case 'price_asc':
        orderByClause = 'ORDER BY g.game_price ASC, g.game_title ASC';
        break;
      case 'price_desc':
        orderByClause = 'ORDER BY g.game_price DESC, g.game_title ASC';
        break;
      case 'highest_rated':
      default:
        orderByClause = 'ORDER BY average_rating DESC, review_count DESC, g.release_date DESC';
        break;
    }

    const sql = `
      SELECT
        g.game_id,
        g.game_title AS title,
        LEFT(g.game_desc, 120) AS short_description,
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
            SELECT ARRAY_AGG(c.category_name ORDER BY c.category_name ASC)
            FROM game_category gc
            JOIN category c ON c.category_id = gc.category_id
            WHERE gc.game_id = g.game_id
          ),
          ARRAY[]::varchar[]
        ) AS tags,
        TO_CHAR(g.release_date, 'YYYY-MM-DD') AS release_date,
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
        COALESCE(ROUND(AVG(r.review_star)::numeric, 1), 0)::float AS average_rating,
        COUNT(DISTINCT r.review_id)::int AS review_count,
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
        p.publisher_id,
        p.publisher_name,
        p.publisher_province AS publisher_country,
        CASE
          WHEN $1::varchar IS NULL THEN FALSE
          ELSE EXISTS (
            SELECT 1 FROM game_library gl
            WHERE gl.user_id = $1 AND gl.game_id = g.game_id
          )
        END AS is_in_library,
        CASE
          WHEN $1::varchar IS NULL THEN FALSE
          ELSE EXISTS (
            SELECT 1 FROM wishlist w
            WHERE w.user_id = $1 AND w.game_id = g.game_id
          )
        END AS is_wishlisted
      FROM game g
      JOIN publisher p ON p.publisher_id = g.publisher_id
      LEFT JOIN review r ON r.game_id = g.game_id
      ${whereClause}
      GROUP BY g.game_id, p.publisher_id
      ${orderByClause}
    `;

    const result = await this.db.query<GameListDbRow>(sql, values);
    return result.rows;
  }

  public async findFeatured(): Promise<FeaturedGameDbRow | null> {
    const promoSql = `
      SELECT
        g.game_id,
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
        'PC DIGITAL LICENSE'::varchar AS license_type,
        g.game_desc AS description,
        g.game_price::float AS price,
        COALESCE(pb.discount_percent, 0)::int AS discount_percent,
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
        COALESCE(pb.promo_image_path, '/assets/images/defaults/default-promo-banner.jpg') AS promo_image_url,
        p.publisher_id,
        p.publisher_name,
        p.publisher_province AS publisher_country
      FROM promo_banner pb
      JOIN game g ON g.game_id = pb.game_id
      JOIN publisher p ON p.publisher_id = g.publisher_id
      WHERE pb.is_active = TRUE
      ORDER BY pb.display_order ASC
      LIMIT 1
    `;
    const promoResult = await this.db.query<FeaturedGameDbRow>(promoSql);
    if (promoResult.rows[0]) {
      return promoResult.rows[0];
    }

    const fallbackSql = `
      SELECT
        g.game_id,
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
        'PC DIGITAL LICENSE'::varchar AS license_type,
        g.game_desc AS description,
        g.game_price::float AS price,
        0::int AS discount_percent,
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
        '/assets/images/defaults/default-promo-banner.jpg'::varchar AS promo_image_url,
        p.publisher_id,
        p.publisher_name,
        p.publisher_province AS publisher_country
      FROM game g
      JOIN publisher p ON p.publisher_id = g.publisher_id
      ORDER BY g.release_date DESC
      LIMIT 1
    `;
    const fallbackResult = await this.db.query<FeaturedGameDbRow>(fallbackSql);
    return fallbackResult.rows[0] ?? null;
  }

  public async findById(gameId: string, userId?: string): Promise<GameDetailDbRow | null> {
    const sql = `
      SELECT
        g.game_id,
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
        COALESCE(
          (
            SELECT ARRAY_AGG(c.category_name ORDER BY c.category_name ASC)
            FROM game_category gc
            JOIN category c ON c.category_id = gc.category_id
            WHERE gc.game_id = g.game_id
          ),
          ARRAY[]::varchar[]
        ) AS tags,
        TO_CHAR(g.release_date, 'YYYY-MM-DD') AS release_date,
        'PC DIGITAL LICENSE'::varchar AS license_type,
        g.game_desc AS description,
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
        COALESCE(ROUND(AVG(r.review_star)::numeric, 1), 0)::float AS average_rating,
        COUNT(DISTINCT r.review_id)::int AS review_count,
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
        CASE
          WHEN $2::varchar IS NULL THEN FALSE
          ELSE EXISTS (
            SELECT 1 FROM wishlist w
            WHERE w.user_id = $2 AND w.game_id = g.game_id
          )
        END AS is_wishlisted,
        CASE
          WHEN $2::varchar IS NULL THEN FALSE
          ELSE EXISTS (
            SELECT 1 FROM game_library gl
            WHERE gl.user_id = $2 AND gl.game_id = g.game_id
          )
        END AS is_in_library,
        p.publisher_id,
        p.publisher_name,
        p.publisher_province AS publisher_country,
        sr.req_os AS os,
        sr.req_processor AS processor,
        sr.req_ram AS ram,
        sr.req_gpu AS gpu,
        sr.req_storage AS storage
      FROM game g
      JOIN publisher p ON p.publisher_id = g.publisher_id
      LEFT JOIN system_requirement sr ON sr.game_id = g.game_id
      LEFT JOIN review r ON r.game_id = g.game_id
      WHERE g.game_id = $1
      GROUP BY g.game_id, p.publisher_id, sr.requirement_id
      LIMIT 1
    `;
    const result = await this.db.query<GameDetailDbRow>(sql, [gameId, userId ?? null]);
    return result.rows[0] ?? null;
  }

  public async findImagesByGameId(gameId: string): Promise<GameImageDbRow[]> {
    const sql = `
      SELECT
        image_id,
        image_path,
        display_order,
        is_thumbnail
      FROM game_image
      WHERE game_id = $1
      ORDER BY is_thumbnail DESC, display_order ASC
    `;
    const result = await this.db.query<GameImageDbRow>(sql, [gameId]);
    return result.rows;
  }

  public async existsById(gameId: string): Promise<boolean> {
    const result = await this.db.query('SELECT 1 FROM game WHERE game_id = $1 LIMIT 1', [gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }
}
