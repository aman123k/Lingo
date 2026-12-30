// Shared by naturalVoice.ts (page) and kokoro.worker.ts (worker).
export const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";
export const MODEL_FILE = "onnx/model.onnx";

export type WorkerRequest =
  | { type: "load"; id: number }
  | { type: "generate"; id: number; text: string; voice: string; speed: number };

export interface SpeechAudio {
  samples: Float32Array<ArrayBuffer>;
  sampleRate: number;
  /** Seconds of audio made per second of work. Below 1, playback would have gaps. */
  realtimeFactor: number;
}

export type WorkerResponse =
  | { type: "progress"; percent: number }
  | { type: "loaded"; id: number; realtimeFactor: number }
  | ({ type: "audio"; id: number } & SpeechAudio)
  | { type: "error"; id: number; message: string };
