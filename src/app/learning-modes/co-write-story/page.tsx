"use client";
import Sidebar from "@/components/layout/Sidebar";
import { ModeSidebarLayout } from "@/features/chat/components/ModeSidebarLayout";
import { MainContentSection } from "@/features/chat/components/MainContentSection";
import { PaidGuard } from "@/features/chat/components/PaidGuard";

function CoWriteStory() {
  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col">
        <div className="max-[950px]:hidden">
          <Sidebar />
        </div>

        <PaidGuard
          featureName="Story Co-creation"
          featureDesc="Build creative stories collaboratively with AI, sentence by sentence, to sharpen writing and imagination."
        >
          <MainContentSection
            title="Story Co-creation"
            tutorName="Story Partner"
            img="/Images/story-builder.webp"
            isShowBottomHeader={true}
            apiEndpoint="/api/chatHistory"
            query="mode=story"
            apiPath="/api/learningModeService?mode=story"
          />
          <ModeSidebarLayout />
        </PaidGuard>
      </section>
    </section>
  );
}

export default CoWriteStory;
