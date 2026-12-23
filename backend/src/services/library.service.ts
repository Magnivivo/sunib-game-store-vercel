import { LibraryRepository } from '../repositories/library.repository.js';
import type {
  LibraryGameDetailResponse,
  LibraryListResponse,
} from '../types/library.type.js';
import { NotFoundError } from '../utils/error-classes.util.js';
<<<<<<< HEAD
<<<<<<< HEAD
=======
import { resolveImageUrl } from '../utils/storage.util.js';
>>>>>>> upstream/main
=======
import { StorageUtil } from '../utils/storage.util.js';
>>>>>>> upstream/main

export class LibraryService {
  private readonly libraryRepository: LibraryRepository;

  public constructor(libraryRepository: LibraryRepository = new LibraryRepository()) {
    this.libraryRepository = libraryRepository;
  }

  private deriveGameCode(title: string): string {
    const words = title
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0);
    if (words.length >= 2) {
      return `${words[0]?.[0] ?? 'G'}${words[1]?.[0] ?? 'M'}`.toUpperCase();
    }
    return title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'GM';
  }

  public async getOwnedGames(userId: string, search?: string): Promise<LibraryListResponse> {
    const rows = await this.libraryRepository.findOwnedGames(userId, search);
    const games = rows.map((row) => ({
      gameId: row.game_id,
      code: row.code ?? this.deriveGameCode(row.title),
      title: row.title,
      publisherName: row.publisher_name,
      publisherCountry: row.publisher_country,
      category: row.category,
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
      status: row.status,
      purchasedAt: row.purchased_at,
    }));

    return {
      totalOwned: games.length,
      games,
    };
  }

  public async getOwnedGameDetail(
    userId: string,
    gameId: string,
  ): Promise<LibraryGameDetailResponse> {
    const row = await this.libraryRepository.findOwnedGameDetail(userId, gameId);
    if (!row) {
      throw new NotFoundError('Game not found in your library.');
    }

    const hasReview =
      row.review_id !== null && row.review_rating !== null && row.review_comment !== null;
    const hasSystemRequirements =
      row.os !== null &&
      row.processor !== null &&
      row.ram !== null &&
      row.gpu !== null &&
      row.storage !== null;

    return {
      gameId: row.game_id,
      title: row.title,
      publisherName: row.publisher_name,
      category: row.category,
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
      purchasedAt: row.purchased_at,
      description: row.description,
      userReview: hasReview
        ? {
            reviewId: row.review_id as string,
            rating: Number(row.review_rating),
            comment: row.review_comment as string,
          }
        : null,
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
