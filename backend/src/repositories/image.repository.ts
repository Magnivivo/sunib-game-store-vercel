import { DatabaseConfig } from '../config/database.js';
import type {
  AllGameImageDbRow,
  PromoBannerImageDbRow,
  PublisherImageDbRow,
} from '../types/image.type.js';

export class ImageRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async gameExists(gameId: string): Promise<boolean> {
    const result = await this.db.query('SELECT 1 FROM game WHERE game_id = $1 LIMIT 1', [gameId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async findAllGameImages(): Promise<AllGameImageDbRow[]> {
    const sql = `
      SELECT
        image_id,
        game_id,
        image_path,
        display_order,
        is_thumbnail
      FROM game_image
      ORDER BY game_id ASC, is_thumbnail DESC, display_order ASC
    `;
    const result = await this.db.query<AllGameImageDbRow>(sql);
    return result.rows;
  }

  public async findGameImagesByGameId(gameId: string): Promise<AllGameImageDbRow[]> {
    const sql = `
      SELECT
        image_id,
        game_id,
        image_path,
        display_order,
        is_thumbnail
      FROM game_image
      WHERE game_id = $1
      ORDER BY is_thumbnail DESC, display_order ASC
    `;
    const result = await this.db.query<AllGameImageDbRow>(sql, [gameId]);
    return result.rows;
  }

  public async findPublisherImages(publisherId: string): Promise<PublisherImageDbRow | null> {
    const sql = `
      SELECT
        publisher_id,
        COALESCE(publisher_logo_path, '/assets/images/defaults/default-publisher-logo.png') AS logo_url,
        COALESCE(publisher_banner_path, '/assets/images/defaults/default-publisher-banner.jpg') AS banner_url
      FROM publisher
      WHERE publisher_id = $1
      LIMIT 1
    `;
    const result = await this.db.query<PublisherImageDbRow>(sql, [publisherId]);
    return result.rows[0] ?? null;
  }

  public async findActivePromoBannerImages(): Promise<PromoBannerImageDbRow[]> {
    const sql = `
      SELECT
        promo_id,
        game_id,
        promo_title,
        COALESCE(promo_image_path, '/assets/images/defaults/default-promo-banner.jpg') AS promo_image_url,
        discount_percent::int AS discount_percent,
        display_order::int AS display_order
      FROM promo_banner
      WHERE is_active = TRUE
        AND CURRENT_DATE BETWEEN start_date AND end_date
      ORDER BY display_order ASC
    `;
    const result = await this.db.query<PromoBannerImageDbRow>(sql);
    return result.rows;
  }
}
