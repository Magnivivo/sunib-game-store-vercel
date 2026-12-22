import type { GameImageItem } from './game.type.js';

export interface GameImagesResponse {
  gameId: string;
  thumbnailUrl: string;
  images: GameImageItem[];
}

export interface PublisherImagesResponse {
  publisherId: string;
  logoUrl: string;
  bannerUrl: string;
}

export interface PromoBannerImageItem {
  promoId: string;
  gameId: string | null;
  promoTitle: string;
  promoImageUrl: string;
  discountPercent: number;
  displayOrder: number;
}

export interface AllGameImageDbRow {
  image_id: string;
  game_id: string;
  image_path: string;
  display_order: number;
  is_thumbnail: boolean;
}

export interface PublisherImageDbRow {
  publisher_id: string;
  logo_url: string;
  banner_url: string;
}

export interface PromoBannerImageDbRow {
  promo_id: string;
  game_id: string | null;
  promo_title: string;
  promo_image_url: string;
  discount_percent: number;
  display_order: number;
}
