"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import { MainContentSection } from "@/features/chat/components/MainContentSection";
import { ModeSidebarLayout } from "@/features/chat/components/ModeSidebarLayout";
import useAuthentication from "@/hooks/useAuth";
import { useStore } from "@/store/appStore";
import { Briefcase, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

const ROLES = ["Software Developer", "Sales", "Customer Support", "Teacher", "Nurse"] as const;

const SENIORITIES = ["Fresher", "Experienced"] as const;

const QUESTION_OPTIONS = [
  { value: 6, label: "6 Questions", hint: "Quick" },
  { value: 10, label: "10 Questions", hint: "Natural" },
  { value: 12, label: "12 Questions", hint: "Full" },
] as const;

function InterviewContent() {
  useAuthentication();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId");
  const { setSubscriptionModalOpen, setGuestUpgradeModalOpen } = useStore();

  const [role, setRole] = useState<string>("Software Developer");
  const [isCustomRole, setIsCustomRole] = useState(false);
  const [customRole, setCustomRole] = useState("");
  const [seniority, setSeniority] = useState<(typeof SENIORITIES)[number]>("Fresher");
  const [totalQuestions, setTotalQuestions] = useState<number>(10);
  const [starting, setStarting] = useState(false);

  const selectedRole = isCustomRole ? customRole.trim() : role;
  const canStart = selectedRole.length >= 2 && selectedRole.length <= 60;

  const handleStart = async () => {
    if (starting) return;
    if (!canStart) {
      toast.error("Please enter a role (at least 2 characters)");
      return;
    }
    setStarting(true);
    const newSessionId = `int-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/interview/start`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: selectedRole,
          seniority,
          totalQuestions,
          chatSessionId: newSessionId,
        }),
      });
      const json = await res.json().catch(() => null);

      if (res.status === 403 && json?.isLimitReached) {
        toast.error(json.message || "Daily interview limit reached");
        if (json.plan === "guest") setGuestUpgradeModalOpen(true);
        else setSubscriptionModalOpen(true);
        return;
      }
      if (!res.ok || !json?.status) {
        toast.error(json?.message || "Could not start interview");
        return;
      }
      router.replace(`/learning-modes/interview?sessionId=${encodeURIComponent(newSessionId)}`);
    } catch {
      toast.error("Could not start interview");
    } finally {
      setStarting(false);
    }
  };

  if (sessionId) {
    return (
      <>
        <MainContentSection
          title="Mock Job Interview"
          tutorName="Interview Coach"
          img="/Images/mock-interview.webp"
          isShowBottomHeader={true}
          apiEndpoint="/api/chatHistory"
          query="mode=interview"
          apiPath="/api/interview/chat"
        />
        <ModeSidebarLayout />
      </>
    );
  }

  return (
    <div className="flex-1 min-h-dvh bg-surface-soft flex items-center justify-center p-4 sm:p-8 font-nunito-sans">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-line p-6 sm:p-8 flex flex-col gap-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-surface-soft text-primary flex items-center justify-center shrink-0">
            <Briefcase className="w-6 h-6" aria-hidden />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-ink">Mock Job Interview</h1>
            <p className="text-xs sm:text-sm text-muted">
              A natural, tailored interview followed by a detailed scorecard
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Select Role</span>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setIsCustomRole(false);
                  setRole(item);
                }}
                className={`min-h-10 px-4 rounded-full text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                  !isCustomRole && role === item
                    ? "bg-primary text-white border-primary"
                    : "bg-surface-soft text-ink border-line hover:border-primary/40"
                }`}
              >
                {item}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsCustomRole(true)}
              className={`min-h-10 px-4 rounded-full text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                isCustomRole
                  ? "bg-primary text-white border-primary"
                  : "bg-surface-soft text-ink border-line hover:border-primary/40"
              }`}
            >
              + Other Role
            </button>
          </div>
          {isCustomRole && (
            <input
              type="text"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              maxLength={60}
              autoFocus
              placeholder="e.g., Product Manager, Data Analyst, Designer..."
              className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-surface-soft px-4 text-sm text-ink placeholder:text-muted outline-none focus:border-primary"
            />
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Seniority</span>
          <div className="flex gap-2">
            {SENIORITIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSeniority(item)}
                className={`flex-1 min-h-10 px-4 rounded-full text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                  seniority === item
                    ? "bg-primary text-white border-primary"
                    : "bg-surface-soft text-ink border-line hover:border-primary/40"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">
            Interview Length
          </span>
          <div className="grid grid-cols-3 gap-2">
            {QUESTION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTotalQuestions(opt.value)}
                className={`min-h-12 px-3 py-2 rounded-2xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors flex flex-col items-center justify-center leading-tight ${
                  totalQuestions === opt.value
                    ? "bg-primary text-white border-primary"
                    : "bg-surface-soft text-ink border-line hover:border-primary/40"
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`text-[10px] font-medium mt-0.5 ${
                    totalQuestions === opt.value ? "text-white/80" : "text-muted"
                  }`}
                >
                  {opt.hint}
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleStart()}
          disabled={starting || !canStart}
          className="min-h-12 w-full rounded-2xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-60"
        >
          {starting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
          <span>
            {starting ? "Starting Interview..." : `Start ${totalQuestions}-Question Interview`}
          </span>
        </button>
      </div>
    </div>
  );
}

export default function InterviewPage() {
  return (
    <section className="bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px] min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col">
        <div className="max-[950px]:hidden">
          <Sidebar />
        </div>
        <Suspense
          fallback={
            <div className="flex-1 min-h-dvh flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          }
        >
          <InterviewContent />
        </Suspense>
      </section>
    </section>
  );
}
