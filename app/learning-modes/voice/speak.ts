import { getTtsStatus } from "../function/toggleTts";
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

/** Fallback browser Web Speech API synthesis. */
export function speakWithBrowser(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  if (!getTtsStatus()) return;

  const sanitized = cleanEmoji(text);
  const synth = window.speechSynthesis;

  const speak = () => {
    const utter = new SpeechSynthesisUtterance(sanitized);
    const voices = synth.getVoices();
    const browser = getBrowser();
    const preferredVoices =
      voicePack[browser as keyof typeof voicePack] || voicePack.default;

    const femaleVoice =
      voices.find((v) => preferredVoices.includes(v.name)) ||
      voices.find((v) => /english/i.test(v.lang) && /female/i.test(v.name)) ||
      voices[0];

    utter.voice = femaleVoice;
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

/**
 * Speaks an AI message using the server Kokoro TTS endpoint (`/api/tts?messageId=<id>`),
 * caching the Blob URL in memory for instant Replay and falling back to browser
 * `speechSynthesis` if the message has no Mongo id or the server request fails.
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
    speakWithBrowser(text);
    return;
  }

  const audio = getSharedAudio();
  if (!audio) {
    speakWithBrowser(text);
    return;
  }

  let objectUrl = audioUrlCache.get(id);
  if (!objectUrl) {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
    const controller = new AbortController();
    activeAbortController = controller;
    setLoadingId(id);

    try {
      const res = await fetch(
        `${apiBase}/api/tts?messageId=${encodeURIComponent(id)}`,
        {
          credentials: "include",
          signal: controller.signal,
        }
      );

      if (!res.ok) {
        throw new Error(`TTS HTTP ${res.status}`);
      }

      const blob = await res.blob();
      if (playSeq !== activePlaySeq) return;

      objectUrl = URL.createObjectURL(blob);
      cacheObjectUrl(id, objectUrl);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError" || playSeq !== activePlaySeq) {
        return;
      }
      setLoadingId(null);
      speakWithBrowser(text);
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
    speakWithBrowser(text);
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

/** @deprecated Use `speakMessage({ id, text })` for server-side Kokoro TTS with fallback. */
export function speakFemale(text: string) {
  void speakMessage({ text });
}
