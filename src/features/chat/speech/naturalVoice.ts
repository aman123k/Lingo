// Optional "Natural voice" for laptops: the Kokoro model runs on the user's own GPU (WebGPU).
// It is off until the user turns it on, because it needs a one-time 326 MB download.
import {
  MODEL_FILE,
  MODEL_ID,
  type SpeechAudio,
  type WorkerRequest,
  type WorkerResponse,
} from "@/features/chat/speech/naturalVoiceProtocol";

const ENABLED_KEY = "lingoNaturalVoice";
const MODEL_URL = `https://huggingface.co/${MODEL_ID}/resolve/main/${MODEL_FILE}`;
// Cache names used by transformers.js (model) and kokoro-js (voices).
const MODEL_CACHE = "transformers-cache";
const VOICES_CACHE = "kokoro-voices";
const DEFAULT_VOICE = "af_heart";

const MIN_REALTIME_FACTOR = 1.2;
const MAX_SLOW_CHUNKS = 2;
const GENERATE_TIMEOUT_MS = 15_000;
const MAX_CACHED_CHUNKS = 40;

export interface NaturalVoiceState {
  status: "off" | "loading" | "ready" | "slow" | "error";
  /** Download progress while loading, 0-100. */
  percent: number;
}

export const NATURAL_VOICE_OFF: NaturalVoiceState = { status: "off", percent: 0 };

let state = NATURAL_VOICE_OFF;
const listeners = new Set<() => void>();
const setState = (next: NaturalVoiceState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

export const getNaturalVoiceState = () => state;
export const subscribeNaturalVoice = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Laptops and desktops with a usable GPU and enough memory. Phones and tablets are excluded. */
export const isNaturalVoiceSupported = async (): Promise<boolean> => {
  if (typeof window === "undefined" || !("caches" in window)) return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    gpu?: { requestAdapter: () => Promise<unknown> };
  };
  const isIpad = /Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1;
  if (isIpad || /Android|iPhone|iPad|Mobile/i.test(nav.userAgent)) return false;
  if (!nav.gpu || (nav.deviceMemory ?? 8) < 8) return false;
  try {
    return Boolean(await nav.gpu.requestAdapter());
  } catch {
    return false;
  }
};

// ── Worker ──

let worker: Worker | null = null;
let nextId = 0;
let slowChunks = 0;
const pending = new Map<
  number,
  { resolve: (message: WorkerResponse) => void; reject: (err: Error) => void }
>();
// Recently spoken pieces, so Replay is instant.
const audioCache = new Map<string, SpeechAudio>();

const stopWorker = (reason: string) => {
  worker?.terminate();
  worker = null;
  pending.forEach(({ reject }) => reject(new Error(reason)));
  pending.clear();
};

const startWorker = () => {
  const created = new Worker(new URL("./kokoro.worker.ts", import.meta.url), { type: "module" });
  created.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
    if (data.type === "progress") {
      if (state.status === "loading" && data.percent !== state.percent) {
        setState({ status: "loading", percent: data.percent });
      }
      return;
    }
    const request = pending.get(data.id);
    pending.delete(data.id);
    if (data.type === "error") request?.reject(new Error(data.message));
    else request?.resolve(data);
  };
  created.onerror = () => fail("error", "The voice worker crashed");
  return created;
};

/** `Omit` that keeps the members of a union apart. */
type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never;

const request = (message: WithoutId<WorkerRequest>): Promise<WorkerResponse> =>
  new Promise((resolve, reject) => {
    if (!worker) return reject(new Error("Natural voice is not running"));
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    worker.postMessage({ ...message, id });
  });

/** Goes back to the device voice for this visit. */
const fail = (status: "slow" | "error", reason: string) => {
  console.warn(`[Natural voice] ${reason}`);
  stopWorker(reason);
  // A slow computer stays slow, so don't try again on the next visit.
  if (status === "slow") localStorage.removeItem(ENABLED_KEY);
  setState({ status, percent: 0 });
};

const load = async () => {
  if (worker) return;
  slowChunks = 0;
  setState({ status: "loading", percent: 0 });
  const current = startWorker();
  worker = current;
  try {
    const result = await request({ type: "load" });
    if (worker !== current || result.type !== "loaded") return;
    if (result.realtimeFactor < MIN_REALTIME_FACTOR) {
      fail("slow", `Too slow on this computer (${result.realtimeFactor.toFixed(2)}x)`);
    } else {
      setState({ status: "ready", percent: 100 });
    }
  } catch (err) {
    // If the worker was replaced or turned off, that has already been handled.
    if (worker === current) fail("error", err instanceof Error ? err.message : String(err));
  }
};

// ── Settings ──

/** Downloads the model if needed and turns natural voice on. */
export const enableNaturalVoice = () => {
  localStorage.setItem(ENABLED_KEY, "on");
  // Ask the browser not to clear the download when disk space runs low.
  void navigator.storage?.persist?.().catch(() => undefined);
  return load();
};

/** Turns natural voice off and frees its memory. The download is kept. */
export const disableNaturalVoice = () => {
  localStorage.removeItem(ENABLED_KEY);
  stopNaturalVoice();
  stopWorker("Natural voice was turned off");
  audioCache.clear();
  setState(NATURAL_VOICE_OFF);
};

export const isModelDownloaded = async (): Promise<boolean> => {
  try {
    return Boolean(await (await caches.open(MODEL_CACHE)).match(MODEL_URL));
  } catch {
    return false;
  }
};

export const deleteNaturalVoiceDownload = async () => {
  disableNaturalVoice();
  await Promise.all([caches.delete(MODEL_CACHE), caches.delete(VOICES_CACHE)]);
};

let resuming = false;
/** Loads the model again on later visits. Never starts a new download by itself. */
export const resumeNaturalVoice = async () => {
  if (typeof window === "undefined" || resuming || state.status !== "off") return;
  if (localStorage.getItem(ENABLED_KEY) !== "on") return;
  resuming = true;
  try {
    const usable = (await isModelDownloaded()) && (await isNaturalVoiceSupported());
    // The user may have turned it off, or on, while this was checking.
    if (localStorage.getItem(ENABLED_KEY) !== "on" || state.status !== "off") return;
    if (usable) await load();
    else localStorage.removeItem(ENABLED_KEY);
  } finally {
    resuming = false;
  }
};

// ── Playback ──

let context: AudioContext | null = null;
let playSeq = 0;
let sources: AudioBufferSourceNode[] = [];

export const stopNaturalVoice = () => {
  playSeq += 1;
  sources.forEach((source) => source.stop());
  sources = [];
};

const getRunningContext = async (): Promise<AudioContext> => {
  context ??= new AudioContext();
  if (context.state !== "running") {
    // Before the user has interacted with the page, resume() can wait forever.
    await Promise.race([context.resume(), new Promise((resolve) => setTimeout(resolve, 500))]);
  }
  if (context.state !== "running") throw new Error("Audio is blocked until the user interacts");
  return context;
};

const synthesize = async (
  text: string,
  voice: string,
  speed: number,
  isFirst: boolean
): Promise<SpeechAudio> => {
  const key = `${voice}|${speed}|${text}`;
  const cached = audioCache.get(key);
  if (cached) return cached;

  const timer = setTimeout(() => fail("error", "Speech took too long"), GENERATE_TIMEOUT_MS);
  try {
    const result = await request({ type: "generate", text, voice, speed });
    if (result.type !== "audio") throw new Error("Unexpected reply from the voice worker");
    const oldest = audioCache.keys().next().value;
    if (audioCache.size >= MAX_CACHED_CHUNKS && oldest) audioCache.delete(oldest);
    audioCache.set(key, result);

    // The first piece is often slow because the GPU was idle; only later ones can cause gaps.
    if (!isFirst) slowChunks = result.realtimeFactor < 1 ? slowChunks + 1 : 0;
    if (slowChunks >= MAX_SLOW_CHUNKS) fail("slow", "Speech is slower than playback");
    return result;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Plays the pieces back to back, making each one while the previous one plays. Resolves when the
 * first piece starts and rejects if it can't. If a later piece fails, `onInterrupted` gets the
 * pieces that were not spoken, once the audio before them has finished.
 */
export const playNaturalVoice = async (
  chunks: string[],
  { voice = DEFAULT_VOICE, speed = 1 }: { voice?: string; speed?: number },
  onInterrupted: (remaining: string[]) => void
): Promise<void> => {
  stopNaturalVoice();
  const seq = playSeq;
  const ctx = await getRunningContext();
  let endsAt = 0;

  const playChunk = async (index: number) => {
    const { samples, sampleRate } = await synthesize(chunks[index]!, voice, speed, index === 0);
    if (seq !== playSeq) return;
    const buffer = ctx.createBuffer(1, samples.length, sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const startsAt = Math.max(ctx.currentTime, endsAt);
    source.start(startsAt);
    endsAt = startsAt + buffer.duration;
    sources.push(source);
  };

  await playChunk(0);

  void (async () => {
    for (let i = 1; i < chunks.length && seq === playSeq; i++) {
      try {
        await playChunk(i);
      } catch {
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(0, endsAt - ctx.currentTime) * 1000)
        );
        if (seq === playSeq) onInterrupted(chunks.slice(i));
        return;
      }
    }
  })();
};
