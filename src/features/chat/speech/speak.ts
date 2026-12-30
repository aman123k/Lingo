// Reads text aloud with the device's built-in voices (Web Speech API), or with the optional
// natural voice (naturalVoice.ts) once the user has turned it on and it has loaded.
// Nothing is generated on the server: it only sends the text, plus the voice id and speed to use.
import { getTtsStatus } from "@/features/chat/speech/ttsToggle";
import { chooseDeviceVoice, loadDeviceVoices } from "@/features/chat/speech/deviceVoices";
import {
  getNaturalVoiceState,
  playNaturalVoice,
  stopNaturalVoice,
} from "@/features/chat/speech/naturalVoice";

const PREVIEW_TEXT = "Hi! I'm your Lingo tutor. Let's practise together.";
const SLOW_SPEED = 0.8;
const WORD_OF_DAY_SPEED = 0.95;
// Chrome cuts off its online voices after about 15 seconds, so long text is spoken in short pieces.
const MAX_CHUNK_CHARS = 150;
// The natural voice has to make each piece before playing it, so the first ones are kept short.
const NATURAL_CHUNK_LIMITS = [60, 90, MAX_CHUNK_CHARS];
// Some browsers never report that speech was blocked; stop waiting after this long.
const START_TIMEOUT_MS = 8000;

let activePlaySeq = 0;
// Chrome can garbage-collect a queued utterance and lose its events, so keep a reference.
let activeUtterances: SpeechSynthesisUtterance[] = [];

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

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** iOS only allows automatic speech after speech has been started once by a tap. */
const attachUnlockListeners = () => {
  if (!canSpeak()) return;
  const unlock = () => {
    window.removeEventListener("click", unlock, true);
    window.removeEventListener("keydown", unlock, true);
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) return;
    const silent = new SpeechSynthesisUtterance(" ");
    silent.volume = 0;
    synth.speak(silent);
  };
  window.addEventListener("click", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true, passive: true });
};

attachUnlockListeners();

/** Removes emojis and markdown symbols, which would otherwise be read out. */
const cleanText = (raw: string) =>
  raw
    .replace(/[\u2700-\u27BF\uE000-\uF8FF\uFE0F\u200D]|[\uD800-\uDBFF][\uDC00-\uDFFF]/g, "")
    .replace(/[*_#`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Splits text at sentence ends, and between words when a sentence is too long. `limits` is how
 * long the first, second, ... piece may grow by joining sentences; the last one covers the rest.
 */
const splitIntoChunks = (text: string, limits = [MAX_CHUNK_CHARS]): string[] => {
  const sentences = text.replace(/([.!?]["')\]]*)\s+/g, "$1\n").split("\n");
  const chunks: string[] = [];
  let current = "";
  const add = (piece: string, limit: number) => {
    if (current && current.length + 1 + piece.length > limit) {
      chunks.push(current);
      current = piece;
    } else {
      current = current ? `${current} ${piece}` : piece;
    }
  };
  for (const sentence of sentences) {
    if (sentence.length <= MAX_CHUNK_CHARS) {
      add(sentence, limits[Math.min(chunks.length, limits.length - 1)]!);
    } else {
      sentence.split(" ").forEach((word) => add(word, MAX_CHUNK_CHARS));
    }
  }
  if (current) chunks.push(current);
  return chunks;
};

/** Stops anything being read aloud, or about to be. */
export function stopSpeaking() {
  activePlaySeq += 1;
  activeUtterances = [];
  setLoadingId(null);
  stopNaturalVoice();
  if (canSpeak()) window.speechSynthesis.cancel();
}

/**
 * Speaks text, replacing anything already playing. Resolves once speech starts (or is replaced
 * by something else) and rejects if the device can't speak it.
 */
async function speakText(
  text: string,
  { voice, speed = 1 }: { voice?: string; speed?: number }
): Promise<void> {
  stopSpeaking();
  const cleaned = cleanText(text);
  if (!cleaned) return;
  const playSeq = activePlaySeq;

  if (getNaturalVoiceState().status === "ready") {
    try {
      const chunks = splitIntoChunks(cleaned, NATURAL_CHUNK_LIMITS);
      await playNaturalVoice(chunks, { voice, speed }, (remaining) => {
        speakWithDevice(remaining, { voice, speed }).catch((err) => console.warn("[TTS]", err));
      });
      return;
    } catch (err) {
      if (playSeq !== activePlaySeq) return;
      console.warn("[TTS] Using the device voice instead:", err);
    }
  }
  await speakWithDevice(splitIntoChunks(cleaned), { voice, speed });
}

async function speakWithDevice(
  chunks: string[],
  { voice, speed }: { voice?: string; speed: number }
): Promise<void> {
  if (!canSpeak()) throw new Error("This browser has no speech support");
  const playSeq = activePlaySeq;
  const voices = await loadDeviceVoices();
  if (playSeq !== activePlaySeq) return;

  const synth = window.speechSynthesis;
  const choice = chooseDeviceVoice(voices, voice);

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      // Reject first: stopping makes the utterances report a normal cancel, which resolves.
      reject(new Error("Speech did not start"));
      if (playSeq === activePlaySeq) stopSpeaking();
    }, START_TIMEOUT_MS);
    const started = () => {
      clearTimeout(timer);
      resolve();
    };

    activeUtterances = chunks.map((chunk) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.voice = choice.voice;
      utterance.lang = choice.voice?.lang ?? "en-US";
      utterance.pitch = choice.pitch;
      utterance.rate = speed;
      utterance.onstart = started;
      utterance.onend = started;
      utterance.onerror = (event) => {
        // Being stopped or replaced is normal, not a failure.
        if (event.error === "canceled" || event.error === "interrupted") return started();
        clearTimeout(timer);
        reject(new Error(`Speech failed: ${event.error}`));
      };
      return utterance;
    });
    activeUtterances.forEach((utterance) => synth.speak(utterance));
  });
}

/** The server sends the speed as the end of `voiceKey`, e.g. "af_heart-0.95". */
const speedFromVoiceKey = (voiceKey?: string): number => {
  const speed = Number(voiceKey?.split("-").pop());
  return Number.isFinite(speed) && speed > 0 ? speed : 1;
};

/** Speaks an AI message, unless the user has turned speech off. */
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
  if (typeof window === "undefined" || !getTtsStatus() || !text?.trim()) return;

  const speech = speakText(text, { voice, speed: slow ? SLOW_SPEED : speedFromVoiceKey(voiceKey) });
  const playSeq = activePlaySeq;
  setLoadingId(id ?? null);
  try {
    await speech;
  } catch (err) {
    // Expected when a page speaks before the user has tapped anything; Replay still works.
    console.warn("[TTS]", err);
  } finally {
    if (playSeq === activePlaySeq) setLoadingId(null);
  }
}

/** Plays a sample sentence in the voice that will really be used for a catalog voice id. */
export const playVoicePreview = (voiceId: string) => speakText(PREVIEW_TEXT, { voice: voiceId });

/** Plays a "Say it better" variant in the user's tutor voice. */
export const playRephraseAudio = (text: string, tutorVoice?: string) =>
  speakText(text, { voice: tutorVoice });

/** Plays the Word of the Day followed by its example sentence. */
export const playWordOfDayAudio = (word: string, example: string) =>
  speakText(`${word}. ${example}`, { speed: WORD_OF_DAY_SPEED });

/** Plays the target sentence of a pronunciation exercise slowly. */
export const playPronunciationAudio = (text: string, voice?: string) =>
  speakText(text, { voice, speed: SLOW_SPEED });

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
