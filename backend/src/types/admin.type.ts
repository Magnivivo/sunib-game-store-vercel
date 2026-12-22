import type { SystemRequirements } from './game.type.js';

export interface CreateGamePayload {
  title: string;
  publisherId: string;
  category: string;
  tags: string[];
  description: string;
  shortDescription?: string | undefined;
  code?: string | undefined;
  licenseType?: string | undefined;
  isFeatured?: boolean | undefined;
  price: number;
  systemRequirements: SystemRequirements;
}

export interface CreateGameResponse {
  gameId: string;
  title: string;
}

export interface UpdateGamePayload {
  title?: string | undefined;
  publisherId?: string | undefined;
  category?: string | undefined;
  tags?: string[] | undefined;
  description?: string | undefined;
  shortDescription?: string | undefined;
  code?: string | undefined;
  licenseType?: string | undefined;
  isFeatured?: boolean | undefined;
  price?: number | undefined;
  systemRequirements?: Partial<SystemRequirements> | undefined;
}

export interface CreatePublisherPayload {
  code: string;
  name: string;
  country: string;
  website: string;
  contactEmail: string;
  isSdg8Partner: boolean;
}

export interface CreatePublisherResponse {
  publisherId: string;
  name: string;
}
