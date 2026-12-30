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
  /** Voice id chosen by the server, and `${voice}-${speed}`. The device's closest voice is used. */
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

export interface SessionSummaryData {
  score: number;
  strengths: string[];
  mistakes: Array<{ original: string; corrected: string; why: string }>;
  newWords: Array<{ word: string; meaning: string }>;
  nextStep: string;
}

export interface InterviewScorecardData {
  overallScore: number;
  questions: Array<{ question: string; score: number; better_answer: string }>;
  tips: string[];
}

export interface DebateCriterion {
  score: number;
  tip: string;
}

export interface DebateScorecardData {
  argument: DebateCriterion;
  evidence: DebateCriterion;
  rebuttal: DebateCriterion;
  vocabulary: DebateCriterion;
  fluency: DebateCriterion;
  overall: number;
  verdict: string;
}

export interface UtilitySidebarProps {
  isOpen?: boolean;
  title: string;
  yourWords?: string;
  translatedWords?: string;
  description?: string;
  rephrase?: RephraseData;
  sessionSummary?: SessionSummaryData;
  sessionSummaryLoading?: boolean;
  interviewScorecard?: InterviewScorecardData;
  debateScorecard?: DebateScorecardData;
  debateScorecardLoading?: boolean;
}
