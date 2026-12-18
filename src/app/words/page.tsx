"use client";

import React, { useMemo, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import useAuthentication from "@/hooks/useAuth";
import useGetAPIRequest from "@/hooks/useApiGet";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  BookOpen,
  Check,
  Clock,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

interface SavedWordItem {
  _id: string;
  word: string;
  meaning: string;
  example: string;
  translation?: string;
  source: "lookup" | "wod" | "summary";
  nextReviewAt: string;
  intervalDays: number;
}

const SOURCE_LABELS: Record<SavedWordItem["source"], { label: string; style: string }> = {
  wod: { label: "Word of the Day", style: "bg-amber-50 text-amber-700 border-amber-200" },
  lookup: { label: "Chat Lookup", style: "bg-indigo-50 text-primary border-indigo-200" },
  summary: { label: "Session Summary", style: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

export default function WordsPage() {
  const { userData } = useAuthentication();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | SavedWordItem["source"]>("all");
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const { data: wordsRes, isLoading } = useGetAPIRequest<SavedWordItem[]>(
    "/api/words",
    ["saved-words"],
    1000 * 30
  );
  const { data: reviewRes, refetch: refetchReview } = useGetAPIRequest<SavedWordItem[]>(
    "/api/words/review",
    ["review-words"],
    1000 * 30
  );

  const allWords = useMemo(() => wordsRes?.data || [], [wordsRes?.data]);
  const dueCards = reviewRes?.data || [];
  const masteredCount = useMemo(
    () => allWords.filter((w) => w.intervalDays >= 14).length,
    [allWords]
  );

  const words = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allWords.filter((w) => {
      if (sourceFilter !== "all" && w.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        (w.translation || "").toLowerCase().includes(q)
      );
    });
  }, [allWords, search, sourceFilter]);

  const activeCard = dueCards[reviewIdx];

  const handleDelete = async (id: string, word: string) => {
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/words/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Removed "${word}"`);
      queryClient.invalidateQueries({ queryKey: ["saved-words"] });
      queryClient.invalidateQueries({ queryKey: ["review-words"] });
    } catch {
      toast.error("Could not delete word");
    }
  };

  const handleReviewAnswer = async (remembered: boolean) => {
    if (!activeCard || submittingReview) return;
    setSubmittingReview(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/words/${encodeURIComponent(activeCard._id)}/review`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remembered }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error("Review failed");

      if (json?.xpAwarded > 0) {
        queryClient.invalidateQueries({ queryKey: ["xp-progress"] });
        toast.success(`+${json.xpAwarded} XP`);
      }

      setFlipped(false);
      if (reviewIdx + 1 < dueCards.length) {
        setReviewIdx((i) => i + 1);
      } else {
        setIsReviewing(false);
        setReviewIdx(0);
        toast.success("Daily review complete!");
        await refetchReview();
        queryClient.invalidateQueries({ queryKey: ["saved-words"] });
      }
    } catch {
      toast.error("Could not save review");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="bg-surface min-h-dvh">
      <section className="flex flex-col min-[950px]:flex-row h-dvh max-w-[1600px] mx-auto overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto no-scrollbar bg-surface pt-app-top pb-app-bottom font-nunito-sans">
          <DashboardHeader userName={userData?.name} />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-4 pb-8 flex flex-col gap-6 sm:gap-8">
            {/* Hero Header */}
            <div className="bg-white rounded-3xl border border-line p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-surface-soft text-primary flex items-center justify-center shrink-0">
                  <BookOpen className="w-6 h-6" aria-hidden />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight">
                    My Words
                  </h2>
                  <p className="text-xs sm:text-sm text-muted">
                    Build your personal vocabulary with spaced-repetition flashcards
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setReviewIdx(0);
                  setFlipped(false);
                  setIsReviewing(true);
                }}
                disabled={dueCards.length === 0}
                className="min-h-11 px-5 rounded-2xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-50 shadow-sm hover:opacity-95 transition-opacity shrink-0"
              >
                <Sparkles className="w-4 h-4" aria-hidden />
                <span>
                  {dueCards.length > 0 ? `Review now (${dueCards.length})` : "All caught up"}
                </span>
              </button>
            </div>

            {/* Stats Strip */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-white rounded-2xl border border-line p-3.5 sm:p-4 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-surface-soft text-primary flex items-center justify-center shrink-0 max-[480px]:hidden">
                  <Layers className="w-4 h-4" aria-hidden />
                </span>
                <div>
                  <p className="text-lg sm:text-xl font-extrabold text-ink leading-tight">
                    {allWords.length}
                  </p>
                  <p className="text-[11px] font-semibold text-muted">Saved words</p>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-line p-3.5 sm:p-4 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 max-[480px]:hidden">
                  <Clock className="w-4 h-4" aria-hidden />
                </span>
                <div>
                  <p className="text-lg sm:text-xl font-extrabold text-ink leading-tight">
                    {dueCards.length}
                  </p>
                  <p className="text-[11px] font-semibold text-muted">Due today</p>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-line p-3.5 sm:p-4 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 max-[480px]:hidden">
                  <Check className="w-4 h-4" aria-hidden />
                </span>
                <div>
                  <p className="text-lg sm:text-xl font-extrabold text-ink leading-tight">
                    {masteredCount}
                  </p>
                  <p className="text-[11px] font-semibold text-muted">Mastered</p>
                </div>
              </div>
            </div>

            {/* Flashcard Review Mode */}
            {isReviewing && activeCard && (
              <section className="bg-white rounded-3xl border border-primary/30 p-5 sm:p-6 flex flex-col gap-4 shadow-md">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-primary shrink-0">
                      Card {reviewIdx + 1} of {dueCards.length}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-surface-soft overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${((reviewIdx + 1) / dueCards.length) * 100}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReviewing(false)}
                    aria-label="Close review"
                    className="w-10 h-10 rounded-full bg-surface-soft text-ink flex items-center justify-center border-0 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="w-full min-h-48 rounded-2xl bg-surface-soft p-6 flex flex-col items-center justify-center text-center gap-2.5 border border-line cursor-pointer hover:border-primary/40 transition-colors"
                >
                  {!flipped ? (
                    <>
                      <span className="text-2xl sm:text-3xl font-extrabold text-ink capitalize">
                        {activeCard.word}
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        Tap card to reveal meaning
                      </span>
                    </>
                  ) : (
                    <>
                      {activeCard.translation && (
                        <span className="px-3 py-1 rounded-full bg-white text-xs font-bold text-primary border border-line">
                          {activeCard.translation}
                        </span>
                      )}
                      <p className="text-base sm:text-lg font-semibold text-ink max-w-md">
                        {activeCard.meaning}
                      </p>
                      {activeCard.example && (
                        <p className="text-xs sm:text-sm text-muted italic max-w-md">
                          &ldquo;{activeCard.example}&rdquo;
                        </p>
                      )}
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleReviewAnswer(false)}
                    disabled={submittingReview}
                    className="min-h-11 px-5 rounded-2xl bg-surface-soft text-ink text-sm font-bold flex items-center gap-2 border border-line cursor-pointer hover:bg-line/50"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden />
                    <span>Forgot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewAnswer(true)}
                    disabled={submittingReview}
                    className="min-h-11 px-5 rounded-2xl bg-primary text-white text-sm font-bold flex items-center gap-2 border-0 cursor-pointer hover:opacity-95"
                  >
                    <Check className="w-4 h-4" aria-hidden />
                    <span>Remembered (+2 XP)</span>
                  </button>
                </div>
              </section>
            )}

            {/* Search & Source Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2"
                  aria-hidden
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search saved words..."
                  className="w-full h-11 pl-11 pr-4 rounded-2xl bg-white border border-line text-sm text-ink outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "wod", label: "WOD" },
                    { id: "lookup", label: "Lookup" },
                    { id: "summary", label: "Summary" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSourceFilter(tab.id)}
                    className={`min-h-11 px-4 rounded-2xl text-xs font-bold border cursor-pointer shrink-0 transition-colors ${
                      sourceFilter === tab.id
                        ? "bg-primary text-white border-primary"
                        : "bg-white text-ink border-line hover:border-primary/40"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Word Grid */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-36 rounded-3xl bg-white border border-line animate-pulse"
                  />
                ))}
              </div>
            ) : words.length === 0 ? (
              <div className="bg-white rounded-3xl border border-line p-12 text-center flex flex-col items-center gap-2.5">
                <div className="w-12 h-12 rounded-2xl bg-surface-soft text-primary flex items-center justify-center">
                  <Bookmark className="w-6 h-6" aria-hidden />
                </div>
                <p className="text-base font-extrabold text-ink">
                  {allWords.length === 0 ? "No saved words yet" : "No matching words"}
                </p>
                <p className="text-xs sm:text-sm text-muted max-w-sm">
                  {allWords.length === 0
                    ? "Tap any word in a tutor reply or save Word of the Day to build your deck."
                    : "Try clearing your search or switching the filter."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {words.map((item) => {
                  const badge = SOURCE_LABELS[item.source] || SOURCE_LABELS.lookup;
                  const isPlaceholderMeaning = item.meaning === "Saved vocabulary word";
                  return (
                    <article
                      key={item._id}
                      className="bg-white rounded-3xl border border-line p-5 flex flex-col justify-between gap-3.5 shadow-xs hover:shadow-md hover:border-primary/30 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg font-extrabold text-ink capitalize truncate">
                              {item.word}
                            </h3>
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${badge.style}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          {item.translation && (
                            <p className="text-xs font-bold text-primary mt-1">
                              {item.translation}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item._id, item.word)}
                          aria-label={`Delete ${item.word}`}
                          className="w-10 h-10 rounded-xl bg-surface-soft text-muted hover:text-red-600 hover:bg-red-50 flex items-center justify-center border-0 cursor-pointer shrink-0 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden />
                        </button>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <p
                          className={`text-sm leading-relaxed ${
                            isPlaceholderMeaning ? "text-muted italic" : "text-ink"
                          }`}
                        >
                          {isPlaceholderMeaning
                            ? "Saved from Word of the Day — tap Review to practise."
                            : item.meaning}
                        </p>
                        {item.example && (
                          <p className="text-xs text-muted italic border-l-2 border-primary/30 pl-2.5">
                            &ldquo;{item.example}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-semibold text-muted pt-2.5 border-t border-line">
                        <span>
                          {item.intervalDays >= 14
                            ? "Mastered"
                            : `Next review: ${item.intervalDays}d interval`}
                        </span>
                        <span>
                          {new Date(item.nextReviewAt) <= new Date()
                            ? "Due now"
                            : new Date(item.nextReviewAt).toLocaleDateString()}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </section>
    </div>
  );
}
