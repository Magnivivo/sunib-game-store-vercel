"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Library,
  Receipt,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { Footer } from "@/components/Footer";
import { GameBannerArt } from "@/components/GameBannerArt";
import { Navbar } from "@/components/Navbar";
import { CheckoutSkeleton } from "@/components/PageSkeleton";
import { ApiError, backendApi } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { calculateCheckoutPricing, useStore } from "@/lib/store";
import type { OrderDetail } from "@/lib/types";

interface OrderDetailViewProps {
  gameId: string;
}

function OrderDetailInner({ gameId }: OrderDetailViewProps) {
  const { user, orders, backendConnected, getGame, getPublisher } = useStore();
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchDetail() {
      setLoading(true);
      setErrorMessage("");

      if (backendConnected) {
        try {
          const res = await backendApi.getOrderByGameId(gameId);
          if (!active) return;
          setDetail(res.data);
          setLoading(false);
          return;
        } catch (err) {
          if (!active) return;
          if (err instanceof ApiError && err.status === 404) {
            setDetail(null);
            setErrorMessage(err.message);
            setLoading(false);
            return;
          }
        }
      }

      // Offline / fallback derivation from hydrated store state
      const matchingOrders = orders
        .filter((o) => o.gameId === gameId)
        .sort(
          (a, b) =>
            b.purchasedAt.localeCompare(a.purchasedAt) ||
            b.orderId.localeCompare(a.orderId)
        );
      const order = matchingOrders[0];
      const game = getGame(gameId);
      const pub = game ? getPublisher(game.publisherId) : undefined;

      if (!order) {
        if (active) {
          setDetail(null);
          setErrorMessage("Purchase record not found for this game.");
          setLoading(false);
        }
        return;
      }

      const pricing = calculateCheckoutPricing(
        game?.price ?? order.amountPaid,
        game?.discountPercent ?? 0
      );

      if (active) {
        setDetail({
          orderId: order.orderId,
          paymentId: null,
          gameId: order.gameId,
          gameTitle: order.gameTitle,
          gameCategory: game?.category ?? "PC Game",
          thumbnailUrl: order.thumbnailUrl ?? game?.thumbnailUrl,
          publisherId: game?.publisherId ?? "",
          publisherName: order.publisherName,
          publisherCountry: pub?.country ?? "",
          licensePrice: pricing.licensePrice,
          discountPercent: pricing.discountPercent,
          discountAmount: pricing.discountAmount,
          taxRate: pricing.taxRate,
          taxAmount:
            order.amountPaid > 0
              ? Math.max(
                  0,
                  Math.round(
                    (order.amountPaid -
                      (pricing.licensePrice - pricing.discountAmount)) *
                      100
                  ) / 100
                )
              : 0,
          platformFee: 0,
          amountPaid: order.amountPaid,
          paymentMethod: order.paymentMethod,
          status: order.status,
          purchasedAt: order.purchasedAt,
          paidAt: order.purchasedAt,
          buyerUsername: user.username,
          buyerEmail: user.email,
        });
        setLoading(false);
      }
    }

    void fetchDetail();
    return () => {
      active = false;
    };
  }, [gameId, backendConnected, orders, getGame, getPublisher, user]);

  if (loading) {
    return <CheckoutSkeleton />;
  }

  if (!detail) {
    return (
      <div className="flex min-h-screen flex-col bg-[#1e1e20]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-24 text-center">
          <Receipt className="h-12 w-12 text-[#71717a]" />
          <h1 className="mt-4 text-2xl font-bold text-white">
            Purchase Record Not Found
          </h1>
          <p className="mt-2 text-sm text-[#a1a1aa]">
            {errorMessage || "No purchase record was found for this game on your account."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/account"
              className="rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113]"
            >
              Back to Order History
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-[#3f3f46] bg-[#262628] px-6 py-2.5 text-sm font-semibold text-white"
            >
              Storefront
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const game = getGame(detail.gameId);
  const formattedMethod =
    detail.paymentMethod === "credit_card"
      ? "Credit Card"
      : detail.paymentMethod === "e_wallet"
        ? "E-Wallet"
        : detail.paymentMethod;

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/account"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#a1a1aa] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Order &amp; Payment History
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32] px-3.5 py-1 text-xs font-semibold text-[#34d399]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {detail.status}
          </span>
        </div>

        {/* Receipt Header */}
        <section className="mt-5 border-b border-[#343438] pb-6">
          <p className="text-xs font-bold tracking-[0.14em] text-[#a5adff] uppercase">
            Digital Purchase Receipt
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {detail.gameTitle}
          </h1>
          <p className="mt-1.5 font-mono text-xs text-[#a1a1aa]">
            Order ID: {detail.orderId}
            {detail.paymentId ? ` • Payment ID: ${detail.paymentId}` : ""}
          </p>
        </section>

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
          {/* Left: Game & Transaction Metadata */}
          <div className="flex flex-col gap-6">
            {/* Game Card */}
            <section className="overflow-hidden rounded-2xl border border-[#3a3a3d] bg-[#262628]">
              <div className="relative flex min-h-[190px] flex-col justify-end p-5 sm:p-6">
                <GameBannerArt
                  theme={game?.artworkTheme ?? "indigo"}
                  variant="detail"
                  imageUrl={detail.thumbnailUrl}
                  alt={detail.gameTitle}
                />
                <div className="relative z-10">
                  <span className="rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-white">
                    {detail.gameCategory}
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold text-white">
                    {detail.gameTitle}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#d4d4d8]">
                    {detail.publisherName}
                    {detail.publisherCountry
                      ? ` • ${detail.publisherCountry}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-[#3a3a3d] p-4 sm:p-5">
                <Link
                  href={`/library?game=${detail.gameId}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#ffd000] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
                >
                  <Library className="h-4 w-4" />
                  Open in My Library
                </Link>
                <Link
                  href={`/games/${detail.gameId}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#44444a] bg-[#202022] px-5 py-2.5 text-sm font-semibold text-[#f5f5f7] transition-colors hover:border-[#60606b]"
                >
                  <ExternalLink className="h-4 w-4 text-[#a5adff]" />
                  View Store Page
                </Link>
              </div>
            </section>

            {/* Transaction Details */}
            <section className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-6">
              <h2 className="text-lg font-bold text-white">
                Transaction Details
              </h2>

              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-[#a1a1aa]">
                    <CalendarClock className="h-3.5 w-3.5 text-[#8b95f6]" />
                    Checkout Date &amp; Time
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-semibold text-white">
                    {detail.purchasedAt}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-[#a1a1aa]">
                    <CreditCard className="h-3.5 w-3.5 text-[#8b95f6]" />
                    Payment Method
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-white">
                    {formattedMethod}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-[#a1a1aa]">
                    <User className="h-3.5 w-3.5 text-[#8b95f6]" />
                    Purchased By
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-white">
                    @{detail.buyerUsername}
                  </dd>
                  <dd className="truncate text-xs text-[#a1a1aa]">
                    {detail.buyerEmail}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#3a3a3d] bg-[#202022] p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-[#a1a1aa]">
                    <Receipt className="h-3.5 w-3.5 text-[#8b95f6]" />
                    License Delivery
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-[#34d399]">
                    Delivered to Library
                  </dd>
                  {detail.paidAt && (
                    <dd className="font-mono text-xs text-[#a1a1aa]">
                      Paid at {detail.paidAt}
                    </dd>
                  )}
                </div>
              </dl>
            </section>
          </div>

          {/* Right: Pricing & Tax Breakdown */}
          <aside className="self-start rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
            <h2 className="text-xl font-bold text-white">Payment Breakdown</h2>
            <p className="mt-1 text-xs text-[#a1a1aa]">
              Calculated with Neon active promo discount &amp; 11% PPN tax trigger.
            </p>

            <div className="mt-6 space-y-3 border-b border-[#3a3a3d] pb-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#a1a1aa]">Base License Price</span>
                <span className="font-semibold text-white">
                  {formatRupiah(detail.licensePrice)}
                </span>
              </div>

              {detail.discountAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-[#34d399]">
                    Promo Discount ({detail.discountPercent}%)
                  </span>
                  <span className="font-semibold text-[#34d399]">
                    -{formatRupiah(detail.discountAmount)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-[#a1a1aa]">
                  Tax (PPN {Math.round(detail.taxRate * 100)}%)
                </span>
                <span className="font-semibold text-white">
                  {formatRupiah(detail.taxAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#a1a1aa]">Platform Fee</span>
                <span className="font-semibold text-white">
                  {formatRupiah(detail.platformFee)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between">
              <span className="text-sm font-bold text-white">Total Paid</span>
              <span className="text-3xl font-extrabold text-white">
                {formatRupiah(detail.amountPaid)}
              </span>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export function OrderDetailView(props: OrderDetailViewProps) {
  return (
    <AuthGuard fallback={<CheckoutSkeleton />}>
      <OrderDetailInner {...props} />
    </AuthGuard>
  );
}
