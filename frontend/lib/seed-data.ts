import type {
  Game,
  LibraryItem,
  OrderItem,
  Publisher,
  Review,
  UserProfile,
  WishlistItem,
} from "./types";

/**
 * Initial sample records copied strictly from the exported Figma frames
 * (Finpro_Database.zip). These are temporary UI seed records because
 * backend/src/index.ts is currently empty (0 bytes) in the repository.
 * Replace with live backend calls in lib/api.ts once the backend is pushed.
 */
export const SEED_PUBLISHERS: Publisher[] = [
  {
    id: "valve",
    name: "Valve",
    initials: "VL",
    country: "USA",
    website: "valve.com",
    email: "contact@valve.com",
    accentColor: "indigo",
  },
  {
    id: "ubisoft",
    name: "Ubisoft",
    initials: "UB",
    country: "France",
    website: "ubisoft.com",
    email: "contact@ubisoft.com",
    accentColor: "indigo",
  },
  {
    id: "capcom",
    name: "Capcom",
    initials: "CP",
    country: "Japan",
    website: "capcom.com",
    email: "contact@capcom.com",
    accentColor: "emerald",
  },
];

export const SEED_GAMES: Game[] = [
  {
    id: "dota-2",
    title: "Dota 2",
    shortSubtitle: "MOBA Game",
    description:
      "MOBA Game — Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team clash.",
    category: "Action",
    tags: ["Action", "MOBA", "Multiplayer"],
    publisherId: "valve",
    price: 0,
    artworkTheme: "teal",
    systemRequirements: {
      os: "Win 10",
      processor: "Intel i3",
      ram: "8 GB RAM",
      gpu: "NVIDIA GTX 660",
      storage: "60 GB available space",
    },
  },
  {
    id: "monster-hunter",
    title: "Monster Hunter",
    shortSubtitle: "Action RPG",
    description:
      "Action RPG — Track colossal monsters across living ecosystems, forge gear from every hunt, and battle solo or in co-op expeditions.",
    category: "RPG",
    tags: ["RPG", "Action", "Co-op"],
    publisherId: "capcom",
    price: 600000,
    artworkTheme: "crimson",
    systemRequirements: {
      os: "Win 10/11",
      processor: "Intel i5",
      ram: "16 GB RAM",
      gpu: "NVIDIA GTX 1060",
      storage: "80 GB available space",
    },
  },
  {
    id: "assassins-creed",
    title: "Assassins Creed",
    shortSubtitle: "Action Adventure Game",
    description:
      "Action Adventure Game — Navigate historically grounded cities with fluid parkour, tactical stealth, and rich narrative missions crafted by Ubisoft. Every purchase directly supports studio creators under Sunib Game Store's SDG 8 transparent storefront.",
    category: "Action",
    tags: ["Action", "Singleplayer"],
    publisherId: "ubisoft",
    price: 500000,
    artworkTheme: "indigo",
    featured: true,
    systemRequirements: {
      os: "Win 10/11",
      processor: "Intel i5",
      ram: "16 GB RAM",
      gpu: "NVIDIA GTX 1060",
      storage: "100 GB available space",
    },
  },
];

export const SEED_REVIEWS: Review[] = [
  {
    id: "rev-dota-johndoe",
    gameId: "dota-2",
    username: "johndoe",
    initials: "JD",
    rating: 5,
    comment: "Game sangat seru!",
    createdAt: "2026-11-16",
  },
  {
    id: "rev-mh-janesmith",
    gameId: "monster-hunter",
    username: "janesmith",
    initials: "JS",
    rating: 5,
    comment: "Pertarungan boss sangat epik.",
    createdAt: "2026-11-20",
  },
  {
    id: "rev-ac-janesmith",
    gameId: "assassins-creed",
    username: "janesmith",
    initials: "JS",
    rating: 4,
    comment: "Grafik mantap.",
    createdAt: "2026-11-28",
  },
];

export const SEED_USER: UserProfile = {
  username: "johndoe",
  firstName: "John",
  lastName: "Doe",
  surname: "Doe",
  email: "johndoe@sunib.ac.id",
  phone: "+62 812-3456-7890",
  country: "Indonesia",
  gender: "M",
  dateOfBirth: "2002-05-14",
  memberSince: "2026-10-01",
  verified: true,
};

export const SEED_LIBRARY: LibraryItem[] = [
  {
    gameId: "dota-2",
    purchasedAt: "2026-11-15",
    status: "Ready",
  },
];

export const SEED_WISHLIST: WishlistItem[] = [
  {
    gameId: "assassins-creed",
    addedAt: "2026-12-01",
  },
];

export const SEED_ORDERS: OrderItem[] = [
  {
    id: "ORD-20261115-001",
    gameId: "dota-2",
    gameTitle: "Dota 2",
    publisherName: "Valve",
    amount: 0,
    paymentMethod: "e_wallet",
    status: "Paid",
    createdAt: "2026-11-15",
  },
];
