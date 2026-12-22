"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CheckoutView } from "@/components/CheckoutView";
import { CheckoutSkeleton } from "@/components/PageSkeleton";

function MultiCheckoutContent() {
  const searchParams = useSearchParams();
  const gamesParam = searchParams.get("games") ?? "";
  const gameIds = gamesParam
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return (
    <CheckoutView
      gameIds={gameIds}
      backHref="/wishlist"
      backLabel="Back to Wishlist"
    />
  );
}

export default function MultiCheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <MultiCheckoutContent />
    </Suspense>
  );
}
