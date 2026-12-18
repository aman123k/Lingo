"use client";

import React, { useEffect, useState } from "react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";
import { Loader2, Mic, Square, Volume2, X } from "lucide-react";
import toast from "react-hot-toast";
import { Message } from "@/types/message";
import { playPronunciationAudio } from "@/features/chat/speech/speak";
import { useStore } from "@/store/appStore";
import useLockBodyScroll from "@/hooks/useLockBodyScroll";

interface PronunciationWord {
  word: string;
  status: "ok" | "missed" | "wrong";
  heard?: string;
}

interface PronunciationResult {
  score: number;
  words: PronunciationWord[];
  tip?: string;
}

export function PronunciationSheet({
  message,
  onClose,
}: {
  message: Message | null;
  onClose: () => void;
}) {
  useLockBodyScroll(Boolean(message));
  const { setSubscriptionModalOpen, setGuestUpgradeModalOpen } = useStore();
  const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } =
    useSpeechRecognition();
  const [targetSentence, setTargetSentence] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [result, setResult] = useState<PronunciationResult | null>(null);

  useEffect(() => {
    setResult(null);
    SpeechRecognition.stopListening();
    resetTranscript();

    if (!message?._id) {
      setTargetSentence("");
      return;
    }

    setTargetSentence(message.content);
    let cancelled = false;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiBase}/api/pronunciation/target?messageId=${encodeURIComponent(message._id)}`, {
      credentials: "include",
    })
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        if (!cancelled && json?.status && json?.data?.target) {
          setTargetSentence(json.data.target);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      SpeechRecognition.stopListening();
      resetTranscript();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message?._id]);

  if (!message || !message._id) return null;

  const handleClose = () => {
    SpeechRecognition.stopListening();
    resetTranscript();
    onClose();
  };

  const handleHearIt = async () => {
    if (!message._id) return;
    setIsPlaying(true);
    try {
      await playPronunciationAudio(message._id, true);
    } catch {
      toast.error("Could not play pronunciation audio");
    } finally {
      setIsPlaying(false);
    }
  };

  const submitSpoken = async (spokenText: string) => {
    const trimmed = spokenText.trim().slice(0, 300);
    if (!trimmed || !message._id) return;
    setIsChecking(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/pronunciation`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: message._id, spoken: trimmed }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 403 && json?.isLimitReached) {
        toast.error(json.message || "Pronunciation limit reached");
        if (json.plan === "guest") setGuestUpgradeModalOpen(true);
        else setSubscriptionModalOpen(true);
        return;
      }
      if (!res.ok || !json?.status || !json?.data) {
        toast.error(json?.message || "Could not score pronunciation");
        return;
      }
      setResult(json.data);
    } catch {
      toast.error("Could not score pronunciation");
    } finally {
      setIsChecking(false);
    }
  };

  const handleToggleMic = async () => {
    if (!browserSupportsSpeechRecognition) {
      toast.error("Speech recognition is not supported in this browser");
      return;
    }
    if (listening) {
      await SpeechRecognition.stopListening();
      if (transcript.trim()) {
        await submitSpoken(transcript);
      }
    } else {
      setResult(null);
      resetTranscript();
      await SpeechRecognition.startListening({ continuous: false, language: "en-US" });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end min-[950px]:items-center justify-center bg-ink/55 p-0 min-[950px]:p-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pronunciation coach"
        onClick={(e) => e.stopPropagation()}
        className="w-full min-[950px]:max-w-lg bg-white rounded-t-3xl min-[950px]:rounded-3xl p-5 min-[950px]:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto flex flex-col gap-4 shadow-2xl font-nunito-sans"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <h2 className="text-lg font-bold text-ink">Practise saying it</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close pronunciation coach"
            className="w-10 h-10 rounded-full bg-surface-soft text-ink flex items-center justify-center border-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-surface-soft flex flex-col gap-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Read aloud
          </span>
          <p className="text-base font-semibold text-ink leading-relaxed">{targetSentence}</p>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleHearIt()}
              disabled={isPlaying}
              className="min-h-10 px-4 rounded-full bg-white border border-line text-ink text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isPlaying ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden />
              ) : (
                <Volume2 className="w-4 h-4 text-primary" aria-hidden />
              )}
              <span>Hear it</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 py-1">
          <button
            type="button"
            onClick={() => void handleToggleMic()}
            disabled={isChecking}
            className={`min-h-11 px-6 rounded-full text-sm font-bold flex items-center gap-2 border-0 cursor-pointer transition-colors ${
              listening
                ? "bg-red-500 text-white"
                : "bg-primary text-white hover:opacity-95 disabled:opacity-60"
            }`}
          >
            {isChecking ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
            ) : listening ? (
              <Square className="w-4 h-4" aria-hidden />
            ) : (
              <Mic className="w-4 h-4" aria-hidden />
            )}
            <span>{isChecking ? "Scoring..." : listening ? "Stop & check" : "Tap to speak"}</span>
          </button>

          {transcript && (
            <p className="text-xs text-muted text-center">
              Heard: <span className="font-semibold text-ink">&ldquo;{transcript}&rdquo;</span>
            </p>
          )}
          {transcript && !listening && !result && !isChecking && (
            <button
              type="button"
              onClick={() => void submitSpoken(transcript)}
              className="min-h-10 px-4 rounded-full bg-surface-soft text-primary text-xs font-bold border-0 cursor-pointer"
            >
              Check pronunciation
            </button>
          )}
        </div>

        {result && (
          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">Score</span>
              <span className="text-xl font-extrabold text-primary">{result.score}%</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {result.words.map((w, idx) => {
                if (w.status === "ok") {
                  return (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-[#0D8345]/10 text-[#0D8345] text-sm font-semibold"
                    >
                      {w.word}
                    </span>
                  );
                }
                if (w.status === "missed") {
                  return (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-surface-soft text-muted line-through text-sm font-medium"
                    >
                      {w.word}
                    </span>
                  );
                }
                return (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-sm font-semibold"
                  >
                    {w.word}
                    {w.heard ? (
                      <span className="text-xs font-normal text-amber-700 ml-1">({w.heard})</span>
                    ) : null}
                  </span>
                );
              })}
            </div>

            {result.tip && (
              <div className="p-3 rounded-xl bg-surface-soft text-xs text-ink">
                <span className="font-bold text-primary">Tip: </span>
                {result.tip}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
