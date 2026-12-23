"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ApiError,
  backendApi,
  clearAuthToken,
  clearBrowserAuthCookies,
  getAuthToken,
  parseBackendGameDetail,
  parseBackendGameList,
  parseBackendLibrary,
  parseBackendOrders,
  parseBackendPublisherDetail,
  parseBackendPublisherList,
  parseBackendReviews,
  parseBackendUserProfile,
  parseBackendWishlist,
  setAuthToken,
  subscribeUnauthorized,
} from "./api";
import {
  SEED_GAMES,
  SEED_LIBRARY,
  SEED_ORDERS,
  SEED_PUBLISHERS,
  SEED_REVIEWS,
  SEED_USER,
  SEED_WISHLIST,
} from "./seed-data";
import type {
  CheckoutSummary,
  Game,
  LibraryItem,
  OrderItem,
  PaymentDetails,
  PaymentMethod,
  Publisher,
  Review,
  UserProfile,
  WishlistItem,
} from "./types";

const TAX_RATE = 0.11;

export function calculateCheckoutPricing(
  basePrice: number,
  discountPercent = 0
): Pick<
  CheckoutSummary,
  | "licensePrice"
  | "discountPercent"
  | "discountAmount"
  | "taxRate"
  | "taxAmount"
  | "platformFee"
  | "totalAmount"
> {
  const licensePrice = Number(basePrice) || 0;
  const normalizedDiscount = Math.max(
    0,
    Math.min(100, Number(discountPercent) || 0)
  );
  if (licensePrice <= 0) {
    return {
      licensePrice: 0,
      discountPercent: normalizedDiscount,
      discountAmount: 0,
      taxRate: TAX_RATE,
      taxAmount: 0,
      platformFee: 0,
      totalAmount: 0,
    };
  }
  const discountedPrice =
    Math.round((licensePrice - (licensePrice * normalizedDiscount) / 100) * 100) /
    100;
  const discountAmount =
    Math.round((licensePrice - discountedPrice) * 100) / 100;
  const totalAmount =
    Math.round((discountedPrice + discountedPrice * TAX_RATE) * 100) / 100;
  const taxAmount = Math.round((totalAmount - discountedPrice) * 100) / 100;

  return {
    licensePrice,
    discountPercent: normalizedDiscount,
    discountAmount,
    taxRate: TAX_RATE,
    taxAmount,
    platformFee: 0,
    totalAmount,
  };
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface SignUpFormInput {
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
}

const EMPTY_USER: UserProfile = {
  username: "",
  firstName: "",
  lastName: "",
  surname: "",
  email: "",
  phone: "",
  country: "",
  gender: "M",
  dateOfBirth: "",
  computedAge: undefined,
  memberSince: "",
  isVerified: false,
  role: "USER",
};

interface StoreState {
  isAuthenticated: boolean;
  backendConnected: boolean;
  user: UserProfile;
  games: Game[];
  publishers: Publisher[];
  reviews: Review[];
  library: LibraryItem[];
  wishlist: WishlistItem[];
  orders: OrderItem[];
  searchQuery: string;
}

interface StoreContextValue extends StoreState {
  isHydrated: boolean;
  setSearchQuery: (query: string) => void;
  getPublisher: (publisherId: string) => Publisher | undefined;
  getGame: (gameId: string) => Game | undefined;
  getGameReviews: (gameId: string) => Review[];
  getGameRating: (gameId: string) => { average: number; count: number };
  isOwned: (gameId: string) => boolean;
  isWishlisted: (gameId: string) => boolean;
  loadGameDetail: (gameId: string) => Promise<void>;
  loadPublisherDetail: (publisherId: string) => Promise<void>;
  toggleWishlist: (gameId: string) => Promise<ActionResult>;
  removeFromWishlist: (gameId: string) => Promise<ActionResult>;
  purchaseGame: (
    gameId: string,
    paymentMethod: PaymentMethod,
    paymentDetails?: PaymentDetails
  ) => Promise<ActionResult<OrderItem>>;
  purchaseGames: (
    gameIds: string[],
    paymentMethod: PaymentMethod,
    paymentDetails?: PaymentDetails
  ) => Promise<ActionResult<OrderItem[]>>;
  postReview: (
    gameId: string,
    rating: number,
    comment: string
  ) => Promise<ActionResult<Review>>;
  editReview: (
    gameId: string,
    reviewId: string,
    rating: number,
    comment: string
  ) => Promise<ActionResult<Review>>;
  deleteReview: (gameId: string, reviewId: string) => Promise<ActionResult>;
  updateProfile: (
    patch: Omit<
      UserProfile,
      "userId" | "email" | "memberSince" | "isVerified" | "role" | "computedAge"
    >
  ) => Promise<ActionResult<{ computedAge?: number }>>;
  verifyAccount: () => Promise<void>;
  login: (
    identifier: string,
    password: string
  ) => Promise<ActionResult<{ requiresVerification: boolean }>>;
  signUp: (data: SignUpFormInput) => Promise<ActionResult>;
  logout: () => Promise<void>;
}

const STORAGE_KEY = "sunib_game_store_state_v3";
const LEGACY_STORAGE_KEYS = [
  "sunib_game_store_state_v1",
  "sunib_game_store_state_v2",
];

const DEFAULT_STATE: StoreState = {
  isAuthenticated: false,
  backendConnected: false,
  user: EMPTY_USER,
  games: SEED_GAMES,
  publishers: SEED_PUBLISHERS,
  reviews: SEED_REVIEWS,
  library: [],
  wishlist: [],
  orders: [],
  searchQuery: "",
};

const EMPTY_REVIEWS: Review[] = [];
const EMPTY_RATING = { average: 0, count: 0 };

function isNetworkError(error: unknown): boolean {
  return !(error instanceof ApiError);
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoreState>(DEFAULT_STATE);
  const [isHydrated, setIsHydrated] = useState(false);

  const hydratePrivateCollectionsFromBackend = useCallback(async () => {
    const [libraryRes, wishlistRes, ordersRes] = await Promise.all([
      backendApi.getLibrary(),
      backendApi.getWishlist(),
      backendApi.getOrderHistory(),
    ]);

    return {
      library: parseBackendLibrary(libraryRes.data),
      wishlist: parseBackendWishlist(wishlistRes.data),
      orders: parseBackendOrders(ordersRes.data),
    };
  }, []);

  // Immediately clear in-memory session state on any mid-session 401 from backend
  useEffect(() => {
    return subscribeUnauthorized(() => {
      clearBrowserAuthCookies();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors.
      }
      setState((prev) =>
        prev.isAuthenticated
          ? {
              ...prev,
              isAuthenticated: false,
              user: EMPTY_USER,
              library: [],
              wishlist: [],
              orders: [],
            }
          : prev
      );
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        for (const key of LEGACY_STORAGE_KEYS) {
          window.localStorage.removeItem(key);
        }
      } catch {
        // Ignore storage errors.
      }

      let nextGames = SEED_GAMES;
      let nextPublishers = SEED_PUBLISHERS;
      let backendConnected = false;

      // 1. Load public catalog + Neon image assets via dedicated GET /api/images endpoints
      try {
        const [gamesRes, publishersRes, featuredRes, gameImagesRes, promoImagesRes] =
          await Promise.all([
            backendApi.getGames(),
            backendApi.getPublishers(),
            backendApi.getFeaturedGame().catch(() => null),
            backendApi.getAllGameImages().catch(() => null),
            backendApi.getPromoImages().catch(() => null),
          ]);

        const gameImageMap = new Map(
          (gameImagesRes?.data ?? []).map((entry) => [entry.gameId, entry])
        );
        const promoImageByGameId = new Map(
          (promoImagesRes?.data ?? [])
            .filter((p) => Boolean(p.gameId))
            .map((p) => [p.gameId as string, p])
        );

        nextGames = parseBackendGameList(
          gamesRes.data,
          featuredRes?.data ?? null,
<<<<<<< HEAD
          SEED_GAMES
=======
          []
>>>>>>> upstream/main
        ).map((game) => {
          const imgEntry = gameImageMap.get(game.gameId);
          const promoEntry = promoImageByGameId.get(game.gameId);
          return {
            ...game,
            thumbnailUrl: imgEntry?.thumbnailUrl ?? game.thumbnailUrl,
            images: imgEntry?.images ?? game.images,
            promoImageUrl: promoEntry?.promoImageUrl ?? game.promoImageUrl,
<<<<<<< HEAD
            discountPercent: promoEntry?.discountPercent ?? game.discountPercent,
=======
            discountPercent: promoEntry?.discountPercent || game.discountPercent,
>>>>>>> upstream/main
          };
        });

        nextPublishers = parseBackendPublisherList(
          publishersRes.data,
<<<<<<< HEAD
          SEED_PUBLISHERS
=======
          []
>>>>>>> upstream/main
        );
        backendConnected = true;
      } catch {
        backendConnected = false;
      }

      // 2. Validate existing Bearer session if present (never trust cookies!)
      const token = getAuthToken();
      let isAuthenticated = false;
      let nextUser = EMPTY_USER;
      let nextLibrary: LibraryItem[] = [];
      let nextWishlist: WishlistItem[] = [];
      let nextOrders: OrderItem[] = [];
<<<<<<< HEAD
      let nextReviews = SEED_REVIEWS;
=======
      let nextReviews = backendConnected ? [] : SEED_REVIEWS;
>>>>>>> upstream/main

      if (token && backendConnected) {
        try {
          // Fetch /users/me first (allowed pre-2FA); only fetch private collections if session is verified
          const profileRes = await backendApi.getProfile();
          const parsedProfile = parseBackendUserProfile(profileRes.data);
          isAuthenticated = true;
          nextUser = parsedProfile;

          if (parsedProfile.isVerified) {
            try {
              const privateData = await hydratePrivateCollectionsFromBackend();
              nextLibrary = privateData.library;
              nextWishlist = privateData.wishlist;
              nextOrders = privateData.orders;
            } catch {
              // If session isn't 2FA-verified on BE yet, force user back to /verify
              nextUser = { ...parsedProfile, isVerified: false };
            }
          }
        } catch {
          // Session was deleted on logout or expired -> purge token immediately
          clearAuthToken();
          isAuthenticated = false;
          nextUser = EMPTY_USER;
          nextLibrary = [];
          nextWishlist = [];
          nextOrders = [];
        }
      } else if (token && !backendConnected) {
        try {
          const saved = window.localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved) as Partial<StoreState>;
            if (parsed.isAuthenticated && parsed.user?.username) {
              isAuthenticated = true;
              nextUser = parsed.user;
              nextLibrary = Array.isArray(parsed.library)
                ? parsed.library
                : SEED_LIBRARY;
              nextWishlist = Array.isArray(parsed.wishlist)
                ? parsed.wishlist
                : SEED_WISHLIST;
              nextOrders = Array.isArray(parsed.orders)
                ? parsed.orders
                : SEED_ORDERS;
              if (Array.isArray(parsed.reviews)) {
                nextReviews = parsed.reviews;
              }
            }
          }
        } catch {
          clearAuthToken();
        }
      }

      if (!active) return;

      setState((prev) => ({
        ...prev,
        isAuthenticated,
        backendConnected,
        user: nextUser,
        games: nextGames,
        publishers: nextPublishers,
        reviews: nextReviews,
        library: nextLibrary,
        wishlist: nextWishlist,
        orders: nextOrders,
      }));
      setIsHydrated(true);
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [hydratePrivateCollectionsFromBackend]);

  // Persist offline preview state only when authenticated without live BE
  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (!state.isAuthenticated) {
        window.localStorage.removeItem(STORAGE_KEY);
        return;
      }
      if (!state.backendConnected) {
        const toPersist = {
          isAuthenticated: state.isAuthenticated,
          user: state.user,
          reviews: state.reviews,
          library: state.library,
          wishlist: state.wishlist,
          orders: state.orders,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
      }
    } catch {
      // Ignore storage quota errors.
    }
  }, [
    isHydrated,
    state.isAuthenticated,
    state.backendConnected,
    state.user,
    state.reviews,
    state.library,
    state.wishlist,
    state.orders,
  ]);

  // O(1) indexed lookup structures (recomputed only when their own slice changes)
  const gameMap = useMemo(
    () => new Map(state.games.map((g) => [g.gameId, g])),
    [state.games]
  );

  const publisherMap = useMemo(
    () => new Map(state.publishers.map((p) => [p.publisherId, p])),
    [state.publishers]
  );

  const ownedSet = useMemo(
    () =>
      state.isAuthenticated
        ? new Set(state.library.map((item) => item.gameId))
        : new Set<string>(),
    [state.isAuthenticated, state.library]
  );

  const wishlistSet = useMemo(
    () =>
      state.isAuthenticated
        ? new Set(state.wishlist.map((item) => item.gameId))
        : new Set<string>(),
    [state.isAuthenticated, state.wishlist]
  );

  const reviewsByGameMap = useMemo(() => {
    const map = new Map<string, Review[]>();
    for (const review of state.reviews) {
      const bucket = map.get(review.gameId);
      if (bucket) {
        bucket.push(review);
      } else {
        map.set(review.gameId, [review]);
      }
    }
    for (const bucket of map.values()) {
      bucket.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    }
    return map;
  }, [state.reviews]);

  const ratingByGameMap = useMemo(() => {
    const map = new Map<string, { average: number; count: number }>();
    for (const [gid, list] of reviewsByGameMap.entries()) {
      let sum = 0;
      for (const r of list) sum += r.rating;
      map.set(gid, {
        average: Math.round((sum / list.length) * 10) / 10,
        count: list.length,
      });
    }
    for (const game of state.games) {
      if (
        !map.has(game.gameId) &&
        typeof game.averageRating === "number" &&
        (game.reviewCount ?? 0) > 0
      ) {
        map.set(game.gameId, {
          average: Math.round(game.averageRating * 10) / 10,
          count: game.reviewCount ?? 0,
        });
      }
    }
    return map;
  }, [reviewsByGameMap, state.games]);

  const setSearchQuery = useCallback((searchQuery: string) => {
    setState((prev) =>
      prev.searchQuery === searchQuery ? prev : { ...prev, searchQuery }
    );
  }, []);

  const loadGameDetail = useCallback(async (gameId: string) => {
    if (!gameId) return;
    try {
      const [detailRes, reviewsRes, imagesRes] = await Promise.all([
        backendApi.getGameDetail(gameId),
        backendApi.getGameReviews(gameId).catch(() => null),
        backendApi.getGameImages(gameId).catch(() => null),
      ]);

      setState((prev) => {
        const existingGame = prev.games.find((g) => g.gameId === gameId);
        const parsedBase = parseBackendGameDetail(detailRes.data, existingGame);
        const parsedGame: Game = {
          ...parsedBase,
          thumbnailUrl: imagesRes?.data.thumbnailUrl ?? parsedBase.thumbnailUrl,
          images: imagesRes?.data.images ?? parsedBase.images,
        };
        const nextGames = existingGame
          ? prev.games.map((g) => (g.gameId === gameId ? parsedGame : g))
          : [...prev.games, parsedGame];

        let nextReviews = prev.reviews;
        if (reviewsRes) {
          const parsedReviews = parseBackendReviews(gameId, reviewsRes.data);
          nextReviews = [
            ...parsedReviews,
            ...prev.reviews.filter((r) => r.gameId !== gameId),
          ];
        }

        const pubSummary = detailRes.data.publisher;
        const pubExists = prev.publishers.some(
          (p) => p.publisherId === pubSummary.publisherId
        );
        const nextPublishers = pubExists
          ? prev.publishers
          : [
              ...prev.publishers,
              {
                publisherId: pubSummary.publisherId,
                code: pubSummary.code,
                name: pubSummary.name,
                country: pubSummary.country,
                website: "",
                contactEmail: "",
                isSdg8Partner: true,
              },
            ];

        return {
          ...prev,
          backendConnected: true,
          games: nextGames,
          publishers: nextPublishers,
          reviews: nextReviews,
        };
      });
    } catch {
      // Keep existing hydrated/seed state if backend is unreachable.
    }
  }, []);

  const loadPublisherDetail = useCallback(async (publisherId: string) => {
    if (!publisherId) return;
    try {
      const [detailRes, imagesRes] = await Promise.all([
        backendApi.getPublisherDetail(publisherId),
        backendApi.getPublisherImages(publisherId).catch(() => null),
      ]);
      setState((prev) => {
        const existingPub = prev.publishers.find(
          (p) => p.publisherId === publisherId
        );
        const parsedBase = parseBackendPublisherDetail(
          detailRes.data,
          existingPub
        );
        const parsedPub: Publisher = {
          ...parsedBase,
          logoUrl: imagesRes?.data.logoUrl ?? parsedBase.logoUrl,
          bannerUrl: imagesRes?.data.bannerUrl ?? parsedBase.bannerUrl,
        };
        const nextPublishers = existingPub
          ? prev.publishers.map((p) =>
              p.publisherId === publisherId ? parsedPub : p
            )
          : [...prev.publishers, parsedPub];

        return {
          ...prev,
          backendConnected: true,
          publishers: nextPublishers,
        };
      });
    } catch {
      // Keep existing state if backend is unreachable.
    }
  }, []);

  const value = useMemo<StoreContextValue>(() => {
    const getPublisher = (publisherId: string) => publisherMap.get(publisherId);
    const getGame = (gameId: string) => gameMap.get(gameId);
    const getGameReviews = (gameId: string) =>
      reviewsByGameMap.get(gameId) ?? EMPTY_REVIEWS;
    const getGameRating = (gameId: string) =>
      ratingByGameMap.get(gameId) ?? EMPTY_RATING;
    const isOwned = (gameId: string) => ownedSet.has(gameId);
    const isWishlisted = (gameId: string) => wishlistSet.has(gameId);

    const toggleWishlist = async (gameId: string): Promise<ActionResult> => {
      if (!state.isAuthenticated) {
        return { ok: false, error: "Please log in to manage your wishlist." };
      }
      if (!state.user.isVerified) {
        return { ok: false, error: "Please complete 2FA verification first." };
      }
      if (ownedSet.has(gameId)) {
        return { ok: false, error: "This game is already in your library." };
      }

      const exists = wishlistSet.has(gameId);
      const token = getAuthToken();

      if (token && state.backendConnected) {
        try {
          if (exists) {
            await backendApi.removeWishlist(gameId);
            setState((prev) => ({
              ...prev,
              wishlist: prev.wishlist.filter((w) => w.gameId !== gameId),
            }));
          } else {
            const res = await backendApi.addWishlist(gameId);
            setState((prev) => ({
              ...prev,
              wishlist: [
                { gameId: res.data.gameId, addedAt: res.data.addedAt },
                ...prev.wishlist.filter((w) => w.gameId !== gameId),
              ],
            }));
          }
          return { ok: true };
        } catch (err) {
          if (err instanceof ApiError) {
            return { ok: false, error: err.message };
          }
          return { ok: false, error: "Failed to update wishlist." };
        }
      }

      setState((prev) => {
        if (exists) {
          return {
            ...prev,
            wishlist: prev.wishlist.filter((w) => w.gameId !== gameId),
          };
        }
        const today = new Date().toISOString().slice(0, 10);
        return {
          ...prev,
          wishlist: [{ gameId, addedAt: today }, ...prev.wishlist],
        };
      });
      return { ok: true };
    };

    const removeFromWishlist = async (gameId: string): Promise<ActionResult> => {
      if (!state.isAuthenticated) {
        return { ok: false, error: "Authentication required." };
      }
      const token = getAuthToken();
      if (token && state.backendConnected) {
        try {
          await backendApi.removeWishlist(gameId);
        } catch (err) {
          if (err instanceof ApiError) {
            return { ok: false, error: err.message };
          }
          return { ok: false, error: "Failed to remove item from wishlist." };
        }
      }
      setState((prev) => ({
        ...prev,
        wishlist: prev.wishlist.filter((w) => w.gameId !== gameId),
      }));
      return { ok: true };
    };

    const purchaseSingleOffline = (
      gameId: string,
      paymentMethod: PaymentMethod,
      offset = 0
    ): OrderItem | null => {
      const game = gameMap.get(gameId);
      if (!game || ownedSet.has(gameId)) return null;

      const publisher = publisherMap.get(game.publisherId);
      const pricing = calculateCheckoutPricing(
        game.price,
        game.discountPercent ?? 0
      );
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      return {
        orderId: `ORD-${today.replace(/-/g, "")}-${String(
          state.orders.length + 1 + offset
        ).padStart(3, "0")}`,
        gameId: game.gameId,
        gameTitle: game.title,
        publisherName: publisher?.name ?? "Unknown",
        thumbnailUrl: game.thumbnailUrl,
        amountPaid: pricing.totalAmount,
        paymentMethod,
        status: "PAID",
        purchasedAt: `${today} ${timeStr}`,
      };
    };

    const purchaseGames = async (
      gameIds: string[],
      paymentMethod: PaymentMethod,
      paymentDetails?: PaymentDetails
    ): Promise<ActionResult<OrderItem[]>> => {
      if (!state.isAuthenticated) {
        return { ok: false, error: "Please log in to complete checkout." };
      }
      if (!state.user.isVerified) {
        return { ok: false, error: "Please complete 2FA verification first." };
      }

      const unownedIds = Array.from(new Set(gameIds.filter(Boolean))).filter(
        (id) => !ownedSet.has(id)
      );

      if (unownedIds.length === 0) {
        return {
          ok: false,
          error: "You already own all selected games in your library.",
        };
      }

      const token = getAuthToken();
      const createdOrders: OrderItem[] = [];
      const purchasedGameIds = new Set<string>();

      if (token && state.backendConnected) {
        try {
          for (const gameId of unownedIds) {
            const res = await backendApi.checkout(
              gameId,
              paymentMethod,
              paymentDetails
            );
            const game = gameMap.get(gameId);
            const pub = game ? publisherMap.get(game.publisherId) : undefined;
            createdOrders.push({
              orderId: res.data.orderId,
              gameId: res.data.gameId,
              gameTitle: res.data.gameTitle,
              publisherName: pub?.name ?? "Studio Partner",
              thumbnailUrl: game?.thumbnailUrl,
              amountPaid: Number(res.data.amountPaid) || 0,
              paymentMethod: res.data.paymentMethod,
              status: res.data.paymentStatus,
              purchasedAt: res.data.purchasedAt,
            });
            purchasedGameIds.add(gameId);
          }

          const [libraryRes, wishlistRes, ordersRes] = await Promise.all([
            backendApi.getLibrary().catch(() => null),
            backendApi.getWishlist().catch(() => null),
            backendApi.getOrderHistory().catch(() => null),
          ]);

          setState((prev) => ({
            ...prev,
            library: libraryRes
              ? parseBackendLibrary(libraryRes.data)
              : [
                  ...createdOrders.map((o) => ({
                    gameId: o.gameId,
                    purchasedAt: o.purchasedAt,
                    status: "Ready" as const,
                  })),
                  ...prev.library,
                ],
            wishlist: wishlistRes
              ? parseBackendWishlist(wishlistRes.data)
              : prev.wishlist.filter((w) => !purchasedGameIds.has(w.gameId)),
            orders: ordersRes
              ? parseBackendOrders(ordersRes.data)
              : [...prev.orders, ...createdOrders].sort(
                  (a, b) =>
                    a.purchasedAt.localeCompare(b.purchasedAt) ||
                    a.orderId.localeCompare(b.orderId)
                ),
          }));

          return { ok: true, data: createdOrders };
        } catch (err) {
          if (createdOrders.length > 0) {
            setState((prev) => ({
              ...prev,
              library: [
                ...createdOrders.map((o) => ({
                  gameId: o.gameId,
                  purchasedAt: o.purchasedAt,
                  status: "Ready" as const,
                })),
                ...prev.library,
              ],
              wishlist: prev.wishlist.filter(
                (w) => !purchasedGameIds.has(w.gameId)
              ),
              orders: [...prev.orders, ...createdOrders].sort(
                (a, b) =>
                  a.purchasedAt.localeCompare(b.purchasedAt) ||
                  a.orderId.localeCompare(b.orderId)
              ),
            }));
          }
          if (err instanceof ApiError) {
            return { ok: false, error: err.message };
          }
          return { ok: false, error: "Checkout failed. Please try again." };
        }
      }

      unownedIds.forEach((gameId, idx) => {
        const order = purchaseSingleOffline(gameId, paymentMethod, idx);
        if (order) {
          createdOrders.push(order);
          purchasedGameIds.add(gameId);
        }
      });

      if (createdOrders.length === 0) {
        return { ok: false, error: "No valid unowned games to purchase." };
      }

      setState((prev) => ({
        ...prev,
        library: [
          ...createdOrders.map((o) => ({
            gameId: o.gameId,
            purchasedAt: o.purchasedAt,
            status: "Ready" as const,
          })),
          ...prev.library,
        ],
        wishlist: prev.wishlist.filter((w) => !purchasedGameIds.has(w.gameId)),
        orders: [...prev.orders, ...createdOrders].sort(
          (a, b) =>
            a.purchasedAt.localeCompare(b.purchasedAt) ||
            a.orderId.localeCompare(b.orderId)
        ),
      }));

      return { ok: true, data: createdOrders };
    };

    const purchaseGame = async (
      gameId: string,
      paymentMethod: PaymentMethod,
      paymentDetails?: PaymentDetails
    ): Promise<ActionResult<OrderItem>> => {
      const result = await purchaseGames(
        [gameId],
        paymentMethod,
        paymentDetails
      );
      if (!result.ok || !result.data?.[0]) {
        return { ok: false, error: result.error ?? "Checkout failed." };
      }
      return { ok: true, data: result.data[0] };
    };

    const postReview = async (
      gameId: string,
      rating: number,
      comment: string
    ): Promise<ActionResult<Review>> => {
      const trimmed = comment.trim();
      if (!state.isAuthenticated) {
        return { ok: false, error: "Please log in to post a review." };
      }
      if (!state.user.isVerified) {
        return { ok: false, error: "Please complete 2FA verification first." };
      }
      if (!ownedSet.has(gameId)) {
        return {
          ok: false,
          error: "You must own this game in your library to post a review.",
        };
      }
      const existingGameReviews = reviewsByGameMap.get(gameId) ?? EMPTY_REVIEWS;
      if (existingGameReviews.some((r) => r.username === state.user.username)) {
        return { ok: false, error: "You have already reviewed this game." };
      }
      if (!trimmed || rating < 1 || rating > 5) {
        return {
          ok: false,
          error: "Please provide a valid rating and comment.",
        };
      }

      const token = getAuthToken();
      if (token && state.backendConnected) {
        try {
          const res = await backendApi.createReview(gameId, rating, trimmed);
          const created: Review = {
            reviewId: res.data.reviewId,
            gameId,
            username: res.data.username,
            rating: Number(res.data.rating),
            comment: res.data.comment,
            createdAt: res.data.createdAt,
          };
<<<<<<< HEAD
          setState((prev) => ({
            ...prev,
            reviews: [created, ...prev.reviews],
          }));
=======
          setState((prev) => {
            const nextReviews = [created, ...prev.reviews];
            const gameReviews = nextReviews.filter((r) => r.gameId === gameId);
            const avg =
              gameReviews.length > 0
                ? Math.round(
                    (gameReviews.reduce((sum, r) => sum + r.rating, 0) /
                      gameReviews.length) *
                      10
                  ) / 10
                : 0;
            return {
              ...prev,
              reviews: nextReviews,
              games: prev.games.map((g) =>
                g.gameId === gameId
                  ? { ...g, averageRating: avg, reviewCount: gameReviews.length }
                  : g
              ),
            };
          });
>>>>>>> upstream/main
          return { ok: true, data: created };
        } catch (err) {
          if (err instanceof ApiError) {
            return { ok: false, error: err.message };
          }
          return { ok: false, error: "Failed to submit review." };
        }
      }

      const today = new Date().toISOString().slice(0, 10);
      const review: Review = {
        reviewId: `rev_${gameId}_${Date.now()}`,
        gameId,
        username: state.user.username,
        rating,
        comment: trimmed,
        createdAt: today,
      };
      setState((prev) => {
        const nextReviews = [review, ...prev.reviews];
        const gameReviews = nextReviews.filter((r) => r.gameId === gameId);
        const avg =
          gameReviews.length > 0
            ? Math.round(
                (gameReviews.reduce((sum, r) => sum + r.rating, 0) /
                  gameReviews.length) *
                  10
              ) / 10
            : 0;
        return {
          ...prev,
          reviews: nextReviews,
          games: prev.games.map((g) =>
            g.gameId === gameId
              ? { ...g, averageRating: avg, reviewCount: gameReviews.length }
              : g
          ),
        };
      });
      return { ok: true, data: review };
    };

    const editReview = async (
      gameId: string,
      reviewId: string,
      rating: number,
      comment: string
    ): Promise<ActionResult<Review>> => {
      const trimmed = comment.trim();
      if (!state.isAuthenticated) {
        return { ok: false, error: "Authentication required." };
      }
      if (!ownedSet.has(gameId)) {
        return {
          ok: false,
          error: "You must own this game to edit your review.",
        };
      }
      if (!trimmed || rating < 1 || rating > 5) {
        return {
          ok: false,
          error: "Please provide a valid rating and comment.",
        };
      }

      const existing = (reviewsByGameMap.get(gameId) ?? EMPTY_REVIEWS).find(
        (r) => r.reviewId === reviewId
      );
      if (!existing || existing.username !== state.user.username) {
        return { ok: false, error: "You can only edit your own review." };
      }

      const token = getAuthToken();
      if (token && state.backendConnected) {
        try {
          const res = await backendApi.updateReview(
            gameId,
            reviewId,
            rating,
            trimmed
          );
          const updated: Review = {
            ...existing,
            rating: Number(res.data.rating),
            comment: res.data.comment,
          };
<<<<<<< HEAD
          setState((prev) => ({
            ...prev,
            reviews: prev.reviews.map((r) =>
              r.reviewId === reviewId ? updated : r
            ),
          }));
=======
          setState((prev) => {
            const nextReviews = prev.reviews.map((r) =>
              r.reviewId === reviewId ? updated : r
            );
            const gameReviews = nextReviews.filter((r) => r.gameId === gameId);
            const avg =
              gameReviews.length > 0
                ? Math.round(
                    (gameReviews.reduce((sum, r) => sum + r.rating, 0) /
                      gameReviews.length) *
                      10
                  ) / 10
                : 0;
            return {
              ...prev,
              reviews: nextReviews,
              games: prev.games.map((g) =>
                g.gameId === gameId
                  ? { ...g, averageRating: avg, reviewCount: gameReviews.length }
                  : g
              ),
            };
          });
>>>>>>> upstream/main
          return { ok: true, data: updated };
        } catch (err) {
          if (err instanceof ApiError) {
            return { ok: false, error: err.message };
          }
          return { ok: false, error: "Failed to update review." };
        }
      }

      const updated: Review = { ...existing, rating, comment: trimmed };
      setState((prev) => {
        const nextReviews = prev.reviews.map((r) =>
          r.reviewId === reviewId ? updated : r
        );
        const gameReviews = nextReviews.filter((r) => r.gameId === gameId);
        const avg =
          gameReviews.length > 0
            ? Math.round(
                (gameReviews.reduce((sum, r) => sum + r.rating, 0) /
                  gameReviews.length) *
                  10
              ) / 10
            : 0;
        return {
          ...prev,
          reviews: nextReviews,
          games: prev.games.map((g) =>
            g.gameId === gameId
              ? { ...g, averageRating: avg, reviewCount: gameReviews.length }
              : g
          ),
        };
      });
      return { ok: true, data: updated };
    };

    const deleteReview = async (
      gameId: string,
      reviewId: string
    ): Promise<ActionResult> => {
      if (!state.isAuthenticated) {
        return { ok: false, error: "Authentication required." };
      }
      const existing = (reviewsByGameMap.get(gameId) ?? EMPTY_REVIEWS).find(
        (r) => r.reviewId === reviewId
      );
      if (!existing || existing.username !== state.user.username) {
        return { ok: false, error: "You can only delete your own review." };
      }

      const token = getAuthToken();
      if (token && state.backendConnected) {
        try {
          await backendApi.deleteReview(gameId, reviewId);
        } catch (err) {
          if (err instanceof ApiError) {
            return { ok: false, error: err.message };
          }
          return { ok: false, error: "Failed to delete review." };
        }
      }

<<<<<<< HEAD
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.reviewId !== reviewId),
      }));
=======
      setState((prev) => {
        const nextReviews = prev.reviews.filter((r) => r.reviewId !== reviewId);
        const gameReviews = nextReviews.filter((r) => r.gameId === gameId);
        const avg =
          gameReviews.length > 0
            ? Math.round(
                (gameReviews.reduce((sum, r) => sum + r.rating, 0) /
                  gameReviews.length) *
                  10
              ) / 10
            : 0;
        return {
          ...prev,
          reviews: nextReviews,
          games: prev.games.map((g) =>
            g.gameId === gameId
              ? { ...g, averageRating: avg, reviewCount: gameReviews.length }
              : g
          ),
        };
      });
>>>>>>> upstream/main
      return { ok: true };
    };

    const updateProfile = async (
      patch: Omit<
        UserProfile,
        "userId" | "email" | "memberSince" | "isVerified" | "role" | "computedAge"
      >
    ): Promise<ActionResult<{ computedAge?: number }>> => {
      if (!state.isAuthenticated) {
        return { ok: false, error: "Authentication required." };
      }

      const token = getAuthToken();
      if (token && state.backendConnected) {
        try {
          const res = await backendApi.updateProfile(patch);
          setState((prev) => {
            const oldUsername = prev.user.username;
            const nextUsername = res.data.username || patch.username;
            return {
              ...prev,
              user: {
                ...prev.user,
                ...patch,
                username: nextUsername,
                computedAge: res.data.computedAge,
              },
              reviews:
                oldUsername && oldUsername !== nextUsername
                  ? prev.reviews.map((r) =>
                      r.username === oldUsername
                        ? { ...r, username: nextUsername }
                        : r
                    )
                  : prev.reviews,
            };
          });
          return { ok: true, data: { computedAge: res.data.computedAge } };
        } catch (err) {
          if (err instanceof ApiError) {
            return { ok: false, error: err.message };
          }
          return { ok: false, error: "Failed to save profile changes." };
        }
      }

      setState((prev) => {
        const oldUsername = prev.user.username;
        const nextUsername = patch.username;
        return {
          ...prev,
          user: { ...prev.user, ...patch, computedAge: undefined },
          reviews:
            oldUsername && oldUsername !== nextUsername
              ? prev.reviews.map((r) =>
                  r.username === oldUsername
                    ? { ...r, username: nextUsername }
                    : r
                )
              : prev.reviews,
        };
      });
      return { ok: true };
    };

    const verifyAccount = async (): Promise<void> => {
      if (!state.isAuthenticated) return;

      if (state.backendConnected && getAuthToken()) {
        try {
          const [profileRes, privateData] = await Promise.all([
            backendApi.getProfile(),
            hydratePrivateCollectionsFromBackend(),
          ]);
          setState((prev) => ({
            ...prev,
            user: {
              ...parseBackendUserProfile(profileRes.data, prev.user.role),
              isVerified: true,
            },
            library: privateData.library,
            wishlist: privateData.wishlist,
            orders: privateData.orders,
          }));
          return;
        } catch {
          // Fallback to marking verified in local state.
        }
      }

      setState((prev) => ({
        ...prev,
        user: { ...prev.user, isVerified: true },
      }));
    };

    const login = async (
      identifier: string,
      password: string
    ): Promise<ActionResult<{ requiresVerification: boolean }>> => {
      try {
        const res = await backendApi.login(identifier.trim(), password);
        setAuthToken(res.data.accessToken);

        // Fetch only /users/me pre-2FA; private collections load after 2FA verification completes
        let nextUser: UserProfile = {
          ...EMPTY_USER,
          userId: res.data.user.userId,
          username: res.data.user.username,
          email: res.data.user.email,
          isVerified: Boolean(res.data.user.isVerified),
          role: res.data.user.role,
        };
        try {
          const profileRes = await backendApi.getProfile();
          nextUser = {
            ...parseBackendUserProfile(profileRes.data, res.data.user.role),
            isVerified: Boolean(res.data.user.isVerified),
          };
        } catch {
          // Use summary fields from login response if profile lookup fails.
        }

        const isVerified = Boolean(res.data.user.isVerified);
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          backendConnected: true,
          user: nextUser,
          library: [],
          wishlist: [],
          orders: [],
        }));
        return {
          ok: true,
          data: { requiresVerification: !isVerified },
        };
      } catch (err) {
        if (err instanceof ApiError) {
          return { ok: false, error: err.message };
        }
        if (isNetworkError(err)) {
          const clean = identifier.trim();
          const isEmail = clean.includes("@");
          setAuthToken("offline-preview-token");
          setState((prev) => ({
            ...prev,
            isAuthenticated: true,
            backendConnected: false,
            user: {
              ...SEED_USER,
              username: clean
                ? isEmail
                  ? clean.split("@")[0]
                  : clean.replace(/^@/, "")
                : SEED_USER.username,
              email: isEmail ? clean : SEED_USER.email,
              // Forced per-session 2FA on every login
              isVerified: false,
            },
            library: SEED_LIBRARY,
            wishlist: SEED_WISHLIST,
            orders: SEED_ORDERS,
          }));
          return { ok: true, data: { requiresVerification: true } };
        }
        return { ok: false, error: "Unable to log in right now." };
      }
    };

    const signUp = async (data: SignUpFormInput): Promise<ActionResult> => {
      try {
        const res = await backendApi.register({
          ...data,
          username: data.username.trim().replace(/^@/, ""),
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          surname: data.surname.trim(),
          email: data.email.trim(),
          phone: data.phone.trim(),
          country: data.country.trim(),
        });

        setAuthToken(res.data.accessToken);
        const today = new Date().toISOString().slice(0, 10);

        let hydratedUser: UserProfile = {
          userId: res.data.userId,
          username: res.data.username,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          surname: data.surname.trim(),
          email: res.data.email,
          phone: data.phone.trim(),
          country: data.country.trim(),
          gender: data.gender,
          dateOfBirth: data.dateOfBirth,
          memberSince: today,
          isVerified: false,
          role: res.data.role,
        };

        try {
          const profileRes = await backendApi.getProfile();
          hydratedUser = {
            ...parseBackendUserProfile(profileRes.data, res.data.role),
            isVerified: false,
          };
        } catch {
          // Use registration response fields if profile fetch fails.
        }

        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          backendConnected: true,
          user: hydratedUser,
          library: [],
          wishlist: [],
          orders: [],
        }));
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError) {
          return { ok: false, error: err.message };
        }
        if (isNetworkError(err)) {
          const today = new Date().toISOString().slice(0, 10);
          setAuthToken("offline-preview-token");
          setState((prev) => ({
            ...prev,
            isAuthenticated: true,
            backendConnected: false,
            user: {
              username: data.username.trim().replace(/^@/, ""),
              firstName: data.firstName.trim(),
              lastName: data.lastName.trim(),
              surname: data.surname.trim(),
              email: data.email.trim(),
              phone: data.phone.trim(),
              country: data.country.trim(),
              gender: data.gender,
              dateOfBirth: data.dateOfBirth,
              memberSince: today,
              isVerified: false,
              role: "USER",
            },
            library: [],
            wishlist: [],
            orders: [],
          }));
          return { ok: true };
        }
        return { ok: false, error: "Unable to create account right now." };
      }
    };

    const logout = async (): Promise<void> => {
      const token = getAuthToken();
      if (token && state.backendConnected) {
        try {
          await backendApi.logout();
        } catch {
          // Even if BE logout call fails, strictly purge local session.
        }
      }

      clearAuthToken();
      clearBrowserAuthCookies();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        for (const key of LEGACY_STORAGE_KEYS) {
          window.localStorage.removeItem(key);
        }
        window.sessionStorage.clear();
      } catch {
        // Ignore storage errors.
      }

      setState((prev) => ({
        ...prev,
        isAuthenticated: false,
        user: EMPTY_USER,
        library: [],
        wishlist: [],
        orders: [],
      }));
    };

    return {
      ...state,
      isHydrated,
      setSearchQuery,
      getPublisher,
      getGame,
      getGameReviews,
      getGameRating,
      isOwned,
      isWishlisted,
      loadGameDetail,
      loadPublisherDetail,
      toggleWishlist,
      removeFromWishlist,
      purchaseGame,
      purchaseGames,
      postReview,
      editReview,
      deleteReview,
      updateProfile,
      verifyAccount,
      login,
      signUp,
      logout,
    };
  }, [
    state,
    isHydrated,
    gameMap,
    publisherMap,
    ownedSet,
    wishlistSet,
    reviewsByGameMap,
    ratingByGameMap,
    setSearchQuery,
    loadGameDetail,
    loadPublisherDetail,
    hydratePrivateCollectionsFromBackend,
  ]);

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside a StoreProvider.");
  }
  return ctx;
}
