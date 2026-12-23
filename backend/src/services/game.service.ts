import { GameRepository } from '../repositories/game.repository.js';
import type {
  FeaturedGameResponse,
  GameDetailResponse,
  GameListItem,
  GameListQuery,
} from '../types/game.type.js';
import { NotFoundError } from '../utils/error-classes.util.js';
<<<<<<< HEAD
<<<<<<< HEAD
=======
import { resolveImageUrl } from '../utils/storage.util.js';
>>>>>>> upstream/main
=======
import { StorageUtil } from '../utils/storage.util.js';
>>>>>>> upstream/main

export class GameService {
  private readonly gameRepository: GameRepository;

  public constructor(gameRepository: GameRepository = new GameRepository()) {
    this.gameRepository = gameRepository;
  }

  public async browseGames(query: GameListQuery, userId?: string): Promise<GameListItem[]> {
    const rows = await this.gameRepository.findAll(query, userId);

    return rows.map((row) => {
      const item: GameListItem = {
        gameId: row.game_id,
        title: row.title,
        shortDescription: row.short_description,
        category: row.category,
        tags: Array.isArray(row.tags) ? row.tags : [row.category],
        releaseDate: row.release_date,
        price: Number(row.price),
        discountPercent: Number(row.discount_percent) || 0,
        isFree: Number(row.price) === 0,
        averageRating: Number(row.average_rating),
        reviewCount: Number(row.review_count),
<<<<<<< HEAD
<<<<<<< HEAD
        thumbnailUrl: row.thumbnail_url || '/assets/images/defaults/default-game-cover.jpg',
=======
        thumbnailUrl: resolveImageUrl(
=======
        thumbnailUrl: StorageUtil.resolveImageUrl(
>>>>>>> upstream/main
          row.thumbnail_url || '/assets/images/defaults/default-game-cover.jpg',
        ),
>>>>>>> upstream/main
        publisher: {
          publisherId: row.publisher_id,
          name: row.publisher_name,
          country: row.publisher_country,
        },
      };

      if (userId) {
        item.isInLibrary = Boolean(row.is_in_library);
        item.isWishlisted = Boolean(row.is_wishlisted);
      }

      return item;
    });
  }

  public async getFeaturedGame(): Promise<FeaturedGameResponse> {
    const featured = await this.gameRepository.findFeatured();
    if (!featured) {
      throw new NotFoundError('No featured game available.');
    }

    return {
      gameId: featured.game_id,
      title: featured.title,
      category: featured.category,
      licenseType: featured.license_type,
      description: featured.description,
      price: Number(featured.price),
      discountPercent: Number(featured.discount_percent) || 0,
<<<<<<< HEAD
<<<<<<< HEAD
      thumbnailUrl: featured.thumbnail_url || '/assets/images/defaults/default-game-cover.jpg',
      promoImageUrl: featured.promo_image_url || '/assets/images/defaults/default-promo-banner.jpg',
=======
      thumbnailUrl: resolveImageUrl(
=======
      thumbnailUrl: StorageUtil.resolveImageUrl(
>>>>>>> upstream/main
        featured.thumbnail_url || '/assets/images/defaults/default-game-cover.jpg',
      ),
      promoImageUrl: StorageUtil.resolveImageUrl(
        featured.promo_image_url || '/assets/images/defaults/default-promo-banner.jpg',
      ),
>>>>>>> upstream/main
      publisher: {
        publisherId: featured.publisher_id,
        name: featured.publisher_name,
        country: featured.publisher_country,
      },
    };
  }

  private deriveCode(name: string): string {
    const words = name
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0);
    if (words.length >= 2) {
      return `${words[0]?.[0] ?? 'P'}${words[1]?.[0] ?? 'B'}`.toUpperCase();
    }
    return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'PB';
  }

  public async getGameDetails(gameId: string, userId?: string): Promise<GameDetailResponse> {
    const [row, imageRows] = await Promise.all([
      this.gameRepository.findById(gameId, userId),
      this.gameRepository.findImagesByGameId(gameId),
    ]);

    if (!row) {
      throw new NotFoundError('Game not found.');
    }

    const hasSystemRequirements =
      row.os !== null &&
      row.processor !== null &&
      row.ram !== null &&
      row.gpu !== null &&
      row.storage !== null;

    const rawImages = imageRows.map((img) => ({
      imageId: img.image_id,
<<<<<<< HEAD
<<<<<<< HEAD
      imagePath: img.image_path,
=======
      imagePath: resolveImageUrl(img.image_path),
>>>>>>> upstream/main
=======
      imagePath: StorageUtil.resolveImageUrl(img.image_path),
>>>>>>> upstream/main
      displayOrder: Number(img.display_order),
      isThumbnail: Boolean(img.is_thumbnail),
    }));
    const nonDefaultImages = rawImages.filter(
      (img) => !StorageUtil.isDefaultAssetPath(img.imagePath),
    );
    const images = nonDefaultImages.length > 0 ? nonDefaultImages : rawImages;

    return {
      gameId: row.game_id,
      title: row.title,
      category: row.category,
      tags: Array.isArray(row.tags) ? row.tags : [],
      releaseDate: row.release_date,
      licenseType: row.license_type,
      description: row.description,
      price: Number(row.price),
      discountPercent: Number(row.discount_percent) || 0,
      averageRating: Number(row.average_rating),
      reviewCount: Number(row.review_count),
      thumbnailUrl: StorageUtil.resolveImageUrl(
        row.thumbnail_url || '/assets/images/defaults/default-game-cover.jpg',
      ),
      images,
      isWishlisted: Boolean(row.is_wishlisted),
      isInLibrary: Boolean(row.is_in_library),
      publisher: {
        publisherId: row.publisher_id,
        code: row.publisher_code ?? this.deriveCode(row.publisher_name),
        name: row.publisher_name,
        country: row.publisher_country,
      },
      systemRequirements: hasSystemRequirements
        ? {
            os: row.os as string,
            processor: row.processor as string,
            ram: row.ram as string,
            gpu: row.gpu as string,
            storage: row.storage as string,
          }
        : null,
    };
  }
}
