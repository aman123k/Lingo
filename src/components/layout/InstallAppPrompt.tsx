"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { usePathname } from "next/navigation";
import useAuthentication from "@/hooks/useAuth";
import { hasMobileBars } from "@/lib/mobileBars";
import {
  BeforeInstallPromptEvent,
  subscribeInstallPrompt,
  triggerInstallPrompt,
} from "@/components/layout/PwaProvider";

const DISMISS_KEY = "lingo_install_dismissed_at";
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
// Shown only on pages with the mobile tab bar (it sits just above it); in chats it would cover the message box.

export default function InstallAppPrompt() {
  const { userData } = useAuthentication();
  const pathname = usePathname();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [eligible, setEligible] = useState(false);

  useEffect(() => {
    const unsub = subscribeInstallPrompt(setPromptEvent);
    return unsub;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || "0");
    setDismissed(Boolean(dismissedAt && Date.now() - dismissedAt < FOURTEEN_DAYS_MS));

    const ua = navigator.userAgent;
    const isIpadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    const isIos =
      (/iPad|iPhone|iPod/.test(ua) || isIpadOs) && !(window as { MSStream?: unknown }).MSStream;
    const inApp = /FBAN|FBAV|Instagram|Line|Twitter|WhatsApp/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);

    setIsInAppBrowser(isIos && inApp);
    setIsIosSafari(isIos && isSafari && !inApp);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !userData) {
      setEligible(false);
      return;
    }
    const visits = Number(localStorage.getItem("lingo_visit_count") || "1");
    const msgs = Number(localStorage.getItem("lingo_msg_count") || "0");
    setEligible(visits >= 2 || msgs >= 3);
  }, [userData]);

  if (isStandalone || dismissed || !userData || !eligible || !hasMobileBars(pathname)) {
    return null;
  }

  if (!promptEvent && !isIosSafari && !isInAppBrowser) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  };

  const handleInstall = async () => {
    const outcome = await triggerInstallPrompt();
    if (outcome === "dismissed") {
      handleDismiss();
    }
  };

  return (
    <aside
      role="region"
      aria-label="Install Lingo"
      className="fixed z-50 bottom-app-bottom left-3 right-3 min-[950px]:left-auto min-[950px]:right-6 min-[950px]:bottom-6 min-[950px]:w-[380px] bg-white border border-line rounded-2xl shadow-2xl shadow-indigo-950/15 p-4 flex flex-col gap-3"
    >
      <div className="flex items-start gap-3">
        <img src="/icons/icon-96.png" alt="" className="w-11 h-11 rounded-xl shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-ink leading-snug">Install the Lingo app</p>
          {promptEvent ? (
            <p className="text-xs text-muted leading-snug mt-0.5">
              Practise anytime from your home screen. It&apos;s quick and free.
            </p>
          ) : isInAppBrowser ? (
            <p className="text-xs text-muted leading-snug mt-0.5">
              Open this page in Safari, then add it to your home screen.
            </p>
          ) : (
            <p className="text-xs text-muted leading-snug mt-0.5">
              Tap{" "}
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1c398e"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-label="Share"
                role="img"
                className="inline -mt-0.5"
              >
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>{" "}
              in Safari, then &lsquo;Add to Home Screen&rsquo;.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="-mt-1 -mr-1 w-9 h-9 flex items-center justify-center rounded-full text-muted hover:text-ink hover:bg-surface-soft outline-none border-0 bg-transparent cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden />
        </button>
      </div>

      {promptEvent && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="flex-1 h-10 rounded-xl bg-surface-soft text-ink text-sm font-semibold outline-none border-0 cursor-pointer"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="flex-1 h-10 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-1.5 outline-none border-0 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden />
            Install
          </button>
        </div>
      )}
    </aside>
  );
}
