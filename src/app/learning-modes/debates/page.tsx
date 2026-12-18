"use client";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/features/chat/components/ChatHeader";
import CommonSidebar from "@/features/chat/components/ModeSidebar";
import useGetAPIRequest from "@/hooks/useApiGet";
import { cardGridInterface } from "@/types/card";
import { GET_USER_COMMON } from "@/lib/queryKeys";
import Loader from "@/components/ui/Loader";
import CardGrid from "@/features/chat/components/CardGrid";
import useAuthentication from "@/hooks/useAuth";

function Debates() {
  useAuthentication();
  const { data: CardGridArray, isLoading } = useGetAPIRequest<cardGridInterface[]>(
    "/api/allDebates",
    GET_USER_COMMON("/api/allDebates"),
    1000 * 60 * 5
  );

  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col max-[950px]:pt-[var(--app-top)] max-[950px]:pb-[calc(var(--app-bottom)+1.5rem)]">
        <Sidebar />
        <div className=" bg-danger px-4 py-2.5 text-white font-nunito-sans max-[950px]:block hidden">
          Debate intriguing topics, sharpen language skills, and defend arguments confidently
        </div>
        <section
          className={`w-[55%] px-6 max-[950px]:px-4 max-[950px]:w-full min-[950px]:relative`}
        >
          <Header title="Debates" tutorName="" isShowBottomHeader={false} img="" />
          {isLoading ? (
            <Loader />
          ) : (
            <CardGrid CardGridArray={CardGridArray?.data || []} path="learning-modes/debates" />
          )}
        </section>
        <CommonSidebar
          header="About Debate Mode"
          description="With Debate mode, you can argue for or against interesting and intriguing topics. Improve your language skills as you defend your arguments against the all-knowing AI."
        />
      </section>
    </section>
  );
}

export default Debates;
