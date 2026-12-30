// Scrollable chat history area with WhatsApp-style behaviour:
// instant bottom scroll on open, cursor-based upward infinite scroll with
// layout-effect anchoring, date separators + sticky floating date pill,
// unread counter + scroll-to-bottom button, and memoized message rows.
"use client";

import React, {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MdReplay, MdTranslate } from "react-icons/md";
import { useStore } from "@/store/appStore";
import { Message } from "@/types/message";
import { speakMessage, stopSpeaking, subscribeTtsLoading } from "@/features/chat/speech/speak";
import { resumeNaturalVoice } from "@/features/chat/speech/naturalVoice";
import { useChatHistory } from "@/features/chat/hooks/useChatHistory";
import {
  BookOpen,
  Check,
  ChevronDown,
  CircleAlert,
  Loader2,
  Mic,
  Sparkles,
  SpellCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { PronunciationSheet } from "@/features/chat/components/PronunciationSheet";
import { VocabPopover } from "@/features/chat/components/VocabPopover";

const normalise = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?'"]/g, "")
    .replace(/\s+/g, " ");

const isMessageCorrect = (msg: Message) => {
  if (!msg.correction) return false;
  const correction = normalise(msg.correction);
  return correction === "no correction needed" || correction === normalise(msg.content);
};

const actionButton =
  "flex items-center gap-2 border border-line rounded-full px-2 py-1 group focus-visible:outline-2 focus-visible:outline-primary";
const actionIcon =
  "group-hover:bg-[#ABB1E9] p-0.5 rounded-full group-hover:text-white bg-surface-soft text-lg";

const toLocalDayKey = (ts: Date | string): string => {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "unknown";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const formatDateLabel = (ts: Date | string): string => {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((todayStart.getTime() - msgStart.getTime()) / 86_400_000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) {
    return new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(d);
  }
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
};

const formatTimeLabel = (ts: Date | string): string => {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
};

interface MessageRowProps {
  msg: Message;
  loadingAudioId: string | null;
  loadingFeedbackId: string | null;
  loadingRephraseId: string | null;
  onTranslate: (msg: Message) => void;
  onOpenFeedback: (msg: Message) => void;
  onOpenRephrase: (msg: Message) => void;
  onOpenPronunciation: (msg: Message) => void;
  onTapWord: (word: string, msg: Message) => void;
}

const MessageRow = memo(function MessageRow({
  msg,
  loadingAudioId,
  loadingFeedbackId,
  loadingRephraseId,
  onTranslate,
  onOpenFeedback,
  onOpenRephrase,
  onOpenPronunciation,
  onTapWord,
}: MessageRowProps) {
  const timeStr = formatTimeLabel(msg.timestamp);

  if (msg.role === "model") {
    const isThisLoadingAudio = Boolean(loadingAudioId && loadingAudioId === msg._id);
    return (
      <div
        className="px-6 py-4 bg-white rounded-xl shadow-md max-w-[85%] max-[950px]:bg-none max-[950px]:w-[97%]
          max-[950px]:shadow-none max-[950px]:px-0 max-[950px]:py-0 max-[950px]:flex-col max-[950px]:gap-2.5
          flex flex-col gap-3"
      >
        <div className="flex flex-col gap-2 max-[950px]:bg-surface-soft max-[950px]:p-4 max-[950px]:rounded-xl">
          <p
            onClick={(e) => {
              if (!msg._id || msg._id.startsWith("temp-")) return;
              const target = e.target as HTMLElement | null;
              const word = target?.closest<HTMLElement>("[data-word]")?.dataset.word;
              if (word) onTapWord(word, msg);
            }}
            className="font-nunito-sans font-medium text-base text-ink max-[950px]:text-md select-text"
          >
            {msg._id && !msg._id.startsWith("temp-")
              ? msg.content.split(/(\s+)/).map((part, idx) => {
                  const isWord = /[\p{L}\p{N}]/u.test(part);
                  if (!isWord) return <React.Fragment key={idx}>{part}</React.Fragment>;
                  return (
                    <span
                      key={idx}
                      data-word={part}
                      className="underline decoration-dotted decoration-primary/35 hover:decoration-primary hover:text-primary cursor-pointer"
                    >
                      {part}
                    </span>
                  );
                })
              : msg.content}
          </p>
          {msg.showTranslation && msg.translatedContent && (
            <p className="font-nunito-sans text-sm text-muted border-t border-line pt-2">
              {msg.translatedContent}
            </p>
          )}
          {timeStr && <span className="text-[10px] text-muted self-end">{timeStr}</span>}
        </div>
        <div className="flex gap-2.5 items-center flex-wrap">
          <button
            type="button"
            onClick={() =>
              void speakMessage({
                id: msg._id,
                text: msg.content,
                voice: msg.voice,
                voiceKey: msg.voiceKey,
              })
            }
            className={actionButton}
            aria-label="Replay this message aloud"
            title="Replay"
          >
            {isThisLoadingAudio ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted" aria-hidden />
            ) : (
              <MdReplay className={actionIcon} aria-hidden />
            )}
            <span className="text-xs text-[#1b1818] font-nunito-sans font-semibold max-[950px]:hidden">
              {isThisLoadingAudio ? "Loading…" : "Replay"}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              void speakMessage({
                id: msg._id,
                text: msg.content,
                voice: msg.voice,
                voiceKey: msg.voiceKey,
                slow: true,
              })
            }
            className={actionButton}
            aria-label="Replay this message slowly"
            title="Slow replay (0.8x)"
          >
            <span aria-hidden className="text-sm leading-none">
              🐢
            </span>
            <span className="text-xs text-muted font-nunito-sans font-semibold max-[950px]:hidden">
              Slow
            </span>
          </button>
          <button
            type="button"
            onClick={() => onTranslate(msg)}
            disabled={msg.isTranslating}
            className={`${actionButton} disabled:opacity-60`}
            aria-label={msg.showTranslation ? "Hide translation" : "Translate this message"}
            aria-pressed={Boolean(msg.showTranslation)}
            title={msg.showTranslation ? "Hide translation" : "Translate"}
          >
            {msg.isTranslating ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted" aria-hidden />
            ) : (
              <MdTranslate className={actionIcon} aria-hidden />
            )}
            <span className="text-xs text-muted font-nunito-sans font-semibold max-[950px]:hidden">
              {msg.isTranslating
                ? "Translating…"
                : msg.showTranslation
                  ? "Hide translation"
                  : "Translate"}
            </span>
          </button>
          {msg._id && !msg._id.startsWith("temp-") && (
            <>
              <button
                type="button"
                onClick={() => onOpenPronunciation(msg)}
                className={actionButton}
                aria-label="Practise saying this message"
                title="Practise saying it"
              >
                <Mic className={actionIcon} aria-hidden />
                <span className="text-xs text-muted font-nunito-sans font-semibold max-[950px]:hidden">
                  Practise saying it
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const firstWord = msg.content.match(/[\p{L}\p{N}'-]+/u)?.[0];
                  if (firstWord) onTapWord(firstWord, msg);
                }}
                className={actionButton}
                aria-label="Look up a word in this message"
                title="Look up a word"
              >
                <BookOpen className={actionIcon} aria-hidden />
                <span className="text-xs text-muted font-nunito-sans font-semibold max-[950px]:hidden">
                  Look up word
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const isCorrect = isMessageCorrect(msg);
  const hasFeedback = Boolean(msg.correction);
  const isLoadingFeedback = loadingFeedbackId === msg._id;
  const isLoadingRephrase = loadingRephraseId === msg._id;
  const isPendingSave = !msg._id || msg._id.startsWith("temp-");
  const feedbackLabel = isPendingSave
    ? "Saving your message…"
    : isLoadingFeedback
      ? "Checking your grammar…"
      : !hasFeedback
        ? "Check grammar for this message"
        : isCorrect
          ? "No mistakes found — view feedback"
          : "Mistakes found — view corrections";

  return (
    <div className="ml-auto flex items-center gap-3 max-[650px]:gap-2 max-w-[90%]">
      <button
        type="button"
        onClick={() => onOpenRephrase(msg)}
        disabled={isLoadingRephrase || isPendingSave}
        aria-label="Say it better"
        title="Say it better"
        className="rounded-full px-2.5 py-1 flex items-center gap-1 bg-surface-soft border border-line hover:bg-line text-xs font-semibold text-ink flex-shrink-0 disabled:opacity-50"
      >
        {isLoadingRephrase ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
        ) : (
          <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
        )}
        <span className="max-[650px]:hidden">Say it better</span>
      </button>
      <button
        type="button"
        onClick={() => onOpenFeedback(msg)}
        disabled={isLoadingFeedback || isPendingSave}
        aria-label={feedbackLabel}
        title={feedbackLabel}
        className={`rounded-full p-1.5 flex items-center justify-center transition-colors duration-300 flex-shrink-0 disabled:opacity-50 disabled:cursor-wait
          focus-visible:outline-2 focus-visible:outline-primary
          ${
            isLoadingFeedback
              ? "bg-slate-100"
              : !hasFeedback
                ? "bg-surface-soft border border-line hover:bg-line"
                : isCorrect
                  ? "bg-green-500 hover:bg-green-600"
                  : "bg-warning hover:bg-[#E08F22]"
          }`}
      >
        {isLoadingFeedback ? (
          <Loader2 className="h-4 w-4 text-slate-500 animate-spin" aria-hidden />
        ) : !hasFeedback ? (
          <SpellCheck className="h-4 w-4 text-primary" aria-hidden />
        ) : isCorrect ? (
          <Check className="h-4 w-4 text-white" aria-hidden />
        ) : (
          <CircleAlert className="h-4 w-4 text-white" aria-hidden />
        )}
      </button>

      <div className="bg-primary shadow-md px-5 py-3.5 rounded-xl flex flex-col gap-1">
        <p className="font-nunito-sans font-medium text-base text-white max-[950px]:text-md">
          {msg.content}
        </p>
        {timeStr && <span className="text-[10px] text-white/70 self-end">{timeStr}</span>}
      </div>
    </div>
  );
});

function ChatScreen({ apiEndpoint, query }: { apiEndpoint: string; query?: string }) {
  const {
    userMessage,
    isAwaitingReply,
    streamingText,
    setUtilitySidebar,
    setSubscriptionModalOpen,
    setGuestUpgradeModalOpen,
  } = useStore();
  const [loadingFeedbackId, setLoadingFeedbackId] = useState<string | null>(null);
  const [loadingRephraseId, setLoadingRephraseId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [pronunciationMsg, setPronunciationMsg] = useState<Message | null>(null);
  const [vocabTarget, setVocabTarget] = useState<{ word: string; messageId: string } | null>(null);

  const handleTapWord = useCallback((word: string, msg: Message) => {
    if (!msg._id || msg._id.startsWith("temp-")) return;
    setVocabTarget({ word, messageId: msg._id });
  }, []);

  const [showScrollButton, setShowScrollButton] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [stickyDate, setStickyDate] = useState<string>("");
  const [showStickyDate, setShowStickyDate] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const didInitialScrollRef = useRef(false);
  const pendingAnchorRef = useRef<{
    prevScrollHeight: number;
    prevScrollTop: number;
  } | null>(null);
  const prevLastIdRef = useRef<string | undefined>(undefined);
  const stickyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    handleTranslate,
    handleGetFeedback,
  } = useChatHistory({
    apiEndpoint,
    enableAutoSpeak: true,
    query,
  });

  // Reset scroll state when switching mode/query
  useEffect(() => {
    didInitialScrollRef.current = false;
    prevLastIdRef.current = undefined;
    pendingAnchorRef.current = null;
    isAtBottomRef.current = true;
    setUnreadCount(0);
    setShowScrollButton(false);
  }, [apiEndpoint, query]);

  useEffect(() => {
    const unsubscribe = subscribeTtsLoading(setLoadingAudioId);
    void resumeNaturalVoice();
    return () => {
      unsubscribe();
      stopSpeaking();
      if (stickyTimerRef.current) clearTimeout(stickyTimerRef.current);
    };
  }, []);

  const openFeedback = useCallback(
    async (msg: Message) => {
      if (!msg._id || msg._id.startsWith("temp-") || loadingFeedbackId === msg._id) {
        return;
      }
      const needsApiCall = !msg.correction;
      if (needsApiCall) setLoadingFeedbackId(msg._id);
      try {
        await handleGetFeedback(msg);
      } finally {
        if (needsApiCall) setLoadingFeedbackId(null);
      }
    },
    [handleGetFeedback, loadingFeedbackId]
  );

  const openRephrase = useCallback(
    async (msg: Message) => {
      if (!msg._id || msg._id.startsWith("temp-") || loadingRephraseId === msg._id) {
        return;
      }
      setLoadingRephraseId(msg._id);
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/rephrase?chatId=${encodeURIComponent(msg._id)}`,
          { method: "POST", credentials: "include" }
        );
        const json = await res.json().catch(() => null);
        if (res.status === 403 && json?.isLimitReached) {
          if ((json.plan ?? json.usage?.plan) === "guest") {
            setGuestUpgradeModalOpen(true);
          } else {
            setSubscriptionModalOpen(true);
          }
          toast.error(json.message || "Rephrase limit reached");
          return;
        }
        if (!res.ok || !json?.status) {
          toast.error(json?.message || "Could not rephrase message");
          return;
        }
        setUtilitySidebar({
          isOpen: true,
          title: "Say it better",
          yourWords: msg.content,
          rephrase: { chatId: msg._id, ...json.data },
        });
      } catch {
        toast.error("Could not rephrase message");
      } finally {
        setLoadingRephraseId(null);
      }
    },
    [loadingRephraseId, setGuestUpgradeModalOpen, setSubscriptionModalOpen, setUtilitySidebar]
  );

  // Group messages by local calendar day for date separators
  const groupedMessages = useMemo(() => {
    const groups: Array<{ dayKey: string; label: string; items: Message[] }> = [];
    for (const msg of userMessage || []) {
      const dayKey = toLocalDayKey(msg.timestamp);
      const last = groups[groups.length - 1];
      if (!last || last.dayKey !== dayKey) {
        groups.push({
          dayKey,
          label: formatDateLabel(msg.timestamp),
          items: [msg],
        });
      } else {
        last.items.push(msg);
      }
    }
    return groups;
  }, [userMessage]);

  const oldestId = userMessage?.[0]?._id;
  const lastMsg = userMessage?.[userMessage.length - 1];
  const lastId = lastMsg?._id;
  const lastRole = lastMsg?.role;
  const lastContentLen = lastMsg?.content?.length ?? 0;

  // A. Instant bottom scroll on initial paint (no flash of top)
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || isLoading || userMessage.length === 0 || didInitialScrollRef.current) {
      return;
    }
    el.scrollTop = el.scrollHeight;
    didInitialScrollRef.current = true;
    isAtBottomRef.current = true;
    prevLastIdRef.current = lastId;
  }, [isLoading, userMessage.length, lastId]);

  // B. Prepend scroll anchoring synchronously before paint (zero jump, no setTimeout)
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const anchor = pendingAnchorRef.current;
    if (!el || !anchor) return;
    el.scrollTop = anchor.prevScrollTop + (el.scrollHeight - anchor.prevScrollHeight);
    pendingAnchorRef.current = null;
  }, [oldestId]);

  // B. IntersectionObserver on top sentinel (~300px before top)
  useEffect(() => {
    const root = scrollRef.current;
    const sentinel = topSentinelRef.current;
    if (!root || !sentinel || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          pendingAnchorRef.current = {
            prevScrollHeight: root.scrollHeight,
            prevScrollTop: root.scrollTop,
          };
          void fetchNextPage();
        }
      },
      { root, rootMargin: "300px 0px 0px 0px", threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // C & E. Passive rAF-throttled scroll listener for isAtBottom, FAB, and sticky date
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        const atBottom = distFromBottom <= 80;
        isAtBottomRef.current = atBottom;
        setShowScrollButton(distFromBottom > 300);
        if (atBottom) setUnreadCount(0);

        // Update floating sticky date from topmost visible separator
        const separators = el.querySelectorAll<HTMLElement>("[data-date-label]");
        const containerTop = el.getBoundingClientRect().top;
        let currentLabel = "";
        for (const sep of separators) {
          const rect = sep.getBoundingClientRect();
          if (rect.top <= containerTop + 48) {
            currentLabel = sep.dataset.dateLabel || "";
          } else {
            if (!currentLabel) currentLabel = sep.dataset.dateLabel || "";
            break;
          }
        }
        if (currentLabel) {
          setStickyDate(currentLabel);
          setShowStickyDate(true);
          if (stickyTimerRef.current) clearTimeout(stickyTimerRef.current);
          stickyTimerRef.current = setTimeout(() => {
            setShowStickyDate(false);
          }, 1500);
        }
      });
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  // C. Auto-scroll only on new last message or streaming growth (never on prepend)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !didInitialScrollRef.current) return;

    if (isAwaitingReply && streamingText) {
      if (isAtBottomRef.current) {
        el.scrollTop = el.scrollHeight;
      }
      return;
    }

    if (lastId && lastId !== prevLastIdRef.current) {
      prevLastIdRef.current = lastId;
      if (lastRole === "user") {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
        setUnreadCount(0);
      } else if (isAtBottomRef.current) {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      } else {
        setUnreadCount((c) => c + 1);
      }
    }
  }, [lastId, lastRole, lastContentLen, streamingText, isAwaitingReply]);

  // F. Mobile keyboard (visualViewport resize) keeps bottom pinned when at bottom
  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return;
    const onResize = () => {
      const el = scrollRef.current;
      if (el && isAtBottomRef.current) {
        el.scrollTop = el.scrollHeight;
      }
    };
    vv.addEventListener("resize", onResize);
    return () => vv.removeEventListener("resize", onResize);
  }, []);

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setUnreadCount(0);
    isAtBottomRef.current = true;
  };

  return (
    <section className="flex-1 min-h-0 relative">
      {/* Floating sticky date pill while scrolling */}
      {stickyDate && (
        <div
          aria-hidden
          className={`pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-surface-soft text-muted text-xs font-semibold shadow-sm transition-opacity duration-300 motion-reduce:transition-none ${
            showStickyDate ? "opacity-100" : "opacity-0"
          }`}
        >
          {stickyDate}
        </div>
      )}

      <section
        ref={scrollRef}
        style={{ overflowAnchor: "none", overscrollBehavior: "contain" }}
        className="h-full overflow-y-auto py-4 flex flex-col gap-3.5 px-0.5 no-scrollbar overscroll-y-contain"
        aria-live="polite"
        aria-busy={isLoading}
      >
        {isLoading ? (
          <div className="flex flex-col gap-4 py-2" aria-label="Loading messages">
            {[false, true, false, true, false].map((isUser, idx) => (
              <div
                key={idx}
                className={`h-14 rounded-2xl animate-pulse ${
                  isUser
                    ? "ml-auto w-2/3 max-w-[260px] bg-primary/20"
                    : "w-3/4 max-w-[320px] bg-surface-soft"
                }`}
              />
            ))}
          </div>
        ) : (
          <>
            <div ref={topSentinelRef} className="h-1 w-full shrink-0" />

            {isFetchingNextPage && (
              <div
                className="flex justify-center py-2"
                role="status"
                aria-label="Loading older messages"
              >
                <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
              </div>
            )}

            {!hasNextPage && userMessage.length > 0 && (
              <div className="flex justify-center py-1">
                <span className="px-3 py-1 rounded-full bg-surface-soft text-muted text-[11px] font-semibold">
                  Start of conversation
                </span>
              </div>
            )}

            {groupedMessages.map((group) => (
              <div key={group.dayKey} className="flex flex-col gap-3.5">
                {group.label && (
                  <div data-date-label={group.label} className="flex justify-center my-1">
                    <span className="px-3 py-1 rounded-full bg-surface-soft text-muted text-xs font-semibold">
                      {group.label}
                    </span>
                  </div>
                )}
                {group.items.map((msg, index) => (
                  <MessageRow
                    key={msg._id || `${group.dayKey}-${index}`}
                    msg={msg}
                    loadingAudioId={loadingAudioId}
                    loadingFeedbackId={loadingFeedbackId}
                    loadingRephraseId={loadingRephraseId}
                    onTranslate={handleTranslate}
                    onOpenFeedback={openFeedback}
                    onOpenRephrase={openRephrase}
                    onOpenPronunciation={setPronunciationMsg}
                    onTapWord={handleTapWord}
                  />
                ))}
              </div>
            ))}
          </>
        )}

        {/* Typing / streaming indicator while the tutor is replying. */}
        {isAwaitingReply &&
          (streamingText ? (
            <div className="px-6 py-4 bg-white rounded-xl shadow-md max-w-[85%] max-[950px]:bg-surface-soft max-[950px]:shadow-none">
              <p className="font-nunito-sans font-medium text-base text-ink max-[950px]:text-md">
                {streamingText}
              </p>
            </div>
          ) : (
            <div
              className="px-5 py-4 bg-white rounded-xl shadow-md w-max flex gap-1.5 items-center max-[950px]:bg-surface-soft max-[950px]:shadow-none"
              role="status"
              aria-label="Tutor is typing"
            >
              <span className="w-2 h-2 rounded-full bg-[#ABB1E9] animate-bounce [animation-delay:-0.3s]" />
              <span className="w-2 h-2 rounded-full bg-[#ABB1E9] animate-bounce [animation-delay:-0.15s]" />
              <span className="w-2 h-2 rounded-full bg-[#ABB1E9] animate-bounce" />
            </div>
          ))}
      </section>

      {/* Scroll to bottom FAB with unread badge */}
      <button
        type="button"
        onClick={scrollToBottom}
        aria-label="Scroll to latest messages"
        className={`absolute bottom-4 right-4 z-20 w-10 h-10 rounded-full bg-surface text-primary shadow-lg flex items-center justify-center border-0 outline-none focus-visible:outline-2 focus-visible:outline-primary cursor-pointer transition-all duration-200 motion-reduce:transition-none ${
          showScrollButton
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-75 pointer-events-none"
        }`}
      >
        <ChevronDown className="w-5 h-5" aria-hidden />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      <PronunciationSheet message={pronunciationMsg} onClose={() => setPronunciationMsg(null)} />
      <VocabPopover target={vocabTarget} onClose={() => setVocabTarget(null)} />
    </section>
  );
}

export default ChatScreen;
