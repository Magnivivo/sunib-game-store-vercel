export interface WishlistItem {
  gameId: string;
  title: string;
  category: string;
  publisherName: string;
  publisherCountry: string;
  price: number;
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
  added_at: string;
}
