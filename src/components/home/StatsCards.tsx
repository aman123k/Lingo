import React from "react";
import { Flame, Star, Zap } from "lucide-react";

interface StatsCardsProps {
  streak?: number;
  level?: string;
  xp?: number;
}

const formatLevel = (level?: string) =>
  level ? level.charAt(0).toUpperCase() + level.slice(1) : "Beginner";

/** Streak, level and XP. Three compact tiles in one row on phones, wider tiles on desktop. */
const StatsCards: React.FC<StatsCardsProps> = ({ streak = 0, level, xp = 0 }) => {
  const stats = [
    {
      label: "Day streak",
      value: `${streak} ${streak === 1 ? "day" : "days"}`,
      icon: Flame,
      tint: "bg-orange-50 text-orange-500",
    },
    {
      label: "Level",
      value: formatLevel(level),
      icon: Star,
      tint: "bg-indigo-50 text-brand",
    },
    {
      label: "Total XP",
      value: xp.toLocaleString(),
      icon: Zap,
      tint: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <ul className="grid grid-cols-3 gap-3 sm:gap-4 list-none p-0 m-0">
      {stats.map(({ label, value, icon: Icon, tint }) => (
        <li
          key={label}
          className="bg-white rounded-2xl border border-line p-3 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 min-w-0"
        >
          <span
            className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 ${tint}`}
          >
            <Icon className="w-[18px] h-[18px] sm:w-6 sm:h-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-base sm:text-xl font-extrabold text-ink tracking-tight truncate">
              {value}
            </p>
            <p className="text-[11px] sm:text-xs font-semibold text-muted truncate">{label}</p>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default StatsCards;
