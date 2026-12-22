"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { clearAuthToken, setAuthToken } from "./api";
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
  const discountAmount =
    Math.round(((licensePrice * normalizedDiscount) / 100) * 100) / 100;
  const discountedPrice = licensePrice - discountAmount;
  const taxAmount = Math.round(discountedPrice * TAX_RATE * 100) / 100;
  const totalAmount = Math.round((discountedPrice + taxAmount) * 100) / 100;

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

interface StoreState {
  isAuthenticated: boolean;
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
  setSearchQuery: (query: string) => void;
  getPublisher: (publisherId: string) => Publisher | undefined;
  getGame: (gameId: string) => Game | undefined;
  getGameReviews: (gameId: string) => Review[];
  getGameRating: (gameId: string) => { average: number; count: number };
  isOwned: (gameId: string) => boolean;
  isWishlisted: (gameId: string) => boolean;
  toggleWishlist: (gameId: string) => void;
  removeFromWishlist: (gameId: string) => void;
  purchaseGame: (
    gameId: string,
    paymentMethod: PaymentMethod,
    paymentDetails?: PaymentDetails
  ) => OrderItem | null;
  postReview: (gameId: string, rating: number, comment: string) => Review | null;
  editReview: (
    gameId: string,
    reviewId: string,
    rating: number,
    comment: string
  ) => Review | null;
  deleteReview: (gameId: string, reviewId: string) => boolean;
  updateProfile: (
    patch: Partial<Omit<UserProfile, "email" | "memberSince" | "isVerified" | "role">>
  ) => void;
  verifyAccount: () => void;
  login: (identifier: string, accessToken?: string) => void;
  signUp: (
    data: Omit<UserProfile, "memberSince" | "isVerified" | "role">,
    accessToken?: string
  ) => void;
  logout: () => void;
}

const STORAGE_KEY = "sunib_game_store_state_v2";

const DEFAULT_STATE: StoreState = {
  isAuthenticated: true,
  user: SEED_USER,
  games: SEED_GAMES,
  publishers: SEED_PUBLISHERS,
  reviews: SEED_REVIEWS,
  library: SEED_LIBRARY,
  wishlist: SEED_WISHLIST,
  orders: SEED_ORDERS,
  searchQuery: "",
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoreState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<StoreState>;
          setState((prev) => ({
            ...prev,
            isAuthenticated:
              typeof parsed.isAuthenticated === "boolean"
                ? parsed.isAuthenticated
                : prev.isAuthenticated,
            user: parsed.user ?? prev.user,
            reviews: Array.isArray(parsed.reviews)
              ? parsed.reviews
              : prev.reviews,
            library: Array.isArray(parsed.library)
              ? parsed.library
              : prev.library,
            wishlist: Array.isArray(parsed.wishlist)
              ? parsed.wishlist
              : prev.wishlist,
            orders: Array.isArray(parsed.orders) ? parsed.orders : prev.orders,
          }));
        }
      } catch {
        // Ignore corrupt local storage and use seed state.
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const toPersist = {
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        reviews: state.reviews,
        library: state.library,
        wishlist: state.wishlist,
        orders: state.orders,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
    } catch {
      // Ignore storage quota errors.
    }
  }, [
    hydrated,
    state.isAuthenticated,
    state.user,
    state.reviews,
    state.library,
    state.wishlist,
    state.orders,
  ]);

  const value = useMemo<StoreContextValue>(() => {
    const getPublisher = (publisherId: string) =>
      state.publishers.find((p) => p.publisherId === publisherId);

    const getGame = (gameId: string) =>
      state.games.find((g) => g.gameId === gameId);

    const getGameReviews = (gameId: string) =>
      state.reviews
        .filter((r) => r.gameId === gameId)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    const getGameRating = (gameId: string) => {
      const list = state.reviews.filter((r) => r.gameId === gameId);
      if (list.length === 0) return { average: 0, count: 0 };
      const sum = list.reduce((acc, r) => acc + r.rating, 0);
      return {
        average: Math.round((sum / list.length) * 10) / 10,
        count: list.length,
      };
    };

    const isOwned = (gameId: string) =>
      state.library.some((item) => item.gameId === gameId);

    const isWishlisted = (gameId: string) =>
      state.wishlist.some((item) => item.gameId === gameId);

    const setSearchQuery = (searchQuery: string) =>
      setState((prev) => ({ ...prev, searchQuery }));

    const toggleWishlist = (gameId: string) => {
      setState((prev) => {
        const exists = prev.wishlist.some((w) => w.gameId === gameId);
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
    };

    const removeFromWishlist = (gameId: string) => {
      setState((prev) => ({
        ...prev,
        wishlist: prev.wishlist.filter((w) => w.gameId !== gameId),
      }));
    };

    const purchaseGame = (
      gameId: string,
      paymentMethod: PaymentMethod,
      _paymentDetails?: PaymentDetails
    ): OrderItem | null => {
      const game = state.games.find((g) => g.gameId === gameId);
      if (!game) return null;
      if (state.library.some((l) => l.gameId === gameId)) return null;

      const publisher = state.publishers.find(
        (p) => p.publisherId === game.publisherId
      );
      const pricing = calculateCheckoutPricing(
        game.price,
        game.discountPercent ?? 0
      );
      const today = new Date().toISOString().slice(0, 10);
      const order: OrderItem = {
        orderId: `ORD-${today.replace(/-/g, "")}-${String(
          state.orders.length + 1
        ).padStart(3, "0")}`,
        gameId: game.gameId,
        gameTitle: game.title,
        publisherName: publisher?.name ?? "Unknown",
        amountPaid: pricing.totalAmount,
        paymentMethod,
        status: "PAID",
        purchasedAt: today,
      };

      setState((prev) => ({
        ...prev,
        library: [
          { gameId, purchasedAt: today, status: "Ready" },
          ...prev.library,
        ],
        wishlist: prev.wishlist.filter((w) => w.gameId !== gameId),
        orders: [order, ...prev.orders],
      }));

      return order;
    };

    const postReview = (
      gameId: string,
      rating: number,
      comment: string
    ): Review | null => {
      const trimmed = comment.trim();
      if (!state.isAuthenticated) return null;
      if (!state.library.some((item) => item.gameId === gameId)) return null;
      if (
        state.reviews.some(
          (r) => r.gameId === gameId && r.username === state.user.username
        )
      ) {
        return null;
      }
      if (!trimmed || rating < 1 || rating > 5) return null;

      const today = new Date().toISOString().slice(0, 10);
      const review: Review = {
        reviewId: `rev_${gameId}_${Date.now()}`,
        gameId,
        username: state.user.username,
        rating,
        comment: trimmed,
        createdAt: today,
      };
      setState((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
      }));
      return review;
    };

    const editReview = (
      gameId: string,
      reviewId: string,
      rating: number,
      comment: string
    ): Review | null => {
      const trimmed = comment.trim();
      if (!state.isAuthenticated) return null;
      if (!state.library.some((item) => item.gameId === gameId)) return null;
      if (!trimmed || rating < 1 || rating > 5) return null;

      const existing = state.reviews.find(
        (r) => r.gameId === gameId && r.reviewId === reviewId
      );
      if (!existing || existing.username !== state.user.username) {
        return null;
      }

      const updated: Review = {
        ...existing,
        rating,
        comment: trimmed,
      };
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.reviewId === reviewId ? updated : r
        ),
      }));
      return updated;
    };

    const deleteReview = (gameId: string, reviewId: string): boolean => {
      if (!state.isAuthenticated) return false;
      const existing = state.reviews.find(
        (r) => r.gameId === gameId && r.reviewId === reviewId
      );
      if (!existing || existing.username !== state.user.username) {
        return false;
      }

      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.reviewId !== reviewId),
      }));
      return true;
    };

    const updateProfile = (
      patch: Partial<
        Omit<UserProfile, "email" | "memberSince" | "isVerified" | "role">
      >
    ) => {
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, ...patch },
      }));
    };

    const verifyAccount = () => {
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, isVerified: true },
      }));
    };

    const login = (identifier: string, accessToken?: string) => {
      if (accessToken) {
        setAuthToken(accessToken);
      }
      setState((prev) => {
        const clean = identifier.trim();
        const isEmail = clean.includes("@");
        return {
          ...prev,
          isAuthenticated: true,
          user: {
            ...prev.user,
            username: clean
              ? isEmail
                ? clean.split("@")[0]
                : clean.replace(/^@/, "")
              : prev.user.username,
            email: isEmail ? clean : prev.user.email,
          },
        };
      });
    };

    const signUp = (
      data: Omit<UserProfile, "memberSince" | "isVerified" | "role">,
      accessToken?: string
    ) => {
      if (accessToken) {
        setAuthToken(accessToken);
      }
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: {
          ...data,
          username: data.username.replace(/^@/, ""),
          memberSince: today,
          isVerified: false,
          role: "USER",
        },
      }));
    };

    const logout = () => {
      clearAuthToken();
      setState((prev) => ({ ...prev, isAuthenticated: false }));
    };

    return {
      ...state,
      setSearchQuery,
      getPublisher,
      getGame,
      getGameReviews,
      getGameRating,
      isOwned,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      purchaseGame,
      postReview,
      editReview,
      deleteReview,
      updateProfile,
      verifyAccount,
      login,
      signUp,
      logout,
    };
  }, [state]);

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
