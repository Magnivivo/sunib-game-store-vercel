"use client";

import Link from "next/link";
import { CheckCircle2, Gift, Star } from "lucide-react";
import { memo } from "react";
import { formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Game } from "@/lib/types";
import { GameBannerArt } from "./GameBannerArt";

interface GameCardProps {
  game: Game;
  subtitleMode?: "publisher" | "genre";
}

function GameCardComponent({ game, subtitleMode = "publisher" }: GameCardProps) {
  const { getPublisher, getGameRating, isOwned } = useStore();
  const publisher = getPublisher(game.publisherId);
  const { average, count } = getGameRating(game.gameId);
  const owned = isOwned(game.gameId);

  const labelColor =
    game.artworkTheme === "teal"
      ? "text-[#5eead4]"
      : game.artworkTheme === "crimson"
      ? "text-[#f59e0b]"
      : "text-[#a5adff]";

  return (
    <Link
      href={`/games/${game.gameId}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#3a3a3d] bg-[#28282b] transition-all hover:border-[#60606b] hover:shadow-xl"
    >
      {/* Artwork Banner */}
      <div className="relative flex h-48 flex-col justify-between p-4 sm:h-56 sm:p-5">
        <GameBannerArt
          theme={game.artworkTheme}
          variant="card"
          imageUrl={game.thumbnailUrl}
          alt={game.title}
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-black/45 px-3 py-1 text-xs font-semibold text-[#f5f5f7] backdrop-blur-sm">
              {game.category}
            </span>
            {(game.discountPercent ?? 0) > 0 && (
              <span className="rounded-full bg-[#ffd000] px-2.5 py-0.5 text-[11px] font-extrabold text-[#111113]">
                -{game.discountPercent}%
              </span>
            )}
          </div>
          {owned && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32]/90 px-3 py-1 text-xs font-semibold text-[#34d399]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              In Library
            </span>
          )}
        </div>

        <div className="relative z-10 min-w-0">
          <p className={`truncate text-xs font-bold tracking-wider uppercase ${labelColor}`}>
            {publisher ? `${publisher.name} • ${publisher.country}` : "Unknown"}
          </p>
          <h3 className="mt-1 break-words text-xl font-bold tracking-tight text-white sm:text-2xl">
            {game.title}
          </h3>
        </div>
      </div>

      {/* Footer Info */}
      <div className="flex flex-1 flex-col justify-between bg-[#2b2b2e] p-4 sm:p-5">
        <div className="min-w-0">
          <h4 className="break-words text-base font-bold text-[#f5f5f7] group-hover:text-white">
            {game.title}
          </h4>
          <p className="mt-0.5 truncate text-sm text-[#a1a1aa]">
            {subtitleMode === "genre" ? game.shortDescription : publisher?.name ?? "—"}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#3b3b40] pt-4">
          <span className="inline-flex items-center gap-1.5 text-sm text-[#d4d4d8]">
            <Star className="h-4 w-4 fill-[#f59e0b] text-[#f59e0b]" />
            <span className="font-semibold text-white">
              {count > 0 ? average.toFixed(1) : "—"}
            </span>
            <span className="text-[#a1a1aa]">({count})</span>
          </span>

          {game.price === 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10b981] px-3 py-1 text-xs font-bold text-[#052e20]">
              <Gift className="h-3.5 w-3.5" />
              FREE
            </span>
          ) : (
            <span className="text-base font-bold text-white">
              {formatPrice(game.price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export const GameCard = memo(GameCardComponent);
