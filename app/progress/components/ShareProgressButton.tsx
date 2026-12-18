"use client";

import React, { useState } from "react";
import { Share2 } from "lucide-react";
import toast from "react-hot-toast";

interface ShareProgressButtonProps {
  streak: number;
  xpTotal: number;
  minutesToday: number;
  level: string;
  modeName?: string;
}

export default function ShareProgressButton({
  streak,
  xpTotal,
  minutesToday,
  level,
  modeName = "Natural Chat",
}: ShareProgressButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleShare = async () => {
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      // Brand gradient background
      const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
      grad.addColorStop(0, "#1C398E");
      grad.addColorStop(1, "#3730A3");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1350);

      // Header
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 64px sans-serif";
      ctx.fillText("Lingo", 90, 150);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "32px sans-serif";
      ctx.fillText("Daily English Progress", 90, 210);

      // Stat cards (never includes email)
      const stats = [
        { label: "Current Streak", value: `${streak} days` },
        { label: "Total XP", value: `${xpTotal} XP` },
        { label: "Practiced Today", value: `${minutesToday} min` },
        { label: "Level · Mode", value: `${level} · ${modeName}` },
      ];

      stats.forEach((item, idx) => {
        const y = 320 + idx * 210;
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.beginPath();
        ctx.roundRect(90, y, 900, 170, 32);
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = "28px sans-serif";
        ctx.fillText(item.label, 140, y + 62);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 52px sans-serif";
        ctx.fillText(item.value, 140, y + 128);
      });

      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.font = "28px sans-serif";
      ctx.fillText(new Date().toLocaleDateString(), 90, 1250);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) throw new Error("Could not create PNG");

      const file = new File([blob], "lingo-progress.png", { type: "image/png" });
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: "My Lingo Progress",
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "lingo-progress.png";
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Progress card downloaded!");
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name !== "AbortError") {
        toast.error("Could not share progress card");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      disabled={isGenerating}
      aria-label="Share my progress"
      className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold flex items-center gap-2 outline-none border-0 cursor-pointer disabled:opacity-60"
    >
      <Share2 className="w-4 h-4" aria-hidden />
      <span>{isGenerating ? "Preparing…" : "Share my progress"}</span>
    </button>
  );
}
