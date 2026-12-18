"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import useAuthentication from "@/hooks/useAuth";
import { useStore } from "@/store/appStore";
import { hasMobileBars } from "@/lib/mobileBars";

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
  const bannerRef = useRef<HTMLDivElement>(null);
  const visible = Boolean(userData?.isGuest) && !dismissed && !PUBLIC_PATHS.has(pathname);
  // Pinned under the mobile top bar only on pages that have one; elsewhere it stays in the flow.
  const pinned = hasMobileBars(pathname);
  // Chat screens fill the phone screen and already show "N messages left today" under the input,
  // so the banner is hidden there on phones instead of pushing the message box off-screen.
  const hideOnPhone = !pinned && pathname.startsWith("/learning-modes/");

  // On phones the banner is fixed under the top bar; publish its height as --guest-banner so
  // pages (via --app-top in globals.css) leave room for it instead of hiding content behind it.
  useEffect(() => {
    const root = document.documentElement;
    const el = bannerRef.current;
    if (!visible || !pinned || !el) {
      root.style.setProperty("--guest-banner", "0px");
      return;
    }
    const update = () => root.style.setProperty("--guest-banner", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.setProperty("--guest-banner", "0px");
    };
  }, [visible, pinned]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "true");
    }
  }, []);

  if (!visible) {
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
      ref={bannerRef}
      role="status"
      className={`w-full bg-surface-soft border-b border-line px-4 py-2 text-xs sm:text-sm text-ink flex items-center justify-between gap-2 z-40 ${hideOnPhone ? "max-[950px]:hidden" : ""} ${pinned ? "max-[950px]:fixed max-[950px]:left-0 max-[950px]:right-0 max-[950px]:top-[calc(3.5rem+env(safe-area-inset-top))]" : ""}`}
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
