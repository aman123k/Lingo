import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useStore } from "@/app/store/store";
import { GET_USER_INFORMATION } from "@/app/queryKeys/allQueryKeys";
import { setClientCookie } from "@/app/utils/cookie";

export const useGuestLogin = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setUser = useStore((s) => s.setUser);
  const [isLoading, setIsLoading] = useState(false);

  const continueAsGuest = async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/guest`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        }
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.status) {
        toast.error(json?.message || "Could not start guest session");
        return;
      }

      setClientCookie("lingo_logged_in", "true", 1);
      setClientCookie("lingo_guest", "true", 1);
      if (json.data) {
        setUser(json.data);
      }
      queryClient.invalidateQueries({
        queryKey: GET_USER_INFORMATION("/api/userInformation"),
      });
      router.push(json.route || "/learning-modes/chat");
    } catch {
      toast.error("Could not start guest session");
    } finally {
      setIsLoading(false);
    }
  };

  return { continueAsGuest, isLoading };
};
