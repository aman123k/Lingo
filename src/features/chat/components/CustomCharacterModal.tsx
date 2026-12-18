"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, Play, Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import { useQuery } from "@tanstack/react-query";
import { playVoicePreview } from "@/features/chat/speech/speak";
import { cardGridInterface } from "@/types/card";
import { useStore } from "@/store/appStore";

interface VoiceOption {
  id: string;
  label: string;
  gender: "female" | "male";
  accent: string;
  description: string;
}

interface VoicesResponse {
  status: boolean;
  voices: VoiceOption[];
}

const TRAIT_PRESETS = [
  "Warm",
  "Witty",
  "Patient",
  "Curious",
  "Encouraging",
  "Playful",
  "Direct",
  "Philosophical",
  "Calm",
  "Energetic",
];

export function CustomCharacterModal({
  isOpen,
  initial,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  initial?: cardGridInterface | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { setSubscriptionModalOpen } = useStore();
  const { data: voicesRes } = useQuery<VoicesResponse>({
    queryKey: ["voices-catalog"],
    queryFn: async () => {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/voices`, { credentials: "include" });
      if (!res.ok) throw new Error("Could not load voices");
      return res.json();
    },
    staleTime: 1000 * 60 * 10,
  });

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [traits, setTraits] = useState<string[]>(["Warm", "Patient", "Curious"]);
  const [customTrait, setCustomTrait] = useState("");
  const [backstory, setBackstory] = useState("");
  const [interestsText, setInterestsText] = useState("");
  const [gender, setGender] = useState<"female" | "male" | "neutral">("female");
  const [voice, setVoice] = useState("");
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initial) {
      setName(initial.name || "");
      setRole(initial.role || "");
      setTraits(
        initial.personalityTraits?.length
          ? initial.personalityTraits
          : ["Warm", "Patient", "Curious"]
      );
      setBackstory(initial.backstory || "");
      setInterestsText((initial.interests || []).join(", "));
      setGender(initial.gender || "female");
      setVoice(initial.voice || "");
    } else {
      setName("");
      setRole("");
      setTraits(["Warm", "Patient", "Curious"]);
      setBackstory("");
      setInterestsText("");
      setGender("female");
      setVoice("");
    }
  }, [isOpen, initial]);

  const filteredVoices = useMemo(() => {
    const all = voicesRes?.voices || [];
    if (gender === "neutral") return all;
    return all.filter((v) => v.gender === gender);
  }, [voicesRes?.voices, gender]);

  useEffect(() => {
    if (filteredVoices.length > 0 && !filteredVoices.some((v) => v.id === voice)) {
      setVoice(filteredVoices[0]!.id);
    }
  }, [filteredVoices, voice]);

  const handleGenderChange = (nextGender: "female" | "male" | "neutral") => {
    setGender(nextGender);
    const all = voicesRes?.voices || [];
    const matching = nextGender === "neutral" ? all : all.filter((v) => v.gender === nextGender);
    setVoice(matching[0]?.id || "");
  };

  if (!isOpen) return null;

  const toggleTrait = (t: string) => {
    setTraits((prev) => {
      if (prev.includes(t)) return prev.filter((x) => x !== t);
      if (prev.length >= 5) {
        toast.error("Maximum 5 personality traits");
        return prev;
      }
      return [...prev, t];
    });
  };

  const addCustomTrait = () => {
    const trimmed = customTrait.trim();
    if (!trimmed) return;
    if (traits.length >= 5) {
      toast.error("Maximum 5 personality traits");
      return;
    }
    if (!traits.includes(trimmed)) {
      setTraits((prev) => [...prev, trimmed]);
    }
    setCustomTrait("");
  };

  const handlePreview = async () => {
    if (!voice || previewing) return;
    setPreviewing(true);
    try {
      await playVoicePreview(voice);
    } catch {
      toast.error("Could not preview voice");
    } finally {
      setPreviewing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (traits.length < 3 || traits.length > 5) {
      toast.error("Pick 3 to 5 personality traits");
      return;
    }
    const interests = interestsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (interests.length === 0) {
      toast.error("Add at least 1 interest");
      return;
    }

    setSaving(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const isEdit = Boolean(initial?._id);
      const res = await fetch(
        isEdit
          ? `${apiBase}/api/characters/${encodeURIComponent(initial!._id)}`
          : `${apiBase}/api/characters`,
        {
          method: isEdit ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            role: role.trim(),
            personalityTraits: traits,
            backstory: backstory.trim(),
            interests,
            gender,
            voice,
          }),
        }
      );
      const json = await res.json().catch(() => null);
      if (res.status === 403 && json?.isLimitReached) {
        onClose();
        toast.error(json.message || "Character limit reached");
        setSubscriptionModalOpen(true);
        return;
      }
      if (!res.ok || !json?.status) {
        toast.error(json?.message || "Could not save character");
        return;
      }
      toast.success(isEdit ? "Character updated!" : "Character created!");
      onSaved();
      onClose();
    } catch {
      toast.error("Could not save character");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end min-[950px]:items-center justify-center bg-ink/55 p-0 min-[950px]:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={initial ? "Edit character" : "Create custom character"}
        onClick={(e) => e.stopPropagation()}
        className="w-full min-[950px]:max-w-lg bg-white rounded-t-3xl min-[950px]:rounded-3xl p-5 min-[950px]:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[88dvh] overflow-y-auto flex flex-col gap-4 shadow-2xl font-nunito-sans"
      >
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="text-lg font-extrabold text-ink">
            {initial ? "Edit Character" : "Create Custom Character"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-full bg-surface-soft text-ink flex items-center justify-center border-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-bold text-ink">
              Name
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mentor Maya"
                className="h-10 px-3 rounded-xl border border-line bg-surface-soft text-sm font-medium outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold text-ink">
              Role
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Startup Founder"
                className="h-10 px-3 rounded-xl border border-line bg-surface-soft text-sm font-medium outline-none focus:border-primary"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-ink">
              Personality ({traits.length}/5 · pick 3–5)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TRAIT_PRESETS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTrait(t)}
                  className={`min-h-9 px-3 rounded-full text-xs font-semibold border cursor-pointer ${
                    traits.includes(t)
                      ? "bg-primary text-white border-primary"
                      : "bg-surface-soft text-ink border-line"
                  }`}
                >
                  {t}
                </button>
              ))}
              {traits
                .filter((t) => !TRAIT_PRESETS.includes(t))
                .map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTrait(t)}
                    className="min-h-9 px-3 rounded-full text-xs font-semibold border bg-primary text-white border-primary cursor-pointer"
                  >
                    {t} ×
                  </button>
                ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customTrait}
                onChange={(e) => setCustomTrait(e.target.value)}
                placeholder="Add custom trait..."
                className="flex-1 h-9 px-3 rounded-xl border border-line bg-surface-soft text-xs outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={addCustomTrait}
                className="h-9 px-3 rounded-xl bg-surface-soft border border-line text-ink text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden />
                Add
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1 text-xs font-bold text-ink">
            <div className="flex items-center justify-between">
              <span>Backstory</span>
              <span className="text-[11px] text-muted">{backstory.length}/400</span>
            </div>
            <textarea
              required
              minLength={10}
              maxLength={400}
              rows={3}
              value={backstory}
              onChange={(e) => setBackstory(e.target.value)}
              placeholder="2–3 sentences about who they are and how they speak..."
              className="p-3 rounded-xl border border-line bg-surface-soft text-sm font-medium outline-none focus:border-primary resize-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-ink">
            Interests (comma-separated)
            <input
              type="text"
              required
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="e.g. tech, travel, books, coffee"
              className="h-10 px-3 rounded-xl border border-line bg-surface-soft text-sm font-medium outline-none focus:border-primary"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-bold text-ink">
              Gender
              <select
                value={gender}
                onChange={(e) =>
                  handleGenderChange(e.target.value as "female" | "male" | "neutral")
                }
                className="h-10 px-3 rounded-xl border border-line bg-surface-soft text-sm font-medium outline-none"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="neutral">Neutral</option>
              </select>
            </label>

            <div className="flex flex-col gap-1 text-xs font-bold text-ink">
              <span>Voice</span>
              <div className="flex gap-2">
                <select
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl border border-line bg-surface-soft text-sm font-medium outline-none min-w-0"
                >
                  {filteredVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {gender === "neutral"
                        ? `${v.label} (${v.accent} · ${v.gender})`
                        : `${v.label} (${v.accent})`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void handlePreview()}
                  disabled={previewing}
                  aria-label="Preview voice"
                  className="w-10 h-10 rounded-xl bg-surface-soft border border-line text-primary flex items-center justify-center cursor-pointer shrink-0"
                >
                  {previewing ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                  ) : (
                    <Play className="w-4 h-4" aria-hidden />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-11 w-full rounded-2xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-60 mt-1"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
            <span>{initial ? "Save changes" : "Create character"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
