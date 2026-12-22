"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { OrderDetailView } from "@/components/OrderDetailView";
import { CheckoutSkeleton } from "@/components/PageSkeleton";

function OrderGameDetailContent() {
  const params = useParams<{ id: string }>();
  const gameId = params?.id ?? "";
  return <OrderDetailView gameId={gameId} />;
}

export default function OrderGameDetailPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <OrderGameDetailContent />
    </Suspense>
  );
}
