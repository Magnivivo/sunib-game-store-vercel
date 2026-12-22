"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Cpu,
  Globe,
  HardDrive,
  Heart,
  MemoryStick,
  Monitor,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import { Suspense, useState } from "react";
import { Footer } from "@/components/Footer";
import { GameBannerArt } from "@/components/GameBannerArt";
import { Navbar } from "@/components/Navbar";
import { StarRating } from "@/components/StarRating";
import { formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";

function GameDetailContent() {
  const params = useParams<{ id: string }>();
  const gameId = params?.id ?? "";
  const {
    user,
    getGame,
    getPublisher,
    getGameReviews,
    getGameRating,
    isOwned,
    isWishlisted,
    toggleWishlist,
    postReview,
  } = useStore();

  const game = getGame(gameId);
  const publisher = game ? getPublisher(game.publisherId) : undefined;
  const reviews = game ? getGameReviews(game.id) : [];
  const { average, count } = game ? getGameRating(game.id) : { average: 0, count: 0 };
  const owned = game ? isOwned(game.id) : false;
  const wishlisted = game ? isWishlisted(game.id) : false;

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");

  if (!game) {
    return (
      <div className="flex min-h-screen flex-col bg-[#1e1e20]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col items-center justify-center px-6 py-24 text-center">
          <h1 className="text-2xl font-bold text-white">Game not found</h1>
          <Link
            href="/"
            className="mt-5 rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113]"
          >
            Back to Storefront
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const handlePostReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewNotice("Please write a short review before submitting.");
      return;
    }
    const created = postReview(game.id, rating, comment);
    if (created) {
      setComment("");
      setReviewNotice("Your review has been posted.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-sm text-[#a1a1aa]" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-white">
            Store
          </Link>
          <span>›</span>
          <span>{game.category}</span>
          <span>›</span>
          <span className="font-medium text-white">{game.title}</span>
        </nav>

        {/* Two-column Content */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:gap-7 lg:grid-cols-[1fr_390px]">
          {/* Left Column */}
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
            {/* Banner */}
            <div className="relative overflow-hidden rounded-2xl border border-[#3a3a3d] p-5 sm:p-8 md:min-h-[300px]">
              <GameBannerArt theme={game.artworkTheme} variant="detail" />

              <div className="relative z-10 flex h-full flex-col justify-between gap-12 sm:gap-20">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-black/45 px-3.5 py-1 text-xs font-semibold text-white">
                    {game.category}
                  </span>
                  {publisher && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32]/90 px-3.5 py-1 text-xs font-semibold text-[#34d399]">
                      <Globe className="h-3.5 w-3.5" />
                      {publisher.name} • {publisher.country}
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold tracking-[0.14em] text-[#a5adff] uppercase">
                    PC DIGITAL LICENSE
                  </p>
                  <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                    {game.title}
                  </h1>
                </div>
              </div>
            </div>

            {/* About This Game */}
            <section className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
              <h2 className="text-xl font-bold text-white sm:text-2xl">About This Game</h2>
              <p className="mt-3 text-base leading-relaxed text-[#d4d4d8]">
                {game.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {game.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#343438] px-3.5 py-1 text-xs font-semibold text-[#e4e4e7]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </section>

            {/* System Requirements */}
            <section className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
                <h2 className="text-xl font-bold text-white sm:text-2xl">
                  System Requirements
                </h2>
                <span className="text-xs font-semibold text-[#a1a1aa]">
                  PC Minimum Specs
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <p className="flex items-center gap-2 text-xs text-[#a1a1aa]">
                    <Monitor className="h-4 w-4 text-[#8b95f6]" />
                    OS
                  </p>
                  <p className="mt-1.5 font-semibold text-white">
                    {game.systemRequirements.os}
                  </p>
                </div>
                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <p className="flex items-center gap-2 text-xs text-[#a1a1aa]">
                    <Cpu className="h-4 w-4 text-[#8b95f6]" />
                    Processor
                  </p>
                  <p className="mt-1.5 font-semibold text-white">
                    {game.systemRequirements.processor}
                  </p>
                </div>
                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <p className="flex items-center gap-2 text-xs text-[#a1a1aa]">
                    <MemoryStick className="h-4 w-4 text-[#8b95f6]" />
                    RAM
                  </p>
                  <p className="mt-1.5 font-semibold text-white">
                    {game.systemRequirements.ram}
                  </p>
                </div>
                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <p className="flex items-center gap-2 text-xs text-[#a1a1aa]">
                    <SlidersHorizontal className="h-4 w-4 text-[#8b95f6]" />
                    GPU
                  </p>
                  <p className="mt-1.5 font-semibold text-white">
                    {game.systemRequirements.gpu}
                  </p>
                </div>
                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4 sm:col-span-2">
                  <p className="flex items-center gap-2 text-xs text-[#a1a1aa]">
                    <HardDrive className="h-4 w-4 text-[#8b95f6]" />
                    Storage
                  </p>
                  <p className="mt-1.5 font-semibold text-white">
                    {game.systemRequirements.storage}
                  </p>
                </div>
              </div>
            </section>

            {/* Community Reviews */}
            <section className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Community Reviews
                  </h2>
                  <p className="mt-1 text-sm text-[#a1a1aa]">
                    Verified player feedback from the Sunib Game Store community.
                  </p>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-[#3f3f46] bg-[#202022] px-4 py-2.5">
                  <span className="text-3xl font-extrabold text-white">
                    {count > 0 ? average.toFixed(1) : "—"}
                  </span>
                  <div>
                    <StarRating value={average} size="sm" />
                    <p className="text-xs text-[#a1a1aa]">
                      {count} {count === 1 ? "Review" : "Reviews"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Write a Review */}
              <form
                onSubmit={handlePostReview}
                className="mt-6 rounded-xl border border-[#3a3a3d] bg-[#202022] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-bold text-white">
                    Write a Review as @{user.username}
                  </p>
                  <StarRating
                    value={rating}
                    size="md"
                    interactive
                    onChange={setRating}
                  />
                </div>

                <label
                  htmlFor="review-text"
                  className="mt-4 block text-xs font-medium text-[#a1a1aa]"
                >
                  Your review
                </label>
                <textarea
                  id="review-text"
                  rows={3}
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    if (reviewNotice) setReviewNotice("");
                  }}
                  placeholder="Share your thoughts on gameplay, performance, and story..."
                  className="mt-1.5 w-full rounded-xl border border-[#44444a] bg-[#28282b] p-3.5 text-base text-[#f5f5f7] placeholder-[#8b8b94] outline-none focus:border-[#8b95f6] sm:text-sm"
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#34d399]">{reviewNotice}</p>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl bg-[#9aa3ff] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#b0b8ff]"
                  >
                    Post Review
                  </button>
                </div>
              </form>

              {/* Review List */}
              <div className="mt-5 flex flex-col gap-3">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2e3262] text-xs font-bold text-[#e0e7ff]">
                          {rev.initials}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-white">
                            @{rev.username}
                          </p>
                          <p className="text-xs text-[#a1a1aa]">{rev.createdAt}</p>
                        </div>
                      </div>
                      <StarRating value={rev.rating} size="sm" />
                    </div>
                    <p className="mt-3 break-words text-sm text-[#e4e4e7]">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
            {/* Purchase Card */}
            <div className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-6">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm text-[#a1a1aa]">Digital License</span>
                <span className="text-3xl font-extrabold text-white">
                  {formatPrice(game.price)}
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-3">
                {owned ? (
                  <Link
                    href={`/library?game=${game.id}`}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#10b981] px-5 text-sm font-bold text-[#052e20] transition-colors hover:bg-[#34d399]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    In Library — Open
                  </Link>
                ) : (
                  <Link
                    href={`/checkout/${game.id}`}
                    className="inline-flex h-12 items-center justify-center rounded-xl bg-[#ffd000] px-5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
                  >
                    {game.price === 0
                      ? "Claim Free License"
                      : `Buy Now — ${formatPrice(game.price)}`}
                  </Link>
                )}

                {!owned && (
                  <button
                    type="button"
                    onClick={() => toggleWishlist(game.id)}
                    className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border px-5 text-sm font-semibold transition-colors ${
                      wishlisted
                        ? "border-[#6366f1] bg-[#26294a] text-[#a5adff]"
                        : "border-[#44444a] bg-[#2b2b2e] text-[#f5f5f7] hover:border-[#60606b]"
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${wishlisted ? "fill-[#8b95f6]" : ""}`}
                    />
                    {wishlisted ? (
                      <>
                        Wishlisted <Check className="h-4 w-4" />
                      </>
                    ) : (
                      "Add to Wishlist"
                    )}
                  </button>
                )}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[#a1a1aa]">
                Direct single-game checkout. Instant digital license delivery to your library.
              </p>

              {owned && (
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#34d399]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Owned on @{user.username}
                </div>
              )}
            </div>

            {/* Publisher Card */}
            {publisher && (
              <Link
                href={`/publishers/${publisher.id}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 transition-colors hover:border-[#60606b]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#2e3262] text-base font-bold text-[#e0e7ff]">
                    {publisher.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-[#a1a1aa]">Published by</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="truncate text-base font-bold text-white">
                        {publisher.name}
                      </span>
                      <span className="shrink-0 rounded-full border border-[#1f6b56] bg-[#143d32] px-2 py-0.5 text-[11px] font-semibold text-[#34d399]">
                        {publisher.country}
                      </span>
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#a1a1aa] transition-transform group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            )}
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function GameDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#1e1e20]" />}>
      <GameDetailContent />
    </Suspense>
  );
}
