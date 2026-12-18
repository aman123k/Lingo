import { useEffect } from "react";
import { User } from "../interface/interface";
import { GET_USER_INFORMATION } from "../queryKeys/allQueryKeys";
import useGetAPIRequest from "./useGetAPIRequest";
import { useStore } from "../store/store";

const useAuthentication = () => {
  const { user, setUser } = useStore();

  // only fetch if we don't already have user in Zustand
  const {
    data: userInformation,
    isError,
    isLoading: queryLoading,
  } = useGetAPIRequest<User>(
    "/api/userInformation",
    GET_USER_INFORMATION("/api/userInformation"),
    1000 * 60 * 5
  );

  // store fetched user once & sync browser timezone
  useEffect(() => {
    if (userInformation?.data) {
      setUser(userInformation.data);
      if (typeof window !== "undefined") {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const syncKey = `lingo_tz_${userInformation.data._id || "u"}`;
        if (
          tz &&
          userInformation.data.timezone !== tz &&
          sessionStorage.getItem(syncKey) !== tz
        ) {
          sessionStorage.setItem(syncKey, tz);
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/user/timezone`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ timezone: tz }),
          }).catch(() => undefined);
        }
      }
    }
  }, [userInformation, setUser]);

  // resolved user (Zustand first, fallback to query)
  const userData = user ?? userInformation?.data ?? null;

  return {
    userData,
    isLoading: queryLoading,
    isError,
  };
};

export default useAuthentication;
