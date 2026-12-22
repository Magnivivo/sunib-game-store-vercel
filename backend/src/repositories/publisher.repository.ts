import { DatabaseConfig } from '../config/database.js';
import type {
  PublisherGameDbRow,
  PublisherListDbRow,
  PublisherProfileDbRow,
} from '../types/publisher.type.js';

export class PublisherRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async findAll(): Promise<PublisherListDbRow[]> {
    const sql = `
      SELECT
        p.publisher_id,
        p.publisher_name AS name,
        p.publisher_province AS country,
        COALESCE(p.publisher_logo_path, '/assets/images/defaults/default-publisher-logo.png') AS logo_url,
        COALESCE(p.publisher_banner_path, '/assets/images/defaults/default-publisher-banner.jpg') AS banner_url,
        COUNT(g.game_id)::int AS published_titles_count
      FROM publisher p
      LEFT JOIN game g ON g.publisher_id = p.publisher_id
      GROUP BY p.publisher_id
      ORDER BY p.publisher_name ASC
    `;
    const result = await this.db.query<PublisherListDbRow>(sql);
    return result.rows;
  }

  public async findById(publisherId: string): Promise<PublisherProfileDbRow | null> {
    const sql = `
      SELECT
        publisher_id,
        publisher_name AS name,
        publisher_province AS country,
        COALESCE(publisher_website, '') AS website,
        publisher_email AS contact_email,
        COALESCE(publisher_logo_path, '/assets/images/defaults/default-publisher-logo.png') AS logo_url,
        COALESCE(publisher_banner_path, '/assets/images/defaults/default-publisher-banner.jpg') AS banner_url,
        TRUE AS is_sdg8_partner
      FROM publisher
      WHERE publisher_id = $1
      LIMIT 1
    `;
    const result = await this.db.query<PublisherProfileDbRow>(sql, [publisherId]);
    return result.rows[0] ?? null;
  }

  public async findGamesByPublisherId(
    publisherId: string,
    userId?: string,
  ): Promise<PublisherGameDbRow[]> {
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
            SELECT 1 FROM game_library gl
            WHERE gl.user_id = $2 AND gl.game_id = g.game_id
          )
        END AS is_in_library
      FROM game g
      LEFT JOIN review r ON r.game_id = g.game_id
      WHERE g.publisher_id = $1
      GROUP BY g.game_id
      ORDER BY g.release_date DESC, g.game_title ASC
    `;
    const result = await this.db.query<PublisherGameDbRow>(sql, [publisherId, userId ?? null]);
    return result.rows;
  }
}
