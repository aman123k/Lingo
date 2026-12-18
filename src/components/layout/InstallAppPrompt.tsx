"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import useAuthentication from "@/hooks/useAuth";
import {
  BeforeInstallPromptEvent,
  subscribeInstallPrompt,
  triggerInstallPrompt,
} from "@/components/layout/PwaProvider";

const DISMISS_KEY = "lingo_install_dismissed_at";
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export default function InstallAppPrompt() {
  const { userData } = useAuthentication();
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
    const isIos = (/iPad|iPhone|iPod/.test(ua) || isIpadOs) && !(window as { MSStream?: unknown }).MSStream;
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

  if (isStandalone || dismissed || !userData || !eligible) {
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
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md bg-white border border-line rounded-2xl shadow-xl p-4 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        <img src="/icons/icon-96.png" alt="Lingo icon" className="w-10 h-10 rounded-xl shrink-0" />
        <div className="min-w-0">
          {promptEvent ? (
            <p className="text-xs sm:text-sm font-semibold text-ink leading-snug">
              Install Lingo — practise anytime from your home screen
            </p>
          ) : isInAppBrowser ? (
            <p className="text-xs sm:text-sm font-semibold text-ink leading-snug">
              Open in Safari to install Lingo on your home screen
            </p>
          ) : (
            <p className="text-xs sm:text-sm font-semibold text-ink leading-snug flex items-center gap-1 flex-wrap">
              <span>Tap the Share icon</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1c398e"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className="inline shrink-0"
              >
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
              <span>then &lsquo;Add to Home Screen&rsquo;</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {promptEvent && (
          <button
            type="button"
            onClick={() => void handleInstall()}
            aria-label="Install Lingo app"
            className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold flex items-center gap-1 outline-none border-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden />
            Install
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="p-1.5 rounded-lg text-muted hover:text-ink outline-none border-0 bg-transparent cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden />
        </button>
      </div>
    </aside>
  );
}
