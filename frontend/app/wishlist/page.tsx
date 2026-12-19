"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Footer } from "@/components/Footer";
import { GameBannerArt } from "@/components/GameBannerArt";
import { Navbar } from "@/components/Navbar";
import { formatPrice, formatRupiah } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function WishlistPage() {
  const { wishlist, getGame, getPublisher, removeFromWishlist } = useStore();

  const items = wishlist
    .map((entry) => ({ entry, game: getGame(entry.gameId) }))
    .filter(
      (
        x
      ): x is {
        entry: (typeof wishlist)[number];
        game: NonNullable<ReturnType<typeof getGame>>;
      } => Boolean(x.game)
    );

  const subtotal = items.reduce((acc, item) => acc + item.game.price, 0);
  const firstGameId = items[0]?.game.id;

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-6 py-10 lg:px-8">
        <section className="border-b border-[#343438] pb-6">
          <h1 className="text-4xl font-bold tracking-tight text-white">
            My Wishlist
          </h1>
          <p className="mt-1.5 text-sm text-[#a1a1aa]">
            {items.length} saved {items.length === 1 ? "title" : "titles"} sorted by most recently added
          </p>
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
              {items.map(({ entry, game }) => {
                const pub = getPublisher(game.publisherId);
                return (
                  <article
                    key={game.id}
                    className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-5">
                      <Link
                        href={`/games/${game.id}`}
                        className="relative flex h-20 w-32 shrink-0 items-end overflow-hidden rounded-xl border border-[#3a3a3d] p-2.5"
                      >
                        <GameBannerArt
                          theme={game.artworkTheme}
                          variant="thumb"
                        />
                        <span className="relative z-10 text-[11px] font-bold tracking-wider text-white uppercase">
                          {game.category}
                        </span>
                      </Link>

                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Link
                            href={`/games/${game.id}`}
                            className="text-lg font-bold text-white hover:text-[#a5adff]"
                          >
                            {game.title}
                          </Link>
                          {pub && (
                            <span className="rounded-full border border-[#1f6b56] bg-[#143d32] px-2.5 py-0.5 text-[11px] font-semibold text-[#34d399]">
                              {pub.country}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-[#a1a1aa]">
                          {pub?.name ?? "—"} • Added on {entry.addedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full items-center justify-end gap-4 sm:w-auto">
                      <span className="text-2xl font-extrabold text-white">
                        {formatPrice(game.price)}
                      </span>
                      <Link
                        href={`/checkout/${game.id}`}
                        className="rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
                      >
                        Buy Now
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromWishlist(game.id)}
                        aria-label={`Remove ${game.title} from wishlist`}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#3f3f46] bg-[#202022] text-[#a1a1aa] transition-colors hover:border-[#ef4444] hover:text-[#f87171]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Bottom Summary Bar */}
            <section className="mt-auto pt-12">
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm text-[#a1a1aa]">Wishlist subtotal</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">
                    {formatRupiah(subtotal)}
                  </p>
                </div>
                {firstGameId && (
                  <Link
                    href={`/checkout/${firstGameId}`}
                    className="rounded-xl bg-[#ffd000] px-8 py-3 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
                  >
                    Checkout
                  </Link>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
