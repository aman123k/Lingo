"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import useAuthentication from "@/app/hooks/useAuth";
import { useStore } from "@/app/store/store";

const DISMISS_KEY = "lingo_guest_banner_dismissed";
const PUBLIC_PATHS = new Set([
  "/login",
  "/get-started",
  "/survey",
  "/forgot-password",
  "/forgot-password/sent",
  "/callback",
]);

export default function GuestBanner() {
  const pathname = usePathname();
  const { userData } = useAuthentication();
  const setGuestUpgradeModalOpen = useStore((s) => s.setGuestUpgradeModalOpen);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "true");
    }
  }, []);

  if (!userData?.isGuest || dismissed || PUBLIC_PATHS.has(pathname)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(DISMISS_KEY, "true");
    }
  };

  return (
    <div
      role="status"
      className="w-full bg-surface-soft border-b border-line px-4 py-2 text-xs sm:text-sm text-ink flex items-center justify-between gap-2 z-30"
    >
      <p className="flex-1 min-w-0 leading-snug">
        You&apos;re using Lingo as a guest — 5 messages today. Create a free account to save your
        progress.
      </p>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setGuestUpgradeModalOpen(true)}
          aria-label="Create account"
          className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold outline-none border-0 cursor-pointer whitespace-nowrap"
        >
          Create account
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss guest banner"
          className="p-1 rounded-lg text-muted hover:text-ink outline-none border-0 bg-transparent cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
