"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { CheckoutView } from "@/components/CheckoutView";
import { CheckoutSkeleton } from "@/components/PageSkeleton";

function SingleCheckoutContent() {
  const params = useParams<{ id: string }>();
  const gameId = params?.id ?? "";

  return (
    <CheckoutView
      gameIds={gameId ? [gameId] : []}
      backHref={gameId ? `/games/${gameId}` : "/"}
      backLabel="Back to Game"
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <SingleCheckoutContent />
    </Suspense>
  );
}
