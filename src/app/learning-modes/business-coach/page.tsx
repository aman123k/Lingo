"use client";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/features/chat/components/ChatHeader";
import CommonSidebar from "@/features/chat/components/ModeSidebar";
import CardGrid from "@/features/chat/components/CardGrid";
import { BUSINESS_COACHES } from "@/features/chat/data/business-coaches";

function BusinessCoaches() {
  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col max-[950px]:pt-[var(--app-top)] max-[950px]:pb-[calc(var(--app-bottom)+1.5rem)]">
        <Sidebar />
        <div className=" bg-danger px-4 py-2.5 text-white font-nunito-sans max-[950px]:block hidden">
          Practise the English you need at work
        </div>
        <section
          className={`w-[55%] px-6 max-[950px]:px-4 max-[950px]:w-full min-[950px]:relative`}
        >
          <Header title="Business Coach" tutorName="" isShowBottomHeader={false} img="" />
          <CardGrid CardGridArray={BUSINESS_COACHES} path="learning-modes/business-coach" />
        </section>
        <CommonSidebar
          header="About Business Coach"
          description="Choose a coach for the situation you want to practise: everyday workplace English, a job interview, a salary negotiation or a client presentation."
        />
      </section>
    </section>
  );
}

export default BusinessCoaches;
