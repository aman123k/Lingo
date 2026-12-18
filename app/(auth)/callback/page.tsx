"use client";
import React, { useCallback, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import usePostAPIRequest from "../../hooks/usePostAPIRequest";
import { useRouter } from "next/navigation";
import { setClientCookie } from "../../utils/cookie";
import { useQueryClient } from "@tanstack/react-query";
import { GET_USER_INFORMATION } from "../../queryKeys/allQueryKeys";
import { consumeGithubState } from "../../utils/githubOAuth";
import Loader from "../../UIKIT/Loader";

function GithubCallBack() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutateAsync } = usePostAPIRequest();
  // GitHub codes are single-use; React's dev double-effect must not send it twice.
  const started = useRef(false);

  const githubAuth = useCallback(
    async (code: string) => {
      let surveyRes = {};
      try {
        surveyRes = JSON.parse(localStorage.getItem("surveyRes") || "{}");
      } catch {
        surveyRes = {};
      }
      const response = await mutateAsync({
        path: `/api/githubAuth`,
        data: { ...surveyRes },
        headers: { Authorization: `Bearer ${code}` },
      });
      localStorage.removeItem("surveyRes");

      if (response?.status) {
        setClientCookie("lingo_logged_in", "true", 30);
        queryClient.invalidateQueries({
          queryKey: GET_USER_INFORMATION("/api/userInformation"),
        });
        router.push(response?.route);
      } else {
        router.push("/login");
      }
    },
    [mutateAsync, router, queryClient]
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const url = new URL(window.location.href);
    const code = url.searchParams.get("code");
    const stateOk = consumeGithubState(url.searchParams.get("state"));

    if (!code || !stateOk) {
      toast.error("GitHub sign-in could not be verified. Please try again.");
      router.push("/login");
      return;
    }

    githubAuth(code);
  }, [githubAuth, router]);

  return <Loader />;
}

export default GithubCallBack;
