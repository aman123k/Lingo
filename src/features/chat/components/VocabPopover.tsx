"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Check, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import { useStore } from "@/store/appStore";

interface VocabData {
  word: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  translation: string;
}

export function VocabPopover({
  target,
  onClose,
}: {
  target: { word: string; messageId: string } | null;
  onClose: () => void;
}) {
  const { setSubscriptionModalOpen, setGuestUpgradeModalOpen } = useStore();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [data, setData] = useState<VocabData | null>(null);

  useEffect(() => {
    if (!target) {
      setData(null);
      setSaved(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setSaved(false);
    setData(null);

    const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiBase}/api/vocab/lookup`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word: target.word, messageId: target.messageId }),
    })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (res.status === 403 && json?.isLimitReached) {
          onClose();
          toast.error(json.message || "Vocab lookup limit reached");
          if (json.plan === "guest") setGuestUpgradeModalOpen(true);
          else setSubscriptionModalOpen(true);
          return;
        }
        if (!res.ok || !json?.status || !json?.data) {
          onClose();
          toast.error(json?.message || "Could not look up word");
          return;
        }
        setData(json.data);
      })
      .catch(() => {
        if (!cancelled) {
          onClose();
          toast.error("Could not look up word");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target, onClose, setGuestUpgradeModalOpen, setSubscriptionModalOpen]);

  if (!target) return null;

  const handleSave = async () => {
    if (!data || saving || saved) return;
    setSaving(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/words`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: data.word,
          meaning: data.meaning,
          example: data.example,
          translation: data.translation,
          source: "lookup",
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaved(true);
      toast.success(`Saved "${data.word}" to My Words`);
    } catch {
      toast.error("Could not save word");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end min-[950px]:items-center justify-center bg-ink/40 p-0 min-[950px]:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Word lookup"
        onClick={(e) => e.stopPropagation()}
        className="w-full min-[950px]:max-w-md bg-white rounded-t-3xl min-[950px]:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl flex flex-col gap-3 font-nunito-sans"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
          <div className="flex items-baseline gap-2 min-w-0">
            <h3 className="text-lg font-extrabold text-ink truncate">
              {data?.word || target.word}
            </h3>
            {data?.partOfSpeech && (
              <span className="text-xs font-semibold text-primary">{data.partOfSpeech}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close word lookup"
            className="w-10 h-10 rounded-full bg-surface-soft text-ink flex items-center justify-center border-0 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden />
          </button>
        </div>

        {loading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-muted text-sm font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden />
            <span>Looking up &ldquo;{target.word}&rdquo;...</span>
          </div>
        ) : data ? (
          <>
            {data.translation && (
              <div className="px-3 py-2 rounded-xl bg-surface-soft text-sm font-bold text-primary">
                {data.translation}
              </div>
            )}
            <p className="text-sm text-ink font-medium">{data.meaning}</p>
            {data.example && (
              <p className="text-xs text-muted italic border-l-2 border-primary/40 pl-3">
                &ldquo;{data.example}&rdquo;
              </p>
            )}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving || saved}
                className="min-h-10 px-4 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1.5 border-0 cursor-pointer disabled:opacity-70"
              >
                {saved ? (
                  <Check className="w-4 h-4" aria-hidden />
                ) : saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                ) : (
                  <Bookmark className="w-4 h-4" aria-hidden />
                )}
                <span>{saved ? "Saved" : "Save"}</span>
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
