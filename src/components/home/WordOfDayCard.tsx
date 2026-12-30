"use client";

import React, { useState } from "react";
import { Bookmark, Check, Loader2, Volume2 } from "lucide-react";
import toast from "react-hot-toast";
import useGetAPIRequest from "@/hooks/useApiGet";
import { playWordOfDayAudio } from "@/features/chat/speech/speak";

interface WordOfDayData {
  date: string;
  word: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  level: string;
  synonyms: string[];
  translation?: string;
}

export default function WordOfDayCard() {
  const { data, isLoading } = useGetAPIRequest<WordOfDayData>(
    "/api/word-of-day",
    ["word-of-day"],
    1000 * 60 * 30
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [saved, setSaved] = useState(false);

  const wod = data?.data;
  if (isLoading) {
    return <div className="bg-white rounded-3xl border border-line animate-pulse h-44" />;
  }
  if (!wod) return null;

  const handlePlay = async () => {
    setIsPlaying(true);
    try {
      await playWordOfDayAudio(wod.word, wod.example);
    } catch {
      toast.error("Could not play pronunciation");
    } finally {
      setIsPlaying(false);
    }
  };

  const handleSave = async () => {
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/words`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: wod.word,
          meaning: wod.meaning,
          example: wod.example,
          translation: wod.translation,
          source: "wod",
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaved(true);
      toast.success(`Saved "${wod.word}" to your words`);
    } catch {
      toast.error("Could not save word");
    }
  };

  return (
    <section
      aria-label="Word of the day"
      className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-line flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-soft text-primary">
          Word of the day · {wod.level}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handlePlay()}
            aria-label={`Listen to ${wod.word}`}
            className="w-10 h-10 rounded-full bg-surface-soft text-primary flex items-center justify-center outline-none border-0 cursor-pointer"
          >
            {isPlaying ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            aria-label={saved ? `${wod.word} saved` : `Save ${wod.word} to my words`}
            className="h-10 px-3 rounded-full bg-surface-soft text-ink text-xs font-semibold flex items-center gap-1.5 outline-none border-0 cursor-pointer"
          >
            {saved ? (
              <Check className="w-4 h-4 text-primary" aria-hidden />
            ) : (
              <Bookmark className="w-4 h-4 text-primary" aria-hidden />
            )}
            <span>{saved ? "Saved" : "Save"}</span>
          </button>
        </div>
      </div>

      <div className="flex items-baseline gap-2 flex-wrap">
        <h3 className="text-2xl font-extrabold text-ink tracking-tight">{wod.word}</h3>
        <span className="text-sm italic text-muted">{wod.partOfSpeech}</span>
      </div>

      <p className="text-[15px] text-ink leading-relaxed">{wod.meaning}</p>
      <p className="text-sm text-muted italic leading-relaxed border-l-2 border-line pl-3">
        &ldquo;{wod.example}&rdquo;
      </p>

      {(wod.translation || wod.synonyms?.length > 0) && (
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-1 sm:gap-4 pt-1 text-xs text-muted">
          {wod.translation && (
            <span className="font-semibold text-primary">Translation: {wod.translation}</span>
          )}
          {wod.synonyms?.length > 0 && <span>Synonyms: {wod.synonyms.join(", ")}</span>}
        </div>
      )}
    </section>
  );
}
