"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Copy, Globe, Mail } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Footer } from "@/components/Footer";
import { GameCard } from "@/components/GameCard";
import { Navbar } from "@/components/Navbar";
import { PublisherSkeleton } from "@/components/PageSkeleton";
import { useStore } from "@/lib/store";

function PublisherProfileContent() {
  const params = useParams<{ id: string }>();
  const publisherId = params?.id ?? "";
  const { isHydrated, getPublisher, games, loadPublisherDetail } = useStore();
  const [copied, setCopied] = useState(false);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [failedBannerUrl, setFailedBannerUrl] = useState<string | null>(null);

  useEffect(() => {
<<<<<<< HEAD
<<<<<<< HEAD
=======
    setLogoFailed(false);
    setBannerFailed(false);
>>>>>>> upstream/main
=======
    setFailedLogoUrl(null);
    setFailedBannerUrl(null);
>>>>>>> upstream/main
    if (isHydrated && publisherId) {
      void loadPublisherDetail(publisherId);
    }
  }, [isHydrated, publisherId, loadPublisherDetail]);

  if (!isHydrated) {
    return <PublisherSkeleton />;
  }

  const publisher = getPublisher(publisherId);
  const publishedGames = games.filter((g) => g.publisherId === publisherId);

  if (!publisher) {
    return (
      <div className="flex min-h-screen flex-col bg-[#1e1e20]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col items-center justify-center px-6 py-24 text-center">
          <h1 className="text-2xl font-bold text-white">Publisher not found</h1>
          <Link
            href="/"
            className="mt-5 rounded-xl bg-[#ffd000] px-6 py-2.5 text-sm font-bold text-[#111113]"
          >
            Back to Storefront
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const handleCopyEmail = async () => {
    if (!publisher.contactEmail) return;
    try {
      await navigator.clipboard.writeText(publisher.contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const showBanner = Boolean(
    publisher.bannerUrl &&
      !publisher.bannerUrl.trim().startsWith("/assets/images/defaults/") &&
      publisher.bannerUrl !== failedBannerUrl
  );
  const showLogo = Boolean(
    publisher.logoUrl &&
      !publisher.logoUrl.trim().startsWith("/assets/images/defaults/") &&
      publisher.logoUrl !== failedLogoUrl
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumb */}
        <nav
          className="flex flex-wrap items-center gap-2 text-sm text-[#a1a1aa]"
          aria-label="Breadcrumb"
        >
          <Link href="/" className="hover:text-white">
            Store
          </Link>
          <span>›</span>
          <span className="font-medium text-white">{publisher.name}</span>
        </nav>

        {/* Publisher Header Card */}
        <section className="relative mt-6 flex flex-col items-start justify-between gap-5 overflow-hidden rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:gap-6 sm:p-7 md:flex-row md:items-center">
          {showBanner && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={publisher.bannerUrl}
                alt=""
                onError={() => setFailedBannerUrl(publisher.bannerUrl ?? null)}
                className="h-full w-full object-cover opacity-25"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#262628]/95 via-[#262628]/80 to-[#262628]/90" />
            </div>
          )}

          <div className="relative z-10 flex min-w-0 items-center gap-4 sm:gap-5">
            {showLogo ? (
              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#3f3f46] bg-[#202022] sm:h-20 sm:w-20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={publisher.logoUrl}
                  alt={publisher.name}
                  onError={() => setFailedLogoUrl(publisher.logoUrl ?? null)}
                  className="h-full w-full object-cover"
                />
              </span>
            ) : (
              <span
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold text-white sm:h-20 sm:w-20 sm:text-2xl ${
                  publisher.accentColor === "emerald"
                    ? "bg-[#155346] text-[#6ee7b7]"
                    : "bg-[#2e3262] text-[#e0e7ff]"
                }`}
              >
                {publisher.code}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <h1 className="break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {publisher.name}
                </h1>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32] px-3 py-1 text-xs font-semibold text-[#34d399]">
                  <Globe className="h-3.5 w-3.5" />
                  {publisher.country}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-[#a1a1aa]">
                SDG 8 Creative Studio Partner • {publishedGames.length} Published{" "}
                {publishedGames.length === 1 ? "Title" : "Titles"}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex w-full flex-wrap items-center gap-3 md:w-auto">
            {publisher.website && (
              <a
                href={publisher.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-2 break-all rounded-xl border border-[#3f3f46] bg-[#202022] px-4 py-2.5 text-sm font-semibold text-[#f5f5f7] transition-colors hover:border-[#60606b] sm:break-normal"
              >
                <Globe className="h-4 w-4 shrink-0 text-[#8b95f6]" />
                {publisher.website}
              </a>
            )}
            {publisher.contactEmail && (
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex max-w-full cursor-pointer items-center gap-2 break-all rounded-xl border border-[#3f3f46] bg-[#202022] px-4 py-2.5 text-sm font-semibold text-[#f5f5f7] transition-colors hover:border-[#60606b] sm:break-normal"
              >
                {copied ? (
                  <Mail className="h-4 w-4 shrink-0 text-[#34d399]" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[#a1a1aa]" />
                )}
                {copied ? "Copied!" : publisher.contactEmail}
              </button>
            )}
          </div>
        </section>

        {/* Published Titles */}
        <section className="mt-10 border-t border-[#343438] pt-8">
          <h2 className="text-2xl font-bold text-white">
            Published Titles ({publishedGames.length})
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {publishedGames.map((game) => (
              <GameCard key={game.gameId} game={game} subtitleMode="genre" />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function PublisherProfilePage() {
  return (
    <Suspense fallback={<PublisherSkeleton />}>
      <PublisherProfileContent />
    </Suspense>
  );
}
