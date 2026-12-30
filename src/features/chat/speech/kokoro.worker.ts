// Runs the Kokoro voice model on the GPU, off the main thread. Only used by naturalVoice.ts.
import { KokoroTTS } from "kokoro-js";
import {
  MODEL_FILE,
  MODEL_ID,
  type WorkerRequest,
  type WorkerResponse,
} from "@/features/chat/speech/naturalVoiceProtocol";

type Generate = KokoroTTS["generate"];
type VoiceId = NonNullable<NonNullable<Parameters<Generate>[1]>["voice"]>;

const post = (message: WorkerResponse, transfer: Transferable[] = []) =>
  self.postMessage(message, { transfer });

let model: KokoroTTS | null = null;

const generate = async (text: string, voice: string, speed: number) => {
  if (!model) throw new Error("Voice model is not loaded");
  const started = performance.now();
  const { audio, sampling_rate: sampleRate } = await model.generate(text, {
    voice: voice as VoiceId,
    speed,
  });
  const ms = performance.now() - started;

  // A faulty graphics driver can return silence or garbage instead of failing.
  let peak = 0;
  for (const sample of audio) {
    if (!Number.isFinite(sample)) throw new Error("The voice model returned invalid audio");
    peak = Math.max(peak, Math.abs(sample));
  }
  if (peak < 0.01) throw new Error("The voice model returned silence");

  // Copied so that it owns its buffer and can be transferred to the page.
  const samples = new Float32Array(audio);
  return { samples, sampleRate, realtimeFactor: (samples.length / sampleRate) * (1000 / ms) };
};

const load = async () => {
  model = await KokoroTTS.from_pretrained(MODEL_ID, {
    // fp32 on purpose: q8 on the CPU is slower than real time, and fp16 distorts the voice.
    dtype: "fp32",
    device: "webgpu",
    progress_callback: (info) => {
      if (info.status === "progress" && info.file === MODEL_FILE) {
        post({ type: "progress", percent: Math.floor(info.progress) });
      }
    },
  });
  // The first run compiles the GPU shaders, so only the second one shows the real speed.
  await generate("Hello there!", "af_heart", 1);
  const { realtimeFactor } = await generate("That sounds like a fun trip.", "af_heart", 1);
  return realtimeFactor;
};

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    if (data.type === "load") {
      post({ type: "loaded", id: data.id, realtimeFactor: await load() });
    } else {
      const result = await generate(data.text, data.voice, data.speed);
      post({ type: "audio", id: data.id, ...result }, [result.samples.buffer]);
    }
  } catch (err) {
    post({ type: "error", id: data.id, message: err instanceof Error ? err.message : String(err) });
  }
};
