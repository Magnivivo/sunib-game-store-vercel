"use client";

import { useState } from "react";
import type { Game } from "@/lib/types";

interface GameBannerArtProps {
  theme: Game["artworkTheme"];
  variant?: "hero" | "card" | "detail" | "thumb";
  imageUrl?: string;
  alt?: string;
  className?: string;
}

export function GameBannerArt({
  theme,
  variant = "card",
  imageUrl,
  alt = "",
  className = "",
}: GameBannerArtProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const isDefaultPlaceholder = Boolean(
    imageUrl?.trim().startsWith("/assets/images/defaults/")
  );
  const showImage = Boolean(
    imageUrl && !isDefaultPlaceholder && imageUrl !== failedUrl
  );

  const gradientClass =
    theme === "teal"
      ? "bg-[radial-gradient(ellipse_at_top_left,_#1e5f50_0%,_#1f3a36_35%,_#242628_85%)]"
      : theme === "crimson"
      ? "bg-[radial-gradient(ellipse_at_top_left,_#5e2323_0%,_#3d2424_38%,_#262426_85%)]"
      : "bg-[radial-gradient(ellipse_at_top_left,_#313669_0%,_#282b45_38%,_#242427_85%)]";

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${gradientClass} ${className}`}
      aria-hidden="true"
    >
      {showImage ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={alt}
            onError={() => setFailedUrl(imageUrl ?? null)}
            className="h-full w-full object-cover opacity-55 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18181b]/95 via-[#18181b]/55 to-[#18181b]/30" />
        </>
      ) : (
        <>
          {theme === "teal" && variant !== "thumb" && (
            <svg
              className="absolute inset-0 h-full w-full opacity-50"
              viewBox="0 0 600 300"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
            >
              <circle
                cx="450"
                cy="70"
                r="140"
                stroke="#34d399"
                strokeWidth="1.2"
                strokeOpacity="0.45"
              />
              <line
                x1="40"
                y1="260"
                x2="580"
                y2="30"
                stroke="#34d399"
                strokeWidth="1.2"
                strokeOpacity="0.35"
              />
            </svg>
          )}

          {theme === "crimson" && variant !== "thumb" && (
            <svg
              className="absolute inset-0 h-full w-full opacity-60"
              viewBox="0 0 600 300"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
            >
              <polygon
                points="300,30 560,260 40,260"
                stroke="#d97706"
                strokeWidth="1.4"
                strokeOpacity="0.55"
              />
              <circle
                cx="300"
                cy="185"
                r="58"
                stroke="#d97706"
                strokeWidth="1.2"
                strokeOpacity="0.5"
              />
            </svg>
          )}

          {theme === "indigo" && variant !== "thumb" && (
            <svg
              className="absolute inset-0 h-full w-full opacity-55"
              viewBox={variant === "hero" ? "0 0 1200 380" : "0 0 600 300"}
              preserveAspectRatio="xMidYMid slice"
              fill="none"
            >
              {variant === "hero" ? (
                <>
                  <circle
                    cx="980"
                    cy="185"
                    r="145"
                    stroke="#818cf8"
                    strokeWidth="1.5"
                    strokeOpacity="0.38"
                  />
                  <polygon
                    points="900,15 1140,360 660,360"
                    stroke="#818cf8"
                    strokeWidth="1.5"
                    strokeOpacity="0.3"
                  />
                  <line
                    x1="500"
                    y1="255"
                    x2="1180"
                    y2="255"
                    stroke="#818cf8"
                    strokeWidth="1.2"
                    strokeOpacity="0.22"
                  />
                </>
              ) : (
                <>
                  <polygon
                    points="300,25 510,300 90,300"
                    stroke="#9aa3ff"
                    strokeWidth="1.3"
                    strokeDasharray="6 6"
                    strokeOpacity="0.45"
                  />
                  <circle
                    cx="300"
                    cy="205"
                    r="82"
                    stroke="#9aa3ff"
                    strokeWidth="1.2"
                    strokeDasharray="5 5"
                    strokeOpacity="0.38"
                  />
                </>
              )}
            </svg>
          )}
        </>
      )}
    </div>
  );
}
