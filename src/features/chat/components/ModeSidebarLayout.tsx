"use client";
import { useStore } from "@/store/appStore";
import useAuthentication from "@/hooks/useAuth";
import { X, Play, Check, Mic } from "lucide-react";
import useLockBodyScroll from "@/hooks/useLockBodyScroll";
import { playRephraseAudio } from "@/features/chat/speech/speak";
import toast from "react-hot-toast";

export function ModeSidebarLayout() {
  // Access utility sidebar state and setter from the global store.
  const { utilitySidebar, setUtilitySidebar } = useStore();
  useLockBodyScroll(Boolean(utilitySidebar?.isOpen));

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
                      playRephraseAudio(utilitySidebar.rephrase!.chatId, variant).catch(() =>
                        toast.error("Could not play audio")
                      )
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
        </div>
      </div>
    </section>
  );
}
