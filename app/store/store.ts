// Central client-side store for survey answers, authenticated user data,
// chat messages and UI sidebars (account + utility).
import { create } from "zustand";
import { SurveyResponses, User } from "../interface/interface";
import { Message, Usage, UtilitySidebarProps } from "../interface/messageInterface";
import { cardGridInterface } from "../interface/cardGridInterface";

interface CreateStoreState {
  surveyRes: SurveyResponses;
  user: User | null;
  userMessage: Message[];
  utilitySidebar: UtilitySidebarProps;
  accountSidebar: UtilitySidebarProps;
  allCharacter: cardGridInterface[];
  isSubscriptionModalOpen: boolean;
  isGuestUpgradeModalOpen: boolean;
  /** True while waiting for the AI's reply (shows the typing bubble). */
  isAwaitingReply: boolean;
  /** Partial SSE reply text while streaming. */
  streamingText: string;
  /** Today's allowance for the open learning mode. */
  usage: Usage | null;
}

interface Store {
  setSurveyRes: (data: Partial<SurveyResponses>) => void;
  resetSurvey: () => void;
  setUser: (user: User | null) => void;
  clearUser: () => void;
  setUserMessage: (message: Message) => void;
  setPreviousMessages: (messages: Message[]) => void;
  setUtilitySidebar: (props: Partial<UtilitySidebarProps>) => void;
  setInitialMessages: (messages: Message[]) => void;
  setAccountSidebar: (props: Partial<UtilitySidebarProps>) => void;
  setAllCharacter: (characters: cardGridInterface[]) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  setSubscriptionModalOpen: (isOpen: boolean) => void;
  setGuestUpgradeModalOpen: (isOpen: boolean) => void;
  removeMessage: (id: string) => void;
  setAwaitingReply: (value: boolean) => void;
  setStreamingText: (text: string) => void;
  appendStreamingText: (chunk: string) => void;
  setUsage: (usage: Usage | null) => void;
}

// Initial state
const initialState: CreateStoreState = {
  surveyRes: {
    languageLevel: "",
    learningGoal: "",
    learningReason: "",
    learningStyle: "",
    ageGroup: "",
    translationLanguage: "",
    practiceFrequency: "",
  },
  user: null,

  // Chat Messages
  userMessage: [],

  // Utility Sidebar
  utilitySidebar: {
    isOpen: true,
    title: "Information",
    description:
      "AI will assess your messages and give you personalized feedback",
  },
  accountSidebar: {
    isOpen: false,
    title: "",
  },
  allCharacter: [],
  isSubscriptionModalOpen: false,
  isGuestUpgradeModalOpen: false,
  isAwaitingReply: false,
  streamingText: "",
  usage: null,
};

export const useStore = create<Store & CreateStoreState>((set) => ({
  ...initialState,

  // Actions
  setSurveyRes: (data) =>
    set((state) => ({
      surveyRes: { ...state.surveyRes, ...data },
    })),

  resetSurvey: () =>
    set({
      surveyRes: {
        languageLevel: "",
        learningGoal: "",
        learningReason: "",
        learningStyle: "",
        ageGroup: "",
        translationLanguage: "",
        practiceFrequency: "",
      },
    }),

  // User Auth
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),

  // Chat Messages
  setUserMessage: (message) => {
    set((state) => {
      const current = state.userMessage || [];
      // Never show the same saved message twice (e.g. a reply that a history refetch already added).
      if (message._id && current.some((m) => m._id === message._id)) return {};
      return { userMessage: [...current, message] };
    });
  },

  //
  setInitialMessages: (messages: Message[]) => {
    set(() => ({
      userMessage: uniqueById(messages),
    }));
  },

  // Prepend previous messages (for pagination)
  setPreviousMessages: (messages) => {
    set((state) => ({
      userMessage: uniqueById([...messages, ...(state.userMessage || [])]),
    }));
  },
  // Utility Sidebar
  setUtilitySidebar: (props) => {
    set((state) => ({
      utilitySidebar: { ...state.utilitySidebar, ...props },
    }));
  },
  // Profile Sidebar
  setAccountSidebar: (props) => {
    set((state) => ({
      accountSidebar: { ...state.accountSidebar, ...props },
    }));
  },
  setAllCharacter: (characters) => set({ allCharacter: characters }),
  updateMessage: (id, updates) => {
    set((state) => ({
      userMessage: (state.userMessage || []).map((msg) =>
        msg._id === id ? { ...msg, ...updates } : msg
      ),
    }));
  },
  setSubscriptionModalOpen: (isSubscriptionModalOpen) => set({ isSubscriptionModalOpen }),
  setGuestUpgradeModalOpen: (isGuestUpgradeModalOpen) => set({ isGuestUpgradeModalOpen }),
  removeMessage: (id) =>
    set((state) => ({
      userMessage: (state.userMessage || []).filter((msg) => msg._id !== id),
    })),
  setAwaitingReply: (isAwaitingReply) => set({ isAwaitingReply }),
  setStreamingText: (streamingText) => set({ streamingText }),
  appendStreamingText: (chunk) =>
    set((state) => ({ streamingText: state.streamingText + chunk })),
  setUsage: (usage) => set({ usage }),
}));

// Keeps the first copy of each message id; messages without an id are always kept.
function uniqueById(messages: Message[]): Message[] {
  const seen = new Set<string>();
  return messages.filter((m) => {
    if (!m._id) return true;
    if (seen.has(m._id)) return false;
    seen.add(m._id);
    return true;
  });
}
