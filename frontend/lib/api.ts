import type {
  CheckoutSummary,
  Game,
  GameImageItem,
  LibraryItem,
  OrderDetail,
  OrderItem,
  PaymentDetails,
  PaymentMethod,
  Publisher,
  Review,
  SystemRequirements,
  UserProfile,
  UserRole,
  WishlistItem,
} from "./types";

/**
 * Backend API client & JSON response parser with JWT Bearer authentication.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000/api";

const AUTH_TOKEN_STORAGE_KEY = "sunib_auth_token";

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function notifyUnauthorized(): void {
  for (const listener of unauthorizedListeners) {
    try {
      listener();
    } catch {
      // Ignore listener errors.
    }
  }
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ApiErrorPayload {
  success?: boolean;
  message?: string;
  errors?: string[];
  retryAfterSeconds?: number;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly errors?: string[];
  public readonly retryAfterSeconds?: number;

  public constructor(
    message: string,
    status: number,
    options?: { errors?: string[]; retryAfterSeconds?: number }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = options?.errors;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors.
  }
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function clearBrowserAuthCookies(): void {
  if (typeof document === "undefined") return;
  const cookieNames = document.cookie
    .split(";")
    .map((entry) => entry.split("=")[0]?.trim())
    .filter(Boolean);
  for (const name of cookieNames) {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit & { token?: string | null }
): Promise<ApiEnvelope<T>> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const token = init?.token !== undefined ? init.token : getAuthToken();

  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...init,
    // Strictly rely on Bearer JWT — never transmit ambient cookies for auth.
    credentials: "omit",
    cache: "no-store",
    headers,
  });

  let parsedBody: unknown = null;
  try {
    parsedBody = await response.json();
  } catch {
    parsedBody = null;
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearAuthToken();
      notifyUnauthorized();
    }
    const errPayload = (parsedBody ?? {}) as ApiErrorPayload;
    const detailMessage =
      Array.isArray(errPayload.errors) && errPayload.errors.length > 0
        ? errPayload.errors[0]
        : errPayload.message || `Request failed with status ${response.status}`;
    throw new ApiError(detailMessage, response.status, {
      errors: errPayload.errors,
      retryAfterSeconds: errPayload.retryAfterSeconds,
    });
  }

  if (
    typeof parsedBody !== "object" ||
    parsedBody === null ||
    (parsedBody as { success?: unknown }).success !== true
  ) {
    throw new ApiError("Unexpected response format from server.", response.status);
  }

  return parsedBody as ApiEnvelope<T>;
}

// ---------------------------------------------------------------------------
// Backend JSON DTO types & parsers
// ---------------------------------------------------------------------------

export interface BackendRegisterResponse {
  accessToken: string;
  userId: string;
  username: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  cooldownSeconds: number;
  expiresInSeconds: number;
}

export interface BackendLoginResponse {
  accessToken: string;
  requiresVerification?: boolean;
  cooldownSeconds?: number;
  expiresInSeconds?: number;
  user: {
    userId: string;
    username: string;
    email: string;
    isVerified: boolean;
    role: UserRole;
  };
}

export interface BackendGameImagesResponse {
  gameId: string;
  thumbnailUrl: string;
  images: GameImageItem[];
}

export interface BackendPublisherImagesResponse {
  publisherId: string;
  logoUrl: string;
  bannerUrl: string;
}

export interface BackendPromoBannerImageItem {
  promoId: string;
  gameId: string | null;
  promoTitle: string;
  promoImageUrl: string;
  discountPercent: number;
  displayOrder: number;
}

export interface BackendGameListItem {
  gameId: string;
  title: string;
  shortDescription: string;
  category: string;
  tags?: string[];
  releaseDate?: string;
  price: number;
  discountPercent?: number;
  isFree: boolean;
  averageRating: number;
  reviewCount: number;
  thumbnailUrl?: string;
  publisher: {
    publisherId: string;
    name: string;
    country: string;
  };
  isInLibrary?: boolean;
  isWishlisted?: boolean;
}

export interface BackendFeaturedGame {
  gameId: string;
  title: string;
  category: string;
  licenseType: string;
  description: string;
  price: number;
  discountPercent?: number;
  thumbnailUrl?: string;
  promoImageUrl?: string;
  publisher: {
    publisherId: string;
    name: string;
    country: string;
  };
}

export interface BackendGameDetail {
  gameId: string;
  title: string;
  category: string;
  tags: string[];
  releaseDate?: string;
  licenseType: string;
  description: string;
  price: number;
  discountPercent?: number;
  averageRating: number;
  reviewCount: number;
  thumbnailUrl?: string;
  images?: GameImageItem[];
  isWishlisted: boolean;
  isInLibrary: boolean;
  publisher: {
    publisherId: string;
    code: string;
    name: string;
    country: string;
  };
  systemRequirements: SystemRequirements | null;
}

export interface BackendPublisherListItem {
  publisherId: string;
  code: string;
  name: string;
  country: string;
  logoUrl?: string;
  bannerUrl?: string;
  publishedTitlesCount: number;
}

export interface BackendPublisherDetail {
  publisherId: string;
  code: string;
  name: string;
  country: string;
  website: string;
  contactEmail: string;
  logoUrl?: string;
  bannerUrl?: string;
  isSdg8Partner: boolean;
  publishedTitlesCount: number;
  games: Array<{
    gameId: string;
    title: string;
    shortDescription: string;
    category: string;
    price: number;
    discountPercent?: number;
    isFree: boolean;
    averageRating: number;
    reviewCount: number;
    thumbnailUrl?: string;
    isInLibrary?: boolean;
  }>;
}

export interface BackendReviewsResponse {
  averageRating: number;
  totalReviews: number;
  reviews: Array<{
    reviewId: string;
    username: string;
    rating: number;
    comment: string;
    createdAt: string;
  }>;
}

export interface BackendUserProfile {
  userId: string;
  username: string;
  firstName: string;
  lastName: string;
  surname: string;
  email: string;
  phone: string;
  country: string;
  gender: "M" | "F";
  dateOfBirth: string;
  computedAge: number;
  avatarUrl?: string;
  isVerified: boolean;
  memberSince: string;
}

export interface BackendWishlistResponse {
  totalItems: number;
  subtotal: number;
  items: Array<{
    gameId: string;
    title: string;
    category: string;
    publisherName: string;
    publisherCountry: string;
    price: number;
    addedAt: string;
  }>;
}

export interface BackendLibraryResponse {
  totalOwned: number;
  games: Array<{
    gameId: string;
    code: string;
    title: string;
    publisherName: string;
    publisherCountry: string;
    category: string;
    status: string;
    purchasedAt: string;
  }>;
}

export interface BackendCheckoutResponse {
  orderId: string;
  gameId: string;
  gameTitle: string;
  licensePrice: number;
  discountPercent: number;
  taxAmount: number;
  amountPaid: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  purchasedAt: string;
}

const DEFAULT_SYSTEM_REQUIREMENTS: SystemRequirements = {
  os: "Windows 10 / 11 (64-bit)",
  processor: "Intel Core i5 / AMD Ryzen 5",
  ram: "8 GB RAM",
  gpu: "NVIDIA GTX 1060 / AMD RX 580",
  storage: "20 GB available space",
};

function hashIndex(input: string, modulo: number): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash % modulo;
}

export function deriveArtworkTheme(gameId: string): "teal" | "crimson" | "indigo" {
  const themes = ["teal", "crimson", "indigo"] as const;
  return themes[hashIndex(gameId, themes.length)];
}

export function deriveAccentColor(publisherId: string): "indigo" | "emerald" {
  return hashIndex(publisherId, 2) === 0 ? "indigo" : "emerald";
}

function derivePublisherCode(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "ST";
}

export function parseBackendGameList(
  items: BackendGameListItem[],
  featuredGame?: BackendFeaturedGame | null,
  existingGames: Game[] = []
): Game[] {
  const existingMap = new Map(existingGames.map((g) => [g.gameId, g]));
  return items.map((item) => {
    const prev = existingMap.get(item.gameId);
    const isFeatured = featuredGame?.gameId === item.gameId;
    return {
      gameId: item.gameId,
      title: item.title,
      shortDescription: item.shortDescription || prev?.shortDescription || item.category,
      description:
        (isFeatured && featuredGame?.description) ||
        prev?.description ||
        item.shortDescription ||
        item.title,
      category: item.category,
      tags: item.tags?.length ? item.tags : prev?.tags ?? [item.category],
      licenseType:
        (isFeatured && featuredGame?.licenseType) ||
        prev?.licenseType ||
        "PC DIGITAL LICENSE",
      publisherId: item.publisher.publisherId,
      price: Number(item.price) || 0,
      discountPercent: Number(item.discountPercent ?? (isFeatured ? featuredGame?.discountPercent : undefined) ?? prev?.discountPercent ?? 0),
      releaseDate: item.releaseDate ?? prev?.releaseDate,
      averageRating: Number(item.averageRating) || 0,
      reviewCount: Number(item.reviewCount) || 0,
      thumbnailUrl: item.thumbnailUrl || prev?.thumbnailUrl,
      promoImageUrl: isFeatured ? featuredGame?.promoImageUrl || prev?.promoImageUrl : prev?.promoImageUrl,
      images: prev?.images,
      artworkTheme: prev?.artworkTheme ?? deriveArtworkTheme(item.gameId),
      systemRequirements: prev?.systemRequirements ?? DEFAULT_SYSTEM_REQUIREMENTS,
      featured: isFeatured,
    };
  });
}

export function parseBackendGameDetail(
  detail: BackendGameDetail,
  prev?: Game
): Game {
  return {
    gameId: detail.gameId,
    title: detail.title,
    shortDescription:
      prev?.shortDescription ||
      detail.description.slice(0, 120) ||
      detail.category,
    description: detail.description,
    category: detail.category,
    tags: detail.tags?.length ? detail.tags : [detail.category],
    licenseType: detail.licenseType || "PC DIGITAL LICENSE",
    publisherId: detail.publisher.publisherId,
    price: Number(detail.price) || 0,
    discountPercent: Number(detail.discountPercent ?? prev?.discountPercent ?? 0),
    releaseDate: detail.releaseDate ?? prev?.releaseDate,
    averageRating: Number(detail.averageRating) || 0,
    reviewCount: Number(detail.reviewCount) || 0,
    thumbnailUrl: detail.thumbnailUrl || prev?.thumbnailUrl,
    promoImageUrl: prev?.promoImageUrl,
    images: Array.isArray(detail.images) ? detail.images : prev?.images,
    artworkTheme: prev?.artworkTheme ?? deriveArtworkTheme(detail.gameId),
    systemRequirements:
      detail.systemRequirements ??
      prev?.systemRequirements ??
      DEFAULT_SYSTEM_REQUIREMENTS,
    featured: prev?.featured,
  };
}

export function parseBackendPublisherList(
  items: BackendPublisherListItem[],
  existingPublishers: Publisher[] = []
): Publisher[] {
  const existingMap = new Map(existingPublishers.map((p) => [p.publisherId, p]));
  return items.map((item) => {
    const prev = existingMap.get(item.publisherId);
    return {
      publisherId: item.publisherId,
      code: item.code || prev?.code || derivePublisherCode(item.name),
      name: item.name,
      country: item.country,
      website: prev?.website ?? "",
      contactEmail: prev?.contactEmail ?? "",
      logoUrl: item.logoUrl || prev?.logoUrl,
      bannerUrl: item.bannerUrl || prev?.bannerUrl,
      isSdg8Partner: prev?.isSdg8Partner ?? true,
      publishedTitlesCount: Number(item.publishedTitlesCount) || 0,
      accentColor: prev?.accentColor ?? deriveAccentColor(item.publisherId),
    };
  });
}

export function parseBackendPublisherDetail(
  detail: BackendPublisherDetail,
  prev?: Publisher
): Publisher {
  return {
    publisherId: detail.publisherId,
    code: detail.code || prev?.code || derivePublisherCode(detail.name),
    name: detail.name,
    country: detail.country,
    website: detail.website,
    contactEmail: detail.contactEmail,
    logoUrl: detail.logoUrl || prev?.logoUrl,
    bannerUrl: detail.bannerUrl || prev?.bannerUrl,
    isSdg8Partner: Boolean(detail.isSdg8Partner),
    publishedTitlesCount: Number(detail.publishedTitlesCount) || detail.games.length,
    accentColor: prev?.accentColor ?? deriveAccentColor(detail.publisherId),
  };
}

export function parseBackendReviews(
  gameId: string,
  res: BackendReviewsResponse
): Review[] {
  return (res.reviews ?? []).map((r) => ({
    reviewId: r.reviewId,
    gameId,
    username: r.username,
    rating: Number(r.rating) || 0,
    comment: r.comment,
    createdAt: r.createdAt,
  }));
}

export function parseBackendUserProfile(
  profile: BackendUserProfile,
  role: UserRole = "USER"
): UserProfile {
  return {
    userId: profile.userId,
    username: profile.username,
    firstName: profile.firstName,
    lastName: profile.lastName,
    surname: profile.surname,
    email: profile.email,
    phone: profile.phone,
    country: profile.country,
    gender: profile.gender,
    dateOfBirth: profile.dateOfBirth,
    computedAge:
      typeof profile.computedAge === "number" ? profile.computedAge : undefined,
    avatarUrl: profile.avatarUrl,
    memberSince: profile.memberSince,
    isVerified: Boolean(profile.isVerified),
    role,
  };
}

export function parseBackendWishlist(
  res: BackendWishlistResponse
): WishlistItem[] {
  return (res.items ?? []).map((item) => ({
    gameId: item.gameId,
    addedAt: item.addedAt,
  }));
}

export function parseBackendLibrary(
  res: BackendLibraryResponse
): LibraryItem[] {
  return (res.games ?? []).map((item) => ({
    gameId: item.gameId,
    purchasedAt: item.purchasedAt,
    status: item.status === "Installed" ? "Installed" : "Ready",
  }));
}

export function parseBackendOrders(items: OrderItem[]): OrderItem[] {
  return (items ?? [])
    .map((item) => ({
      orderId: item.orderId,
      gameId: item.gameId,
      gameTitle: item.gameTitle,
      publisherName: item.publisherName,
      thumbnailUrl: item.thumbnailUrl,
      amountPaid: Number(item.amountPaid) || 0,
      paymentMethod: item.paymentMethod,
      status: item.status,
      purchasedAt: item.purchasedAt,
    }))
    .sort(
      (a, b) =>
        a.purchasedAt.localeCompare(b.purchasedAt) ||
        a.orderId.localeCompare(b.orderId)
    );
}

export const backendApi = {
  // Auth
  login: (identifier: string, password: string) =>
    apiRequest<BackendLoginResponse>("/auth/login", {
      method: "POST",
      token: null,
      body: JSON.stringify({ identifier, password }),
    }),
  register: (payload: {
    username: string;
    firstName: string;
    lastName: string;
    surname: string;
    email: string;
    phone: string;
    country: string;
    gender: "M" | "F";
    dateOfBirth: string;
    password: string;
    confirmPassword: string;
  }) =>
    apiRequest<BackendRegisterResponse>("/auth/register", {
      method: "POST",
      token: null,
      body: JSON.stringify(payload),
    }),
  logout: () =>
    apiRequest<{ loggedOut: boolean }>("/auth/logout", {
      method: "POST",
    }),
  verifyEmail: (email: string, code: string) =>
    apiRequest<{ isVerified: boolean }>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    }),
  resendVerification: (email: string) =>
    apiRequest<{
      rateLimitSeconds: number;
      cooldownSeconds: number;
      expiresInSeconds: number;
    }>("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  // Catalog
  getGames: () => apiRequest<BackendGameListItem[]>("/games"),
  getFeaturedGame: () => apiRequest<BackendFeaturedGame>("/games/featured"),
  getGameDetail: (gameId: string) =>
    apiRequest<BackendGameDetail>(`/games/${encodeURIComponent(gameId)}`),
  getPublishers: () => apiRequest<BackendPublisherListItem[]>("/publishers"),
  getPublisherDetail: (publisherId: string) =>
    apiRequest<BackendPublisherDetail>(
      `/publishers/${encodeURIComponent(publisherId)}`
    ),

  // Images (Neon DB assets)
  getAllGameImages: () =>
    apiRequest<BackendGameImagesResponse[]>("/images/games"),
  getGameImages: (gameId: string) =>
    apiRequest<BackendGameImagesResponse>(
      `/images/games/${encodeURIComponent(gameId)}`
    ),
  getPublisherImages: (publisherId: string) =>
    apiRequest<BackendPublisherImagesResponse>(
      `/images/publishers/${encodeURIComponent(publisherId)}`
    ),
  getPromoImages: () =>
    apiRequest<BackendPromoBannerImageItem[]>("/images/promos"),

  // Reviews
  getGameReviews: (gameId: string) =>
    apiRequest<BackendReviewsResponse>(
      `/games/${encodeURIComponent(gameId)}/reviews`
    ),
  createReview: (gameId: string, rating: number, comment: string) =>
    apiRequest<Review>(`/games/${encodeURIComponent(gameId)}/reviews`, {
      method: "POST",
      body: JSON.stringify({ rating, comment }),
    }),
  updateReview: (
    gameId: string,
    reviewId: string,
    rating: number,
    comment: string
  ) =>
    apiRequest<{ reviewId: string; rating: number; comment: string }>(
      `/games/${encodeURIComponent(gameId)}/reviews/${encodeURIComponent(reviewId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ rating, comment }),
      }
    ),
  deleteReview: (gameId: string, reviewId: string) =>
    apiRequest<void>(
      `/games/${encodeURIComponent(gameId)}/reviews/${encodeURIComponent(reviewId)}`,
      {
        method: "DELETE",
      }
    ),

  // User Profile
  getProfile: () => apiRequest<BackendUserProfile>("/users/me"),
  updateProfile: (payload: {
    username: string;
    firstName: string;
    lastName: string;
    surname: string;
    phone: string;
    country: string;
    gender: "M" | "F";
    dateOfBirth: string;
  }) =>
    apiRequest<{ username: string; computedAge: number }>("/users/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  // Wishlist
  getWishlist: () => apiRequest<BackendWishlistResponse>("/wishlist"),
  addWishlist: (gameId: string) =>
    apiRequest<{ gameId: string; addedAt: string }>("/wishlist", {
      method: "POST",
      body: JSON.stringify({ gameId }),
    }),
  removeWishlist: (gameId: string) =>
    apiRequest<void>(`/wishlist/${encodeURIComponent(gameId)}`, {
      method: "DELETE",
    }),

  // Library
  getLibrary: () => apiRequest<BackendLibraryResponse>("/library"),

  // Orders & Checkout
  getCheckoutSummary: (gameId: string) =>
    apiRequest<CheckoutSummary>(
      `/orders/checkout/${encodeURIComponent(gameId)}`
    ),
  checkout: (
    gameId: string,
    paymentMethod: PaymentMethod,
    paymentDetails?: PaymentDetails
  ) =>
    apiRequest<BackendCheckoutResponse>("/orders/checkout", {
      method: "POST",
      body: JSON.stringify({ gameId, paymentMethod, paymentDetails }),
    }),
  getOrderHistory: () => apiRequest<OrderItem[]>("/orders/history"),
  getOrderByGameId: (gameId: string) =>
    apiRequest<OrderDetail>(`/orders/games/${encodeURIComponent(gameId)}`),
};

export const backendApiStatus = {
  baseUrl: API_BASE_URL,
  authScheme: "Bearer JWT",
} as const;
