// Chat with one of the business coaches.
"use client";
import { use } from "react";
import { notFound } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import { ModeSidebarLayout } from "@/features/chat/components/ModeSidebarLayout";
import { MainContentSection } from "@/features/chat/components/MainContentSection";
import { PaidGuard } from "@/features/chat/components/PaidGuard";
import { BUSINESS_COACHES } from "@/features/chat/data/business-coaches";

type Props = {
  params: Promise<{ coach: string }>;
};

function BusinessCoachChat({ params }: Props) {
  const { coach: slug } = use(params);
  const coach = BUSINESS_COACHES.find((item) => item.slug === slug);
  if (!coach?.mode) notFound();

  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col">
        <div className="max-[950px]:hidden">
          <Sidebar />
        </div>

        <PaidGuard featureName={coach.name} featureDesc={coach.description}>
          <MainContentSection
            title={coach.name}
            tutorName={coach.tutorName}
            img={coach.imageUrl}
            isShowBottomHeader={true}
            apiEndpoint="/api/chatHistory"
            query={`mode=${coach.mode}`}
            apiPath={`/api/learningModeService?mode=${coach.mode}`}
          />
          <ModeSidebarLayout />
        </PaidGuard>
      </section>
    </section>
  );
}

export default BusinessCoachChat;
