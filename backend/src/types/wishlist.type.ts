export interface WishlistItem {
  gameId: string;
  title: string;
  category: string;
  publisherName: string;
  publisherCountry: string;
  price: number;
  discountPercent: number;
  thumbnailUrl: string;
  addedAt: string;
}

export interface WishlistResponse {
  totalItems: number;
  subtotal: number;
  items: WishlistItem[];
}

export interface AddWishlistPayload {
  gameId: string;
}

export interface AddWishlistResponse {
  gameId: string;
  addedAt: string;
}

export interface WishlistDbRow {
  game_id: string;
  title: string;
  category: string;
  publisher_name: string;
  publisher_country: string;
  price: number;
  discount_percent: number;
  thumbnail_url: string;
  added_at: string;
}
