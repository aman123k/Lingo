"use client";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/features/chat/components/ChatHeader";
import CommonSidebar from "@/features/chat/components/ModeSidebar";
import CardGrid from "@/features/chat/components/CardGrid";
import Loader from "@/components/ui/Loader";
import useGetAPIRequest from "@/hooks/useApiGet";
import { cardGridInterface } from "@/types/card";
import { GET_USER_COMMON } from "@/lib/queryKeys";
import useAuthentication from "@/hooks/useAuth";

function Roleplay() {
  useAuthentication();
  const { data: CardGridArray, isLoading } = useGetAPIRequest<cardGridInterface[]>(
    "/api/allRoleplays",
    GET_USER_COMMON("/api/allRoleplays"),
    1000 * 60 * 5
  );
  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col max-[950px]:pt-[var(--app-top)] max-[950px]:pb-[calc(var(--app-bottom)+1.5rem)]">
        <Sidebar />
        <div className=" bg-danger px-4 py-2.5 text-white font-nunito-sans max-[950px]:block hidden">
          Roleplay mode makes language practice fun and immersive
        </div>
        <section
          className={`w-[55%] px-6 max-[950px]:px-4 max-[950px]:w-full min-[950px]:relative`}
        >
          <Header title="Roleplays" tutorName="" isShowBottomHeader={false} img="" />
          {isLoading ? (
            <Loader />
          ) : (
            <CardGrid CardGridArray={CardGridArray?.data || []} path="learning-modes/roleplays" />
          )}
        </section>
        <CommonSidebar
          header="About Roleplay Mode"
          description="With Roleplay mode, practising language will be fun and exciting. You can choose from various settings, ranging from everyday conversations to creative and fantastic dialogues."
        />
      </section>
    </section>
  );
}

export default Roleplay;
