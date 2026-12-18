"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Toaster } from "react-hot-toast";
import { useState } from "react";
import AuthGuard from "./components/AuthGuard";
import SubscriptionModal from "./components/SubscriptionModal";
import GuestBanner from "./components/GuestBanner";
import GuestUpgradeModal from "./components/GuestUpgradeModal";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Chat history must not reload (and re-speak the last reply) every time the tab regains focus.
            refetchOnWindowFocus: false,
            // One quick retry instead of three, so a restarting server doesn't cause a burst of failed calls.
            retry: 1,
            retryDelay: 1500,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
        <AuthGuard>
          <GuestBanner />
          {children}
          <SubscriptionModal />
          <GuestUpgradeModal />
        </AuthGuard>
        <Toaster />
      </GoogleOAuthProvider>
    </QueryClientProvider>
  );
}
