"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, X } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useStore } from "@/app/store/store";
import { GET_USER_INFORMATION } from "@/app/queryKeys/allQueryKeys";
import { deleteClientCookie, setClientCookie } from "@/app/utils/cookie";
import { isStrongPassword, isValidEmail } from "@/app/utils/validation";
import useGoogleAuth from "@/app/hooks/useGoogleAuth";
import { startGithubLogin } from "@/app/utils/githubOAuth";

export default function GuestUpgradeModal() {
  const {
    isGuestUpgradeModalOpen,
    setGuestUpgradeModalOpen,
    setUser,
    surveyRes,
  } = useStore();
  const queryClient = useQueryClient();
  const googleAuth = useGoogleAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isGuestUpgradeModalOpen) return null;

  const canSubmit =
    Boolean(name.trim()) &&
    isValidEmail(email) &&
    isStrongPassword(password) &&
    !isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/guest/upgrade`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
          }),
        }
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.status) {
        toast.error(json?.message || "Could not create account");
        return;
      }

      deleteClientCookie("lingo_guest");
      setClientCookie("lingo_logged_in", "true", 30);
      if (json.data) setUser(json.data);
      queryClient.invalidateQueries({
        queryKey: GET_USER_INFORMATION("/api/userInformation"),
      });
      setGuestUpgradeModalOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      toast.success("Account created! Your progress has been saved.");
    } catch {
      toast.error("Could not create account");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create a free account"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="bg-white rounded-2xl w-full max-w-md p-6 flex flex-col gap-4 relative shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">Create a free account</h2>
            <p className="text-xs text-muted mt-0.5">
              Keep your chat history and get 10 free messages every day.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGuestUpgradeModalOpen(false)}
            aria-label="Close create account modal"
            className="p-1.5 rounded-lg text-muted hover:text-ink outline-none border-0 bg-transparent cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => googleAuth()}
            aria-label="Continue with Google"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-surface-soft text-ink text-xs font-semibold outline-none border-0 cursor-pointer"
          >
            <FcGoogle size={18} aria-hidden />
            Google
          </button>
          <button
            type="button"
            onClick={() => startGithubLogin(surveyRes)}
            aria-label="Continue with GitHub"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-surface-soft text-ink text-xs font-semibold outline-none border-0 cursor-pointer"
          >
            <FaGithub size={18} aria-hidden />
            GitHub
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="h-[1px] bg-line flex-1" />
          <span>or</span>
          <span className="h-[1px] bg-line flex-1" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            aria-label="Full name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-soft text-ink text-sm outline-none border-0"
          />
          <input
            type="email"
            aria-label="Email address"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-soft text-ink text-sm outline-none border-0"
          />
          <input
            type="password"
            aria-label="Password"
            placeholder="Password (8+ chars, number & symbol)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-soft text-ink text-sm outline-none border-0"
          />
          {password && !isStrongPassword(password) && (
            <p className="text-xs text-danger" role="alert">
              At least 8 characters, with a number and a special character (!@#$%^&amp;*).
            </p>
          )}
          <button
            type="submit"
            disabled={!canSubmit}
            className={`w-full py-3 rounded-xl text-sm font-semibold outline-none border-0 flex items-center justify-center gap-2 ${
              canSubmit
                ? "bg-primary text-white cursor-pointer"
                : "bg-surface-soft text-muted cursor-not-allowed"
            }`}
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
            Save my progress
          </button>
        </form>

        <p className="text-center text-xs text-muted">
          Already have an account?{" "}
          <Link
            href="/login"
            onClick={() => setGuestUpgradeModalOpen(false)}
            className="text-primary font-semibold underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
