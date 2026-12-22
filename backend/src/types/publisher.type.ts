export interface PublisherListItem {
  publisherId: string;
  code: string;
  name: string;
  country: string;
  logoUrl: string;
  bannerUrl: string;
  publishedTitlesCount: number;
}

export interface PublisherGameItem {
  gameId: string;
  title: string;
  shortDescription: string;
  category: string;
  price: number;
  discountPercent: number;
  isFree: boolean;
  averageRating: number;
  reviewCount: number;
  thumbnailUrl: string;
  isInLibrary?: boolean;
}

export interface PublisherDetailResponse {
  publisherId: string;
  code: string;
  name: string;
  country: string;
  website: string;
  contactEmail: string;
  logoUrl: string;
  bannerUrl: string;
  isSdg8Partner: boolean;
  publishedTitlesCount: number;
  games: PublisherGameItem[];
}

export interface PublisherListDbRow {
  publisher_id: string;
  code?: string;
  name: string;
  country: string;
  logo_url: string;
  banner_url: string;
  published_titles_count: number;
}

export interface PublisherProfileDbRow {
  publisher_id: string;
  code?: string;
  name: string;
  country: string;
  website: string;
  contact_email: string;
  logo_url: string;
  banner_url: string;
  is_sdg8_partner: boolean;
}

export interface PublisherGameDbRow {
  game_id: string;
  title: string;
  short_description: string;
  category: string;
  price: number;
  discount_percent: number;
  average_rating: number;
  review_count: number;
  thumbnail_url: string;
  is_in_library: boolean;
}
