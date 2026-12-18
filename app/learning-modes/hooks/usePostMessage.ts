// Small wrapper around React Query's mutation for posting chat messages.
// Optionally invalidates a query key after a successful request.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useStore } from "@/app/store/store";

const url = process.env.NEXT_PUBLIC_API_URL;

interface PostAPIRequestParams {
  path: string;
  data: Record<string, unknown>;
  headers?: Record<string, string>;
}

const usePostMessageRequest = (refetchQueryKey?: string[]) => {
  const queryClient = useQueryClient();
  const setSubscriptionModalOpen = useStore((state) => state.setSubscriptionModalOpen);
  const setGuestUpgradeModalOpen = useStore((state) => state.setGuestUpgradeModalOpen);

  const postAPIRequest = async ({
    path,
    data,
    headers,
  }: PostAPIRequestParams) => {
    try {
      const response = await fetch(`${url}${path}`, {
        method: "post",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const json = await response.json();
      if (json.status) {
        return json;
      } else {
        if (response.status === 403 || json.isLimitReached) {
          const plan = json.plan ?? json.usage?.plan;
          if (plan === "guest") {
            setGuestUpgradeModalOpen(true);
          } else {
            setSubscriptionModalOpen(true);
          }
        }
        toast.error(json.message || "An error occurred");
        return json;
      }
    } catch (err) {
      console.log(err);
      toast.error("An error occurred while sending the message");
    }
  };

  return useMutation({
    mutationFn: postAPIRequest,
    onSuccess: () => {
      if (refetchQueryKey) {
        queryClient.invalidateQueries({ queryKey: refetchQueryKey });
      }
    },
  });
};

export default usePostMessageRequest;
