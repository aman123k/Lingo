"use client";
import { useState } from "react";
import { MdDelete } from "react-icons/md";
import Sidebar from "@/components/layout/Sidebar";
import { useStore } from "@/store/appStore";
import AccountContainer from "./_components/AccountContainer";
import AccountHeader from "./_components/AccountHeader";
import DeleteAccountDialog from "./_components/DeleteAccountDialog";
import ProfileSidebar from "./_components/ProfileSidebar";
import useDeleteAPIRequest from "@/hooks/useApiDelete";
import { GET_USER_INFORMATION } from "@/lib/queryKeys";
import { isPaidPlan } from "@/lib/plan";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

function Account() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { accountSidebar, user, setUser } = useStore();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const { mutateAsync: mutateDelete } = useDeleteAPIRequest();

  const handleDelete = async () => {
    const path = "/api/deleteUser";
    // Call backend to destroy the session/cookies.
    const response = await mutateDelete({ path, data: {} });
    if (response?.status) {
      // Clear local user and remove cached user info to avoid stale redirects.
      setUser(null);
      queryClient.removeQueries({
        queryKey: GET_USER_INFORMATION("/api/userInformation"),
      });
      const redirectPath = response.route ?? "/login";
      router.push(redirectPath);
    }
  };

  return (
    <section className=" bg-surface max-[950px]:bg-white min-[1600px]:w-[1400px]  min-[1600px]:mx-[50%] min-[1600px]:translate-x-[-50%]">
      {/* On desktop each column is as tall as the window, and only the middle one scrolls. */}
      <section className="flex max-[950px]:flex-col min-[950px]:h-dvh">
        <div className="max-[950px]:hidden">
          <Sidebar />
        </div>
        <section
          className={`${
            !accountSidebar?.isOpen ? "w-full" : "w-[55%] max-[950px]:w-full"
          } flex flex-col gap-4 px-6 max-[950px]:px-4 min-[950px]:pb-6 min-[950px]:overflow-y-auto no-scrollbar relative ease-in-out duration-500`}
        >
          <AccountHeader />
          <AccountContainer />
          {/* Delete Account BTN */}
          <div className="bg-white py-4 px-6 max-[950px]:bg-line rounded-2xl">
            <button
              type="button"
              onClick={() => setIsConfirmingDelete(true)}
              className="w-full text-left bg-transparent group flex items-center gap-3 max-[950px]:border-white max-[950px]:bg-white
         border-line border px-5 rounded-2xl cursor-pointer py-3"
            >
              <MdDelete size={22} className=" text-red-600" />
              <div className=" flex flex-col gap-0">
                <h6 className="text-base font-nunito-sans text-red-600 font-semibold">
                  Delete account
                </h6>
                <span className=" group-hover:text-red-600 text-xs text-muted">
                  This action can not be undone.
                </span>
              </div>
            </button>
          </div>
        </section>
        {/* Profile Side Bar */}
        <section
          className={`${
            accountSidebar?.isOpen ? "w-[30%] " : "hidden"
          } bg-white px-5 min-[950px]:h-dvh`}
        >
          <ProfileSidebar />
        </section>
      </section>
      {isConfirmingDelete && (
        <DeleteAccountDialog
          hasPaidPlan={isPaidPlan(user)}
          onCancel={() => setIsConfirmingDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </section>
  );
}

export default Account;
