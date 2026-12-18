"use client";

import React, { useState } from "react";
import { Award, ChevronDown, ChevronUp, Medal, Trophy } from "lucide-react";
import useGetAPIRequest from "@/hooks/useApiGet";
import useAuthentication from "@/hooks/useAuth";

interface LeagueEntry {
  rank: number;
  name: string;
  xp: number;
  isMe: boolean;
}

interface LeagueBadge {
  week: string;
  rank: 1 | 2 | 3;
  levelBucket: string;
  xp: number;
}

interface LeagueData {
  week: string;
  levelBucket: string;
  myRank: number | null;
  myXp: number;
  top3: LeagueEntry[];
  group: LeagueEntry[];
  badges: LeagueBadge[];
}

export default function LeagueCard() {
  const { userData } = useAuthentication();
  const isGuest = !userData || Boolean(userData.isGuest);

  const { data, isLoading } = useGetAPIRequest<LeagueData>(
    "/api/league",
    ["weekly-league"],
    1000 * 60 * 2
  );
  const [expanded, setExpanded] = useState(false);

  if (isGuest) return null;

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-line h-28 animate-pulse" />
    );
  }

  const league = data?.data;
  if (!league) return null;

  return (
    <section
      aria-label="Weekly league"
      className="bg-white rounded-2xl sm:rounded-3xl border border-line p-4 sm:p-6 flex flex-col gap-4"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-extrabold text-ink">Weekly League</h2>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-surface-soft text-primary">
                {league.levelBucket} · {league.week}
              </span>
            </div>
            <p className="text-xs text-muted">
              {league.myRank !== null ? (
                <>
                  Your rank: <span className="font-bold text-ink">#{league.myRank}</span> ·{" "}
                  {league.myXp} XP this week
                </>
              ) : (
                "Not ranked yet — earn XP to join this week's league!"
              )}
            </p>
          </div>
        </div>

        {league.group.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="min-h-10 px-3.5 rounded-full bg-surface-soft text-ink text-xs font-bold flex items-center gap-1.5 border-0 cursor-pointer shrink-0"
          >
            <span>{expanded ? "Hide group" : "View group"}</span>
            {expanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden />
            )}
          </button>
        )}
      </div>

      {/* Top 3 podium strip */}
      {league.top3.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {league.top3.map((entry) => {
            const medalColor =
              entry.rank === 1
                ? "text-amber-500"
                : entry.rank === 2
                  ? "text-slate-400"
                  : "text-amber-700";
            return (
              <div
                key={`${entry.rank}-${entry.name}`}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                  entry.isMe ? "bg-surface-soft border-primary/30" : "bg-surface border-line"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Medal className={`w-4 h-4 shrink-0 ${medalColor}`} aria-hidden />
                  <span className="text-xs font-bold text-ink truncate">
                    #{entry.rank} {entry.name}
                    {entry.isMe ? " (You)" : ""}
                  </span>
                </div>
                <span className="text-xs font-extrabold text-primary shrink-0">{entry.xp} XP</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Group of 20 */}
      {expanded && league.group.length > 0 && (
        <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto pr-1 border-t border-line pt-3">
          {league.group.map((entry) => (
            <div
              key={`${entry.rank}-${entry.name}`}
              className={`px-3 py-2 rounded-xl flex items-center justify-between text-xs ${
                entry.isMe ? "bg-surface-soft font-bold text-ink" : "text-ink"
              }`}
            >
              <span>
                <span className="inline-block w-7 font-bold text-muted">#{entry.rank}</span>
                {entry.name}
                {entry.isMe ? " (You)" : ""}
              </span>
              <span className="font-bold text-primary">{entry.xp} XP</span>
            </div>
          ))}
        </div>
      )}

      {/* Past top-3 badges */}
      {league.badges.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-line">
          <span className="text-[11px] font-bold text-muted flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-amber-500" aria-hidden />
            Badges:
          </span>
          {league.badges.slice(-4).map((b, idx) => (
            <span
              key={idx}
              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200"
            >
              #{b.rank} {b.week}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
