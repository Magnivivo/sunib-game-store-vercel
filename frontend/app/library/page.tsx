"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  MessageSquare,
  Search,
} from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { Footer } from "@/components/Footer";
import { GameBannerArt } from "@/components/GameBannerArt";
import { Navbar } from "@/components/Navbar";
import { LibrarySkeleton } from "@/components/PageSkeleton";
import { StarRating } from "@/components/StarRating";
import { getInitials } from "@/lib/format";
import { useStore } from "@/lib/store";

function LibraryContent() {
  const searchParams = useSearchParams();
  const initialGameId = searchParams.get("game") ?? "";
  const { user, library, getGame, getPublisher, getGameReviews, loadGameDetail } = useStore();
  const [filterText, setFilterText] = useState("");
  const [selectedId, setSelectedId] = useState<string>(initialGameId);
  const [launchMessage, setLaunchMessage] = useState("");

  const ownedEntries = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return library
      .map((entry) => ({ entry, game: getGame(entry.gameId) }))
      .filter((x): x is { entry: (typeof library)[number]; game: NonNullable<ReturnType<typeof getGame>> } => Boolean(x.game))
      .filter(({ game }) => {
        if (!q) return true;
        const pub = getPublisher(game.publisherId);
        return (
          game.title.toLowerCase().includes(q) ||
          game.category.toLowerCase().includes(q) ||
          (pub?.name.toLowerCase().includes(q) ?? false)
        );
      });
  }, [library, filterText, getGame, getPublisher]);

  const activeEntry =
    ownedEntries.find((x) => x.game.gameId === selectedId) ?? ownedEntries[0];

  const activeGameId = activeEntry?.game.gameId ?? "";

  useEffect(() => {
    if (activeGameId) {
      void loadGameDetail(activeGameId);
    }
  }, [activeGameId, loadGameDetail]);

  const activePublisher = activeEntry
    ? getPublisher(activeEntry.game.publisherId)
    : undefined;

  const myReview = activeEntry
    ? getGameReviews(activeEntry.game.gameId).find(
        (r) => r.username === user.username
      )
    : undefined;

  return (
    <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <section className="border-b border-[#343438] pb-5 sm:pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          My Game Library
        </h1>
        <p className="mt-1.5 text-sm text-[#a1a1aa]">
          {library.length} owned digital {library.length === 1 ? "license" : "licenses"} on @{user.username}
        </p>
      </section>

      {library.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-12 text-center">
          <p className="text-lg font-semibold text-white">
            Your library is empty
          </p>
          <p className="mt-2 text-sm text-[#a1a1aa]">
            Browse the storefront to claim free titles or purchase a digital license.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113]"
          >
            Browse Storefront
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-7 lg:grid-cols-[370px_1fr]">
          {/* Sidebar */}
          <aside className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-4 lg:self-start">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter your library..."
                className="h-10 w-full rounded-lg border border-[#3f3f46] bg-[#202022] pr-3 pl-10 text-base text-white placeholder-[#8b8b94] outline-none focus:border-[#8b95f6] sm:text-sm"
              />
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              {ownedEntries.map(({ entry, game }) => {
                const pub = getPublisher(game.publisherId);
                const isSelected = activeEntry?.game.gameId === game.gameId;
                return (
                  <button
                    key={game.gameId}
                    type="button"
                    onClick={() => {
                      setSelectedId(game.gameId);
                      setLaunchMessage("");
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                      isSelected
                        ? "border-[#8b95f6] bg-[#2d2e3d]"
                        : "border-[#3a3a3d] bg-[#202022] hover:border-[#60606b]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white ${
                          game.artworkTheme === "teal"
                            ? "bg-[#155346]"
                            : game.artworkTheme === "crimson"
                            ? "bg-[#5e2323]"
                            : "bg-[#2e3262]"
                        }`}
                      >
                        {getInitials(game.title)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {game.title}
                        </p>
                        <p className="truncate text-xs text-[#a1a1aa]">
                          {pub?.name ?? "—"} • {game.category}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#143d32] px-2.5 py-0.5 text-[11px] font-semibold text-[#34d399]">
                      {entry.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Selected Game Detail Panel */}
          {activeEntry && (
            <div className="flex flex-col gap-6">
              <section className="overflow-hidden rounded-2xl border border-[#3a3a3d] bg-[#262628]">
                <div className="relative flex min-h-[210px] flex-col justify-between p-5 sm:min-h-[250px] sm:p-7">
                  <GameBannerArt
                    theme={activeEntry.game.artworkTheme}
                    variant="detail"
                    imageUrl={activeEntry.game.thumbnailUrl}
                    alt={activeEntry.game.title}
                  />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32]/90 px-3.5 py-1 text-xs font-semibold text-[#34d399]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Owned Digital License
                    </span>
                    <span className="text-xs font-medium text-[#d4d4d8]">
                      Purchased on {activeEntry.entry.purchasedAt}
                    </span>
                  </div>

                  <div className="relative z-10 mt-8 sm:mt-14">
                    <p className="text-xs font-bold tracking-wider text-[#5eead4] uppercase">
                      {activePublisher
                        ? `${activePublisher.name} • ${activePublisher.country}`
                        : ""}
                    </p>
                    <h2 className="mt-1 break-words text-3xl font-extrabold text-white sm:text-4xl">
                      {activeEntry.game.title}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-[#3a3a3d] p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() =>
                      setLaunchMessage(
                        `Download / Launch queued for ${activeEntry.game.title} (connect backend launcher when ready).`
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ffd000] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
                  >
                    <Download className="h-4 w-4" />
                    Download / Launch
                  </button>

                  <Link
                    href={`/games/${activeEntry.game.gameId}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#44444a] bg-[#202022] px-5 py-2.5 text-sm font-semibold text-[#f5f5f7] transition-colors hover:border-[#60606b]"
                  >
                    <MessageSquare className="h-4 w-4 text-[#f59e0b]" />
                    {myReview
                      ? `View Your Review (★ ${myReview.rating})`
                      : "Write a Review"}
                  </Link>

                  {launchMessage && (
                    <span className="text-xs text-[#34d399]">
                      {launchMessage}
                    </span>
                  )}
                </div>
              </section>

              {/* About + Your Review */}
              <section className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
                <h3 className="text-xl font-bold text-white sm:text-2xl">
                  About {activeEntry.game.title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-[#d4d4d8]">
                  {activeEntry.game.description}
                </p>

                {myReview && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                    <div>
                      <p className="text-xs text-[#a1a1aa]">Your Review</p>
                      <p className="mt-1 text-sm text-white">
                        &ldquo;{myReview.comment}&rdquo;
                      </p>
                    </div>
                    <StarRating value={myReview.rating} size="sm" />
                  </div>
                )}
              </section>

              {/* System Requirements */}
              <section className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
                <h3 className="text-xl font-bold text-white sm:text-2xl">
                  System Requirements
                </h3>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                    <p className="text-xs text-[#a1a1aa]">OS</p>
                    <p className="mt-1 font-semibold text-white">
                      {activeEntry.game.systemRequirements.os}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                    <p className="text-xs text-[#a1a1aa]">Processor</p>
                    <p className="mt-1 font-semibold text-white">
                      {activeEntry.game.systemRequirements.processor}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                    <p className="text-xs text-[#a1a1aa]">RAM</p>
                    <p className="mt-1 font-semibold text-white">
                      {activeEntry.game.systemRequirements.ram}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                    <p className="text-xs text-[#a1a1aa]">GPU</p>
                    <p className="mt-1 font-semibold text-white">
                      {activeEntry.game.systemRequirements.gpu}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4 sm:col-span-2">
                    <p className="text-xs text-[#a1a1aa]">Storage</p>
                    <p className="mt-1 font-semibold text-white">
                      {activeEntry.game.systemRequirements.storage}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export default function LibraryPage() {
  return (
    <AuthGuard fallback={<LibrarySkeleton />}>
      <div className="flex min-h-screen flex-col bg-[#1e1e20]">
        <Navbar />
        <Suspense fallback={<LibrarySkeleton />}>
          <LibraryContent />
        </Suspense>
        <Footer />
      </div>
    </AuthGuard>
  );
}
