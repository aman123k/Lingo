// Chat input footer: handles text input, voice input and sending messages
// to the chat API, and pushes both user and AI replies into the store.
"use client";
import "regenerator-runtime/runtime";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { BsSend } from "react-icons/bs";
import { LuMic, LuSquare } from "react-icons/lu";
import { useStore } from "@/app/store/store";
import usePostMessageRequest from "../hooks/usePostMessage";
import Lottie from "lottie-react";
import { speakOnce } from "../voice/speak";
import voice_wave from "../data/voice_wave.json";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";

const MAX_MESSAGE_LENGTH = 1000; // same limit as the server

function Footer({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  const {
    setUserMessage,
    updateMessage,
    removeMessage,
    setAwaitingReply,
    isAwaitingReply,
    usage,
    setUsage,
    setSubscriptionModalOpen,
  } = useStore();

  const { mutateAsync } = usePostMessageRequest();
  // Synchronous guard: Enter can fire before React re-renders the disabled button.
  const sendingRef = useRef(false);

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

    // Show the message immediately with a temporary id.
    const tempId = `temp-${Date.now()}`;
    setUserMessage({ _id: tempId, role: "user", content: text, timestamp: new Date() });
    setMessage("");
    resetTranscript();

    const searchParams = new URLSearchParams(window.location.search);
    const chatSessionId = searchParams.get("sessionId") || undefined;

    try {
      const response = await mutateAsync({
        path,
        data: { message: text, chatSessionId },
      });

      if (response?.usage) setUsage(response.usage);

      if (response?.status && response?.reply?.content) {
        // Swap the temporary id for the saved one so grammar feedback works straight away.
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
      } else {
        // Not saved on the server: take it back out of the chat and restore the text.
        removeMessage(tempId);
        setMessage(text);
      }
    } finally {
      sendingRef.current = false;
      setAwaitingReply(false);
    }
  };

  const handleMicClick = () => {
    if (!browserSupportsSpeechRecognition) {
      toast.error("Voice input isn't supported in this browser. Try Chrome or Edge, or type your message.");
      return;
    }

    if (listening) {
      // Stopping finalises the transcript; the effect below sends it.
      SpeechRecognition.stopListening();
    } else {
      resetTranscript();
      SpeechRecognition.startListening({ continuous: true, language: "en-US" });
    }
  };

  // Send the voice transcript once listening stops.
  useEffect(() => {
    if (!listening && transcript.trim() !== "") {
      submitMessage(transcript);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, transcript]);

  // Stop listening after 3 seconds of silence.
  useEffect(() => {
    if (listening && transcript) {
      const timeoutId = setTimeout(() => {
        SpeechRecognition.stopListening();
      }, 3000);
      return () => clearTimeout(timeoutId);
    }
  }, [listening, transcript]);

  return (
    <section className="max-[950px]:pt-4 flex flex-col gap-1.5">
      <form
        onSubmit={handleSendMessage}
        className="bg-white max-[950px]:bg-surface-soft rounded-xl w-full flex items-center"
      >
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
              placeholder={outOfMessages ? "Daily limit reached — upgrade to keep chatting" : "Type a message..."}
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

export default Footer;
