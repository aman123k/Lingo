"use client";
import React from "react";
import Sidebar from "@/components/layout/Sidebar";
import useAuthentication from "@/hooks/useAuth";
import FeatureCard from "@/components/home/FeatureCard";
import DashboardHeader from "@/components/layout/DashboardHeader";
import StatsCards from "@/components/home/StatsCards";
import LeagueCard from "@/components/home/LeagueCard";
import HomeHero from "@/components/home/HomeHero";
import WordOfDayCard from "@/components/home/WordOfDayCard";
import { useStore } from "@/store/appStore";
import useGetAPIRequest from "@/hooks/useApiGet";
import { isKnownFreeUser } from "@/lib/plan";

const LEARNING_MODES = [
  {
    title: "Natural Chats",
    description: "Improve your flow by chatting with your AI teacher Jennifer.",
    link: "/learning-modes/chat",
    tags: ["#Writing", "#Reading"],
    image: "/Images/chat.webp",
    free: true,
  },
  {
    title: "Intellectual Debates",
    description: "Argue for or against interesting topics to build confidence.",
    link: "/learning-modes/debates",
    tags: ["#Speaking", "#Thinking"],
    image: "/Images/debate.webp",
  },
  {
    title: "Character Dialogues",
    description: "Hold conversations with famous historical figures.",
    link: "/learning-modes/characters",
    tags: ["#Speaking", "#Listening"],
    image: "/Images/character.webp",
  },
  {
    title: "Immersive Roleplays",
    description: "Practise real situations like job interviews or ordering food.",
    link: "/learning-modes/roleplays",
    tags: ["#Speaking", "#Real-world"],
    image: "/Images/roleplay.webp",
  },
  {
    title: "Business Coach",
    description: "Master professional English, emails and negotiations.",
    link: "/learning-modes/business-coach",
    tags: ["#Business", "#Career"],
    image: "/Images/business-coach.webp",
  },
  {
    title: "Mock Job Interview",
    description: "Practise 6 role-specific interview questions and get a scorecard.",
    link: "/learning-modes/interview",
    tags: ["#Interview", "#Career"],
    image: "/Images/business-coach.webp",
  },
  {
    title: "Vocab Arena",
    description: "A word-guessing game with Jennifer to grow your vocabulary.",
    link: "/learning-modes/vocab-arena",
    tags: ["#Vocabulary", "#Playful"],
    image: "/Images/vocab-arena.webp",
  },
  {
    title: "Story Co-creation",
    description: "Build creative stories together, one sentence at a time.",
    link: "/learning-modes/co-write-story",
    tags: ["#Writing", "#Creativity"],
    image: "/Images/story-builder.webp",
  },
  {
    title: "Travel Survival",
    description: "Survive emergencies on lost islands, in jungles and in cities.",
    link: "/learning-modes/travels",
    tags: ["#Travel", "#Survival"],
    image: "/Images/lost-city.webp",
  },
];

export default function Home() {
  const { userData } = useAuthentication();
  const { data: xpRes } = useGetAPIRequest<{
    xpTotal: number;
    streak: { current: number };
  }>("/api/progress/xp", ["xp-progress"], 1000 * 60);
  const setSubscriptionModalOpen = useStore((state) => state.setSubscriptionModalOpen);

  const isFree = isKnownFreeUser(userData);
  const streakCount = xpRes?.data?.streak?.current ?? userData?.streak?.current ?? 0;
  const xpCount = xpRes?.data?.xpTotal ?? userData?.xpTotal ?? 0;

  return (
    <section className="bg-surface min-h-dvh">
      <section className="flex flex-col min-[950px]:flex-row h-dvh max-w-[1600px] mx-auto overflow-hidden">
        <Sidebar />

        <main className="flex-1 overflow-y-auto no-scrollbar bg-surface pt-app-top pb-app-bottom">
          <DashboardHeader userName={userData?.name} />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-4 flex flex-col gap-6 sm:gap-8">
            <StatsCards streak={streakCount} level={userData?.languageLevel} xp={xpCount} />

            <LeagueCard />

            <div className="grid grid-cols-1 xl:grid-cols-[3fr_2fr] gap-6 sm:gap-8 items-start">
              <HomeHero />
              <WordOfDayCard />
            </div>

            <section aria-labelledby="modes-heading" className="flex flex-col gap-4">
              <header className="flex items-end justify-between gap-3">
                <div>
                  <h2
                    id="modes-heading"
                    className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight"
                  >
                    Learning modes
                  </h2>
                  <p className="text-sm text-muted">Pick today&apos;s challenge</p>
                </div>
                {isFree && (
                  <button
                    type="button"
                    onClick={() => setSubscriptionModalOpen(true)}
                    className="shrink-0 h-9 px-3 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold cursor-pointer outline-none"
                  >
                    Unlock all
                  </button>
                )}
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                {LEARNING_MODES.map((mode) => {
                  const locked = isFree && !mode.free;
                  return (
                    <FeatureCard
                      key={mode.link}
                      title={mode.title}
                      description={mode.description}
                      link={mode.link}
                      span1={mode.tags[0]!}
                      span2={mode.tags[1]!}
                      image={mode.image}
                      isLocked={locked}
                      onClick={locked ? () => setSubscriptionModalOpen(true) : undefined}
                    />
                  );
                })}
              </div>
            </section>
          </div>
        </main>
      </section>
    </section>
  );
}
