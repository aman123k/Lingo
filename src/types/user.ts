export interface SliderType {
  id: number;
  title: string;
  description: string;
  img: string;
}

type Option = {
  icon: string;
  label: string;
};
export interface SurveyData {
  id: number;
  title: string;
  subText: string;
  options: Option[];
}

export interface SurveyResponses {
  languageLevel: string;
  learningGoal: string;
  learningReason: string;
  learningStyle: string;
  ageGroup: string;
  translationLanguage: string;
  practiceFrequency: string;
}

export interface PersonalizePlan {
  id: number;
  img: string;
  title: string;
  subText: string;
}

export interface VoicePreferences {
  tutorVoice?: string;
  speed?: number;
  characterVoices?: boolean;
}

export interface User {
  _id?: string;
  name: string;
  email: string;
  showInLeague?: boolean;
  loginWith: "PASSWORD" | "GOOGLE" | "GITHUB" | "GUEST" | string;
  languageLevel: string;
  learningGoal: string;
  learningReason: string;
  learningStyle: string;
  ageGroup: string;
  isSurveyComplete: boolean;
  translationLanguage: string;
  practiceFrequency: string;
  subscriptionPlan: "guest" | "free" | "gold" | "platinum";
  subscriptionExpiresAt?: string | null;
  voicePreferences?: VoicePreferences;
  isGuest?: boolean;
  guestExpiresAt?: string | null;
  timezone?: string;
  xpTotal?: number;
  dailyGoal?: number;
  streak?: {
    current: number;
    longest: number;
    lastActiveDay?: string;
  };
  createdAt: Date;
}

export interface ApiResponse<T> {
  status: boolean;
  message: string;
  data: T;
  total?: number;
  route?: string;
  chatSessionId?: string;
  usage?: import("@/types/message").Usage;
}
