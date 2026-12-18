// Scrollable chat history area.
// Reads messages from the global store and wires up pagination,
// auto-scroll, inline translation and grammar feedback via the chat history hook.
"use client";

import React, { useEffect, useState } from "react";
import { MdReplay, MdTranslate } from "react-icons/md";
import { useStore } from "@/app/store/store";
import { Message } from "@/app/interface/messageInterface";
import { speakMessage, stopSpeaking, subscribeTtsLoading } from "../voice/speak";

import { useChatHistory } from "../hooks/useChatHistory";
import Loader from "@/app/UIKIT/Loader";
import { CircleAlert, Check, Loader2, Sparkles, SpellCheck } from "lucide-react";
import toast from "react-hot-toast";

const normalise = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?'"]/g, "")
    .replace(/\s+/g, " ");

/** True once feedback exists and it says the message was already correct. */
const isMessageCorrect = (msg: Message) => {
  if (!msg.correction) return false;
  const correction = normalise(msg.correction);
  return correction === "no correction needed" || correction === normalise(msg.content);
};

const actionButton =
  "flex items-center gap-2 border border-line rounded-full px-2 py-1 group focus-visible:outline-2 focus-visible:outline-primary";
const actionIcon =
  "group-hover:bg-[#ABB1E9] p-0.5 rounded-full group-hover:text-white bg-surface-soft text-lg";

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
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeTtsLoading(setLoadingAudioKey);
    return () => {
      unsubscribe();
      stopSpeaking();
    };
  }, []);

  const openRephrase = async (msg: Message) => {
    if (!msg._id || msg._id.startsWith("temp-") || loadingRephraseId === msg._id) return;
    setLoadingRephraseId(msg._id);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/rephrase?chatId=${encodeURIComponent(msg._id)}`,
        { method: "POST", credentials: "include" }
      );
      const json = await res.json().catch(() => null);
      if (res.status === 403 && json?.isLimitReached) {
        if ((json.plan ?? json.usage?.plan) === "guest") setGuestUpgradeModalOpen(true);
        else setSubscriptionModalOpen(true);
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
  };

  const { autoScroll, handleScroll, handleTranslate, isLoading, handleGetFeedback } =
    useChatHistory({
      apiEndpoint,
      enableAutoSpeak: true,
      query,
    });

  const openFeedback = async (msg: Message) => {
    if (!msg._id || msg._id.startsWith("temp-") || loadingFeedbackId === msg._id) return;
    const needsApiCall = !msg.correction;
    if (needsApiCall) setLoadingFeedbackId(msg._id);
    try {
      await handleGetFeedback(msg);
    } finally {
      if (needsApiCall) setLoadingFeedbackId(null);
    }
  };

  return (
    <section className="flex-1 min-h-0">
      <section
        className="h-full overflow-y-auto py-4 flex flex-col gap-3.5 px-0.5 no-scrollbar"
        ref={autoScroll}
        onScroll={handleScroll}
        aria-live="polite"
        aria-busy={isLoading}
      >
        {isLoading ? (
          <Loader />
        ) : (
          userMessage?.map((msg: Message, index: number) => {
            if (msg.role === "model") {
              return (
                <div
                  key={msg._id || index}
                  className="px-6 py-4 bg-white rounded-xl shadow-md max-w-max max-[950px]:bg-none max-[950px]:w-[97%]
                    max-[950px]:shadow-none max-[950px]:px-0 max-[950px]:py-0 max-[950px]:flex-col max-[950px]:gap-2.5
                    flex flex-col gap-4"
                >
                  <div className="flex flex-col gap-2 max-[950px]:bg-surface-soft max-[950px]:p-4 max-[950px]:rounded-xl">
                    <p className="font-nunito-sans font-medium text-base text-ink max-[950px]:text-md">
                      {msg.content}
                    </p>
                    {/* Inline translation, toggled by the Translate button. */}
                    {msg.showTranslation && msg.translatedContent && (
                      <p className="font-nunito-sans text-sm text-muted border-t border-line pt-2">
                        {msg.translatedContent}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2.5 items-center">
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
                      {loadingAudioKey && loadingAudioKey === msg._id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-muted" aria-hidden />
                      ) : (
                        <MdReplay className={actionIcon} aria-hidden />
                      )}
                      <span className="text-xs text-[#1b1818] font-nunito-sans font-semibold max-[950px]:hidden">
                        {loadingAudioKey && loadingAudioKey === msg._id ? "Loading…" : "Replay"}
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
                      onClick={() => handleTranslate(msg)}
                      disabled={msg.isTranslating}
                      className={`${actionButton} disabled:opacity-60`}
                      aria-label={
                        msg.showTranslation ? "Hide translation" : "Translate this message"
                      }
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
                  </div>
                </div>
              );
            }

            // User message: the round button opens grammar feedback.
            const isCorrect = isMessageCorrect(msg);
            const hasFeedback = Boolean(msg.correction);
            const isLoadingFeedback = loadingFeedbackId === msg._id;
            // Not saved on the server yet (still waiting for the tutor's reply).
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
              <div
                key={msg._id || index}
                className="ml-auto flex items-center gap-4 max-[650px]:gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => openRephrase(msg)}
                  disabled={loadingRephraseId === msg._id || isPendingSave}
                  aria-label="Say it better"
                  title="Say it better"
                  className="rounded-full px-2.5 py-1 flex items-center gap-1 bg-surface-soft border border-line hover:bg-line text-xs font-semibold text-ink flex-shrink-0 disabled:opacity-50"
                >
                  {loadingRephraseId === msg._id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
                  )}
                  <span className="max-[650px]:hidden">Say it better</span>
                </button>
                <button
                  type="button"
                  onClick={() => openFeedback(msg)}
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

                <p className="bg-primary shadow-md max-w-max max-[950px]:w-[97%] px-6 py-4 font-nunito-sans font-medium text-base text-white max-[950px]:text-md rounded-xl">
                  {msg.content}
                </p>
              </div>
            );
          })
        )}

        {/* Typing / streaming indicator while the tutor is replying. */}
        {isAwaitingReply &&
          (streamingText ? (
            <div className="px-6 py-4 bg-white rounded-xl shadow-md max-w-max max-[950px]:bg-surface-soft max-[950px]:shadow-none">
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
    </section>
  );
}

export default ChatScreen;
