"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

interface AuthGuardProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

/**
 * Protects authenticated routes:
 * - Renders skeleton fallback while StoreProvider hydrates (prevents stale form edits/submissions).
 * - Immediately redirects unauthenticated users (including after logout) to /auth without flashing private UI.
 */
export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const router = useRouter();
  const { isHydrated, isAuthenticated } = useStore();

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.replace("/auth");
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
