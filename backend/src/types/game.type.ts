export type GamePriceFilter = 'all' | 'free' | 'paid';
export type GameSortOrder = 'highest_rated' | 'newest' | 'price_asc' | 'price_desc';

export interface GameListQuery {
  search?: string | undefined;
  category?: string | undefined;
  price?: GamePriceFilter | undefined;
  sort?: GameSortOrder | undefined;
}

export interface GamePublisherSummary {
  publisherId: string;
  name: string;
  country: string;
}

export interface GamePublisherDetailSummary extends GamePublisherSummary {
  code: string;
}

export interface SystemRequirements {
  os: string;
  processor: string;
  ram: string;
  gpu: string;
  storage: string;
}

export interface GameListItem {
  gameId: string;
  title: string;
  shortDescription: string;
  category: string;
  price: number;
  isFree: boolean;
  averageRating: number;
  reviewCount: number;
  publisher: GamePublisherSummary;
  isInLibrary?: boolean;
  isWishlisted?: boolean;
}

export interface FeaturedGameResponse {
  gameId: string;
  title: string;
  category: string;
  licenseType: string;
  description: string;
  price: number;
  publisher: GamePublisherSummary;
}

export interface GameDetailResponse {
  gameId: string;
  title: string;
  category: string;
  tags: string[];
  licenseType: string;
  description: string;
  price: number;
  averageRating: number;
  reviewCount: number;
  isWishlisted: boolean;
  isInLibrary: boolean;
  publisher: GamePublisherDetailSummary;
  systemRequirements: SystemRequirements | null;
}

export interface GameListDbRow {
  game_id: string;
  title: string;
  short_description: string;
  category: string;
  price: number;
  average_rating: number;
  review_count: number;
  publisher_id: string;
  publisher_name: string;
  publisher_country: string;
  is_in_library: boolean;
  is_wishlisted: boolean;
}

export interface FeaturedGameDbRow {
  game_id: string;
  title: string;
  category: string;
  license_type: string;
  description: string;
  price: number;
  publisher_id: string;
  publisher_name: string;
  publisher_country: string;
}

export interface GameDetailDbRow {
  game_id: string;
  title: string;
  category: string;
  tags: string[];
  license_type: string;
  description: string;
  price: number;
  average_rating: number;
  review_count: number;
  is_wishlisted: boolean;
  is_in_library: boolean;
  publisher_id: string;
  publisher_code?: string;
  publisher_name: string;
  publisher_country: string;
  os: string | null;
  processor: string | null;
  ram: string | null;
  gpu: string | null;
  storage: string | null;
}
