import type { SystemRequirements } from './game.type.js';

export interface LibraryGameItem {
  gameId: string;
  code: string;
  title: string;
  publisherName: string;
  publisherCountry: string;
  category: string;
  thumbnailUrl: string;
  status: string;
  purchasedAt: string;
}

export interface LibraryListResponse {
  totalOwned: number;
  games: LibraryGameItem[];
}

export interface LibraryUserReview {
  reviewId: string;
  rating: number;
  comment: string;
}

export interface LibraryGameDetailResponse {
  gameId: string;
  title: string;
  publisherName: string;
  category: string;
  thumbnailUrl: string;
  purchasedAt: string;
  description: string;
  userReview: LibraryUserReview | null;
  systemRequirements: SystemRequirements | null;
}

export interface LibraryListDbRow {
  game_id: string;
  code?: string;
  title: string;
  publisher_name: string;
  publisher_country: string;
  category: string;
  thumbnail_url: string;
  status: string;
  purchased_at: string;
}

export interface LibraryDetailDbRow {
  game_id: string;
  title: string;
  publisher_name: string;
  category: string;
  thumbnail_url: string;
  purchased_at: string;
  description: string;
  review_id: string | null;
  review_rating: number | null;
  review_comment: string | null;
  os: string | null;
  processor: string | null;
  ram: string | null;
  gpu: string | null;
  storage: string | null;
}
