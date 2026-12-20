import Link from "next/link";
import { Globe } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#343438] bg-[#202022]">
      <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-3 px-4 py-5 text-sm text-[#a1a1aa] sm:flex-row sm:px-6 lg:px-8">
        <p className="flex items-center gap-2 text-center sm:text-left">
          <Globe className="h-4 w-4 shrink-0 text-[#34d399]" />
          <span>
            Sunib Game Store • Aligned with UN SDG 8 (Decent Work &amp; Economic Growth) for creative studios.
          </span>
        </p>
        <Link
          href="/"
          className="font-medium text-[#d4d4d8] transition-colors hover:text-white"
        >
          Catalog Console
        </Link>
      </div>
    </footer>
  );
}
