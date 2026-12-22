"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Search, ShieldCheck, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getInitials } from "@/lib/format";
import { useStore } from "@/lib/store";
import { SunibLogo } from "./SunibLogo";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isHydrated, searchQuery, setSearchQuery, logout } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const navItems = [
    { href: "/", label: "Store", active: pathname === "/" || pathname.startsWith("/games/") || pathname.startsWith("/publishers/") },
    { href: "/library", label: "Library", active: pathname.startsWith("/library") },
    { href: "/wishlist", label: "Wishlist", active: pathname.startsWith("/wishlist") },
  ];

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const initials = getInitials(`${user.firstName} ${user.lastName}`);

  return (
    <header className="sticky top-0 z-40 border-b border-[#343438] bg-[#202022]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:px-8">
        {/* Left: Logo + Nav Links */}
        <div className="flex h-full min-w-0 items-center gap-3 sm:gap-7">
          <Link href="/" className="flex shrink-0 items-center py-2">
            <SunibLogo className="h-8 w-auto sm:h-10" />
          </Link>
          <nav className="flex h-full items-center gap-3 sm:gap-6" aria-label="Primary">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex h-full shrink-0 items-center text-[13px] font-medium transition-colors sm:text-[15px] ${
                  item.active
                    ? "text-[#a5adff]"
                    : "text-[#c4c4cc] hover:text-white"
                }`}
              >
                {item.label}
                {item.active && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full bg-[#8b95f6]" />
                )}
              </Link>
            ))}
          </nav>
        </div>

        {/* Center: Search (desktop & tablet) */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative hidden max-w-md flex-1 md:block"
        >
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search games or publishers..."
            className="h-10 w-full rounded-lg border border-[#44444a] bg-[#28282b] pr-4 pl-10 text-sm text-[#f5f5f7] placeholder-[#9ca3af] outline-none transition-colors focus:border-[#8b95f6]"
          />
        </form>

        {/* Right: Mobile search trigger + User Pill */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={mobileSearchOpen ? "Close search" : "Search games or publishers"}
            aria-expanded={mobileSearchOpen}
            className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors md:hidden ${
              mobileSearchOpen || searchQuery.trim()
                ? "border-[#8b95f6] bg-[#2a2a2f] text-[#a5adff]"
                : "border-[#3f3f46] bg-[#28282b] text-[#d4d4d8] hover:border-[#60606b]"
            }`}
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </button>

          <div className="relative" ref={menuRef}>
            {!isHydrated ? (
              <div className="h-9 w-24 animate-pulse rounded-full bg-[#2c2c30]" />
            ) : isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-1.5 py-1 text-sm transition-colors sm:gap-2.5 sm:px-2 sm:py-1.5 sm:pr-3 ${
                    pathname.startsWith("/account")
                      ? "border-[#8b95f6] bg-[#2a2a2f]"
                      : "border-[#3f3f46] bg-[#28282b] hover:border-[#60606b]"
                  }`}
                >
                  <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#2e3262] text-xs font-bold text-white">
                    {initials}
                    {!user.isVerified && (
                      <span
                        title="2FA verification pending"
                        className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#202022] bg-[#fbbf24]"
                      />
                    )}
                  </span>
                  <span className="hidden font-semibold text-[#f5f5f7] sm:inline">
                    @{user.username}
                  </span>
                  {!user.isVerified && (
                    <span className="hidden rounded-full border border-[#92400e] bg-[#3b2610] px-2 py-0.5 text-[10px] font-bold text-[#fbbf24] lg:inline">
                      2FA
                    </span>
                  )}
                  <ChevronDown className="hidden h-3.5 w-3.5 text-[#a1a1aa] sm:inline" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#3f3f46] bg-[#262628] p-1.5 shadow-2xl">
                    <Link
                      href="/account"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#e4e4e7] transition-colors hover:bg-[#34343a]"
                    >
                      <User className="h-4 w-4 text-[#a5adff]" />
                      Account &amp; Orders
                    </Link>
                    <Link
                      href="/verify"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#e4e4e7] transition-colors hover:bg-[#34343a]"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#34d399]" />
                      Security &amp; Verification
                    </Link>
                    <div className="my-1 border-t border-[#3a3a3d]" />
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await logout();
                        router.replace("/auth");
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#f87171] transition-colors hover:bg-[#34343a]"
                    >
                      <LogOut className="h-4 w-4" />
                      Log Out
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link
                href="/auth"
                className="rounded-lg bg-[#ffd000] px-3 py-1.5 text-xs font-semibold text-[#111113] transition-colors hover:bg-[#f5c400] sm:px-4 sm:py-2 sm:text-sm"
              >
                Log In
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Search Bar (mobile & small tablets) */}
      {mobileSearchOpen && (
        <div className="border-t border-[#343438] bg-[#202022] px-3 py-2.5 sm:px-6 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
            <input
              ref={mobileSearchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search games or publishers..."
              className="h-10 w-full rounded-lg border border-[#44444a] bg-[#28282b] pr-4 pl-10 text-base text-[#f5f5f7] placeholder-[#9ca3af] outline-none transition-colors focus:border-[#8b95f6]"
            />
          </form>
        </div>
      )}
    </header>
  );
}
