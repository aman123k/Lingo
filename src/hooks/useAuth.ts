import { useEffect } from "react";
import { User } from "@/types/user";
import { GET_USER_INFORMATION } from "@/lib/queryKeys";
import useGetAPIRequest from "@/hooks/useApiGet";
import { useStore } from "@/store/appStore";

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
        if (tz && userInformation.data.timezone !== tz && sessionStorage.getItem(syncKey) !== tz) {
          sessionStorage.setItem(syncKey, tz);
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/user/timezone`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ timezone: tz }),
          }).catch(() => undefined);
        }

        const savedRaw = localStorage.getItem("lingo_saved_words");
        const migrateKey = `lingo_words_migrated_${userInformation.data._id || "u"}`;
        if (savedRaw && sessionStorage.getItem(migrateKey) !== "1") {
          sessionStorage.setItem(migrateKey, "1");
          try {
            const parsed = JSON.parse(savedRaw) as Array<{
              word?: string;
              meaning?: string;
              example?: string;
              translation?: string;
              source?: string;
            }>;
            if (Array.isArray(parsed) && parsed.length > 0) {
              fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/words`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  words: parsed.map((w) => ({
                    word: w.word,
                    meaning: w.meaning,
                    example: w.example,
                    translation: w.translation,
                    source: w.source || "wod",
                  })),
                }),
              })
                .then((res) => {
                  if (res.ok) localStorage.removeItem("lingo_saved_words");
                })
                .catch(() => undefined);
            } else {
              localStorage.removeItem("lingo_saved_words");
            }
          } catch {
            localStorage.removeItem("lingo_saved_words");
          }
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
