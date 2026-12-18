"use client";

import React, { useState } from "react";
import { Bookmark, Check, Loader2, Volume2 } from "lucide-react";
import toast from "react-hot-toast";
import useGetAPIRequest from "@/app/hooks/useGetAPIRequest";
import { playWordOfDayAudio } from "@/app/learning-modes/voice/speak";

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
    return (
      <div className="bg-white rounded-2xl p-6 border border-line animate-pulse h-36" />
    );
  }
  if (!wod) return null;

  const handlePlay = async () => {
    setIsPlaying(true);
    try {
      await playWordOfDayAudio(wod.date);
    } catch {
      toast.error("Could not play pronunciation");
    } finally {
      setIsPlaying(false);
    }
  };

  const handleSave = () => {
    try {
      const raw = localStorage.getItem("lingo_saved_words") || "[]";
      const list = JSON.parse(raw) as Array<{ word: string; date: string }>;
      if (!list.some((w) => w.word === wod.word)) {
        list.push({ word: wod.word, date: wod.date });
        localStorage.setItem("lingo_saved_words", JSON.stringify(list));
      }
      setSaved(true);
      toast.success(`Saved "${wod.word}" to your words`);
    } catch {
      toast.error("Could not save word");
    }
  };

  return (
    <section
      aria-label="Word of the day"
      className="bg-white rounded-2xl p-6 border border-line shadow-sm flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-soft text-primary">
            Word of the day · {wod.level}
          </span>
          <h3 className="text-xl font-bold text-ink font-nunito-sans">
            {wod.word}
          </h3>
          <span className="text-xs italic text-muted">{wod.partOfSpeech}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handlePlay()}
            aria-label={`Listen to ${wod.word}`}
            className="w-9 h-9 rounded-full bg-surface-soft text-primary flex items-center justify-center outline-none border-0 cursor-pointer"
          >
            {isPlaying ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={handleSave}
            aria-label={`Save ${wod.word} to my words`}
            className="px-3 py-1.5 rounded-xl bg-surface-soft text-ink text-xs font-semibold flex items-center gap-1.5 outline-none border-0 cursor-pointer"
          >
            {saved ? (
              <Check className="w-3.5 h-3.5 text-primary" aria-hidden />
            ) : (
              <Bookmark className="w-3.5 h-3.5 text-primary" aria-hidden />
            )}
            <span>{saved ? "Saved" : "Save to my words"}</span>
          </button>
        </div>
      </div>

      <p className="text-sm text-ink font-medium">{wod.meaning}</p>
      <p className="text-sm text-muted italic">&ldquo;{wod.example}&rdquo;</p>

      {(wod.translation || wod.synonyms?.length > 0) && (
        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted">
          {wod.translation && (
            <span className="font-semibold text-primary">
              Translation: {wod.translation}
            </span>
          )}
          {wod.synonyms?.length > 0 && (
            <span>Synonyms: {wod.synonyms.join(", ")}</span>
          )}
        </div>
      )}
    </section>
  );
}
