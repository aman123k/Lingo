// Picks the best built-in (Web Speech API) voice for one of Lingo's catalog voice ids.

export interface VoiceHint {
  gender: "male" | "female";
  accent: "US" | "UK";
}

export interface DeviceVoiceChoice {
  /** null = let the browser use its default English voice. */
  voice: SpeechSynthesisVoice | null;
  pitch: number;
}

const DEFAULT_VOICE_ID = "af_heart";
const VOICES_TIMEOUT_MS = 1500;

// Browsers don't report a voice's gender, so it is recognised by name. The short codes
// (iom, tpd, ...) are the names Android gives Google's voices, e.g. "en-us-x-iom-local".
const MALE_NAME_RE =
  /\b(male|daniel|alex|aaron|rishi|arthur|oliver|gordon|nathan|evan|tom|david|mark|guy|ryan|thomas|christopher|eric|roger|steffan|brian|andrew|liam|connor|william|prabhat|george|james|michael|matthew|jacob|benjamin|samuel|joseph|alfie|adam|noah|ethan|mason|lucas|jack|henry|charlie|harry|edward|ben|lee|malcolm|jamie|aman|martin|peter|paul|john|sam|iol|iom|tpd|gbb|gbd|rjs)\b/i;
const FEMALE_NAME_RE =
  /\b(female|samantha|karen|moira|tessa|serena|victoria|allison|ava|susan|zoe|kate|stephanie|martha|catherine|nicky|google us english|zira|aria|jenny|hazel|michelle|ana|emma|sonia|libby|maisie|natasha|clara|neerja|heera|sfg|tpc|tpf|iob|iog|gba|gbc)\b/i;
// macOS joke and robotic voices, which must never be used for a tutor.
const NOVELTY_RE =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const HIGH_QUALITY_RE = /natural|neural|premium|enhanced|siri|google|network/i;

/** Catalog ids look like "bm_george": accent (a = US, b = UK), then gender (f / m). */
export const hintFromVoiceId = (voiceId?: string): VoiceHint => {
  const id = voiceId || DEFAULT_VOICE_ID;
  return {
    gender: id[1] === "m" ? "male" : "female",
    accent: id[0] === "b" ? "UK" : "US",
  };
};

const genderOf = (voice: SpeechSynthesisVoice): "male" | "female" | null => {
  if (FEMALE_NAME_RE.test(voice.name)) return "female";
  if (MALE_NAME_RE.test(voice.name)) return "male";
  return null;
};

const hash = (text: string) => {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
};

/**
 * Prefers the right gender, then the right accent, then the better-sounding voice. Equally good
 * voices are shared out by voice id, so characters differ but each one always sounds the same.
 * If the device has no voice of the right gender, the pitch is shifted instead of staying silent.
 */
export const chooseDeviceVoice = (
  voices: SpeechSynthesisVoice[],
  voiceId?: string
): DeviceVoiceChoice => {
  const hint = hintFromVoiceId(voiceId);
  const accentRe = hint.accent === "UK" ? /^en[-_]GB/i : /^en[-_]US/i;

  const scored = voices
    .filter((v) => /^en/i.test(v.lang) && !NOVELTY_RE.test(v.name))
    .map((voice) => {
      const gender = genderOf(voice);
      let score = 0;
      if (gender === hint.gender) score += 100;
      else if (gender === null) score += 50;
      if (accentRe.test(voice.lang)) score += 10;
      if (HIGH_QUALITY_RE.test(voice.name)) score += 5;
      return { voice, gender, score };
    });

  const top = Math.max(...scored.map((s) => s.score));
  const best = scored
    .filter((s) => s.score === top)
    .sort((a, b) => a.voice.name.localeCompare(b.voice.name));
  const chosen = best.length ? best[hash(voiceId || DEFAULT_VOICE_ID) % best.length] : undefined;

  let pitch = 1;
  if (hint.gender === "male" && chosen?.gender !== "male") pitch = 0.7;
  if (hint.gender === "female" && chosen?.gender === "male") pitch = 1.3;

  return { voice: chosen?.voice ?? null, pitch };
};

/** Voices load asynchronously in some browsers, and a few never announce them, so don't wait long. */
export const loadDeviceVoices = (): Promise<SpeechSynthesisVoice[]> => {
  const synth = window.speechSynthesis;
  const ready = synth.getVoices();
  if (ready.length > 0) return Promise.resolve(ready);

  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      synth.removeEventListener?.("voiceschanged", finish);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(finish, VOICES_TIMEOUT_MS);
    synth.addEventListener?.("voiceschanged", finish);
  });
};
