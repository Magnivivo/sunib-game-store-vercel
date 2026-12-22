"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getInitials } from "./format";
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
  Game,
  LibraryItem,
  OrderItem,
  PaymentMethod,
  Publisher,
  Review,
  UserProfile,
  WishlistItem,
} from "./types";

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
  purchaseGame: (gameId: string, paymentMethod: PaymentMethod) => OrderItem | null;
  postReview: (gameId: string, rating: number, comment: string) => Review | null;
  updateProfile: (patch: Partial<Omit<UserProfile, "email" | "memberSince" | "verified">>) => void;
  verifyAccount: () => void;
  login: (identifier: string) => void;
  signUp: (data: Omit<UserProfile, "memberSince" | "verified">) => void;
  logout: () => void;
}

const STORAGE_KEY = "sunib_game_store_state_v1";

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
      state.publishers.find((p) => p.id === publisherId);

    const getGame = (gameId: string) =>
      state.games.find((g) => g.id === gameId);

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
      paymentMethod: PaymentMethod
    ): OrderItem | null => {
      const game = state.games.find((g) => g.id === gameId);
      if (!game) return null;
      const publisher = state.publishers.find((p) => p.id === game.publisherId);
      const today = new Date().toISOString().slice(0, 10);
      const order: OrderItem = {
        id: `ORD-${today.replace(/-/g, "")}-${String(state.orders.length + 1).padStart(3, "0")}`,
        gameId: game.id,
        gameTitle: game.title,
        publisherName: publisher?.name ?? "Unknown",
        amount: game.price,
        paymentMethod,
        status: "Paid",
        createdAt: today,
      };

      setState((prev) => {
        const alreadyOwned = prev.library.some((l) => l.gameId === gameId);
        return {
          ...prev,
          library: alreadyOwned
            ? prev.library
            : [{ gameId, purchasedAt: today, status: "Ready" }, ...prev.library],
          wishlist: prev.wishlist.filter((w) => w.gameId !== gameId),
          orders: [order, ...prev.orders],
        };
      });

      return order;
    };

    const postReview = (
      gameId: string,
      rating: number,
      comment: string
    ): Review | null => {
      const trimmed = comment.trim();
      if (!trimmed || rating < 1 || rating > 5) return null;
      const today = new Date().toISOString().slice(0, 10);
      const review: Review = {
        id: `rev-${gameId}-${Date.now()}`,
        gameId,
        username: state.user.username,
        initials: getInitials(`${state.user.firstName} ${state.user.lastName}`),
        rating,
        comment: trimmed,
        createdAt: today,
      };
      setState((prev) => ({
        ...prev,
        reviews: [
          review,
          ...prev.reviews.filter(
            (r) => !(r.gameId === gameId && r.username === prev.user.username)
          ),
        ],
      }));
      return review;
    };

    const updateProfile = (
      patch: Partial<Omit<UserProfile, "email" | "memberSince" | "verified">>
    ) => {
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, ...patch },
      }));
    };

    const verifyAccount = () => {
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, verified: true },
      }));
    };

    const login = (identifier: string) => {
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

    const signUp = (data: Omit<UserProfile, "memberSince" | "verified">) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: {
          ...data,
          username: data.username.replace(/^@/, ""),
          memberSince: today,
          verified: false,
        },
      }));
    };

    const logout = () => {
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
