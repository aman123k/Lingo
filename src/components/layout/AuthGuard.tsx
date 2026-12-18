"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import useAuthentication from "@/hooks/useAuth";
import Loader from "@/components/ui/Loader";
import { getClientCookie, setClientCookie, deleteClientCookie } from "@/lib/cookie";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { userData, isLoading } = useAuthentication();
  const [mounted, setMounted] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  const allowedPaths = useMemo(
    () => [
      "/get-started",
      "/survey",
      "/login",
      "/forgot-password",
      "/forgot-password/sent",
      "/callback",
    ],
    []
  );

  // Set mounted state once client-side is ready
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const isPublicPath = allowedPaths.includes(pathname);
    const hasAuthCookieFlag = getClientCookie("lingo_logged_in") === "true";

    // During initial loading
    if (isLoading) {
      if (isPublicPath) {
        // If they are visiting login/auth pages and are likely logged in, show loader instead of form to avoid flickering
        if (
          hasAuthCookieFlag &&
          (pathname === "/login" || pathname === "/get-started" || pathname === "/forgot-password")
        ) {
          setAuthorized(false);
        } else {
          setAuthorized(true);
        }
      } else if (hasAuthCookieFlag) {
        // Assume logged in (to prevent full-screen loader) and render layout structure.
        // The background fetch will either complete successfully or fail and redirect.
        setAuthorized(true);
      } else {
        // Protected route without cookie flag -> force show loader
        setAuthorized(false);
      }
      return;
    }

    // After loading completes
    if (!userData) {
      // User is logged out (or fetch failed)
      deleteClientCookie("lingo_logged_in");

      if (!isPublicPath) {
        setAuthorized(false);
        router.replace("/login");
      } else {
        setAuthorized(true);
      }
    } else {
      // User is logged in
      setClientCookie("lingo_logged_in", "true", userData.isGuest ? 1 : 30);
      if (userData.isGuest) {
        setClientCookie("lingo_guest", "true", 1);
      } else {
        deleteClientCookie("lingo_guest");
      }

      const isComplete = userData.isSurveyComplete;

      if (userData.isGuest && pathname === "/survey") {
        setAuthorized(false);
        router.replace("/learning-modes/chat");
      } else if (userData.isGuest && (pathname === "/login" || pathname === "/get-started")) {
        // Allow guests to visit /login or /get-started to sign into an existing account
        setAuthorized(true);
      } else if (isComplete && isPublicPath) {
        setAuthorized(false);
        router.replace(userData.isGuest ? "/learning-modes/chat" : "/");
      } else if (!isComplete && !allowedPaths.includes(pathname)) {
        setAuthorized(false);
        router.replace("/login");
      } else {
        setAuthorized(true);
      }
    }
  }, [userData, isLoading, pathname, router, allowedPaths, mounted]);

  // Prevent SSR/hydration mismatches by returning null/loader on initial mount
  if (!mounted) {
    return (
      <div className="relative min-h-screen min-w-full bg-surface">
        <Loader />
      </div>
    );
  }

  const isPublicPath = allowedPaths.includes(pathname);
  const hasAuthCookieFlag = getClientCookie("lingo_logged_in") === "true";
  const isAuthPage =
    pathname === "/login" || pathname === "/get-started" || pathname === "/forgot-password";

  // While loading, block page and show loader if:
  // 1. It is a protected route and we don't have the logged_in cookie flag (meaning we're logged out)
  // 2. It is an auth page and we DO have the logged_in cookie flag (meaning we're probably logged in and will redirect)
  if (isLoading && ((!isPublicPath && !hasAuthCookieFlag) || (isAuthPage && hasAuthCookieFlag))) {
    return (
      <div className="relative min-h-screen min-w-full bg-surface">
        <Loader />
      </div>
    );
  }

  // If not authorized yet (e.g. redirecting), show page loader
  if (!authorized) {
    return (
      <div className="relative min-h-screen min-w-full bg-surface">
        <Loader />
      </div>
    );
  }

  return <>{children}</>;
}
