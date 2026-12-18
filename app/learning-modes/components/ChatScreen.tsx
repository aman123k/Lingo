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
import { CircleAlert, Check, Loader2, SpellCheck } from "lucide-react";

const normalise = (s: string) =>
  s.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?'"]/g, "").replace(/\s+/g, " ");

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

function ChatScreen({
  apiEndpoint,
  query,
}: {
  apiEndpoint: string;
  query?: string;
}) {
  const { userMessage, isAwaitingReply } = useStore();
  const [loadingFeedbackId, setLoadingFeedbackId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeTtsLoading(setLoadingAudioId);
    return () => {
      unsubscribe();
      stopSpeaking();
    };
  }, []);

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
    <section className="h-[calc(100dvh-156px-75px)] max-[950px]:h-[calc(100dvh-79px-90px)]">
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
                      {loadingAudioId && loadingAudioId === msg._id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-muted" aria-hidden />
                      ) : (
                        <MdReplay className={actionIcon} aria-hidden />
                      )}
                      <span className="text-xs text-[#1b1818] font-nunito-sans font-semibold max-[950px]:hidden">
                        {loadingAudioId && loadingAudioId === msg._id ? "Loading…" : "Replay"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTranslate(msg)}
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
                  onClick={() => openFeedback(msg)}
                  disabled={isLoadingFeedback || isPendingSave}
                  aria-label={feedbackLabel}
                  title={feedbackLabel}
                  className={`rounded-full p-1.5 flex items-center justify-center transition-colors duration-300 flex-shrink-0 disabled:opacity-50 disabled:cursor-wait
                    focus-visible:outline-2 focus-visible:outline-primary
                    ${isLoadingFeedback
                      ? "bg-slate-100"
                      : !hasFeedback
                        ? "bg-surface-soft border border-line hover:bg-line"
                        : isCorrect
                          ? "bg-green-500 hover:bg-green-600"
                          : "bg-warning hover:bg-[#E08F22]"}`}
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

        {/* Typing indicator while the tutor is replying. */}
        {isAwaitingReply && (
          <div
            className="px-5 py-4 bg-white rounded-xl shadow-md w-max flex gap-1.5 items-center max-[950px]:bg-surface-soft max-[950px]:shadow-none"
            role="status"
            aria-label="Tutor is typing"
          >
            <span className="w-2 h-2 rounded-full bg-[#ABB1E9] animate-bounce [animation-delay:-0.3s]" />
            <span className="w-2 h-2 rounded-full bg-[#ABB1E9] animate-bounce [animation-delay:-0.15s]" />
            <span className="w-2 h-2 rounded-full bg-[#ABB1E9] animate-bounce" />
          </div>
        )}
      </section>
    </section>
  );
}

export default ChatScreen;
