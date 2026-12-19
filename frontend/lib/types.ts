export type GameCategory = "Action" | "RPG" | "Strategy" | "Indie";

export type PaymentMethod = "credit_card" | "e_wallet";

export interface SystemRequirements {
  os: string;
  processor: string;
  ram: string;
  gpu: string;
  storage: string;
}

export interface Publisher {
  id: string;
  name: string;
  initials: string;
  country: string;
  website: string;
  email: string;
  accentColor: "indigo" | "emerald";
}

export interface Review {
  id: string;
  gameId: string;
  username: string;
  initials: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Game {
  id: string;
  title: string;
  shortSubtitle: string;
  description: string;
  category: GameCategory;
  tags: string[];
  publisherId: string;
  price: number; // IDR integer; 0 = Free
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
  id: string;
  gameId: string;
  gameTitle: string;
  publisherName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: "Paid";
  createdAt: string;
}

export interface UserProfile {
  username: string;
  firstName: string;
  lastName: string;
  surname: string;
  email: string;
  phone: string;
  country: string;
  gender: "M" | "F";
  dateOfBirth: string; // YYYY-MM-DD
  memberSince: string; // YYYY-MM-DD
  verified: boolean;
}
