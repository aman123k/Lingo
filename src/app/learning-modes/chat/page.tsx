// One-to-one chat mode with the default tutor (Jennifer).
// Uses the shared main content layout and utility sidebar.
import Sidebar from "@/components/layout/Sidebar";
import { ModeSidebarLayout } from "@/features/chat/components/ModeSidebarLayout";
import { MainContentSection } from "@/features/chat/components/MainContentSection";

function Chats() {
  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col">
        <div className="max-[950px]:hidden">
          <Sidebar />
        </div>

        <MainContentSection
          title="Chat"
          tutorName="Jennifer"
          img="/Images/Jennifer.webp"
          isShowBottomHeader={true}
          apiEndpoint={`/api/chatHistory`}
          query="mode=chat"
          apiPath="/api/chatService"
        />
        <ModeSidebarLayout />
      </section>
    </section>
  );
}

export default Chats;
