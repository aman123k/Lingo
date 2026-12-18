import React from "react";
import Link from "next/link";

interface DashboardHeaderProps {
  userName?: string;
}

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

/** Page greeting. Compact on phones (the fixed top bar already shows the logo and account). */
const DashboardHeader: React.FC<DashboardHeaderProps> = ({ userName }) => {
  const firstName = userName?.trim().split(/\s+/)[0] || "Learner";

  return (
    <header className="px-4 sm:px-6 lg:px-10 pt-5 pb-1 min-[950px]:pt-8 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-muted" suppressHydrationWarning>
          {greeting()}
        </p>
        <h1 className="text-2xl min-[950px]:text-3xl font-extrabold text-ink tracking-tight truncate">
          {firstName} 👋
        </h1>
      </div>

      <Link
        href="/account"
        aria-label="My account"
        className="max-[950px]:hidden w-11 h-11 rounded-2xl bg-brand text-white flex items-center justify-center font-extrabold text-sm shadow-lg shadow-brand/20 shrink-0 text-decoration-none"
      >
        {firstName.charAt(0).toUpperCase()}
      </Link>
    </header>
  );
};

export default DashboardHeader;
