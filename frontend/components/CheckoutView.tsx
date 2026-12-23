"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Lock } from "lucide-react";
<<<<<<< HEAD
import { useEffect, useMemo, useState } from "react";
=======
import { useEffect, useMemo, useRef, useState } from "react";
>>>>>>> upstream/main
import { AuthGuard } from "@/components/AuthGuard";
import { CheckoutSkeleton } from "@/components/PageSkeleton";
import { SunibLogo } from "@/components/SunibLogo";
import { backendApi } from "@/lib/api";
import { formatPrice, formatRupiah, getInitials } from "@/lib/format";
import { calculateCheckoutPricing, useStore } from "@/lib/store";
import type {
  CardBrand,
  CheckoutSummary,
  Game,
  OrderItem,
  PaymentDetails,
  PaymentMethod,
  WalletProvider,
} from "@/lib/types";

function detectCardBrand(digits: string): CardBrand {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^35/.test(digits)) return "JCB";
  return "Other";
}

function formatCardNumberDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function isValidLuhn(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function formatExpiryDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function parseExpiry(
  expiry: string
): { month: number; year: number } | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (!match) return null;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return null;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return null;
  }
  return { month, year };
}

interface CheckoutViewProps {
  gameIds: string[];
  backHref: string;
  backLabel: string;
}

function CheckoutInner({ gameIds, backHref, backLabel }: CheckoutViewProps) {
  const {
    user,
    backendConnected,
    getGame,
    getPublisher,
    isOwned,
    purchaseGames,
  } = useStore();

  // Key memoization on primitive string so parent array recreation never retriggers fetches
  const gameIdsKey = gameIds.join(",");

  const normalizedIds = useMemo(
    () =>
      Array.from(
        new Set(
          gameIdsKey
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean)
        )
      ),
    [gameIdsKey]
  );

  const resolvedGames = useMemo(
    () =>
      normalizedIds
        .map((id) => getGame(id))
        .filter((g): g is Game => Boolean(g)),
    [normalizedIds, getGame]
  );

  const ownedGames = useMemo(
    () => resolvedGames.filter((g) => isOwned(g.gameId)),
    [resolvedGames, isOwned]
  );

  const purchasableGames = useMemo(
    () => resolvedGames.filter((g) => !isOwned(g.gameId)),
    [resolvedGames, isOwned]
  );

  const purchasableKey = purchasableGames.map((g) => g.gameId).join(",");

  const [serverSummaries, setServerSummaries] = useState<
    Record<string, CheckoutSummary>
  >({});
  const [loadingSummaries, setLoadingSummaries] = useState(false);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("credit_card");
  const [cardholderName, setCardholderName] = useState(
    `${user.firstName} ${user.lastName}`.trim()
  );
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [walletProvider, setWalletProvider] = useState<WalletProvider>("GoPay");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrders, setCompletedOrders] = useState<OrderItem[] | null>(
    null
  );
  const [purchasedGamesSnapshot, setPurchasedGamesSnapshot] = useState<Game[]>(
    []
  );

<<<<<<< HEAD
  useEffect(() => {
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    if (fullName && !cardholderName) {
      setCardholderName(fullName);
    }
  }, [user.firstName, user.lastName, cardholderName]);
=======
  const hasPrefilledCardholder = useRef(Boolean(cardholderName));
  useEffect(() => {
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    if (fullName && !hasPrefilledCardholder.current) {
      setCardholderName(fullName);
      hasPrefilledCardholder.current = true;
    }
  }, [user.firstName, user.lastName]);
>>>>>>> upstream/main

  // Fetch server-computed checkout summaries (promo discount + 11% PPN tax) from BE JSON
  useEffect(() => {
    if (!backendConnected || !purchasableKey) {
      return;
    }

    const idsToFetch = purchasableKey.split(",").filter(Boolean);
    let active = true;
    setLoadingSummaries(true);

    async function fetchSummaries() {
      const results = await Promise.all(
        idsToFetch.map(async (gid) => {
          try {
            const res = await backendApi.getCheckoutSummary(gid);
            return [gid, res.data] as const;
          } catch {
            return null;
          }
        })
      );

      if (!active) return;
      const map: Record<string, CheckoutSummary> = {};
      for (const entry of results) {
        if (entry) {
          map[entry[0]] = entry[1];
        }
      }
      setServerSummaries(map);
      setLoadingSummaries(false);
    }

    void fetchSummaries();
    return () => {
      active = false;
    };
  }, [backendConnected, purchasableKey]);

  const lineItems = useMemo(
    () =>
      purchasableGames.map((game) => {
        const pub = getPublisher(game.publisherId);
        const serverSummary = serverSummaries[game.gameId];
        const pricing = serverSummary
          ? {
              licensePrice: serverSummary.licensePrice,
              discountPercent: serverSummary.discountPercent,
              discountAmount: serverSummary.discountAmount,
              taxRate: serverSummary.taxRate,
              taxAmount: serverSummary.taxAmount,
              platformFee: serverSummary.platformFee,
              totalAmount: serverSummary.totalAmount,
            }
          : calculateCheckoutPricing(game.price, game.discountPercent ?? 0);

        return {
          game,
          publisherName: serverSummary?.publisherName ?? pub?.name ?? "—",
          publisherCountry: serverSummary?.publisherCountry ?? pub?.country ?? "",
          pricing,
        };
      }),
    [purchasableGames, getPublisher, serverSummaries]
  );

  const totals = useMemo(
    () =>
      lineItems.reduce(
        (acc, item) => ({
          licensePrice: acc.licensePrice + item.pricing.licensePrice,
          discountAmount: acc.discountAmount + item.pricing.discountAmount,
          taxAmount: acc.taxAmount + item.pricing.taxAmount,
          platformFee: acc.platformFee + item.pricing.platformFee,
          totalAmount:
            Math.round((acc.totalAmount + item.pricing.totalAmount) * 100) /
            100,
        }),
        {
          licensePrice: 0,
          discountAmount: 0,
          taxAmount: 0,
          platformFee: 0,
          totalAmount: 0,
        }
      ),
    [lineItems]
  );

  if (resolvedGames.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#1e1e20] px-6 text-center">
        <h1 className="text-2xl font-bold text-white">No games selected</h1>
        <p className="mt-2 text-sm text-[#a1a1aa]">
          Choose a game from the storefront or select games from your wishlist to checkout.
        </p>
        <Link
          href={backHref}
          className="mt-5 rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113]"
        >
          {backLabel}
        </Link>
      </div>
    );
  }

  // Block checkout if user already owns every target game (prevents 409 Conflict on BE)
  if (!completedOrders && purchasableGames.length === 0 && ownedGames.length > 0) {
    return (
      <div className="flex min-h-screen flex-col bg-[#1e1e20]">
        <header className="border-b border-[#343438] bg-[#202022]">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
            <Link
              href={backHref}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#d4d4d8] transition-colors hover:text-white sm:gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{backLabel}</span>
            </Link>
            <Link href="/" className="shrink-0">
              <SunibLogo className="h-8 w-auto sm:h-10" />
            </Link>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#d4d4d8]">
              <Lock className="h-3.5 w-3.5 text-[#34d399]" />
              <span className="hidden sm:inline">Checkout</span>
            </span>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <div className="w-full rounded-2xl border border-[#3a3a3d] bg-[#262628] p-7 sm:p-9">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#2e2e33] text-[#a5adff]">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-white">
              Already in Your Library
            </h1>
            <p className="mt-2 text-sm text-[#a1a1aa]">
              {ownedGames.length === 1
                ? `${ownedGames[0].title} is already owned on @${user.username}. Duplicate purchases are blocked.`
                : `All selected games are already owned on @${user.username}. Duplicate purchases are blocked.`}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href={
                  ownedGames.length === 1
                    ? `/library?game=${ownedGames[0].gameId}`
                    : "/library"
                }
                className="rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
              >
                Open My Library
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-[#3f3f46] bg-[#202022] px-6 py-2.5 text-sm font-semibold text-[#f5f5f7] transition-colors hover:border-[#60606b]"
              >
                Back to Storefront
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isMultiGame = lineItems.length > 1;
  const isFreeCheckout = totals.totalAmount === 0;
  const cardDigits = cardNumber.replace(/\D/g, "");
  const detectedBrand =
    cardDigits.length >= 2 ? detectCardBrand(cardDigits) : null;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    let effectiveMethod: PaymentMethod = paymentMethod;
    let paymentDetails: PaymentDetails;

    if (isFreeCheckout) {
      // Free games do not require payment card details; BE maps price === 0 to 'Klaim Gratis'.
      effectiveMethod = "e_wallet";
      paymentDetails = { provider: "QRIS" };
    } else if (paymentMethod === "credit_card") {
      const cleanName = cardholderName.trim();
      if (cleanName.length < 2) {
        setErrorMessage("Please enter a valid cardholder name.");
        return;
      }
      if (!isValidLuhn(cardDigits)) {
        setErrorMessage(
          "Please enter a valid credit card number (Luhn check failed)."
        );
        return;
      }
      const parsedExp = parseExpiry(cardExpiry);
      if (!parsedExp) {
        setErrorMessage(
          "Please enter a valid, non-expired expiry date (MM/YY)."
        );
        return;
      }
      const cleanCvv = cardCvv.replace(/\D/g, "");
      if (cleanCvv.length < 3 || cleanCvv.length > 4) {
        setErrorMessage("Please enter a valid 3 or 4 digit CVV.");
        return;
      }

      // PCI-DSS safe payload: strip full PAN & CVV before sending to backend
      paymentDetails = {
        cardholderName: cleanName,
        cardBrand: detectCardBrand(cardDigits),
        cardNumberLast4: cardDigits.slice(-4),
        expiryMonth: parsedExp.month,
        expiryYear: parsedExp.year,
      };
    } else {
      paymentDetails = {
        provider: walletProvider,
      };
    }

    setIsSubmitting(true);
    const snapshot = [...purchasableGames];
    const result = await purchaseGames(
      snapshot.map((g) => g.gameId),
      effectiveMethod,
      paymentDetails
    );
    setIsSubmitting(false);

    if (!result.ok || !result.data) {
      setErrorMessage(result.error ?? "Checkout failed. Please try again.");
      return;
    }

    setPurchasedGamesSnapshot(snapshot);
    setCompletedOrders(result.data);
  };

  const totalPaidAmount = completedOrders
    ? completedOrders.reduce((sum, o) => sum + o.amountPaid, 0)
    : totals.totalAmount;

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      {/* Minimal Checkout Header */}
      <header className="border-b border-[#343438] bg-[#202022]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link
            href={backHref}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#d4d4d8] transition-colors hover:text-white sm:gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{backLabel}</span>
            <span className="sm:hidden">Back</span>
          </Link>

          <Link href="/" className="shrink-0">
            <SunibLogo className="h-8 w-auto sm:h-10" />
          </Link>

          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#d4d4d8]">
            <Lock className="h-3.5 w-3.5 text-[#34d399]" />
            <span className="hidden sm:inline">
              {isMultiGame
                ? `Multi-Game Checkout (${lineItems.length})`
                : "Single-Game Checkout"}
            </span>
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="border-b border-[#343438] pb-5 sm:pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Complete Your Order
          </h1>
          <p className="mt-1.5 text-sm text-[#a1a1aa]">
            Instant digital license delivery to @{user.username} •{" "}
            {lineItems.length} {lineItems.length === 1 ? "title" : "titles"}
          </p>
        </div>

        {ownedGames.length > 0 && !completedOrders && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#92400e] bg-[#3b2610]/60 px-4 py-3 text-xs text-[#fde68a]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
            <span>
              Skipped {ownedGames.length} already-owned{" "}
              {ownedGames.length === 1 ? "game" : "games"} (
              {ownedGames.map((g) => g.title).join(", ")}) to prevent duplicate
              purchases.
            </span>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:gap-7 md:grid-cols-[1fr_1.35fr]">
          {/* Order Summary */}
          <section className="self-start rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Order Summary
              </h2>
              <span className="rounded-full bg-[#343438] px-2.5 py-0.5 text-xs font-semibold text-[#d4d4d8]">
                {lineItems.length} {lineItems.length === 1 ? "Item" : "Items"}
              </span>
            </div>

            {/* Every selected game row */}
            <div className="mt-5 flex flex-col gap-3">
              {lineItems.map(
                ({ game, publisherName, publisherCountry, pricing }) => (
                  <div
                    key={game.gameId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#3a3a3d] bg-[#202022] p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2e3262] text-xs font-bold text-[#e0e7ff]">
                        {getInitials(game.title)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {game.title}
                        </p>
                        <p className="truncate text-xs text-[#a1a1aa]">
                          {publisherCountry
                            ? `${publisherName} • ${publisherCountry}`
                            : publisherName}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-white">
                        {formatPrice(pricing.licensePrice)}
                      </p>
                      {pricing.discountPercent > 0 && (
                        <p className="text-[11px] font-semibold text-[#34d399]">
                          -{pricing.discountPercent}% promo
                        </p>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>

            {loadingSummaries && (
              <p className="mt-3 text-xs text-[#a1a1aa]">
                Syncing latest promo &amp; tax calculations...
              </p>
            )}

            <div className="mt-6 space-y-3 border-b border-[#3a3a3d] pb-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#a1a1aa]">
                  {isMultiGame ? "License Subtotal" : "License Price"}
                </span>
                <span className="font-semibold text-white">
                  {formatRupiah(totals.licensePrice)}
                </span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-[#34d399]">Promo Discount</span>
                  <span className="font-semibold text-[#34d399]">
                    -{formatRupiah(totals.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[#a1a1aa]">Tax (PPN 11%)</span>
                <span className="font-semibold text-white">
                  {formatRupiah(totals.taxAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#a1a1aa]">Platform Fee</span>
                <span className="font-semibold text-white">Rp 0</span>
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between">
              <span className="text-sm font-bold text-white">Total Amount</span>
              <span className="text-3xl font-extrabold text-white">
                {formatRupiah(totals.totalAmount)}
              </span>
            </div>
          </section>

          {/* Payment Form */}
          <form
            onSubmit={handlePay}
            className="rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7"
          >
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              {isFreeCheckout ? "Free License Claim" : "Select Payment Method"}
            </h2>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              {isFreeCheckout
                ? "No payment card or e-wallet is required. Confirm below to add this free digital license directly to your library."
                : `Choose a payment option to unlock your digital ${isMultiGame ? "licenses" : "license"} immediately.`}
            </p>

            {isFreeCheckout ? (
              <div className="mt-6 rounded-xl border border-[#1f6b56] bg-[#143d32]/60 p-4 text-sm text-[#6ee7b7]">
                <p className="font-bold text-white">Klaim Gratis (Rp 0)</p>
                <p className="mt-1 text-xs text-[#a7f3d0]">
                  Instant delivery to @{user.username}&apos;s library with zero tax and zero platform fee.
                </p>
              </div>
            ) : (
              <>
                {/* Radio Cards */}
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("credit_card");
                      setErrorMessage("");
                    }}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                      paymentMethod === "credit_card"
                        ? "border-[#8b95f6] bg-[#2a2d43]"
                        : "border-[#3f3f46] bg-[#202022] hover:border-[#60606b]"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        paymentMethod === "credit_card"
                          ? "border-[#8b95f6]"
                          : "border-[#71717a]"
                      }`}
                    >
                      {paymentMethod === "credit_card" && (
                        <span className="h-2 w-2 rounded-full bg-[#9aa3ff]" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">Credit Card</p>
                      <p className="text-xs text-[#a1a1aa]">Visa, Mastercard</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("e_wallet");
                      setErrorMessage("");
                    }}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                      paymentMethod === "e_wallet"
                        ? "border-[#8b95f6] bg-[#2a2d43]"
                        : "border-[#3f3f46] bg-[#202022] hover:border-[#60606b]"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        paymentMethod === "e_wallet"
                          ? "border-[#8b95f6]"
                          : "border-[#71717a]"
                      }`}
                    >
                      {paymentMethod === "e_wallet" && (
                        <span className="h-2 w-2 rounded-full bg-[#9aa3ff]" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">E-Wallet</p>
                      <p className="text-xs text-[#a1a1aa]">GoPay, OVO, QRIS</p>
                    </div>
                  </button>
                </div>

                {paymentMethod === "credit_card" ? (
                  <div className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="cardholder"
                        className="block text-xs font-semibold text-[#e4e4e7]"
                      >
                        Cardholder Name <span className="text-[#f87171]">*</span>
                      </label>
                      <input
                        id="cardholder"
                        type="text"
                        autoComplete="cc-name"
                        required
                        placeholder="Name on card"
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="cardnumber"
                          className="block text-xs font-semibold text-[#e4e4e7]"
                        >
                          Card Number <span className="text-[#f87171]">*</span>
                        </label>
                        {detectedBrand && (
                          <span className="text-xs font-semibold text-[#a5adff]">
                            {detectedBrand}
                          </span>
                        )}
                      </div>
                      <input
                        id="cardnumber"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        required
                        placeholder="4242 4242 4242 4242"
                        value={cardNumber}
                        onChange={(e) =>
                          setCardNumber(formatCardNumberDisplay(e.target.value))
                        }
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 font-mono text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="cardexpiry"
                          className="block text-xs font-semibold text-[#e4e4e7]"
                        >
                          Expiry Date (MM/YY) <span className="text-[#f87171]">*</span>
                        </label>
                        <input
                          id="cardexpiry"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          required
                          placeholder="MM/YY"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) =>
                            setCardExpiry(formatExpiryDisplay(e.target.value))
                          }
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 font-mono text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cardcvv"
                          className="block text-xs font-semibold text-[#e4e4e7]"
                        >
                          CVV / CVC <span className="text-[#f87171]">*</span>
                        </label>
                        <input
                          id="cardcvv"
                          type="password"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          required
                          placeholder="123"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) =>
                            setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                          }
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 font-mono text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6">
                    <p className="text-xs font-semibold text-[#e4e4e7]">
                      Choose E-Wallet Provider
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-3">
                      {(["GoPay", "OVO", "QRIS"] as const).map((provider) => (
                        <button
                          key={provider}
                          type="button"
                          onClick={() => setWalletProvider(provider)}
                          className={`cursor-pointer rounded-xl border py-3 text-sm font-semibold transition-colors ${
                            walletProvider === provider
                              ? "border-[#8b95f6] bg-[#2a2d43] text-white"
                              : "border-[#3f3f46] bg-[#202022] text-[#a1a1aa] hover:text-white"
                          }`}
                        >
                          {provider}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {errorMessage && (
              <p className="mt-4 text-xs text-[#f87171]">{errorMessage}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-7 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ffd000] text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {isSubmitting
                ? "Processing Payment..."
                : totals.totalAmount === 0
                  ? isMultiGame
                    ? `Confirm ${lineItems.length} Free Licenses`
                    : "Confirm Free License"
                  : `Pay ${formatPrice(totals.totalAmount)}`}
            </button>
          </form>
        </div>
      </main>

      {/* Payment Successful Modal */}
      {completedOrders && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-success-title"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#3f3f46] bg-[#262628] p-5 text-center shadow-2xl sm:p-8">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0f5c46] text-[#34d399]">
              <CheckCircle2 className="h-6 w-6" />
            </span>

            <h2
              id="payment-success-title"
              className="mt-5 text-3xl font-extrabold text-white"
            >
              Payment successful
            </h2>
            <p className="mt-2 text-sm text-[#a1a1aa]">
              {purchasedGamesSnapshot.length === 1
                ? `${purchasedGamesSnapshot[0].title} has been added to your game library.`
                : `${purchasedGamesSnapshot.length} games have been added to your game library.`}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 text-left">
              {purchasedGamesSnapshot.map((g) => {
                const pub = getPublisher(g.publisherId);
                return (
                  <div
                    key={g.gameId}
                    className="flex items-center gap-3.5 rounded-xl border border-[#3a3a3d] bg-[#202022] p-3.5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2e3262] text-xs font-bold text-[#e0e7ff]">
                      {getInitials(g.title)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {g.title}
                      </p>
                      <p className="truncate text-xs text-[#a1a1aa]">
                        {pub ? `${pub.name} • ${pub.country}` : "—"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between text-sm">
              <span className="text-[#a1a1aa]">Total paid</span>
              <span className="text-lg font-extrabold text-white">
                {formatRupiah(totalPaidAmount)}
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <Link
                href="/"
                className="flex h-12 items-center justify-center rounded-xl bg-[#ffd000] text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
              >
                Back to Storefront
              </Link>
              <Link
                href={
                  purchasedGamesSnapshot.length === 1
                    ? `/library?game=${purchasedGamesSnapshot[0].gameId}`
                    : "/library"
                }
                className="flex h-12 items-center justify-center rounded-xl border border-[#3f3f46] bg-[#202022] text-sm font-semibold text-[#f5f5f7] transition-colors hover:border-[#60606b]"
              >
                View My Library
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CheckoutView(props: CheckoutViewProps) {
  return (
    <AuthGuard fallback={<CheckoutSkeleton />}>
      <CheckoutInner {...props} />
    </AuthGuard>
  );
}
