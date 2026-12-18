"use client";

import React, { useEffect } from "react";
import toast from "react-hot-toast";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type PromptListener = (event: BeforeInstallPromptEvent | null) => void;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<PromptListener>();

export const subscribeInstallPrompt = (listener: PromptListener): (() => void) => {
  promptListeners.add(listener);
  listener(deferredPrompt);
  return () => {
    promptListeners.delete(listener);
  };
};

export const setDeferredInstallPrompt = (event: BeforeInstallPromptEvent | null) => {
  deferredPrompt = event;
  promptListeners.forEach((l) => l(deferredPrompt));
};

export const triggerInstallPrompt = async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
  if (!deferredPrompt) return "unavailable";
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  if (choice.outcome === "accepted") {
    setDeferredInstallPrompt(null);
  }
  return choice.outcome;
};

export default function PwaProvider() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Track visits once per browser session for install prompt gating
    if (!sessionStorage.getItem("lingo_visit_counted")) {
      sessionStorage.setItem("lingo_visit_counted", "1");
      const prev = Number(localStorage.getItem("lingo_visit_count") || "0");
      localStorage.setItem("lingo_visit_count", String(prev + 1));
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV !== "production") {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => undefined);
      } else {
        const showUpdateToast = (waitingWorker: ServiceWorker) => {
          toast(
            (t) => (
              <div className="flex items-center gap-3 text-sm">
                <span>A new version of Lingo is available</span>
                <button
                  type="button"
                  onClick={() => {
                    toast.dismiss(t.id);
                    waitingWorker.postMessage({ type: "SKIP_WAITING" });
                  }}
                  className="px-3 py-1 rounded-lg bg-primary text-white text-xs font-semibold outline-none border-0 cursor-pointer"
                >
                  Refresh
                </button>
              </div>
            ),
            { id: "sw-update", duration: Infinity }
          );
        };

        let refreshing = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });

        const registerSw = async () => {
          try {
            const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
            if (reg.waiting) {
              showUpdateToast(reg.waiting);
            }
            reg.addEventListener("updatefound", () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener("statechange", () => {
                if (installing.state === "installed" && navigator.serviceWorker.controller) {
                  showUpdateToast(installing);
                }
              });
            });
          } catch (err) {
            console.warn("SW registration failed:", err);
          }
        };

        if (document.readyState === "complete") {
          void registerSw();
        } else {
          window.addEventListener("load", () => void registerSw(), { once: true });
        }
      }
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  return null;
}
