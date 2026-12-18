export interface Message {
  _id?: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
  conversationId?: string;
  translatedContent?: string;
  conversationMode?: string;
  feedback?: string;
  correction?: string;
  /** Server-resolved Kokoro voice id and `${voice}-${speed}` cache key. */
  voice?: string;
  voiceKey?: string;
  /** True while a translation request for this message is running. */
  isTranslating?: boolean;
  /** Whether the translation is shown under the message. */
  showTranslation?: boolean;
}

/** Today's message allowance for the current learning mode (null limit = unlimited). */
export interface Usage {
  used: number;
  limit: number | null;
  remaining: number | null;
  plan: string;
}

export interface RephraseData {
  chatId: string;
  natural: string;
  casual: string;
  formal: string;
  note: string;
}

export interface UtilitySidebarProps {
  isOpen?: boolean;
  title: string;
  yourWords?: string;
  translatedWords?: string;
  description?: string;
  rephrase?: RephraseData;
}
