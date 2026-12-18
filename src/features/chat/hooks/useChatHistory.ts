// Reusable hook to load and paginate chat history with cursor-based infinite scroll,
// auto-speak the latest AI message once, and handle translation + grammar feedback.
import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useStore } from "@/store/appStore";
import { Message, Usage } from "@/types/message";
import { speakOnce } from "@/features/chat/speech/speak";
import usePostMessageRequest from "@/features/chat/hooks/usePostMessage";

interface ChatHistoryPage {
  status: boolean;
  data: Message[];
  total?: number;
  hasMore?: boolean;
  chatSessionId?: string;
  usage?: Usage;
}

interface UseChatHistoryOptions {
  apiEndpoint?: string;
  query?: string;
  enableAutoSpeak?: boolean;
}

export const useChatHistory = (options: UseChatHistoryOptions = {}) => {
  const { apiEndpoint, enableAutoSpeak, query } = options;

  const { setUtilitySidebar, setInitialMessages, setPreviousMessages, updateMessage, setUsage } =
    useStore();

  const { mutateAsync } = usePostMessageRequest();

  const searchParams =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const urlSessionId = searchParams?.get("sessionId") || "";

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "";

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery<ChatHistoryPage>({
      queryKey: ["chatHistory", apiEndpoint, urlSessionId, query || ""],
      enabled: Boolean(apiEndpoint),
      initialPageParam: undefined as string | undefined,
      staleTime: 0,
      queryFn: async ({ pageParam }) => {
        let url = `${apiBase}${apiEndpoint}?limit=30`;
        if (typeof pageParam === "string" && pageParam) {
          url += `&before=${encodeURIComponent(pageParam)}`;
        }
        if (urlSessionId) {
          url += `&sessionId=${encodeURIComponent(urlSessionId)}`;
        }
        if (query) {
          url += `&${query}`;
        }
        const res = await fetch(url, { credentials: "include" });
        if (!res.ok) {
          throw new Error(`Failed to fetch chat history (${res.status})`);
        }
        return res.json();
      },
      getNextPageParam: (lastPage) => {
        if (!lastPage?.hasMore || !lastPage.data?.length) return undefined;
        return lastPage.data[0]?._id;
      },
    });

  // Reset store messages when switching mode/session
  const scopeKey = `${apiEndpoint || ""}|${urlSessionId}|${query || ""}`;
  const prevScopeRef = useRef(scopeKey);
  useEffect(() => {
    if (prevScopeRef.current !== scopeKey) {
      prevScopeRef.current = scopeKey;
      setInitialMessages([]);
    }
  }, [scopeKey, setInitialMessages]);

  // Sync active chatSessionId to the URL search parameters
  const firstPage = data?.pages?.[0];
  useEffect(() => {
    if (firstPage?.chatSessionId && typeof window !== "undefined") {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get("sessionId") !== firstPage.chatSessionId) {
        currentUrl.searchParams.set("sessionId", firstPage.chatSessionId);
        window.history.replaceState(null, "", currentUrl.pathname + currentUrl.search);
      }
    }
  }, [firstPage?.chatSessionId]);

  // Track which page count we've synced to Zustand so prepends only apply once per page
  const syncedPagesRef = useRef(0);
  useEffect(() => {
    syncedPagesRef.current = 0;
  }, [scopeKey]);

  useEffect(() => {
    const pages = data?.pages;
    if (!pages || pages.length === 0) return;

    if (syncedPagesRef.current === 0) {
      const newest = pages[0]?.data || [];
      setInitialMessages(newest);
      syncedPagesRef.current = 1;

      const lastMessage = newest[newest.length - 1];
      if (enableAutoSpeak && lastMessage?.role === "model") {
        speakOnce({
          id: lastMessage._id,
          text: lastMessage.content,
          voice: lastMessage.voice,
          voiceKey: lastMessage.voiceKey,
        });
      }
    }

    if (pages.length > syncedPagesRef.current) {
      for (let i = syncedPagesRef.current; i < pages.length; i++) {
        const older = pages[i]?.data || [];
        if (older.length > 0) {
          setPreviousMessages(older);
        }
      }
      syncedPagesRef.current = pages.length;
    }

    if (pages[0]?.usage) {
      setUsage(pages[0].usage);
    }
  }, [data?.pages, setInitialMessages, setPreviousMessages, setUsage, enableAutoSpeak]);

  // Reset the allowance badge when leaving the mode.
  useEffect(() => () => setUsage(null), [setUsage]);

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

  const handleGetFeedback = async (message: Message) => {
    const id = message._id;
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
    fetchNextPage,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isLoading,
    handleTranslate,
    handleGetFeedback,
  };
};
