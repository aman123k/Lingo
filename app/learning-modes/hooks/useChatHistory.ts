// Reusable hook to load and paginate chat history, keep the view scrolled,
// optionally auto-speak the latest AI message, and handle translation + grammar feedback.
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/app/store/store";
import { Message } from "@/app/interface/messageInterface";
import useGetAPIRequest from "@/app/hooks/useGetAPIRequest";
import { GET_USER_MESSAGES } from "@/app/queryKeys/allQueryKeys";
import { speakOnce } from "../voice/speak";
import usePostMessageRequest from "./usePostMessage";

interface UseChatHistoryOptions {
  apiEndpoint?: string;
  query?: string;
  enableAutoSpeak?: boolean;
}

interface UseChatHistoryReturn {
  autoScroll: React.RefObject<HTMLDivElement | null>;
  handleScroll: () => void;
  handleTranslate: (message: Message) => Promise<void>;
  handleGetFeedback: (message: Message) => Promise<void>;
  isLoading: boolean;
  isFetchingHistory: boolean;
}

export const useChatHistory = (options: UseChatHistoryOptions = {}): UseChatHistoryReturn => {
  const { apiEndpoint, enableAutoSpeak, query } = options;

  const {
    userMessage,
    setUtilitySidebar,
    setInitialMessages,
    setPreviousMessages,
    updateMessage,
    setUsage,
  } = useStore();

  const autoScroll = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [totalPageCount, setTotalPageCount] = useState(0);
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);

  // Build the history endpoint with page, active sessionId and the mode's scope query.
  const searchParams =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const urlSessionId = searchParams?.get("sessionId") || "";

  let fullEndpoint = `${apiEndpoint}?page=${page}`;
  if (urlSessionId) {
    fullEndpoint += `&sessionId=${encodeURIComponent(urlSessionId)}`;
  }
  if (query) {
    fullEndpoint += `&${query}`;
  }

  const { data: chatHistory, isLoading } = useGetAPIRequest<Message[]>(
    fullEndpoint,
    GET_USER_MESSAGES(fullEndpoint),
    0
  );

  const { mutateAsync } = usePostMessageRequest();

  // Sync active chatSessionId to the URL search parameters
  useEffect(() => {
    if (chatHistory?.chatSessionId && typeof window !== "undefined") {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get("sessionId") !== chatHistory.chatSessionId) {
        currentUrl.searchParams.set("sessionId", chatHistory.chatSessionId);
        window.history.replaceState(null, "", currentUrl.pathname + currentUrl.search);
      }
    }
  }, [chatHistory]);

  useEffect(() => {
    if (chatHistory?.data) {
      if (page === 1) {
        setInitialMessages(chatHistory.data);
        // Speak the latest tutor message once — not again when the same history is re-fetched.
        const lastMessage = chatHistory.data[chatHistory.data.length - 1];
        if (enableAutoSpeak && lastMessage?.role === "model") {
          speakOnce({
            id: lastMessage._id,
            text: lastMessage.content,
            voice: lastMessage.voice,
            voiceKey: lastMessage.voiceKey,
          });
        }
      } else {
        setPreviousMessages(chatHistory.data);
      }
      setTotalPageCount(chatHistory?.total ?? 0);
    }
    if (chatHistory?.usage) setUsage(chatHistory.usage);
  }, [chatHistory, setInitialMessages, setPreviousMessages, setUsage, page, enableAutoSpeak]);

  // Reset the allowance badge when leaving the mode.
  useEffect(() => () => setUsage(null), [setUsage]);

  useEffect(() => {
    if (autoScroll.current) {
      autoScroll.current.scrollTo({
        top: autoScroll.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [userMessage, page]);

  // Load older messages when the user scrolls to the top.
  const handleScroll = () => {
    const scrollDiv = autoScroll.current;
    if (!scrollDiv || isFetchingHistory) return;

    if (scrollDiv.scrollTop === 0) {
      if (userMessage.length >= totalPageCount) return;

      setIsFetchingHistory(true);
      const prevHeight = scrollDiv.scrollHeight;
      setPage((prev) => prev + 1);

      setTimeout(() => {
        // Keep the scroll position after older messages are prepended.
        scrollDiv.scrollTop = scrollDiv.scrollHeight - prevHeight;
        setIsFetchingHistory(false);
      }, 300);
    }
  };

  /**
   * Toggles the translation shown under an AI message.
   * The first time, it fetches the translation and stores it on the message so later toggles are instant.
   */
  const handleTranslate = async (message: Message) => {
    const id = message._id;
    if (!id || message.isTranslating) return;

    if (message.translatedContent) {
      updateMessage(id, { showTranslation: !message.showTranslation });
      return;
    }

    updateMessage(id, { isTranslating: true });
    const response = await mutateAsync({
      path: `/api/translate?chatId=${encodeURIComponent(id)}`,
      data: {},
    });

    if (response?.status) {
      updateMessage(id, {
        isTranslating: false,
        translatedContent: response.data,
        showTranslation: true,
      });
    } else {
      updateMessage(id, { isTranslating: false });
    }
  };

  /** Opens grammar feedback for one of the user's messages (fetched once, then cached on the message). */
  const handleGetFeedback = async (message: Message) => {
    const id = message._id;
    // Temporary ids only exist until the server saves the message.
    if (!id || id.startsWith("temp-")) return;

    const openSidebar = (correction: string, feedback: string) =>
      setUtilitySidebar({
        isOpen: true,
        title: "Feedback",
        yourWords: message.content,
        translatedWords: correction,
        description: feedback,
      });

    if (message.correction) {
      openSidebar(message.correction, message.feedback ?? "");
      return;
    }

    const response = await mutateAsync({
      path: `/api/get-feedback?chatId=${encodeURIComponent(id)}`,
      data: { originalMessage: message.content },
    });

    if (response?.status) {
      const correction: string = response.data?.correction ?? "";
      const feedback: string = response.data?.feedback ?? "";
      updateMessage(id, { correction, feedback });
      openSidebar(correction, feedback);
    }
  };

  return {
    autoScroll,
    handleScroll,
    handleTranslate,
    handleGetFeedback,
    isLoading,
    isFetchingHistory,
  };
};
