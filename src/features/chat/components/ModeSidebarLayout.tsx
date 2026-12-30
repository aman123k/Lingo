"use client";
import { useStore } from "@/store/appStore";
import useAuthentication from "@/hooks/useAuth";
import { X, Play, Check, Mic, Bookmark, Sparkles, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import useLockBodyScroll from "@/hooks/useLockBodyScroll";
import { playRephraseAudio } from "@/features/chat/speech/speak";
import toast from "react-hot-toast";

export function ModeSidebarLayout() {
  // Access utility sidebar state and setter from the global store.
  const { utilitySidebar, setUtilitySidebar } = useStore();
  useLockBodyScroll(Boolean(utilitySidebar?.isOpen));
  const [wordsSaved, setWordsSaved] = useState(false);

  useEffect(() => {
    setWordsSaved(false);
  }, [utilitySidebar?.sessionSummary]);

  const handleSaveSummaryWords = async () => {
    const newWords = utilitySidebar?.sessionSummary?.newWords || [];
    if (newWords.length === 0) return;
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/words`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          words: newWords.map((item) => ({
            word: item.word,
            meaning: item.meaning,
            source: "summary",
          })),
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      setWordsSaved(true);
      toast.success(`Saved ${newWords.length} word(s) to My Words`);
    } catch {
      toast.error("Could not save words");
    }
  };

  // Access user data from authentication hook.
  const { userData } = useAuthentication();
  return (
    <section className={`${utilitySidebar?.isOpen ? "w-[30%] " : "hidden"} bg-white px-5`}>
      {/* Overlay to close the sidebar when clicked outside on smaller screens. */}
      <div
        className="hidden max-[950px]:block fixed inset-0 z-40 bg-ink/55"
        aria-hidden
        onClick={() => setUtilitySidebar({ isOpen: false })}
      ></div>
      {/* Sidebar container with conditional styling for responsiveness. */}
      <div
        className={`max-[950px]:z-50 max-[950px]:fixed max-[950px]:inset-x-0 max-[950px]:bottom-0 bg-white
          max-[950px]:bg-line max-[950px]:h-auto max-[950px]:max-h-[75dvh] max-[950px]:overscroll-contain max-[950px]:pb-[env(safe-area-inset-bottom)] overflow-y-auto no-scrollbar h-[100dvh] max-[950px]:rounded-t-2xl`}
      >
        <div
          className=" max-[950px]:rounded-2xl max-[950px]:mx-[20px]
        max-[950px]:px-6 max-[950px]:pb-6 max-[950px]:my-[34px] bg-white"
        >
          {/* Header section of the sidebar, displaying title and a close button. */}
          <header
            className="py-6 w-full border-b border-gray-200 font-nunito-sans  font-semibold text-xl flex items-center gap-2.5
           justify-between"
          >
            <h1>{utilitySidebar?.title}</h1>

            <X
              className=" cursor-pointer text-2xl"
              onClick={() => setUtilitySidebar({ isOpen: false })}
            />
          </header>

          {/* Conditional rendering for "Information" content. */}
          {utilitySidebar?.title === "Information" && (
            <section className=" flex flex-col gap-4 border border-line rounded-2xl p-5 mt-8">
              <h1 className=" text-ink font-nunito-sans text-xl tracking-wide font-semibold">
                Get feedback on messages
              </h1>
              <div className=" flex items-center gap-6">
                <span className=" bg-[#0D8345] p-2 rounded-full">
                  <Check color="#FFFFFF" size={20} />
                </span>
                <span className=" bg-primary p-2 rounded-full">
                  <Mic color="#ffffff" size={20} />
                </span>
              </div>
              <p className=" text-ink text-base font-semibold font-nunito-sans">
                AI will assess your messages and give you personalized feedback
              </p>
            </section>
          )}

          {/* Conditional rendering for "Translation" content. */}
          {utilitySidebar?.title === "Translation" && (
            <section className=" flex flex-col gap-5 py-5 max-[650px]:gap-3">
              <div className=" flex flex-col gap-2">
                <span className=" text-muted text-xs font-semibold font-nunito-sans  ">
                  English
                </span>
                <p className=" font-nunito-sans text-ink font-semibold text-base">
                  {utilitySidebar?.yourWords}
                </p>
              </div>
              <hr className=" border-gray-200" />
              <div className=" flex flex-col gap-2">
                <span className=" text-muted text-xs font-semibold font-nunito-sans  ">
                  {userData?.translationLanguage}
                </span>
                <p className=" font-nunito-sans text-ink font-medium tracking-[0px] text-base">
                  {utilitySidebar?.translatedWords}
                </p>
              </div>
            </section>
          )}

          {/* Conditional rendering for "Get feedback on messages" content. */}

          {utilitySidebar?.title === "Feedback" && (
            <section>
              <div className="py-6 w-full border-b border-gray-200 font-nunito-sans  font-semibold text-xl">
                <div className=" w-6 h-6 rounded-full bg-warning"></div>
              </div>
              <section className=" flex flex-col gap-5 py-5 max-[650px]:gap-3">
                <div className=" flex flex-col gap-2">
                  <span className=" text-muted text-xs font-semibold font-nunito-sans  ">
                    Your message
                  </span>
                  <p className=" font-nunito-sans text-ink font-semibold text-base">
                    {utilitySidebar?.yourWords}
                  </p>
                </div>
                <hr className=" border-gray-200" />
                <div className=" flex flex-col gap-2">
                  <span className=" text-muted text-xs font-semibold font-nunito-sans  ">
                    Corrected message
                  </span>
                  <p className=" font-nunito-sans text-ink font-medium tracking-[0px] text-base">
                    {utilitySidebar?.translatedWords}
                  </p>
                </div>
                <hr className=" border-gray-200" />
                <div className=" bg-warning px-4 py-4 rounded-2xl text-white flex-col flex gap-3">
                  <span className="  text-xs font-semibold font-nunito-sans  ">Explanation</span>
                  <p className=" text-base font-nunito-sans">{utilitySidebar?.description}</p>
                </div>
              </section>
            </section>
          )}
          {utilitySidebar?.title === "Say it better" && utilitySidebar.rephrase && (
            <section className="flex flex-col gap-4 py-5">
              {(["natural", "casual", "formal"] as const).map((variant) => (
                <div
                  key={variant}
                  className="p-4 rounded-2xl bg-surface-soft flex items-start justify-between gap-3"
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      {variant}
                    </span>
                    <p className="text-sm font-medium text-ink font-nunito-sans">
                      {utilitySidebar.rephrase![variant]}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Play ${variant} version`}
                    onClick={() =>
                      playRephraseAudio(
                        utilitySidebar.rephrase![variant],
                        userData?.voicePreferences?.tutorVoice
                      ).catch(() => toast.error("Could not play audio"))
                    }
                    className="w-8 h-8 rounded-full bg-white text-primary flex items-center justify-center shrink-0 outline-none border-0 cursor-pointer shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden />
                  </button>
                </div>
              ))}
              {utilitySidebar.rephrase.note && (
                <div className="p-4 rounded-2xl bg-primary text-white flex flex-col gap-1">
                  <span className="text-xs font-semibold">Tip</span>
                  <p className="text-sm font-nunito-sans">{utilitySidebar.rephrase.note}</p>
                </div>
              )}
            </section>
          )}

          {utilitySidebar?.title === "Session Summary" && (
            <section className="flex flex-col gap-4 py-5 font-nunito-sans">
              {utilitySidebar.sessionSummaryLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-muted">
                  <Loader2 className="w-7 h-7 animate-spin text-primary" aria-hidden />
                  <p className="text-sm font-semibold">Reviewing your conversation...</p>
                </div>
              ) : utilitySidebar.sessionSummary ? (
                <>
                  <div className="p-4 rounded-2xl bg-surface-soft flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        Session Score
                      </span>
                      <p className="text-2xl font-extrabold text-ink mt-0.5">
                        {utilitySidebar.sessionSummary.score} / 10
                      </p>
                    </div>
                    <span className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" aria-hidden />
                    </span>
                  </div>

                  {utilitySidebar.sessionSummary.strengths.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                        Strengths
                      </h2>
                      <ul className="flex flex-col gap-2 list-none p-0 m-0">
                        {utilitySidebar.sessionSummary.strengths.map((item, idx) => (
                          <li
                            key={idx}
                            className="p-3 rounded-xl bg-surface-soft text-sm text-ink flex items-start gap-2"
                          >
                            <Check className="w-4 h-4 text-[#0D8345] shrink-0 mt-0.5" aria-hidden />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {utilitySidebar.sessionSummary.mistakes.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                        Mistakes &amp; Corrections
                      </h2>
                      <div className="flex flex-col gap-2">
                        {utilitySidebar.sessionSummary.mistakes.map((m, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl border border-line flex flex-col gap-1"
                          >
                            <p className="text-xs text-muted line-through">{m.original}</p>
                            <p className="text-sm font-semibold text-ink">{m.corrected}</p>
                            <p className="text-xs text-muted">{m.why}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {utilitySidebar.sessionSummary.newWords.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                          New Words
                        </h2>
                        <button
                          type="button"
                          onClick={() => void handleSaveSummaryWords()}
                          className="min-h-10 px-3 rounded-full bg-surface-soft text-primary text-xs font-semibold flex items-center gap-1.5 border-0 cursor-pointer"
                        >
                          <Bookmark className="w-3.5 h-3.5" aria-hidden />
                          <span>{wordsSaved ? "Saved" : "Save words"}</span>
                        </button>
                      </div>
                      <div className="flex flex-col gap-2">
                        {utilitySidebar.sessionSummary.newWords.map((w, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-surface-soft">
                            <p className="text-sm font-bold text-ink">{w.word}</p>
                            <p className="text-xs text-muted mt-0.5">{w.meaning}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {utilitySidebar.sessionSummary.nextStep && (
                    <div className="p-4 rounded-2xl bg-primary text-white flex flex-col gap-1">
                      <span className="text-xs font-semibold">Suggested Next Step</span>
                      <p className="text-sm">{utilitySidebar.sessionSummary.nextStep}</p>
                    </div>
                  )}
                </>
              ) : null}
            </section>
          )}

          {utilitySidebar?.title === "Interview Scorecard" && utilitySidebar.interviewScorecard && (
            <section className="flex flex-col gap-4 py-5 font-nunito-sans">
              <div className="p-4 rounded-2xl bg-surface-soft flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    Overall Score
                  </span>
                  <p className="text-2xl font-extrabold text-ink mt-0.5">
                    {utilitySidebar.interviewScorecard.overallScore} / 10
                  </p>
                </div>
                <span className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" aria-hidden />
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                  Question Breakdown
                </h2>
                {utilitySidebar.interviewScorecard.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border border-line flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-ink">
                        Q{idx + 1}. {q.question}
                      </p>
                      <span className="px-2 py-0.5 rounded-full bg-surface-soft text-primary text-xs font-extrabold shrink-0">
                        {q.score}/10
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-surface-soft">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                        Better Sample Answer
                      </span>
                      <p className="text-xs text-ink mt-0.5">{q.better_answer}</p>
                    </div>
                  </div>
                ))}
              </div>

              {utilitySidebar.interviewScorecard.tips.length > 0 && (
                <div className="p-4 rounded-2xl bg-primary text-white flex flex-col gap-1.5">
                  <span className="text-xs font-semibold">Top Tips</span>
                  <ul className="flex flex-col gap-1 list-disc pl-4 m-0 text-xs">
                    {utilitySidebar.interviewScorecard.tips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {utilitySidebar?.title === "Debate Scorecard" && (
            <section className="flex flex-col gap-4 py-5 font-nunito-sans">
              {utilitySidebar.debateScorecardLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-muted">
                  <Loader2 className="w-7 h-7 animate-spin text-primary" aria-hidden />
                  <p className="text-sm font-semibold">Judging your debate...</p>
                </div>
              ) : utilitySidebar.debateScorecard ? (
                <>
                  <div className="p-4 rounded-2xl bg-surface-soft flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        Overall Score
                      </span>
                      <p className="text-2xl font-extrabold text-ink mt-0.5">
                        {utilitySidebar.debateScorecard.overall} / 10
                      </p>
                    </div>
                    <span className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" aria-hidden />
                    </span>
                  </div>

                  <div className="flex flex-col gap-3">
                    {(
                      [
                        { key: "argument", label: "Argument" },
                        { key: "evidence", label: "Evidence" },
                        { key: "rebuttal", label: "Rebuttal" },
                        { key: "vocabulary", label: "Vocabulary" },
                        { key: "fluency", label: "Fluency" },
                      ] as const
                    ).map(({ key, label }) => {
                      const item = utilitySidebar.debateScorecard![key];
                      return (
                        <div
                          key={key}
                          className="p-3.5 rounded-2xl border border-line flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-ink">
                            <span>{label}</span>
                            <span className="text-primary">{item.score} / 10</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-surface-soft overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.max(0, item.score * 10))}%` }}
                            />
                          </div>
                          {item.tip && <p className="text-xs text-muted mt-0.5">{item.tip}</p>}
                        </div>
                      );
                    })}
                  </div>

                  {utilitySidebar.debateScorecard.verdict && (
                    <div className="p-4 rounded-2xl bg-primary text-white flex flex-col gap-1">
                      <span className="text-xs font-semibold">Judge&apos;s Verdict</span>
                      <p className="text-sm">{utilitySidebar.debateScorecard.verdict}</p>
                    </div>
                  )}
                </>
              ) : null}
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
