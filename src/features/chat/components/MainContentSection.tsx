// Main chat layout for each learning mode (character, chat, etc.).
// Renders the header, chat history and message input area, and adapts
// its width based on whether the utility sidebar is open.
"use client";
import { useEffect } from "react";
import { useStore } from "@/store/appStore";
import Header from "@/features/chat/components/ChatHeader";
import ChatScreen from "@/features/chat/components/ChatScreen";
import Footer from "@/features/chat/components/ChatInput";
import useAuthentication from "@/hooks/useAuth";

interface MainContentSectionProps {
  title: string;
  tutorName?: string;
  img: string | undefined;
  isShowBottomHeader?: boolean;
  apiEndpoint: string;
  query?: string;
  // API route that will receive new chat messages (used by the footer).
  apiPath: string;
}

export function MainContentSection({
  title,
  tutorName,
  img,
  isShowBottomHeader,
  apiEndpoint,
  query,
  apiPath,
}: MainContentSectionProps) {
  useAuthentication();
  const { utilitySidebar, setUtilitySidebar } = useStore();

  // Close the utility sidebar when the component unmounts (user exits the page).
  useEffect(() => {
    return () => {
      setUtilitySidebar({ isOpen: false });
    };
  }, [setUtilitySidebar]);

  return (
    <section
      className={`${
        !utilitySidebar?.isOpen ? "w-full" : "w-[55%] max-[950px]:w-full"
      } h-[100dvh] min-h-0 flex flex-col px-6 max-[950px]:px-4 relative ease-in-out duration-500 overflow-hidden`}
    >
      <Header
        title={title}
        tutorName={tutorName}
        img={img}
        isShowBottomHeader={isShowBottomHeader}
        apiEndpoint={apiEndpoint}
        query={query}
      />
      <ChatScreen apiEndpoint={apiEndpoint} query={query} />
      <Footer path={apiPath} />
    </section>
  );
}
