"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, useAuthHydrated } from "@/store/authStore";
import { guestLogin, type UserRole } from "@/lib/api/authApi";

/**
 * Route guard used by the dashboards.
 *
 * - Not signed in  -> sent to /login (real OTP sign-in).
 * - Signed in with the wrong role -> sent to their own dashboard.
 * - Guest auto-sign-in only happens when NEXT_PUBLIC_GUEST_MODE=true AND the
 *   backend has ALLOW_GUEST_LOGIN=true (a demo-only setup, off by default).
 *
 * The name is kept so existing imports keep working. The server enforces
 * every permission regardless - this only decides what the browser shows.
 */
const GUEST_MODE = process.env.NEXT_PUBLIC_GUEST_MODE === "true";

export function useGuestAuth(requiredRole: UserRole) {
  const router = useRouter();
  const { user, accessToken, setAuth } = useAuthStore();
  const [ready, setReady] = useState(false);

  const hydrated = useAuthHydrated();

  useEffect(() => {
    if (!hydrated) return;
    if (accessToken) {
      if (user && user.role !== requiredRole) {
        router.replace(user.role === "provider" ? "/provider/dashboard" : "/dashboard");
        return;
      }
      setReady(true);
      return;
    }

    if (!GUEST_MODE) {
      router.replace("/login");
      return;
    }

    guestLogin(requiredRole)
      .then((res) => {
        setAuth(res);
        setReady(true);
      })
      .catch(() => {
        // Guest login disabled or backend unreachable: stay on the loading state.
      });
  }, [hydrated, accessToken, user, requiredRole, setAuth, router]);

  return { user, accessToken, ready };
}
