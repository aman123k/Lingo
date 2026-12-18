// Characters listing page: shows user-created custom characters above
// default characters so learners can pick or manage their own tutors.
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/features/chat/components/ChatHeader";
import CommonSidebar from "@/features/chat/components/ModeSidebar";
import CardGrid from "@/features/chat/components/CardGrid";
import { CustomCharacterModal } from "@/features/chat/components/CustomCharacterModal";
import { cardGridInterface } from "@/types/card";
import useGetAPIRequest from "@/hooks/useApiGet";
import { GET_USER_COMMON } from "@/lib/queryKeys";
import Loader from "@/components/ui/Loader";
import useAuthentication from "@/hooks/useAuth";
import { useStore } from "@/store/appStore";
import { isKnownFreeUser } from "@/lib/plan";
import { Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

function Characters() {
  const { userData } = useAuthentication();
  const { setSubscriptionModalOpen, setGuestUpgradeModalOpen } = useStore();
  const isGuest = Boolean(userData?.isGuest);
  const isFree = isKnownFreeUser(userData);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<cardGridInterface | null>(null);

  const {
    data: CardGridArray,
    isLoading,
    refetch,
  } = useGetAPIRequest<cardGridInterface[]>(
    "/api/allCharacter",
    GET_USER_COMMON("/api/allCharacter"),
    1000 * 60 * 5
  );

  const { myCharacters, defaultCharacters } = useMemo(() => {
    const all = CardGridArray?.data || [];
    return {
      myCharacters: all.filter((c) => Boolean(c.ownerId)),
      defaultCharacters: all.filter((c) => !c.ownerId),
    };
  }, [CardGridArray?.data]);

  const handleOpenCreate = () => {
    if (isGuest) {
      setGuestUpgradeModalOpen(true);
      return;
    }
    if (isFree) {
      setSubscriptionModalOpen(true);
      return;
    }
    setEditing(null);
    setModalOpen(true);
  };

  const handleDelete = async (char: cardGridInterface) => {
    if (!window.confirm(`Delete "${char.name}"? This cannot be undone.`)) {
      return;
    }
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiBase}/api/characters/${encodeURIComponent(char._id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Deleted "${char.name}"`);
      void refetch();
    } catch {
      toast.error("Could not delete character");
    }
  };

  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      <section className="flex max-[950px]:flex-col max-[950px]:pt-[var(--app-top)] max-[950px]:pb-[calc(var(--app-bottom)+1.5rem)]">
        <Sidebar />
        <div className=" bg-danger px-4 py-2.5 text-white font-nunito-sans max-[950px]:block hidden">
          Engage in conversations with historical or fictional characters to improve listening
          skills
        </div>
        <section
          className={`w-[55%] px-6 max-[950px]:px-4 max-[950px]:w-full min-[950px]:relative`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <Header title="Characters" tutorName="" isShowBottomHeader={false} img="" />
            </div>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="min-h-10 px-4 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1.5 border-0 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden />
              <span>Create</span>
            </button>
          </div>

          {isLoading ? (
            <Loader />
          ) : (
            <div className="h-[calc(100dvh-75px)] overflow-y-auto no-scrollbar py-6 max-[950px]:h-auto max-[950px]:overflow-visible max-[950px]:pt-4 max-[950px]:pb-0 flex flex-col gap-6">
              {myCharacters.length > 0 && (
                <section className="flex flex-col gap-3">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-primary">
                    Your characters
                  </h2>
                  <div className="grid grid-cols-2 gap-5 max-[650px]:gap-3">
                    {myCharacters.map((item) => (
                      <div
                        key={item._id}
                        className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-primary to-[#2d50c7] min-h-[160px] max-[650px]:min-h-[130px] flex flex-col justify-between p-4 text-white"
                      >
                        <Link
                          href={`/learning-modes/characters/${item._id}`}
                          className="flex-1 flex flex-col justify-between text-white text-decoration-none"
                        >
                          <div>
                            <h3 className="text-lg max-[650px]:text-base font-bold leading-tight">
                              {item.name}
                            </h3>
                            {item.role && (
                              <p className="text-xs text-white/80 mt-0.5 line-clamp-1">
                                {item.role}
                              </p>
                            )}
                          </div>
                          <span className="text-3xl font-extrabold text-white/25 self-end">
                            {item.name.charAt(0).toUpperCase()}
                          </span>
                        </Link>

                        <div className="flex items-center gap-1.5 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(item);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit ${item.name}`}
                            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border-0 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            aria-label={`Delete ${item.name}`}
                            className="w-9 h-9 rounded-full bg-white/15 hover:bg-red-500 text-white flex items-center justify-center border-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="flex flex-col gap-3">
                {myCharacters.length > 0 && (
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">
                    Default characters
                  </h2>
                )}
                <CardGrid CardGridArray={defaultCharacters} path="learning-modes/characters" />
              </section>
            </div>
          )}
        </section>
        <CommonSidebar
          header="About Character Mode"
          description="Engage in dynamic conversations with historical or fictional characters, practising listening, speaking and contextual understanding in immersive, interactive scenarios."
        />
      </section>

      <CustomCharacterModal
        isOpen={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => void refetch()}
      />
    </section>
  );
}

export default Characters;
