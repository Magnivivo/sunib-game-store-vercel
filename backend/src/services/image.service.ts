import { ImageRepository } from '../repositories/image.repository.js';
import type {
  GameImagesResponse,
  PromoBannerImageItem,
  PublisherImagesResponse,
} from '../types/image.type.js';
import { NotFoundError } from '../utils/error-classes.util.js';
<<<<<<< HEAD
=======
import { resolveImageUrl } from '../utils/storage.util.js';
>>>>>>> upstream/main

export class ImageService {
  private static readonly DEFAULT_GAME_COVER = '/assets/images/defaults/default-game-cover.jpg';

  private readonly imageRepository: ImageRepository;

  public constructor(imageRepository: ImageRepository = new ImageRepository()) {
    this.imageRepository = imageRepository;
  }

  public async getAllGameImages(): Promise<GameImagesResponse[]> {
    const rows = await this.imageRepository.findAllGameImages();
    const grouped = new Map<string, GameImagesResponse>();

    for (const row of rows) {
      let bucket = grouped.get(row.game_id);
      if (!bucket) {
        bucket = {
          gameId: row.game_id,
<<<<<<< HEAD
          thumbnailUrl: row.image_path || ImageService.DEFAULT_GAME_COVER,
=======
          thumbnailUrl: resolveImageUrl(row.image_path || ImageService.DEFAULT_GAME_COVER),
>>>>>>> upstream/main
          images: [],
        };
        grouped.set(row.game_id, bucket);
      }

      bucket.images.push({
        imageId: row.image_id,
<<<<<<< HEAD
        imagePath: row.image_path,
=======
        imagePath: resolveImageUrl(row.image_path),
>>>>>>> upstream/main
        displayOrder: Number(row.display_order),
        isThumbnail: Boolean(row.is_thumbnail),
      });
    }

    return Array.from(grouped.values());
  }

  public async getGameImages(gameId: string): Promise<GameImagesResponse> {
    const exists = await this.imageRepository.gameExists(gameId);
    if (!exists) {
      throw new NotFoundError('Game not found.');
    }

    const rows = await this.imageRepository.findGameImagesByGameId(gameId);
    const images = rows.map((row) => ({
      imageId: row.image_id,
<<<<<<< HEAD
      imagePath: row.image_path,
=======
      imagePath: resolveImageUrl(row.image_path),
>>>>>>> upstream/main
      displayOrder: Number(row.display_order),
      isThumbnail: Boolean(row.is_thumbnail),
    }));

    return {
      gameId,
      thumbnailUrl: images[0]?.imagePath ?? ImageService.DEFAULT_GAME_COVER,
      images,
    };
  }

  public async getPublisherImages(publisherId: string): Promise<PublisherImagesResponse> {
    const row = await this.imageRepository.findPublisherImages(publisherId);
    if (!row) {
      throw new NotFoundError('Publisher not found.');
    }

    return {
      publisherId: row.publisher_id,
<<<<<<< HEAD
      logoUrl: row.logo_url,
      bannerUrl: row.banner_url,
=======
      logoUrl: resolveImageUrl(row.logo_url),
      bannerUrl: resolveImageUrl(row.banner_url),
>>>>>>> upstream/main
    };
  }

  public async getActivePromoBannerImages(): Promise<PromoBannerImageItem[]> {
    const rows = await this.imageRepository.findActivePromoBannerImages();
    return rows.map((row) => ({
      promoId: row.promo_id,
      gameId: row.game_id,
      promoTitle: row.promo_title,
<<<<<<< HEAD
      promoImageUrl: row.promo_image_url,
=======
      promoImageUrl: resolveImageUrl(row.promo_image_url),
>>>>>>> upstream/main
      discountPercent: Number(row.discount_percent) || 0,
      displayOrder: Number(row.display_order),
    }));
  }
}
