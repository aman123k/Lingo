import { getTtsStatus } from "../function/toggleTts";
import { useStore } from "@/app/store/store";
import { getBrowser, voicePack } from "./voicePack";

const MONGO_ID_RE = /^[a-f\d]{24}$/i;
const MAX_CACHE_ENTRIES = 50;
// Tiny silent PCM WAV used to unlock HTMLAudioElement on the first user gesture
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

let sharedAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let unlockListenersAttached = false;
let activeAbortController: AbortController | null = null;
let activePlaySeq = 0;

// In-memory cache of messageId -> Blob objectURL so Replay is instant
const audioUrlCache = new Map<string, string>();

type TtsStateListener = (loadingMessageId: string | null) => void;
const stateListeners = new Set<TtsStateListener>();
let currentLoadingId: string | null = null;

const setLoadingId = (id: string | null) => {
  if (currentLoadingId === id) return;
  currentLoadingId = id;
  stateListeners.forEach((listener) => listener(currentLoadingId));
};

export const subscribeTtsLoading = (listener: TtsStateListener): (() => void) => {
  stateListeners.add(listener);
  listener(currentLoadingId);
  return () => {
    stateListeners.delete(listener);
  };
};

const getSharedAudio = (): HTMLAudioElement | null => {
  if (typeof window === "undefined") return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = "auto";
    sharedAudio.addEventListener("playing", () => {
      setLoadingId(null);
    });
    sharedAudio.addEventListener("ended", () => {
      setLoadingId(null);
    });
    sharedAudio.addEventListener("error", () => {
      setLoadingId(null);
    });
  }
  return sharedAudio;
};

const attachUnlockListeners = () => {
  if (typeof window === "undefined" || unlockListenersAttached || audioUnlocked) {
    return;
  }
  unlockListenersAttached = true;

  const unlock = () => {
    if (audioUnlocked) return;
    const audio = getSharedAudio();
    if (!audio) return;

    audioUnlocked = true;
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);

    // Only play the silent clip if nothing else is already loaded
    if (!audio.src) {
      audio.src = SILENT_WAV_DATA_URI;
      audio.volume = 0;
      const p = audio.play();
      if (p) {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
        }).catch(() => {
          audio.volume = 1;
        });
      } else {
        audio.volume = 1;
      }
    }
  };

  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true, passive: true });
};

if (typeof window !== "undefined") {
  attachUnlockListeners();
}

export function cleanEmoji(text: string) {
  return text.replace(
    /([\u2700-\u27BF]|[\uE000-\uF8FF]|[\uD83C-\uDBFF\uDC00-\uDFFF])/g,
    ""
  );
}

export interface BrowserVoiceHint {
  gender?: "male" | "female";
  accent?: "US" | "UK";
}

const hintFromVoiceId = (voiceId?: string): BrowserVoiceHint => {
  if (!voiceId) return {};
  const gender =
    voiceId.startsWith("am_") || voiceId.startsWith("bm_")
      ? "male"
      : voiceId.startsWith("af_") || voiceId.startsWith("bf_")
        ? "female"
        : undefined;
  const accent = voiceId.startsWith("b")
    ? "UK"
    : voiceId.startsWith("a")
      ? "US"
      : undefined;
  return { gender, accent };
};

/** Fallback browser Web Speech API synthesis, matching gender/accent where possible. */
export function speakWithBrowser(
  text: string,
  hint?: BrowserVoiceHint,
  reason = "server TTS unavailable"
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  if (!getTtsStatus()) return;

  console.warn(`[TTS] Falling back to browser speechSynthesis: ${reason}`);

  const sanitized = cleanEmoji(text);
  const synth = window.speechSynthesis;

  const speak = () => {
    const utter = new SpeechSynthesisUtterance(sanitized);
    const voices = synth.getVoices();
    const browser = getBrowser();
    const preferredVoices =
      voicePack[browser as keyof typeof voicePack] || voicePack.default;

    const langRe = hint?.accent === "UK" ? /^en[-_]GB/i : /^en/i;
    const maleNamesRe =
      /\b(daniel|alex|fred|george|arthur|oliver|ryan|guy|david|mark|james|thomas|richard|male)\b/i;
    const femaleNamesRe =
      /\b(samantha|karen|victoria|kate|serena|moira|tessa|jenny|aria|zira|hazel|susan|female)\b/i;

    let selectedVoice: SpeechSynthesisVoice | undefined;
    if (hint?.gender === "male") {
      selectedVoice =
        voices.find((v) => langRe.test(v.lang) && maleNamesRe.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang) && maleNamesRe.test(v.name));
    } else if (hint?.gender === "female") {
      selectedVoice =
        voices.find((v) => langRe.test(v.lang) && femaleNamesRe.test(v.name)) ||
        voices.find((v) => preferredVoices.includes(v.name));
    }

    if (!selectedVoice) {
      selectedVoice =
        voices.find((v) => preferredVoices.includes(v.name)) ||
        voices.find((v) => /english/i.test(v.lang) && /female/i.test(v.name)) ||
        voices[0];
    }

    utter.voice = selectedVoice;
    utter.pitch = 1;
    utter.rate = 1;
    utter.volume = 1;

    synth.cancel();
    synth.speak(utter);
  };

  if (synth.getVoices().length > 0) {
    speak();
  } else {
    synth.onvoiceschanged = () => {
      speak();
    };
  }
}

/** Stops any playing Kokoro audio, cancels pending TTS fetches, and stops browser speechSynthesis. */
export function stopSpeaking() {
  activePlaySeq += 1;
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  setLoadingId(null);

  if (sharedAudio) {
    sharedAudio.pause();
    sharedAudio.currentTime = 0;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

const cacheObjectUrl = (id: string, url: string) => {
  if (audioUrlCache.has(id)) {
    audioUrlCache.delete(id);
  } else if (audioUrlCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldestUrl = audioUrlCache.get(oldestKey);
      audioUrlCache.delete(oldestKey);
      if (oldestUrl) URL.revokeObjectURL(oldestUrl);
    }
  }
  audioUrlCache.set(id, url);
};

const getVoiceCacheKey = (): string => {
  const user = useStore.getState().user;
  const plan = user?.subscriptionPlan;
  if (plan === "gold" || plan === "platinum") {
    const voiceId = user?.voicePreferences?.tutorVoice || "af_heart";
    const speed = user?.voicePreferences?.speed ?? 1;
    const charFlag = user?.voicePreferences?.characterVoices !== false ? "c1" : "c0";
    return `${voiceId}-${speed}-${charFlag}`;
  }
  return "default";
};

/**
 * Speaks an AI message using the server Kokoro TTS endpoint (`/api/tts?messageId=<id>`),
 * caching the Blob URL in memory by `${id}|${voiceKey}` for instant Replay and falling back
 * to browser `speechSynthesis` if the message has no Mongo id or the server request fails.
 */
export async function speakMessage({
  id,
  text,
}: {
  id?: string;
  text: string;
}): Promise<void> {
  if (typeof window === "undefined") return;
  if (!getTtsStatus()) return;
  if (!text?.trim()) return;

  attachUnlockListeners();
  stopSpeaking();
  const playSeq = activePlaySeq;

  if (!id || !MONGO_ID_RE.test(id)) {
    speakWithBrowser(text, undefined, "message has no MongoDB id");
    return;
  }

  const audio = getSharedAudio();
  if (!audio) {
    speakWithBrowser(text, undefined, "HTMLAudioElement unavailable");
    return;
  }

  const voiceKey = getVoiceCacheKey();
  const cacheKey = `${id}|${voiceKey}`;
  let objectUrl = audioUrlCache.get(cacheKey);
  if (!objectUrl) {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
    const controller = new AbortController();
    activeAbortController = controller;
    setLoadingId(id);

    try {
      const res = await fetch(
        `${apiBase}/api/tts?messageId=${encodeURIComponent(id)}&v=${encodeURIComponent(voiceKey)}`,
        {
          credentials: "include",
          signal: controller.signal,
        }
      );

      if (!res.ok) {
        throw new Error(`TTS HTTP ${res.status}`);
      }

      const resolvedVoice = res.headers.get("X-Voice") || undefined;
      const resolvedKey = res.headers.get("X-Voice-Key") || voiceKey;
      const blob = await res.blob();
      if (playSeq !== activePlaySeq) return;

      objectUrl = URL.createObjectURL(blob);
      cacheObjectUrl(cacheKey, objectUrl);
      cacheObjectUrl(`${id}|${resolvedKey}`, objectUrl);
      if (resolvedVoice) {
        audio.dataset.lastVoice = resolvedVoice;
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError" || playSeq !== activePlaySeq) {
        return;
      }
      setLoadingId(null);
      const userVoice = useStore.getState().user?.voicePreferences?.tutorVoice;
      speakWithBrowser(
        text,
        hintFromVoiceId(userVoice),
        err instanceof Error ? err.message : "server request failed"
      );
      return;
    } finally {
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
    }
  }

  if (playSeq !== activePlaySeq) return;

  try {
    setLoadingId(id);
    audio.volume = 1;
    audio.src = objectUrl;
    audio.currentTime = 0;
    await audio.play();
    setLoadingId(null);
  } catch (err: unknown) {
    setLoadingId(null);
    // Browser blocked autoplay before user interaction: fail silently so user can press Replay
    if ((err as { name?: string })?.name === "NotAllowedError") {
      return;
    }
    speakWithBrowser(
      text,
      hintFromVoiceId(audio.dataset.lastVoice),
      err instanceof Error ? err.message : "audio.play() failed"
    );
  }
}

// Ids already spoken automatically (new replies, last message on load). Replay ignores this.
const autoSpokenIds = new Set<string>();

/**
 * Speaks a message automatically at most once per message id, so re-fetching the chat history
 * or re-rendering never reads the same reply aloud again. Use speakMessage for the Replay button.
 */
export function speakOnce({ id, text }: { id?: string; text: string }): void {
  if (id) {
    if (autoSpokenIds.has(id)) return;
    autoSpokenIds.add(id);
  }
  void speakMessage({ id, text });
}

/** Plays a fixed sample sentence for a given catalog voice ID. */
export async function playVoicePreview(voiceId: string): Promise<void> {
  if (typeof window === "undefined") return;
  attachUnlockListeners();
  stopSpeaking();
  const playSeq = activePlaySeq;

  const audio = getSharedAudio();
  if (!audio) return;

  const cacheKey = `preview|${voiceId}`;
  let objectUrl = audioUrlCache.get(cacheKey);
  if (!objectUrl) {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
    const controller = new AbortController();
    activeAbortController = controller;

    const res = await fetch(
      `${apiBase}/api/voices/preview?voice=${encodeURIComponent(voiceId)}`,
      {
        credentials: "include",
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      throw new Error(`Preview HTTP ${res.status}`);
    }
    const blob = await res.blob();
    if (playSeq !== activePlaySeq) return;
    objectUrl = URL.createObjectURL(blob);
    cacheObjectUrl(cacheKey, objectUrl);
  }

  if (playSeq !== activePlaySeq) return;
  audio.volume = 1;
  audio.src = objectUrl;
  audio.currentTime = 0;
  await audio.play();
}

/** @deprecated Use `speakMessage({ id, text })` for server-side Kokoro TTS with fallback. */
export function speakFemale(text: string) {
  void speakMessage({ text });
}
