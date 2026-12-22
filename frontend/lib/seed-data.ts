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
 * Initial sample records aligned with backend API JSON field names.
 */
export const SEED_PUBLISHERS: Publisher[] = [
  {
    publisherId: "pub_01",
    code: "VL",
    name: "Valve",
    country: "USA",
    website: "https://valve.com",
    contactEmail: "contact@valve.com",
    isSdg8Partner: true,
    accentColor: "indigo",
  },
  {
    publisherId: "pub_02",
    code: "UB",
    name: "Ubisoft",
    country: "France",
    website: "https://ubisoft.com",
    contactEmail: "contact@ubisoft.com",
    isSdg8Partner: true,
    accentColor: "indigo",
  },
  {
    publisherId: "pub_03",
    code: "CP",
    name: "Capcom",
    country: "Japan",
    website: "https://capcom.com",
    contactEmail: "contact@capcom.com",
    isSdg8Partner: true,
    accentColor: "emerald",
  },
];

export const SEED_GAMES: Game[] = [
  {
    gameId: "gm_01",
    title: "Dota 2",
    shortDescription: "MOBA Game",
    description:
      "MOBA Game — Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team clash.",
    category: "Action",
    tags: ["Action", "MOBA", "Multiplayer"],
    licenseType: "PC DIGITAL LICENSE",
    publisherId: "pub_01",
    price: 0,
    discountPercent: 0,
    releaseDate: "2026-10-05",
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
    gameId: "gm_02",
    title: "Monster Hunter",
    shortDescription: "Action RPG",
    description:
      "Action RPG — Track colossal monsters across living ecosystems, forge gear from every hunt, and battle solo or in co-op expeditions.",
    category: "RPG",
    tags: ["RPG", "Action", "Co-op"],
    licenseType: "PC DIGITAL LICENSE",
    publisherId: "pub_03",
    price: 600000,
    discountPercent: 0,
    releaseDate: "2026-10-20",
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
    gameId: "gm_03",
    title: "Assassins Creed",
    shortDescription: "Action Adventure Game",
    description:
      "Action Adventure Game — Navigate historically grounded cities with fluid parkour, tactical stealth, and rich narrative missions crafted by Ubisoft. Every purchase directly supports studio creators under Sunib Game Store's SDG 8 transparent storefront.",
    category: "Action",
    tags: ["Action", "Singleplayer"],
    licenseType: "PC DIGITAL LICENSE",
    publisherId: "pub_02",
    price: 500000,
    discountPercent: 0,
    releaseDate: "2026-11-01",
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
    reviewId: "rev_01",
    gameId: "gm_01",
    username: "johndoe",
    rating: 5,
    comment: "Game sangat seru!",
    createdAt: "2026-11-16",
  },
  {
    reviewId: "rev_02",
    gameId: "gm_02",
    username: "janesmith",
    rating: 5,
    comment: "Pertarungan boss sangat epik.",
    createdAt: "2026-11-20",
  },
  {
    reviewId: "rev_03",
    gameId: "gm_03",
    username: "janesmith",
    rating: 4,
    comment: "Grafik mantap.",
    createdAt: "2026-11-28",
  },
];

export const SEED_USER: UserProfile = {
  userId: "usr_01",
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
  isVerified: true,
  role: "USER",
};

export const SEED_LIBRARY: LibraryItem[] = [
  {
    gameId: "gm_01",
    purchasedAt: "2026-11-15",
    status: "Ready",
  },
];

export const SEED_WISHLIST: WishlistItem[] = [
  {
    gameId: "gm_03",
    addedAt: "2026-12-01",
  },
];

export const SEED_ORDERS: OrderItem[] = [
  {
    orderId: "ORD-20261115-001",
    gameId: "gm_01",
    gameTitle: "Dota 2",
    publisherName: "Valve",
    amountPaid: 0,
    paymentMethod: "e_wallet",
    status: "PAID",
    purchasedAt: "2026-11-15 09:30",
  },
];
