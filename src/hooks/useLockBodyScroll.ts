import { useEffect } from "react";

/** Stops the page behind a phone bottom sheet from scrolling while the sheet is open. */
export default function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked || typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 949.98px)").matches) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [locked]);
}
