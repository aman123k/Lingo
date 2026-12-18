import toast from "react-hot-toast";
import { getTtsStatus } from "@/features/chat/speech/ttsToggle";
import { getBrowser, voicePack } from "@/features/chat/speech/voicePack";

const MONGO_ID_RE = /^[a-f\d]{24}$/i;
const MAX_CACHE_ENTRIES = 150;
// Tiny silent PCM WAV used to unlock HTMLAudioElement on the first user gesture
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

const MALE_BROWSER_VOICE_RE =
  /\b(daniel|alex|aaron|fred|rishi|arthur|oliver|google uk english male|microsoft guy|david|mark|james|ryan|thomas|male)\b/i;
const FEMALE_BROWSER_VOICE_RE =
  /\b(samantha|karen|moira|tessa|serena|google uk english female|google us english|zira|aria|jenny|hazel|susan|victoria|female)\b/i;

let sharedAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let unlockListenersAttached = false;
let activeAbortController: AbortController | null = null;
let activePlaySeq = 0;

// In-memory cache of `${messageId}|${voiceKey}` -> Blob objectURL so Replay is instant
const audioUrlCache = new Map<string, string>();
// Number of parts each spoken message has, keyed like audioUrlCache (without the part number).
const partTotals = new Map<string, number>();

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
  return text.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|[\uD83C-\uDBFF\uDC00-\uDFFF])/g, "");
}

export interface BrowserVoiceHint {
  gender?: "male" | "female";
  accent?: "US" | "UK";
}

export const hintFromVoiceId = (voiceId?: string): BrowserVoiceHint => {
  if (!voiceId) return {};
  const gender =
    voiceId.startsWith("am_") || voiceId.startsWith("bm_")
      ? "male"
      : voiceId.startsWith("af_") || voiceId.startsWith("bf_")
        ? "female"
        : undefined;
  const accent = voiceId.startsWith("b") ? "UK" : voiceId.startsWith("a") ? "US" : undefined;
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
    const voices = synth.getVoices();
    const browser = getBrowser();
    const preferredVoices = voicePack[browser as keyof typeof voicePack] || voicePack.default;

    const langRe = hint?.accent === "UK" ? /^en[-_]GB/i : /^en/i;

    let selectedVoice: SpeechSynthesisVoice | undefined;
    if (hint?.gender === "male") {
      selectedVoice =
        voices.find((v) => langRe.test(v.lang) && MALE_BROWSER_VOICE_RE.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang) && MALE_BROWSER_VOICE_RE.test(v.name));

      // Never speak a male persona with a female browser voice
      if (!selectedVoice) {
        toast("Voice is loading, tap Replay in a moment", {
          id: "tts-male-voice-loading",
        });
        return;
      }
    } else if (hint?.gender === "female") {
      selectedVoice =
        voices.find((v) => langRe.test(v.lang) && FEMALE_BROWSER_VOICE_RE.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang) && FEMALE_BROWSER_VOICE_RE.test(v.name)) ||
        voices.find((v) => preferredVoices.includes(v.name));
    }

    if (!selectedVoice) {
      selectedVoice =
        voices.find((v) => preferredVoices.includes(v.name)) ||
        voices.find((v) => /english/i.test(v.lang) && /female/i.test(v.name)) ||
        voices[0];
    }

    const utter = new SpeechSynthesisUtterance(sanitized);
    utter.voice = selectedVoice ?? null;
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

const cacheObjectUrl = (key: string, url: string) => {
  if (audioUrlCache.has(key)) {
    audioUrlCache.delete(key);
  } else if (audioUrlCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldestUrl = audioUrlCache.get(oldestKey);
      audioUrlCache.delete(oldestKey);
      if (oldestUrl) URL.revokeObjectURL(oldestUrl);
    }
  }
  audioUrlCache.set(key, url);
};

/**
 * Speaks an AI message using the server Kokoro TTS endpoint (`/api/tts?messageId=<id>&part=<n>`),
 * playing sentence-sized parts back to back, caching each part's Blob URL for instant Replay, and falling back to
 * gender-matched browser `speechSynthesis` if the message has no Mongo id or the server fails.
 */
export async function speakMessage({
  id,
  text,
  voice,
  voiceKey,
  slow = false,
}: {
  id?: string;
  text: string;
  voice?: string;
  voiceKey?: string;
  slow?: boolean;
}): Promise<void> {
  if (typeof window === "undefined") return;
  if (!getTtsStatus()) return;
  if (!text?.trim()) return;

  attachUnlockListeners();
  stopSpeaking();
  const playSeq = activePlaySeq;
  const fallbackHint = hintFromVoiceId(voice);

  if (!id || !MONGO_ID_RE.test(id)) {
    speakWithBrowser(text, fallbackHint, "message has no MongoDB id");
    return;
  }

  const audio = getSharedAudio();
  if (!audio) {
    speakWithBrowser(text, fallbackHint, "HTMLAudioElement unavailable");
    return;
  }

  const resolvedVoiceKey = voiceKey || "default";
  const slowSuffix = slow ? "|slow" : "";
  const cacheKey = `${id}|${resolvedVoiceKey}${slowSuffix}`;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
  const controller = new AbortController();
  activeAbortController = controller;

  // The reply is fetched in sentence-sized parts: part 0 plays while part 1 downloads, so the
  // first words are heard after one short sentence is ready instead of the whole reply.
  const getPart = async (index: number): Promise<{ url: string; total: number }> => {
    const partKey = `${cacheKey}#${index}`;
    const cachedUrl = audioUrlCache.get(partKey);
    const cachedTotal = partTotals.get(cacheKey);
    if (cachedUrl && cachedTotal) return { url: cachedUrl, total: cachedTotal };

    const res = await fetch(
      `${apiBase}/api/tts?messageId=${encodeURIComponent(id)}&v=${encodeURIComponent(resolvedVoiceKey)}&part=${index}${slow ? "&slow=1" : ""}`,
      { credentials: "include", signal: controller.signal }
    );
    if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
    const total = Number(res.headers.get("X-Tts-Parts")) || 1;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    cacheObjectUrl(partKey, url);
    partTotals.set(cacheKey, total);
    const headerVoice = res.headers.get("X-Voice");
    if (headerVoice) audio.dataset.lastVoice = headerVoice;
    return { url, total };
  };

  setLoadingId(id);
  let index = 0;
  let next = getPart(0);
  try {
    while (true) {
      let part: { url: string; total: number };
      try {
        part = await next;
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError" || playSeq !== activePlaySeq) return;
        setLoadingId(null);
        // Only fall back to the browser voice if nothing has been played yet.
        if (index === 0) {
          speakWithBrowser(
            text,
            fallbackHint,
            err instanceof Error ? err.message : "server request failed"
          );
        } else {
          console.warn("[TTS] Stopped: a later part failed to load", err);
        }
        return;
      }
      if (playSeq !== activePlaySeq) return;

      if (index + 1 < part.total) {
        next = getPart(index + 1);
        next.catch(() => undefined); // handled when awaited above
      }

      try {
        await playAndWait(audio, part.url, playSeq);
      } catch (err: unknown) {
        setLoadingId(null);
        if ((err as { name?: string })?.name === "NotAllowedError" || index > 0) return;
        speakWithBrowser(
          text,
          hintFromVoiceId(voice || audio.dataset.lastVoice),
          err instanceof Error ? err.message : "audio.play() failed"
        );
        return;
      }
      if (playSeq !== activePlaySeq) return;

      index += 1;
      if (index >= part.total) return;
    }
  } finally {
    if (activeAbortController === controller) activeAbortController = null;
  }
}

/** Plays one clip on the shared element and resolves when it ends (or is stopped). */
const playAndWait = (audio: HTMLAudioElement, url: string, playSeq: number) =>
  new Promise<void>((resolve, reject) => {
    const done = () => {
      audio.removeEventListener("ended", done);
      audio.removeEventListener("pause", done);
      audio.removeEventListener("error", onError);
      resolve();
    };
    const onError = () => {
      audio.removeEventListener("ended", done);
      audio.removeEventListener("pause", done);
      audio.removeEventListener("error", onError);
      reject(new Error("audio playback error"));
    };
    if (playSeq !== activePlaySeq) return resolve();
    audio.volume = 1;
    audio.src = url;
    audio.currentTime = 0;
    audio.addEventListener("ended", done);
    audio.addEventListener("pause", done);
    audio.addEventListener("error", onError);
    audio.play().catch((err) => {
      audio.removeEventListener("ended", done);
      audio.removeEventListener("pause", done);
      audio.removeEventListener("error", onError);
      reject(err);
    });
  });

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

    const res = await fetch(`${apiBase}/api/voices/preview?voice=${encodeURIComponent(voiceId)}`, {
      credentials: "include",
      signal: controller.signal,
    });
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

const playCachedTtsUrl = async (cacheKey: string, url: string): Promise<void> => {
  if (typeof window === "undefined") return;
  attachUnlockListeners();
  stopSpeaking();
  const playSeq = activePlaySeq;
  const audio = getSharedAudio();
  if (!audio) return;

  let objectUrl = audioUrlCache.get(cacheKey);
  if (!objectUrl) {
    const controller = new AbortController();
    activeAbortController = controller;
    const res = await fetch(url, { credentials: "include", signal: controller.signal });
    if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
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
};

/** Plays a "Say it better" variant from `/api/tts/rephrase`. */
export async function playRephraseAudio(
  chatId: string,
  variant: "natural" | "casual" | "formal"
): Promise<void> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
  await playCachedTtsUrl(
    `rephrase|${chatId}|${variant}`,
    `${apiBase}/api/tts/rephrase?chatId=${encodeURIComponent(chatId)}&variant=${variant}`
  );
}

/** Plays the Word of the Day audio from `/api/tts/word`. */
export async function playWordOfDayAudio(date: string): Promise<void> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
  await playCachedTtsUrl(`wod|${date}`, `${apiBase}/api/tts/word?date=${encodeURIComponent(date)}`);
}

/** Plays the exact target sentence for a pronunciation exercise from `/api/tts/pronunciation`. */
export async function playPronunciationAudio(messageId: string, slow = true): Promise<void> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
  await playCachedTtsUrl(
    `pronunciation|${messageId}|${slow ? "slow" : "normal"}`,
    `${apiBase}/api/tts/pronunciation?messageId=${encodeURIComponent(messageId)}&slow=${slow ? "1" : "0"}`
  );
}

const spokenMessageIds = new Set<string>();

/** Auto-speaks an AI message at most once per id (used on history load / new reply). */
export function speakOnce({
  id,
  text,
  voice,
  voiceKey,
}: {
  id?: string;
  text: string;
  voice?: string;
  voiceKey?: string;
}) {
  if (id) {
    if (spokenMessageIds.has(id)) return;
    spokenMessageIds.add(id);
  }
  void speakMessage({ id, text, voice, voiceKey });
}

/** @deprecated Use `speakMessage({ id, text, voice, voiceKey })` for server-side Kokoro TTS with fallback. */
export function speakFemale(text: string) {
  void speakMessage({ text });
}
