"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  value: number;
  size?: "sm" | "md";
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

export function StarRating({
  value,
  size = "sm",
  interactive = false,
  onChange,
}: StarRatingProps) {
  const iconClass = size === "md" ? "h-5 w-5" : "h-4 w-4";

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange?.(star)}
              aria-label={`Rate ${star} out of 5 stars`}
              className="-m-1 cursor-pointer rounded-md p-1 transition-transform hover:scale-110"
            >
              <Star
                className={`${iconClass} ${
                  filled
                    ? "fill-[#f59e0b] text-[#f59e0b]"
                    : "fill-transparent text-[#52525b]"
                }`}
              />
            </button>
          );
        }

        return (
          <Star
            key={star}
            className={`${iconClass} ${
              filled
                ? "fill-[#f59e0b] text-[#f59e0b]"
                : "fill-transparent text-[#71717a]"
            }`}
          />
        );
      })}
    </div>
  );
}
