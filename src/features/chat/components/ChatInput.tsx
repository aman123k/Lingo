// Chat input footer: handles text input, voice input and sending messages
// to the chat API, and pushes both user and AI replies into the store.
"use client";
import "regenerator-runtime/runtime";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { BsSend } from "react-icons/bs";
import { LuMic, LuSquare, LuLightbulb } from "react-icons/lu";
import { Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useStore } from "@/store/appStore";
import usePostMessageRequest from "@/features/chat/hooks/usePostMessage";
import Lottie from "lottie-react";
import { speakOnce } from "@/features/chat/speech/speak";
import { getTtsStatus } from "@/features/chat/speech/ttsToggle";
import voice_wave from "@/features/chat/data/voice-wave.json";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";

const MAX_MESSAGE_LENGTH = 1000; // same limit as the server
const SILENCE_MS = 1500; // send a spoken message this long after the speaker stops

const isMobileDevice = () =>
  typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

function ChatInput({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  const [hints, setHints] = useState<string[]>([]);
  const [isLoadingHints, setIsLoadingHints] = useState(false);
  const queryClient = useQueryClient();
  const {
    setUserMessage,
    updateMessage,
    removeMessage,
    setAwaitingReply,
    setStreamingText,
    appendStreamingText,
    isAwaitingReply,
    usage,
    setUsage,
    setSubscriptionModalOpen,
    setGuestUpgradeModalOpen,
    setUtilitySidebar,
  } = useStore();

  const { mutateAsync } = usePostMessageRequest();
  // Synchronous guard: Enter can fire before React re-renders the disabled button.
  const sendingRef = useRef(false);
  // Tracks whether ChatInput itself started the current speech recognition session.
  const ownsMicRef = useRef(false);

  const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } =
    useSpeechRecognition();

  const outOfMessages = usage?.remaining === 0;

  const handleSendMessage = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await submitMessage(message);
  };

  // Sends a message (typed or spoken) and shows the reply.
  const submitMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sendingRef.current) return;

    if (outOfMessages) {
      setSubscriptionModalOpen(true);
      return;
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
      toast.error(`Please keep messages under ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    sendingRef.current = true;
    setAwaitingReply(true);
    if (typeof window !== "undefined") {
      const prev = Number(localStorage.getItem("lingo_msg_count") || "0");
      localStorage.setItem("lingo_msg_count", String(prev + 1));
    }

    // Show the message immediately with a temporary id.
    const tempId = `temp-${Date.now()}`;
    setUserMessage({ _id: tempId, role: "user", content: text, timestamp: new Date() });
    setMessage("");
    resetTranscript();

    const searchParams = new URLSearchParams(window.location.search);
    const chatSessionId = searchParams.get("sessionId") || undefined;
    setHints([]);
    setStreamingText("");

    const handleFinalResponse = (
      response: {
        status?: boolean;
        usage?: { used: number; limit: number | null; remaining: number | null; plan: string };
        userMessage?: { _id?: string };
        reply?: { _id?: string; content: string; voice?: string; voiceKey?: string };
        xp?: { dailyGoalHit?: boolean } | null;
        scorecard?: {
          overallScore: number;
          questions: Array<{ question: string; score: number; better_answer: string }>;
          tips: string[];
        };
      } | null
    ) => {
      if (response?.usage) setUsage(response.usage);

      if (response?.status && response?.reply?.content) {
        if (response.userMessage?._id) {
          updateMessage(tempId, { _id: response.userMessage._id });
        }
        setUserMessage({
          _id: response.reply._id || `reply-${Date.now()}`,
          role: "model",
          content: response.reply.content,
          voice: response.reply.voice,
          voiceKey: response.reply.voiceKey,
          timestamp: new Date(),
        });
        speakOnce({
          id: response.reply._id,
          text: response.reply.content,
          voice: response.reply.voice,
          voiceKey: response.reply.voiceKey,
        });
        queryClient.invalidateQueries({ queryKey: ["xp-progress"] });
        if (response.scorecard) {
          setUtilitySidebar({
            isOpen: true,
            title: "Interview Scorecard",
            interviewScorecard: response.scorecard,
          });
        }
        if (response.xp?.dailyGoalHit) {
          const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
          toast.success(reduced ? "Daily goal reached! +20 XP" : "🎉 Daily goal reached! +20 XP", {
            duration: 4000,
          });
        }
      } else {
        removeMessage(tempId);
        setMessage(text);
      }
    };

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      let receivedFirstToken = false;
      let handledViaStream = false;

      try {
        const res = await fetch(`${apiBase}${path}?stream=1`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, chatSessionId, speak: getTtsStatus() }),
        });

        const contentType = res.headers.get("Content-Type") || "";
        if (!res.ok) {
          const errJson = await res.json().catch(() => null);
          if (res.status === 403 || errJson?.isLimitReached) {
            const plan = errJson?.plan ?? errJson?.usage?.plan;
            if (plan === "guest") setGuestUpgradeModalOpen(true);
            else setSubscriptionModalOpen(true);
          }
          toast.error(errJson?.message || "An error occurred");
          handleFinalResponse(errJson);
          handledViaStream = true;
        } else if (contentType.includes("text/event-stream") && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split("\n\n");
            buffer = events.pop() || "";

            for (const block of events) {
              if (!block.trim() || block.startsWith(":")) continue;
              const eventMatch = block.match(/^event:\s*(.+)$/m);
              const dataMatch = block.match(/^data:\s*(.+)$/m);
              if (!dataMatch) continue;
              const eventName = eventMatch?.[1]?.trim() || "message";
              const parsed = JSON.parse(dataMatch[1]!);

              if (eventName === "token" && parsed?.t) {
                receivedFirstToken = true;
                appendStreamingText(parsed.t);
              } else if (eventName === "done") {
                setStreamingText("");
                handleFinalResponse(parsed);
                handledViaStream = true;
              } else if (eventName === "error") {
                throw new Error(parsed?.message || "Stream error");
              }
            }
          }
        }
      } catch (streamErr) {
        if (receivedFirstToken) {
          toast.error(streamErr instanceof Error ? streamErr.message : "Stream interrupted");
          handledViaStream = true;
        }
      }

      if (!handledViaStream) {
        const response = await mutateAsync({
          path,
          data: { message: text, chatSessionId, speak: getTtsStatus() },
        });
        handleFinalResponse(response);
      }
    } finally {
      setStreamingText("");
      sendingRef.current = false;
      setAwaitingReply(false);
    }
  };

  const handleMicClick = () => {
    if (!browserSupportsSpeechRecognition) {
      toast.error(
        "Voice input isn't supported in this browser. Try Chrome or Edge, or type your message."
      );
      return;
    }

    if (listening) {
      // Stopping finalises the transcript; the effect below sends it.
      SpeechRecognition.stopListening();
    } else {
      ownsMicRef.current = true;
      resetTranscript();
      // Mobile browsers end recognition on their own as soon as the speaker pauses, which is much
      // faster than waiting for our silence timer (and continuous mode repeats words on Android).
      SpeechRecognition.startListening({ continuous: !isMobileDevice(), language: "en-US" });
    }
  };

  // Send the voice transcript once listening stops (only if ChatInput started it).
  useEffect(() => {
    if (!ownsMicRef.current) return;
    if (!listening && transcript.trim() !== "") {
      ownsMicRef.current = false;
      submitMessage(transcript);
    } else if (!listening) {
      ownsMicRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, transcript]);

  // Stop listening after a short silence (only if ChatInput started it).
  useEffect(() => {
    if (ownsMicRef.current && listening && transcript) {
      const timeoutId = setTimeout(() => {
        SpeechRecognition.stopListening();
      }, SILENCE_MS);
      return () => clearTimeout(timeoutId);
    }
  }, [listening, transcript]);

  const handleFetchHints = async () => {
    if (isLoadingHints) return;
    setIsLoadingHints(true);
    try {
      const sp = new URLSearchParams(window.location.search);
      const mode =
        sp.get("mode") ||
        (path.includes("character")
          ? "character"
          : path.includes("debate")
            ? "debate"
            : path.includes("roleplay")
              ? "roleplay"
              : path.includes("travel")
                ? "travel"
                : "chat");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/hints`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          chatSessionId: sp.get("sessionId") || undefined,
          characterId: sp.get("characterId") || undefined,
          debateId: sp.get("debateId") || undefined,
          roleplayId: sp.get("roleplayId") || undefined,
          travelId: sp.get("travelId") || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 403 && json?.isLimitReached) {
        if ((json.plan ?? json.usage?.plan) === "guest") setGuestUpgradeModalOpen(true);
        else setSubscriptionModalOpen(true);
        toast.error(json.message || "Hint limit reached");
        return;
      }
      if (!res.ok || !json?.status) {
        toast.error(json?.message || "Could not load hints");
        return;
      }
      setHints(json.data?.suggestions || []);
    } catch {
      toast.error("Could not load hints");
    } finally {
      setIsLoadingHints(false);
    }
  };

  return (
    <section className="shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-[950px]:pt-2 flex flex-col gap-1.5">
      {hints.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-1" role="region" aria-label="Reply suggestions">
          {hints.map((hint, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setMessage(hint);
                setHints([]);
              }}
              className="text-left text-xs font-medium bg-surface-soft text-ink hover:bg-line px-3 py-1.5 rounded-full outline-none border-0 cursor-pointer"
            >
              {hint}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={handleSendMessage}
        className="bg-white max-[950px]:bg-surface-soft rounded-xl w-full flex items-center"
      >
        <button
          type="button"
          onClick={() => void handleFetchHints()}
          disabled={isLoadingHints || isAwaitingReply}
          aria-label="Get reply hints"
          title="Get reply hints"
          className="ml-3 p-2 rounded-xl text-primary hover:bg-surface-soft outline-none border-0 bg-transparent cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isLoadingHints ? (
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
          ) : (
            <LuLightbulb className="w-5 h-5" aria-hidden />
          )}
        </button>
        {!listening && (
          <>
            <label htmlFor="chat-message" className="sr-only">
              Your message
            </label>
            <input
              id="chat-message"
              type="text"
              value={message}
              maxLength={MAX_MESSAGE_LENGTH}
              autoComplete="off"
              className="w-full rounded-xl p-4 text-ink font-nunito-sans font-medium text-base outline-none"
              placeholder={
                outOfMessages
                  ? "Daily limit reached — upgrade to keep chatting"
                  : "Type a message..."
              }
              onChange={(e) => setMessage(e.currentTarget.value)}
            />
          </>
        )}

        {listening && (
          <div className="w-full flex items-center" role="status" aria-label="Listening… speak now">
            <Lottie
              loop={true}
              autoplay={true}
              animationData={voice_wave}
              style={{ height: 50, width: "100%" }}
            />
          </div>
        )}

        {/* Mic when the input is empty, Send otherwise. */}
        {!message.trim() ? (
          <button
            onClick={handleMicClick}
            type="button"
            aria-label={listening ? "Stop recording and send" : "Speak your message"}
            title={listening ? "Stop and send" : "Speak"}
            className={`${listening ? "bg-primary" : "bg-[#F7F7FD] max-[950px]:bg-white"} w-14 flex flex-col items-center justify-center mr-4
              rounded-xl cursor-pointer py-3.5 max-[950px]:py-2.5 focus-visible:outline-2 focus-visible:outline-primary`}
          >
            {listening ? (
              <LuSquare className="text-xl text-white" aria-hidden />
            ) : (
              <LuMic className="text-2xl text-primary" aria-hidden />
            )}
          </button>
        ) : (
          <button
            disabled={isAwaitingReply}
            type="submit"
            aria-label="Send message"
            title="Send"
            className={`bg-primary w-14 flex flex-col items-center justify-center mr-4
              rounded-xl cursor-pointer py-3.5 max-[950px]:py-2.5 disabled:opacity-60 disabled:cursor-wait
              focus-visible:outline-2 focus-visible:outline-primary`}
          >
            <BsSend className="text-[#F7F7FD] text-lg" aria-hidden />
          </button>
        )}
      </form>

      {/* Daily allowance for limited plans. */}
      {usage?.limit != null && (
        <p className="text-xs text-muted font-nunito-sans px-1" aria-live="polite">
          {outOfMessages ? (
            <>
              You&apos;ve used all {usage.limit} messages for today.{" "}
              <button
                type="button"
                className="text-primary font-semibold underline"
                onClick={() => setSubscriptionModalOpen(true)}
              >
                Upgrade
              </button>
            </>
          ) : (
            <>
              {usage.remaining} of {usage.limit} messages left today
            </>
          )}
        </p>
      )}
    </section>
  );
}

export default ChatInput;
