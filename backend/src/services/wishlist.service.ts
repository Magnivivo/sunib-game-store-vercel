import { WishlistRepository } from '../repositories/wishlist.repository.js';
import type {
  AddWishlistPayload,
  AddWishlistResponse,
  WishlistResponse,
} from '../types/wishlist.type.js';
import { ConflictError, NotFoundError } from '../utils/error-classes.util.js';
<<<<<<< HEAD
<<<<<<< HEAD
=======
import { resolveImageUrl } from '../utils/storage.util.js';
>>>>>>> upstream/main
=======
import { StorageUtil } from '../utils/storage.util.js';
>>>>>>> upstream/main

export class WishlistService {
  private readonly wishlistRepository: WishlistRepository;

  public constructor(wishlistRepository: WishlistRepository = new WishlistRepository()) {
    this.wishlistRepository = wishlistRepository;
  }

  public async getUserWishlist(userId: string): Promise<WishlistResponse> {
    const rows = await this.wishlistRepository.findByUserId(userId);
    const items = rows.map((row) => ({
      gameId: row.game_id,
      title: row.title,
      category: row.category,
      publisherName: row.publisher_name,
      publisherCountry: row.publisher_country,
      price: Number(row.price),
      discountPercent: Number(row.discount_percent) || 0,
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
      addedAt: row.added_at,
    }));

    const subtotal = items.reduce((sum, item) => sum + item.price, 0);

    return {
      totalItems: items.length,
      subtotal,
      items,
    };
  }

  public async addToWishlist(
    userId: string,
    payload: AddWishlistPayload,
  ): Promise<AddWishlistResponse> {
    const exists = await this.wishlistRepository.gameExists(payload.gameId);
    if (!exists) {
      throw new NotFoundError('Game not found.');
    }

    const alreadySavedOrOwned = await this.wishlistRepository.isInWishlistOrLibrary(
      userId,
      payload.gameId,
    );
    if (alreadySavedOrOwned) {
      throw new ConflictError('Game is already in your wishlist or library.');
    }

    const inserted = await this.wishlistRepository.add(userId, payload.gameId);
    return {
      gameId: inserted.game_id,
      addedAt: inserted.added_at,
    };
  }

  public async removeFromWishlist(userId: string, gameId: string): Promise<void> {
    const removed = await this.wishlistRepository.remove(userId, gameId);
    if (!removed) {
      throw new NotFoundError('Game not found in wishlist.');
    }
  }
}
