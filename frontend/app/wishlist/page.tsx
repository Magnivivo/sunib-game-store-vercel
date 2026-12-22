"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { Footer } from "@/components/Footer";
import { GameBannerArt } from "@/components/GameBannerArt";
import { Navbar } from "@/components/Navbar";
import { WishlistSkeleton } from "@/components/PageSkeleton";
import { formatPrice, formatRupiah } from "@/lib/format";
import { useStore } from "@/lib/store";

function WishlistPageContent() {
  const router = useRouter();
  const { wishlist, getGame, getPublisher, isOwned, removeFromWishlist } =
    useStore();

  const items = useMemo(
    () =>
      wishlist
        .map((entry) => ({
          entry,
          game: getGame(entry.gameId),
          owned: isOwned(entry.gameId),
        }))
        .filter(
          (
            x
          ): x is {
            entry: (typeof wishlist)[number];
            game: NonNullable<ReturnType<typeof getGame>>;
            owned: boolean;
          } => Boolean(x.game)
        ),
    [wishlist, getGame, isOwned]
  );

  const selectableIds = useMemo(
    () => items.filter((item) => !item.owned).map((item) => item.game.gameId),
    [items]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [initializedSelection, setInitializedSelection] = useState(false);

  // Default to selecting all unowned wishlisted games on first load, and keep selection synced when items are removed
  useEffect(() => {
    if (!initializedSelection && selectableIds.length > 0) {
      setSelectedIds(selectableIds);
      setInitializedSelection(true);
      return;
    }
    setSelectedIds((prev) => prev.filter((id) => selectableIds.includes(id)));
  }, [selectableIds, initializedSelection]);

  const toggleItem = (gameId: string) => {
    setSelectedIds((prev) =>
      prev.includes(gameId)
        ? prev.filter((id) => id !== gameId)
        : [...prev, gameId]
    );
  };

  const allSelected =
    selectableIds.length > 0 &&
    selectableIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableIds);
    }
  };

  const selectedItems = items.filter((item) =>
    selectedIds.includes(item.game.gameId)
  );
  const selectedSubtotal = selectedItems.reduce(
    (acc, item) => acc + item.game.price,
    0
  );

  const handleCheckoutSelected = () => {
    if (selectedIds.length === 0) return;
    const query = encodeURIComponent(selectedIds.join(","));
    router.push(`/checkout?games=${query}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#343438] pb-5 sm:pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              My Wishlist
            </h1>
            <p className="mt-1.5 text-sm text-[#a1a1aa]">
              {items.length} saved {items.length === 1 ? "title" : "titles"} — select the games you want to checkout together
            </p>
          </div>

          {selectableIds.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#3f3f46] bg-[#262628] px-4 py-2 text-sm font-semibold text-[#e4e4e7] transition-colors hover:border-[#8b95f6]"
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border ${
                  allSelected
                    ? "border-[#ffd000] bg-[#ffd000] text-[#111113]"
                    : "border-[#71717a] bg-[#202022]"
                }`}
              >
                {allSelected && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              {allSelected ? "Deselect All" : "Select All"} ({selectedIds.length}/
              {selectableIds.length})
            </button>
          )}
        </section>

        {items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-12 text-center">
            <p className="text-lg font-semibold text-white">
              Your wishlist is empty
            </p>
            <p className="mt-2 text-sm text-[#a1a1aa]">
              Save games you love from the storefront to purchase them later.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113]"
            >
              Browse Storefront
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-7 flex flex-col gap-4">
              {items.map(({ entry, game, owned }) => {
                const pub = getPublisher(game.publisherId);
                const checked = !owned && selectedIds.includes(game.gameId);

                return (
                  <article
                    key={game.gameId}
                    className={`flex flex-col items-start justify-between gap-4 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center sm:gap-5 sm:p-5 ${
                      checked
                        ? "border-[#8b95f6] bg-[#292a35]"
                        : "border-[#3a3a3d] bg-[#262628]"
                    }`}
                  >
                    <div className="flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row sm:items-center sm:gap-5">
                      {/* Multi-select checkbox */}
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={owned}
                          onChange={() => toggleItem(game.gameId)}
                          aria-label={`Select ${game.title} for checkout`}
                          className="sr-only"
                        />
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                            owned
                              ? "cursor-not-allowed border-[#3f3f46] bg-[#202022] opacity-50"
                              : checked
                                ? "border-[#ffd000] bg-[#ffd000] text-[#111113]"
                                : "border-[#71717a] bg-[#202022] hover:border-[#a5adff]"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </span>
                      </label>

                      <Link
                        href={`/games/${game.gameId}`}
                        className="relative flex h-24 w-full shrink-0 items-end overflow-hidden rounded-xl border border-[#3a3a3d] p-2.5 sm:h-20 sm:w-32"
                      >
                        <GameBannerArt
                          theme={game.artworkTheme}
                          variant="thumb"
                          imageUrl={game.thumbnailUrl}
                          alt={game.title}
                        />
                        <span className="relative z-10 text-[11px] font-bold tracking-wider text-white uppercase">
                          {game.category}
                        </span>
                      </Link>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/games/${game.gameId}`}
                            className="break-words text-lg font-bold text-white hover:text-[#a5adff]"
                          >
                            {game.title}
                          </Link>
                          {pub && (
                            <span className="shrink-0 rounded-full border border-[#1f6b56] bg-[#143d32] px-2.5 py-0.5 text-[11px] font-semibold text-[#34d399]">
                              {pub.country}
                            </span>
                          )}
                          {owned && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#3f3f46] bg-[#2e2e33] px-2.5 py-0.5 text-[11px] font-semibold text-[#a1a1aa]">
                              <CheckCircle2 className="h-3 w-3" />
                              In Library
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-[#a1a1aa]">
                          {pub?.name ?? "—"} • Added on {entry.addedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto sm:justify-end sm:gap-4">
                      <span className="text-xl font-extrabold text-white sm:text-2xl">
                        {formatPrice(game.price)}
                      </span>
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        {owned ? (
                          <button
                            type="button"
                            disabled
                            className="cursor-not-allowed rounded-xl border border-[#3f3f46] bg-[#2e2e33] px-5 py-2.5 text-sm font-bold text-[#8b8b94] opacity-75 sm:px-6"
                          >
                            In Library
                          </button>
                        ) : (
                          <Link
                            href={`/checkout/${game.gameId}`}
                            className="rounded-xl bg-[#ffd000] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400] sm:px-6"
                          >
                            Buy Now
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => void removeFromWishlist(game.gameId)}
                          aria-label={`Remove ${game.title} from wishlist`}
                          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#3f3f46] bg-[#202022] text-[#a1a1aa] transition-colors hover:border-[#ef4444] hover:text-[#f87171]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Bottom Summary Bar */}
            <section className="mt-auto pt-12">
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:flex-row sm:items-center sm:p-6">
                <div>
                  <p className="text-sm text-[#a1a1aa]">
                    Selected subtotal ({selectedIds.length}{" "}
                    {selectedIds.length === 1 ? "game" : "games"})
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                    {formatRupiah(selectedSubtotal)}
                  </p>
                  <p className="mt-1 text-xs text-[#a1a1aa]">
                    Active promo discounts and 11% PPN tax are calculated at checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCheckoutSelected}
                  disabled={selectedIds.length === 0}
                  className={`w-full rounded-xl px-8 py-3 text-center text-sm font-bold transition-colors sm:w-auto ${
                    selectedIds.length > 0
                      ? "cursor-pointer bg-[#ffd000] text-[#111113] hover:bg-[#f5c400]"
                      : "cursor-not-allowed border border-[#3f3f46] bg-[#2e2e33] text-[#8b8b94] opacity-75"
                  }`}
                >
                  {selectedIds.length > 0
                    ? `Checkout Selected (${selectedIds.length})`
                    : "Select Games to Checkout"}
                </button>
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function WishlistPage() {
  return (
    <AuthGuard fallback={<WishlistSkeleton />}>
      <WishlistPageContent />
    </AuthGuard>
  );
}
