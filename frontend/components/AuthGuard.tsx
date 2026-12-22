"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

interface AuthGuardProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  /**
   * When true (default), enforces per-session 2FA verification:
   * logged-in users who haven't verified their current session OTP are redirected to /verify.
   */
  requireVerified?: boolean;
}

/**
 * Protects authenticated routes:
 * - Renders skeleton fallback while StoreProvider hydrates.
 * - Redirects logged-out users to /auth without flashing private UI.
 * - Enforces per-session 2FA verification by redirecting unverified sessions to /verify.
 */
export function AuthGuard({
  children,
  fallback,
  requireVerified = true,
}: AuthGuardProps) {
  const router = useRouter();
  const { isHydrated, isAuthenticated, user } = useStore();
  const needsVerification =
    requireVerified && isAuthenticated && !user.isVerified;

  useEffect(() => {
    if (!isHydrated) return;
    if (!isAuthenticated) {
      router.replace("/auth");
    } else if (needsVerification) {
      router.replace("/verify");
    }
  }, [isHydrated, isAuthenticated, needsVerification, router]);

  if (!isHydrated || !isAuthenticated || needsVerification) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
