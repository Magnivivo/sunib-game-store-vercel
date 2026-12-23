import { PublisherRepository } from '../repositories/publisher.repository.js';
import type {
  PublisherDetailResponse,
  PublisherGameItem,
  PublisherListItem,
} from '../types/publisher.type.js';
import { InternalServerError, NotFoundError } from '../utils/error-classes.util.js';
<<<<<<< HEAD
<<<<<<< HEAD
=======
import { resolveImageUrl } from '../utils/storage.util.js';
>>>>>>> upstream/main
=======
import { StorageUtil } from '../utils/storage.util.js';
>>>>>>> upstream/main

export class PublisherService {
  private readonly publisherRepository: PublisherRepository;

  public constructor(publisherRepository: PublisherRepository = new PublisherRepository()) {
    this.publisherRepository = publisherRepository;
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

  public async listPublishers(): Promise<PublisherListItem[]> {
    try {
      const rows = await this.publisherRepository.findAll();
      return rows.map((row) => ({
        publisherId: row.publisher_id,
        code: row.code ?? this.deriveCode(row.name),
        name: row.name,
        country: row.country,
<<<<<<< HEAD
<<<<<<< HEAD
        logoUrl: row.logo_url || '/assets/images/defaults/default-publisher-logo.png',
        bannerUrl: row.banner_url || '/assets/images/defaults/default-publisher-banner.jpg',
=======
        logoUrl: resolveImageUrl(row.logo_url || '/assets/images/defaults/default-publisher-logo.png'),
        bannerUrl: resolveImageUrl(
=======
        logoUrl: StorageUtil.resolveImageUrl(
          row.logo_url || '/assets/images/defaults/default-publisher-logo.png',
        ),
        bannerUrl: StorageUtil.resolveImageUrl(
>>>>>>> upstream/main
          row.banner_url || '/assets/images/defaults/default-publisher-banner.jpg',
        ),
>>>>>>> upstream/main
        publishedTitlesCount: Number(row.published_titles_count),
      }));
    } catch {
      throw new InternalServerError('Failed to fetch publishers.');
    }
  }

  public async getPublisherProfile(
    publisherId: string,
    userId?: string,
  ): Promise<PublisherDetailResponse> {
    const publisher = await this.publisherRepository.findById(publisherId);
    if (!publisher) {
      throw new NotFoundError('Publisher not found.');
    }

    const gameRows = await this.publisherRepository.findGamesByPublisherId(publisherId, userId);
    const games: PublisherGameItem[] = gameRows.map((row) => {
      const item: PublisherGameItem = {
        gameId: row.game_id,
        title: row.title,
        shortDescription: row.short_description,
        category: row.category,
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
      };
      if (userId) {
        item.isInLibrary = Boolean(row.is_in_library);
      }
      return item;
    });

    return {
      publisherId: publisher.publisher_id,
      code: publisher.code ?? this.deriveCode(publisher.name),
      name: publisher.name,
      country: publisher.country,
      website: publisher.website,
      contactEmail: publisher.contact_email,
<<<<<<< HEAD
<<<<<<< HEAD
      logoUrl: publisher.logo_url || '/assets/images/defaults/default-publisher-logo.png',
      bannerUrl: publisher.banner_url || '/assets/images/defaults/default-publisher-banner.jpg',
=======
      logoUrl: resolveImageUrl(
=======
      logoUrl: StorageUtil.resolveImageUrl(
>>>>>>> upstream/main
        publisher.logo_url || '/assets/images/defaults/default-publisher-logo.png',
      ),
      bannerUrl: StorageUtil.resolveImageUrl(
        publisher.banner_url || '/assets/images/defaults/default-publisher-banner.jpg',
      ),
>>>>>>> upstream/main
      isSdg8Partner: Boolean(publisher.is_sdg8_partner),
      publishedTitlesCount: games.length,
      games,
    };
  }
}
