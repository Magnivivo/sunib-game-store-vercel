"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Cpu,
  Globe,
  HardDrive,
  Heart,
  Lock,
  MemoryStick,
  Monitor,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Footer } from "@/components/Footer";
import { GameBannerArt } from "@/components/GameBannerArt";
import { Navbar } from "@/components/Navbar";
import { GameDetailSkeleton } from "@/components/PageSkeleton";
import { StarRating } from "@/components/StarRating";
import { formatPrice, getInitials } from "@/lib/format";
import { useStore } from "@/lib/store";

function GameDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const gameId = params?.id ?? "";
  const {
    isHydrated,
    isAuthenticated,
    user,
    getGame,
    getPublisher,
    getGameReviews,
    getGameRating,
    isOwned,
    isWishlisted,
    loadGameDetail,
    toggleWishlist,
    postReview,
    editReview,
    deleteReview,
  } = useStore();

  useEffect(() => {
    setSelectedImageUrl(null);
    if (isHydrated && gameId) {
      void loadGameDetail(gameId);
    }
  }, [isHydrated, gameId, loadGameDetail]);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [isReviewBusy, setIsReviewBusy] = useState(false);

  // Inline edit state for user's own review
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);

  if (!isHydrated) {
    return <GameDetailSkeleton />;
  }

  const game = getGame(gameId);
  const publisher = game ? getPublisher(game.publisherId) : undefined;
  const reviews = game ? getGameReviews(game.gameId) : [];
  const { average, count } = game
    ? getGameRating(game.gameId)
    : { average: 0, count: 0 };
  const owned = game ? isOwned(game.gameId) : false;
  const wishlisted = game ? isWishlisted(game.gameId) : false;
  const myReview =
    isAuthenticated && owned
      ? reviews.find((r) => r.username === user.username)
      : undefined;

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

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      router.push("/auth");
      return;
    }
    if (!user.isVerified) {
      router.push("/verify");
      return;
    }
    await toggleWishlist(game.gameId);
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");
    setReviewNotice("");
    if (!owned) {
      setReviewError("You must own this game in your library to post a review.");
      return;
    }
    if (!comment.trim()) {
      setReviewError("Please write a short review before submitting.");
      return;
    }
    setIsReviewBusy(true);
    const res = await postReview(game.gameId, rating, comment);
    setIsReviewBusy(false);
    if (!res.ok) {
      setReviewError(res.error ?? "Failed to post review.");
      return;
    }
    setComment("");
    setReviewNotice("Your review has been posted.");
  };

  const handleStartEdit = (revId: string, curRating: number, curComment: string) => {
    setEditingReviewId(revId);
    setEditRating(curRating);
    setEditComment(curComment);
    setReviewNotice("");
    setReviewError("");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReviewId || !editComment.trim()) return;
    setIsReviewBusy(true);
    const res = await editReview(game.gameId, editingReviewId, editRating, editComment);
    setIsReviewBusy(false);
    if (!res.ok) {
      setReviewError(res.error ?? "Failed to update review.");
      return;
    }
    setEditingReviewId(null);
    setReviewNotice("Your review has been updated.");
  };

  const handleDeleteOwnReview = async (revId: string) => {
    setIsReviewBusy(true);
    const res = await deleteReview(game.gameId, revId);
    setIsReviewBusy(false);
    if (!res.ok) {
      setReviewError(res.error ?? "Failed to delete review.");
      return;
    }
    setEditingReviewId(null);
    setReviewNotice("Your review has been deleted.");
  };

  const rawGalleryImages = game.images ?? [];
  const realGalleryImages = rawGalleryImages.filter(
    (img) => !img.imagePath.trim().startsWith("/assets/images/defaults/")
  );
  const galleryImages =
    realGalleryImages.length > 0 ? realGalleryImages : [];
  const heroImageUrl =
    selectedImageUrl ?? galleryImages[0]?.imagePath ?? game.thumbnailUrl;

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumb */}
        <nav
          className="flex flex-wrap items-center gap-2 text-sm text-[#a1a1aa]"
          aria-label="Breadcrumb"
        >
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
              <GameBannerArt
                theme={game.artworkTheme}
                variant="detail"
                imageUrl={heroImageUrl}
                alt={game.title}
              />

              <div className="relative z-10 flex h-full flex-col justify-between gap-12 sm:gap-20">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-black/45 px-3.5 py-1 text-xs font-semibold text-white">
                    {game.category}
                  </span>
                  {(game.discountPercent ?? 0) > 0 && (
                    <span className="rounded-full bg-[#ffd000] px-3 py-1 text-xs font-extrabold text-[#111113]">
                      -{game.discountPercent}% PROMO
                    </span>
                  )}
                  {publisher && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32]/90 px-3.5 py-1 text-xs font-semibold text-[#34d399]">
                      <Globe className="h-3.5 w-3.5" />
                      {publisher.name} • {publisher.country}
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold tracking-[0.14em] text-[#a5adff] uppercase">
                    {game.licenseType}
                  </p>
                  <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                    {game.title}
                  </h1>
                </div>
              </div>
            </div>

            {/* Neon Game Image Gallery Switcher */}
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {galleryImages.map((img) => {
                  const isActive = heroImageUrl === img.imagePath;
                  return (
                    <button
                      key={img.imageId}
                      type="button"
                      onClick={() => setSelectedImageUrl(img.imagePath)}
                      className={`relative h-16 w-28 shrink-0 cursor-pointer overflow-hidden rounded-xl border transition-all ${
                        isActive
                          ? "border-[#ffd000] ring-2 ring-[#ffd000]/40"
                          : "border-[#3a3a3d] opacity-75 hover:opacity-100"
                      }`}
                    >
                      <GameBannerArt
                        theme={game.artworkTheme}
                        variant="thumb"
                        imageUrl={img.imagePath}
                        alt={`${game.title} screenshot ${img.displayOrder}`}
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {/* About This Game */}
            <section className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                About This Game
              </h2>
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
                    Verified player feedback from owners of this title.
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

              {/* Write a Review — strictly gated to authenticated, 2FA-verified owners who haven't reviewed yet */}
              {!isAuthenticated ? (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3a3a3d] bg-[#202022] p-4 text-sm text-[#a1a1aa]">
                  <span className="inline-flex items-center gap-2">
                    <Lock className="h-4 w-4 text-[#a5adff]" />
                    Log in and own this game in your library to post a review.
                  </span>
                  <Link
                    href="/auth"
                    className="rounded-lg bg-[#ffd000] px-4 py-1.5 text-xs font-bold text-[#111113]"
                  >
                    Log In
                  </Link>
                </div>
              ) : !user.isVerified ? (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#92400e] bg-[#3b2610]/50 p-4 text-sm text-[#fde68a]">
                  <span className="inline-flex items-center gap-2">
                    <Lock className="h-4 w-4 text-[#fbbf24]" />
                    Complete 2FA email verification for this session to post or manage reviews.
                  </span>
                  <Link
                    href="/verify"
                    className="rounded-lg bg-[#ffd000] px-4 py-1.5 text-xs font-bold text-[#111113]"
                  >
                    Verify Session
                  </Link>
                </div>
              ) : !owned ? (
                <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#3a3a3d] bg-[#202022] p-4 text-sm text-[#a1a1aa]">
                  <Lock className="h-4 w-4 shrink-0 text-[#fbbf24]" />
                  <span>
                    Only verified owners can write a review. Purchase or claim{" "}
                    <strong className="text-white">{game.title}</strong> to share your review.
                  </span>
                </div>
              ) : !myReview ? (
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
                    Your review <span className="text-[#f87171]">*</span>
                  </label>
                  <textarea
                    id="review-text"
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => {
                      setComment(e.target.value);
                      if (reviewNotice) setReviewNotice("");
                      if (reviewError) setReviewError("");
                    }}
                    placeholder="Share your thoughts on gameplay, performance, and story..."
                    className="mt-1.5 w-full rounded-xl border border-[#44444a] bg-[#28282b] p-3.5 text-base text-[#f5f5f7] placeholder-[#8b8b94] outline-none focus:border-[#8b95f6] sm:text-sm"
                  />

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {reviewError && (
                        <p className="text-xs text-[#f87171]">{reviewError}</p>
                      )}
                      {reviewNotice && (
                        <p className="text-xs text-[#34d399]">{reviewNotice}</p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={isReviewBusy}
                      className="cursor-pointer rounded-xl bg-[#9aa3ff] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#b0b8ff] disabled:opacity-60"
                    >
                      {isReviewBusy ? "Posting..." : "Post Review"}
                    </button>
                  </div>
                </form>
              ) : null}

              {reviewError && myReview && (
                <p className="mt-4 text-xs text-[#f87171]">{reviewError}</p>
              )}
              {reviewNotice && myReview && (
                <p className="mt-4 text-xs text-[#34d399]">{reviewNotice}</p>
              )}

              {/* Review List */}
              <div className="mt-5 flex flex-col gap-3">
                {reviews.map((rev) => {
                  const isOwnReview =
                    isAuthenticated && owned && rev.username === user.username;
                  const isEditingThis =
                    isOwnReview && editingReviewId === rev.reviewId;

                  return (
                    <article
                      key={rev.reviewId}
                      className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2e3262] text-xs font-bold text-[#e0e7ff]">
                            {getInitials(rev.username)}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-white">
                                @{rev.username}
                              </p>
                              {isOwnReview && (
                                <span className="rounded-full bg-[#2e3262] px-2 py-0.5 text-[10px] font-semibold text-[#c7d2fe]">
                                  Your Review
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#a1a1aa]">
                              {rev.createdAt}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <StarRating value={rev.rating} size="sm" />
                          {isOwnReview && !isEditingThis && (
                            <div className="ml-2 flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isReviewBusy}
                                onClick={() =>
                                  handleStartEdit(
                                    rev.reviewId,
                                    rev.rating,
                                    rev.comment
                                  )
                                }
                                aria-label="Edit your review"
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3f3f46] bg-[#28282b] text-[#a1a1aa] transition-colors hover:border-[#8b95f6] hover:text-white"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isReviewBusy}
                                onClick={() =>
                                  handleDeleteOwnReview(rev.reviewId)
                                }
                                aria-label="Delete your review"
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3f3f46] bg-[#28282b] text-[#a1a1aa] transition-colors hover:border-[#ef4444] hover:text-[#f87171]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {isEditingThis ? (
                        <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
                          <StarRating
                            value={editRating}
                            size="md"
                            interactive
                            onChange={setEditRating}
                          />
                          <textarea
                            rows={3}
                            required
                            value={editComment}
                            onChange={(e) => setEditComment(e.target.value)}
                            className="w-full rounded-xl border border-[#44444a] bg-[#28282b] p-3 text-sm text-[#f5f5f7] outline-none focus:border-[#8b95f6]"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingReviewId(null)}
                              className="cursor-pointer rounded-lg border border-[#44444a] px-4 py-1.5 text-xs font-semibold text-[#d4d4d8] hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={isReviewBusy}
                              className="cursor-pointer rounded-lg bg-[#9aa3ff] px-4 py-1.5 text-xs font-bold text-[#111113] hover:bg-[#b0b8ff] disabled:opacity-60"
                            >
                              Save Changes
                            </button>
                          </div>
                        </form>
                      ) : (
                        <p className="mt-3 break-words text-sm text-[#e4e4e7]">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      )}
                    </article>
                  );
                })}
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
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="inline-flex h-12 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#3f3f46] bg-[#2e2e33] px-5 text-sm font-bold text-[#8b8b94] opacity-75"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#6b7280]" />
                    In Library
                  </button>
                ) : (
                  <Link
                    href={isAuthenticated ? `/checkout/${game.gameId}` : "/auth"}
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
                    onClick={handleToggleWishlist}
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
                Direct checkout with instant digital license delivery to your
                library.
              </p>

              {owned && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#34d399]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Owned on @{user.username}
                  </span>
                  <Link
                    href={`/library?game=${game.gameId}`}
                    className="font-semibold text-[#a5adff] hover:text-white"
                  >
                    Open in Library →
                  </Link>
                </div>
              )}
            </div>

            {/* Publisher Card */}
            {publisher && (
              <Link
                href={`/publishers/${publisher.publisherId}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 transition-colors hover:border-[#60606b]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#2e3262] text-base font-bold text-[#e0e7ff]">
                    {publisher.code}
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
    <Suspense fallback={<GameDetailSkeleton />}>
      <GameDetailContent />
    </Suspense>
  );
}
