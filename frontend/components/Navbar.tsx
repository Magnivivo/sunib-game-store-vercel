"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Search, ShieldCheck, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getInitials } from "@/lib/format";
import { useStore } from "@/lib/store";
import { SunibLogo } from "./SunibLogo";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, searchQuery, setSearchQuery, logout } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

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
    <header className="sticky top-0 z-40 h-16 border-b border-[#343438] bg-[#202022]/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-6 px-6 lg:px-8">
        {/* Left: Logo + Nav Links */}
        <div className="flex h-full items-center gap-7">
          <Link href="/" className="flex shrink-0 items-center py-2">
            <SunibLogo className="h-10 w-auto" />
          </Link>
          <nav className="flex h-full items-center gap-6" aria-label="Primary">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex h-full items-center text-[15px] font-medium transition-colors ${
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

        {/* Center: Search */}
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

        {/* Right: User Pill */}
        <div className="relative" ref={menuRef}>
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-full border px-2 py-1.5 pr-3 text-sm transition-colors ${
                  pathname.startsWith("/account")
                    ? "border-[#8b95f6] bg-[#2a2a2f]"
                    : "border-[#3f3f46] bg-[#28282b] hover:border-[#60606b]"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2e3262] text-xs font-bold text-white">
                  {initials}
                </span>
                <span className="hidden font-semibold text-[#f5f5f7] sm:inline">
                  @{user.username}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#a1a1aa]" />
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
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      router.push("/auth");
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
              className="rounded-lg bg-[#ffd000] px-4 py-2 text-sm font-semibold text-[#111113] transition-colors hover:bg-[#f5c400]"
            >
              Log In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
