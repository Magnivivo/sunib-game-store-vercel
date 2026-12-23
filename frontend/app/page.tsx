"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Globe } from "lucide-react";
import { useMemo, useState } from "react";
import { Footer } from "@/components/Footer";
import { GameBannerArt } from "@/components/GameBannerArt";
import { GameCard } from "@/components/GameCard";
import { Navbar } from "@/components/Navbar";
import { StorefrontSkeleton } from "@/components/PageSkeleton";
import { formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { GameCategory, GameSortMode } from "@/lib/types";

type PriceFilter = "all" | "free" | "paid";

export default function StorefrontPage() {
  const { isHydrated, games, publishers, searchQuery, getPublisher, getGameRating } =
    useStore();
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | GameCategory
  >("All");
  const [showCategories, setShowCategories] = useState(false);
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [sortMode, setSortMode] = useState<GameSortMode>("highest_rated");

  const featuredGame = useMemo(
    () => games.find((g) => g.featured) ?? games[0],
    [games]
  );
  const featuredPublisher = featuredGame
    ? getPublisher(featuredGame.publisherId)
    : undefined;

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          games
            .flatMap((g) => [g.category, ...(g.tags ?? [])])
            .filter(Boolean)
        )
      ).sort(),
    [games]
  );

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = games.filter((game) => {
      const pub = getPublisher(game.publisherId);
      const matchesSearch =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.category.toLowerCase().includes(q) ||
        (pub?.name.toLowerCase().includes(q) ?? false) ||
        (pub?.country.toLowerCase().includes(q) ?? false);

      const matchesCategory =
        selectedCategory === "All" ||
        game.category.toLowerCase() === selectedCategory.toLowerCase() ||
        (game.tags ?? []).some(
          (tag) => tag.toLowerCase() === selectedCategory.toLowerCase()
        );

      const matchesPrice =
        priceFilter === "all" ||
        (priceFilter === "free" && game.price === 0) ||
        (priceFilter === "paid" && game.price > 0);

      return matchesSearch && matchesCategory && matchesPrice;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      if (sortMode === "highest_rated") {
        return getGameRating(b.gameId).average - getGameRating(a.gameId).average;
      }
      if (sortMode === "newest") {
        return (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "");
      }
      if (sortMode === "price_asc") return a.price - b.price;
      return b.price - a.price;
    });
  }, [
    games,
    searchQuery,
    selectedCategory,
    priceFilter,
    sortMode,
    getPublisher,
    getGameRating,
  ]);

  if (!isHydrated) {
    return <StorefrontSkeleton />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        {/* Heading */}
        <section>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Storefront
          </h1>
          <p className="mt-1.5 text-sm text-[#a1a1aa] sm:text-base">
            Discover PC games and the studios behind them.
          </p>
        </section>

        {/* Featured Hero Banner */}
        {featuredGame && (
          <section className="relative mt-6 overflow-hidden rounded-2xl border border-[#3a3a3d] p-5 sm:mt-7 sm:p-8 md:p-11">
            <GameBannerArt
              theme={featuredGame.artworkTheme}
              variant="hero"
              imageUrl={featuredGame.promoImageUrl ?? featuredGame.thumbnailUrl}
              alt={featuredGame.title}
            />

            <div className="relative z-10 flex min-h-[220px] flex-col justify-between sm:min-h-[260px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32]/90 px-3.5 py-1.5 text-xs font-semibold text-[#34d399]">
                  <Globe className="h-3.5 w-3.5" />
                  {featuredPublisher
                    ? `${featuredPublisher.name} • ${featuredPublisher.country}`
                    : "Featured Studio"}
                </span>
<<<<<<< HEAD
                <span className="rounded-full bg-[#2b2b2f]/90 px-4 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
                  {formatPrice(featuredGame.price)}
                </span>
=======
                <div className="flex items-center gap-2">
                  {(featuredGame.discountPercent ?? 0) > 0 && (
                    <span className="rounded-full bg-[#ffd000] px-3 py-1.5 text-xs font-extrabold text-[#111113]">
                      -{featuredGame.discountPercent}%
                    </span>
                  )}
                  <span className="rounded-full bg-[#2b2b2f]/90 px-4 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
                    {formatPrice(featuredGame.price)}
                  </span>
                </div>
>>>>>>> upstream/main
              </div>

              <div className="mt-8 flex flex-col items-start justify-between gap-5 sm:mt-14 sm:gap-6 md:flex-row md:items-end">
                <div className="max-w-xl">
                  <p className="text-xs font-bold tracking-[0.14em] text-[#a5adff] uppercase">
                    {featuredGame.category} • {featuredGame.licenseType}
                  </p>
                  <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                    {featuredGame.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#d4d4d8] sm:text-base">
<<<<<<< HEAD
                    {featuredGame.shortDescription} — Step into a richly detailed historical world crafted by {featuredPublisher?.name ?? "the studio"} with direct creator support and instant library delivery.
=======
                    {featuredGame.description || featuredGame.shortDescription}
>>>>>>> upstream/main
                  </p>
                </div>

                <Link
                  href={`/games/${featuredGame.gameId}`}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#ffd000] px-7 py-3.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400] sm:w-auto"
                >
                  View Game
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Browse PC games */}
        <section className="mt-11">
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Browse PC games
          </h2>

          {/* Filter Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setShowCategories(false);
                }}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  selectedCategory === "All" && !showCategories
                    ? "bg-[#9aa3ff] text-[#111113]"
                    : "border border-[#3f3f46] bg-[#28282b] text-[#d4d4d8] hover:border-[#60606b]"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setShowCategories((prev) => !prev)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  showCategories || selectedCategory !== "All"
                    ? "border border-[#8b95f6] bg-[#2d304d] text-[#c7d2fe]"
                    : "border border-[#3f3f46] bg-[#28282b] text-[#d4d4d8] hover:border-[#60606b]"
                }`}
              >
                Categories
              </button>

              {showCategories && (
                <div className="flex flex-wrap items-center gap-2 pl-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                        selectedCategory === cat
                          ? "bg-[#9aa3ff] text-[#111113]"
                          : "border border-[#3f3f46] bg-[#262628] text-[#d4d4d8] hover:border-[#60606b]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-lg border border-[#3f3f46] bg-[#262628] p-1">
                {(["all", "free", "paid"] as PriceFilter[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPriceFilter(mode)}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                      priceFilter === mode
                        ? "bg-[#1a1a1c] text-white"
                        : "text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as GameSortMode)}
                aria-label="Sort games"
                className="h-9 cursor-pointer rounded-lg border border-[#3f3f46] bg-[#262628] px-3 pr-8 text-base font-medium text-[#f5f5f7] outline-none transition-colors focus:border-[#8b95f6] sm:text-sm"
              >
                <option value="highest_rated">Highest Rated</option>
                <option value="title_asc">Title: A to Z</option>
                <option value="newest">Newest Releases</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Game Grid */}
          {filteredGames.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-12 text-center">
              <p className="text-base font-medium text-[#d4d4d8]">
                No games match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setPriceFilter("all");
                  setShowCategories(false);
                }}
                className="mt-4 cursor-pointer rounded-lg bg-[#ffd000] px-4 py-2 text-sm font-semibold text-[#111113]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredGames.map((game) => (
                <GameCard key={game.gameId} game={game} />
              ))}
            </div>
          )}
        </section>

        {/* SDG 8 Studio Spotlight */}
        <section className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">
                SDG 8 Studio Spotlight
              </h2>
              <p className="mt-1 text-sm text-[#a1a1aa]">
                Discover the creative studios and regions behind every title in the catalog.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32]/90 px-3.5 py-1.5 text-xs font-semibold text-[#34d399]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Creative Economy Partners
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
            {publishers.map((pub) => (
              <Link
                key={pub.publisherId}
                href={`/publishers/${pub.publisherId}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#3a3a3d] bg-[#28282b] p-4 transition-colors hover:border-[#60606b] sm:p-5"
              >
                <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white sm:h-12 sm:w-12 sm:text-base ${
                      pub.accentColor === "emerald"
                        ? "bg-[#155346] text-[#6ee7b7]"
                        : "bg-[#2e3262] text-[#e0e7ff]"
                    }`}
                  >
                    {pub.code}
                  </span>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="truncate text-base font-bold text-white sm:text-lg">
                      {pub.name}
                    </span>
                    <span className="shrink-0 rounded-full border border-[#1f6b56] bg-[#143d32] px-2.5 py-0.5 text-xs font-semibold text-[#34d399]">
                      {pub.country}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#a1a1aa] transition-transform group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
