import { useEffect, useState, useSyncExternalStore } from "react";
import {
  deleteNaturalVoiceDownload,
  disableNaturalVoice,
  enableNaturalVoice,
  getNaturalVoiceState,
  isModelDownloaded,
  isNaturalVoiceSupported,
  NATURAL_VOICE_OFF,
  resumeNaturalVoice,
  subscribeNaturalVoice,
} from "@/features/chat/speech/naturalVoice";

/** Turns on the natural voice. Shown only on computers that can run it. */
export default function NaturalVoiceSetting() {
  const { status, percent } = useSyncExternalStore(
    subscribeNaturalVoice,
    getNaturalVoiceState,
    () => NATURAL_VOICE_OFF
  );
  const [supported, setSupported] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    void isNaturalVoiceSupported().then(setSupported);
    void resumeNaturalVoice();
  }, []);

  useEffect(() => {
    void isModelDownloaded().then(setDownloaded);
  }, [status]);

  if (!supported) return null;

  const isOn = status === "loading" || status === "ready";
  const hint = {
    off: downloaded
      ? "Downloaded and ready to turn on."
      : "More lifelike voices on this computer. One-time 326 MB download, so use Wi-Fi.",
    loading:
      percent > 0 && percent < 100 && !downloaded
        ? `Downloading… ${percent}%. You can keep using Lingo.`
        : "Getting ready… You can keep using Lingo.",
    ready: "On. Lingo's voices now run on this computer.",
    slow: "This computer is too slow for natural voice, so Lingo is using its built-in voice.",
    error: "Natural voice couldn't start. Check your connection and try again.",
  }[status];

  return (
    <div className="flex flex-col gap-2 px-3.5 py-3 rounded-xl bg-surface-soft">
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-describedby="natural-voice-hint"
        onClick={() => (isOn ? disableNaturalVoice() : void enableNaturalVoice())}
        className="flex items-center justify-between gap-3 text-left outline-none border-0 bg-transparent cursor-pointer"
      >
        <span className="text-sm font-medium text-ink">Natural voice</span>
        <span
          className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
            isOn ? "bg-primary justify-end" : "bg-slate-300 justify-start"
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white block" />
        </span>
      </button>
      <span id="natural-voice-hint" className="text-xs text-muted">
        {hint}
      </span>
      {!isOn && downloaded && (
        <button
          type="button"
          onClick={() => void deleteNaturalVoiceDownload().then(() => setDownloaded(false))}
          className="self-start text-xs font-semibold text-primary outline-none border-0 bg-transparent cursor-pointer"
        >
          Delete download (326 MB)
        </button>
      )}
    </div>
  );
}
