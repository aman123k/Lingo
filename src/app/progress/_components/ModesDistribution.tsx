import React from "react";
import {
  MessageSquare,
  Users,
  Scale,
  Drama,
  Briefcase,
  BookA,
  BookOpen,
  Plane,
  Handshake,
  Presentation,
  UserCheck,
  LucideIcon,
} from "lucide-react";

export type ModeKey =
  | "chat"
  | "character"
  | "debate"
  | "roleplay"
  | "business"
  | "vocab"
  | "story"
  | "travel"
  | "interview"
  | "negotiation"
  | "presentation";

interface ModesDistributionProps {
  modeBreakdown: Partial<Record<ModeKey, number>>;
}

const MODES: { key: ModeKey; label: string; Icon: LucideIcon; tone: string }[] = [
  { key: "chat", label: "Natural Chats", Icon: MessageSquare, tone: "blue" },
  { key: "character", label: "Character Talks", Icon: Users, tone: "purple" },
  { key: "debate", label: "Intellectual Debates", Icon: Scale, tone: "amber" },
  { key: "roleplay", label: "Immersive Roleplays", Icon: Drama, tone: "emerald" },
  { key: "business", label: "Business Coach", Icon: Briefcase, tone: "sky" },
  { key: "interview", label: "Mock Interviews", Icon: UserCheck, tone: "purple" },
  { key: "negotiation", label: "Salary Negotiation", Icon: Handshake, tone: "emerald" },
  { key: "presentation", label: "Client Presentation", Icon: Presentation, tone: "amber" },
  { key: "vocab", label: "Vocab Arena", Icon: BookA, tone: "rose" },
  { key: "story", label: "Story Builder", Icon: BookOpen, tone: "indigo" },
  { key: "travel", label: "Travel Survival", Icon: Plane, tone: "teal" },
];

// Full class names so Tailwind can see them at build time.
const TONES: Record<string, { card: string; icon: string; text: string }> = {
  blue: {
    card: "bg-blue-50/50 border-blue-100/50",
    icon: "bg-blue-100 text-brand",
    text: "text-brand",
  },
  purple: {
    card: "bg-purple-50/50 border-purple-100/50",
    icon: "bg-purple-100 text-purple-600",
    text: "text-purple-600",
  },
  amber: {
    card: "bg-amber-50/50 border-amber-100/50",
    icon: "bg-amber-100 text-amber-700",
    text: "text-amber-700",
  },
  emerald: {
    card: "bg-emerald-50/50 border-emerald-100/50",
    icon: "bg-emerald-100 text-emerald-700",
    text: "text-emerald-700",
  },
  sky: {
    card: "bg-sky-50/50 border-sky-100/50",
    icon: "bg-sky-100 text-sky-700",
    text: "text-sky-700",
  },
  rose: {
    card: "bg-rose-50/50 border-rose-100/50",
    icon: "bg-rose-100 text-rose-600",
    text: "text-rose-600",
  },
  indigo: {
    card: "bg-indigo-50/50 border-indigo-100/50",
    icon: "bg-indigo-100 text-indigo-600",
    text: "text-indigo-600",
  },
  teal: {
    card: "bg-teal-50/50 border-teal-100/50",
    icon: "bg-teal-100 text-teal-700",
    text: "text-teal-700",
  },
};

/** Messages per learning mode, with each mode's share of the total. */
export const ModesDistribution: React.FC<ModesDistributionProps> = ({ modeBreakdown }) => {
  const total = MODES.reduce((sum, m) => sum + (modeBreakdown[m.key] ?? 0), 0);

  return (
    <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
      <h3 className="text-lg font-bold text-ink font-nunito-sans tracking-tight mb-6">
        Learning Modes Distribution
      </h3>

      <ul className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {MODES.map(({ key, label, Icon, tone }) => {
          const count = modeBreakdown[key] ?? 0;
          const percent = total > 0 ? Math.round((count / total) * 100) : 0;
          const t = TONES[tone];
          return (
            <li key={key} className={`${t.card} rounded-2xl p-4 border flex flex-col gap-2`}>
              <div className="flex justify-between items-center">
                <span className={`w-8 h-8 rounded-lg ${t.icon} flex items-center justify-center`}>
                  <Icon size={16} aria-hidden />
                </span>
                <span className={`text-xs font-black ${t.text}`}>{percent}%</span>
              </div>
              <h4 className="text-sm font-bold text-slate-800">{label}</h4>
              <p className="text-xs text-slate-500">
                {count} {count === 1 ? "message" : "messages"} sent
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
