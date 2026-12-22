export type GameCategory = string;

export type GameSortMode =
  | "highest_rated"
  | "newest"
  | "price_asc"
  | "price_desc"
  | "title_asc";

export type UserRole = "USER" | "ADMIN";

export type PaymentMethod = "credit_card" | "e_wallet";

export type WalletProvider = "GoPay" | "OVO" | "QRIS";

export type CardBrand = "Visa" | "Mastercard" | "Amex" | "JCB" | "Other";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface PaymentDetails {
  cardholderName?: string;
  cardBrand?: CardBrand;
  cardNumberLast4?: string;
  expiryMonth?: number;
  expiryYear?: number;
  provider?: WalletProvider;
  phoneNumber?: string;
}

export interface CheckoutSummary {
  gameId: string;
  title: string;
  publisherName: string;
  publisherCountry: string;
  thumbnailUrl?: string;
  licensePrice: number;
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  platformFee: number;
  totalAmount: number;
}

export interface SystemRequirements {
  os: string;
  processor: string;
  ram: string;
  gpu: string;
  storage: string;
}

export interface GameImageItem {
  imageId: string;
  imagePath: string;
  displayOrder: number;
  isThumbnail: boolean;
}

export interface Publisher {
  publisherId: string;
  code: string;
  name: string;
  country: string;
  website: string;
  contactEmail: string;
  logoUrl?: string;
  bannerUrl?: string;
  isSdg8Partner: boolean;
  publishedTitlesCount?: number;
  accentColor?: "indigo" | "emerald";
}

export interface Review {
  reviewId: string;
  gameId: string;
  username: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Game {
  gameId: string;
  title: string;
  shortDescription: string;
  description: string;
  category: GameCategory;
  tags: string[];
  licenseType: string;
  publisherId: string;
  price: number; // IDR numeric; 0 = Free
  discountPercent?: number;
  releaseDate?: string;
  averageRating?: number;
  reviewCount?: number;
  thumbnailUrl?: string;
  promoImageUrl?: string;
  images?: GameImageItem[];
  artworkTheme: "teal" | "crimson" | "indigo";
  systemRequirements: SystemRequirements;
  featured?: boolean;
}

export interface LibraryItem {
  gameId: string;
  purchasedAt: string;
  status: "Ready" | "Installed";
}

export interface WishlistItem {
  gameId: string;
  addedAt: string;
}

export interface OrderItem {
  orderId: string;
  gameId: string;
  gameTitle: string;
  publisherName: string;
  thumbnailUrl?: string;
  amountPaid: number;
  paymentMethod: PaymentMethod | string;
  status: PaymentStatus;
  purchasedAt: string;
}

export interface OrderDetail {
  orderId: string;
  paymentId: string | null;
  gameId: string;
  gameTitle: string;
  gameCategory: string;
  thumbnailUrl?: string;
  publisherId: string;
  publisherName: string;
  publisherCountry: string;
  licensePrice: number;
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  platformFee: number;
  amountPaid: number;
  paymentMethod: string;
  status: PaymentStatus;
  purchasedAt: string;
  paidAt: string | null;
  buyerUsername: string;
  buyerEmail: string;
}

export interface UserProfile {
  userId?: string;
  username: string;
  firstName: string;
  lastName: string;
  surname: string;
  email: string;
  phone: string;
  country: string;
  gender: "M" | "F";
  dateOfBirth: string; // YYYY-MM-DD
  computedAge?: number;
  avatarUrl?: string;
  memberSince: string; // YYYY-MM-DD
  isVerified: boolean;
  role: UserRole;
}
