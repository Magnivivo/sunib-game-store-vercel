import { GameRepository } from '../repositories/game.repository.js';
import type {
  FeaturedGameResponse,
  GameDetailResponse,
  GameListItem,
  GameListQuery,
} from '../types/game.type.js';
import { NotFoundError } from '../utils/error-classes.util.js';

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
        price: Number(row.price),
        isFree: Number(row.price) === 0,
        averageRating: Number(row.average_rating),
        reviewCount: Number(row.review_count),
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
    const row = await this.gameRepository.findById(gameId, userId);
    if (!row) {
      throw new NotFoundError('Game not found.');
    }

    const hasSystemRequirements =
      row.os !== null &&
      row.processor !== null &&
      row.ram !== null &&
      row.gpu !== null &&
      row.storage !== null;

    return {
      gameId: row.game_id,
      title: row.title,
      category: row.category,
      tags: Array.isArray(row.tags) ? row.tags : [],
      licenseType: row.license_type,
      description: row.description,
      price: Number(row.price),
      averageRating: Number(row.average_rating),
      reviewCount: Number(row.review_count),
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
