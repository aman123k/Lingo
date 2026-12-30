"use client";
import React, { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import {
  BeforeInstallPromptEvent,
  subscribeInstallPrompt,
  triggerInstallPrompt,
} from "@/components/layout/PwaProvider";
import Image from "next/image";
import { RiAccountCircleFill } from "react-icons/ri";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/store/appStore";
import useAuthentication from "@/hooks/useAuth";
import {
  Compass,
  Drama,
  Home,
  MessageSquare,
  Scale,
  TrendingUp,
  Users,
  ChevronRight,
  ChevronDown,
  Briefcase,
  Trophy,
  BookOpen,
  Bookmark,
  Plane,
  Lock,
} from "lucide-react";

function Sidebar() {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const navScrollRef = useRef<HTMLDivElement>(null);
  const [menuCollapsed, setMenuCollapsed] = useState(false);
  const [modesCollapsed, setModesCollapsed] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const { setSubscriptionModalOpen, setGuestUpgradeModalOpen } = useStore();

  useEffect(() => {
    setPendingHref(null);
    const activeEl = navScrollRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  useEffect(() => {
    if (!pendingHref) return;
    if (pendingHref === pathname) {
      setPendingHref(null);
      return;
    }
    const timer = setTimeout(() => setPendingHref(null), 1500);
    return () => clearTimeout(timer);
  }, [pendingHref, pathname]);

  useEffect(() => subscribeInstallPrompt(setInstallPrompt), []);
  const { userData } = useAuthentication();

  const isGuest = Boolean(userData?.isGuest);
  const plan = userData?.subscriptionPlan ?? "free";

  const menuItems = [
    { name: "Dashboard", href: "/", icon: Home },
    { name: "Explore", href: "/explore", icon: Compass },
    { name: "Progress", href: "/progress", icon: TrendingUp },
    { name: "My Words", href: "/words", icon: Bookmark },
  ];

  const mobileTabs = [
    { name: "Home", href: "/", icon: Home },
    { name: "Practice", href: "/learning-modes/chat", icon: MessageSquare },
    { name: "Explore", href: "/explore", icon: Compass },
    { name: "Words", href: "/words", icon: Bookmark },
    { name: "Progress", href: "/progress", icon: TrendingUp },
  ];

  const learningModes = [
    { name: "Chat", href: "/learning-modes/chat", icon: MessageSquare },
    {
      name: "Character Talks",
      href: "/learning-modes/characters",
      icon: Users,
    },
    { name: "Debates", href: "/learning-modes/debates", icon: Scale },
    { name: "Roleplays", href: "/learning-modes/roleplays", icon: Drama },
    {
      name: "Business Coach",
      href: "/learning-modes/business-coach",
      icon: Briefcase,
    },
    { name: "Vocab Arena", href: "/learning-modes/vocab-arena", icon: Trophy },
    {
      name: "Story Co-creation",
      href: "/learning-modes/co-write-story",
      icon: BookOpen,
    },
    { name: "Travel Survival", href: "/learning-modes/travels", icon: Plane },
  ];

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="w-72 flex-shrink-0 h-dvh bg-white border-r border-gray-100 flex flex-col max-[950px]:hidden overflow-hidden">
        {/* Logo Section - Keeping original structure as requested */}
        <div className="p-8 pb-10">
          <Link href={"/"} className="flex items-center gap-4 text-decoration-none">
            <Image
              src="/Images/logo-blue.svg"
              alt="logo"
              width={35}
              height={35}
              className="hover:scale-110 transition-transform"
            />
            <div className="flex-col flex gap-0.5">
              <h1 className="text-xl font-bold text-slate-900 leading-none">Lingo</h1>
              <p className="text-[11px] text-slate-400 font-medium tracking-wide">
                Master English Daily
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation Section */}
        <div
          ref={navScrollRef}
          className="flex-1 px-4 flex flex-col gap-8 overflow-y-auto no-scrollbar"
        >
          {/* Main Menu */}
          <div>
            <button
              onClick={() => setMenuCollapsed(!menuCollapsed)}
              className="w-full flex items-center justify-between px-4 mb-4 text-[10px] font-semibold text-slate-400 uppercase tracking-[0.2em] hover:text-brand transition-colors bg-transparent border-0 outline-none cursor-pointer"
            >
              <span>Menu</span>
              <ChevronDown
                size={12}
                className={`transition-transform duration-300 ${menuCollapsed ? "-rotate-90 text-slate-400" : "text-brand"}`}
              />
            </button>
            <div
              className={`transition-all duration-500 overflow-hidden ${menuCollapsed ? "max-h-0 opacity-0" : "max-h-[260px] opacity-100"}`}
            >
              <ul className="space-y-1.5 list-none p-0 m-0">
                {menuItems.map((item) => {
                  const activePath = pendingHref ?? pathname;
                  const isActive = activePath === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      prefetch
                      onClick={() => setPendingHref(item.href)}
                      className="text-decoration-none block"
                    >
                      <li
                        data-active={isActive ? "true" : undefined}
                        className={`px-4 py-3 rounded-2xl flex items-center gap-3.5 transition-all duration-200 ease-out group ${
                          isActive
                            ? "bg-brand text-white shadow-lg shadow-brand/25"
                            : "text-slate-500 hover:bg-slate-50 hover:text-brand active:scale-[0.98]"
                        }`}
                      >
                        <item.icon
                          size={18}
                          className={`${isActive ? "text-white" : "text-slate-400 group-hover:text-brand"} transition-colors`}
                        />
                        <span
                          className={`${isActive ? "font-semibold" : "font-medium"} text-[14px]`}
                        >
                          {item.name}
                        </span>
                        {isActive && <ChevronRight size={14} className="ml-auto opacity-50" />}
                      </li>
                    </Link>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Learning Section */}
          <div>
            <button
              onClick={() => setModesCollapsed(!modesCollapsed)}
              className="w-full flex items-center justify-between px-4 mb-4 text-[10px] font-semibold text-slate-400 uppercase tracking-[0.2em] hover:text-brand transition-colors bg-transparent border-0 outline-none cursor-pointer"
            >
              <span>Learning Modes</span>
              <ChevronDown
                size={12}
                className={`transition-transform duration-300 ${modesCollapsed ? "-rotate-90 text-slate-400" : "text-brand"}`}
              />
            </button>
            <div
              className={`transition-all duration-500 overflow-hidden ${modesCollapsed ? "max-h-0 opacity-0" : "max-h-[600px] opacity-100"}`}
            >
              <ul className="space-y-1.5 list-none p-0 m-0">
                {learningModes.map((item) => {
                  const activePath = pendingHref ?? pathname;
                  const isActive =
                    activePath === item.href ||
                    activePath.startsWith(`${item.href}/`) ||
                    // The mock interview is one of the business coaches.
                    (item.href === "/learning-modes/business-coach" &&
                      activePath === "/learning-modes/interview");
                  const isLockedForGuest = isGuest && item.href !== "/learning-modes/chat";
                  if (isLockedForGuest) {
                    return (
                      <li key={item.name}>
                        <button
                          type="button"
                          onClick={() => setGuestUpgradeModalOpen(true)}
                          aria-label={`${item.name} (Create account to unlock)`}
                          className="w-full px-4 py-3 rounded-2xl flex items-center gap-3.5 text-slate-400 hover:bg-slate-50 hover:text-brand transition-all duration-300 group bg-transparent border-0 outline-none cursor-pointer text-left"
                        >
                          <item.icon
                            size={18}
                            className="text-slate-400 group-hover:text-brand transition-colors"
                          />
                          <span className="font-medium text-[14px] flex-1">{item.name}</span>
                          <Lock size={14} className="text-slate-400 shrink-0" aria-hidden />
                        </button>
                      </li>
                    );
                  }
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      prefetch
                      onClick={() => setPendingHref(item.href)}
                      className="text-decoration-none block"
                    >
                      <li
                        data-active={isActive ? "true" : undefined}
                        className={`px-4 py-3 rounded-2xl flex items-center gap-3.5 transition-all duration-200 ease-out group ${
                          isActive
                            ? "bg-indigo-50 text-brand"
                            : "text-slate-500 hover:bg-slate-50 hover:text-brand active:scale-[0.98]"
                        }`}
                      >
                        <item.icon
                          size={18}
                          className={`${isActive ? "text-brand" : "text-slate-400 group-hover:text-brand"} transition-colors`}
                        />
                        <span
                          className={`${isActive ? "font-semibold" : "font-medium"} text-[14px]`}
                        >
                          {item.name}
                        </span>
                      </li>
                    </Link>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* Account + Plan Section */}
        <div className="px-4 pb-5 pt-4 border-t border-gray-100 mt-auto flex flex-col gap-2">
          {/* Subscription plan badge */}
          {isGuest ? (
            <div
              onClick={() => setGuestUpgradeModalOpen(true)}
              className="flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer bg-surface-soft border border-line hover:border-primary transition-all duration-200 group"
            >
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-bold text-primary leading-none">Guest Mode</span>
                <span className="text-[10px] text-muted mt-0.5">Create a free account</span>
              </div>
              <ChevronRight size={14} className="ml-auto text-muted group-hover:text-primary" />
            </div>
          ) : plan === "free" ? (
            <div
              onClick={() => setSubscriptionModalOpen(true)}
              className="relative overflow-hidden flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer
                bg-gradient-to-r from-brand/8 to-indigo-50 border border-brand/15
                hover:from-brand/15 hover:to-indigo-100 hover:border-brand/30
                transition-all duration-300 group"
            >
              {/* animated shimmer */}
              <div
                className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700
                bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none"
              />
              <div className="w-7 h-7 rounded-lg bg-brand/10 flex items-center justify-center flex-shrink-0">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#1C398E"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-bold text-brand leading-none">
                  Upgrade to Premium
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">Unlock all features</span>
              </div>
              <svg
                className="ml-auto flex-shrink-0 text-brand/50 group-hover:text-brand transition-colors"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </div>
          ) : (
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl border ${
                plan === "gold"
                  ? "bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200/60"
                  : "bg-gradient-to-r from-indigo-50 to-violet-50 border-indigo-200/60"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  plan === "gold" ? "bg-amber-100" : "bg-indigo-100"
                }`}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill={plan === "gold" ? "#d97706" : "#4f46e5"}
                  stroke="none"
                >
                  <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
                </svg>
              </div>
              <div className="flex flex-col min-w-0">
                <span
                  className={`text-[11px] font-bold leading-none ${
                    plan === "gold" ? "text-amber-700" : "text-indigo-700"
                  }`}
                >
                  {plan === "gold" ? "Gold Plan" : "Platinum Plan"}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">Active subscription</span>
              </div>
              <span
                className={`ml-auto text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex-shrink-0 ${
                  plan === "gold" ? "bg-amber-200 text-amber-700" : "bg-indigo-200 text-indigo-700"
                }`}
              >
                Active
              </span>
            </div>
          )}

          {/* Install app (when browser provides beforeinstallprompt) */}
          {installPrompt && (
            <button
              type="button"
              onClick={() => void triggerInstallPrompt()}
              aria-label="Install app"
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-surface-soft hover:bg-line text-primary text-xs font-semibold outline-none border-0 cursor-pointer transition-colors"
            >
              <Download size={16} aria-hidden />
              <span>Install app</span>
            </button>
          )}

          {/* Account link */}
          <Link href="/account" className="text-decoration-none">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-slate-50 transition-all duration-200 group cursor-pointer">
              <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-brand group-hover:bg-brand group-hover:text-white transition-all duration-300 flex-shrink-0">
                <RiAccountCircleFill size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-[13px] font-semibold text-slate-800 leading-none">
                  {userData?.name?.split(" ")[0] || "My Account"}
                </span>
                <span className="text-[10px] font-medium text-slate-400 mt-0.5">
                  {userData?.email || "Settings"}
                </span>
              </div>
              <svg
                className="ml-auto text-slate-300 group-hover:text-slate-400 transition-colors"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile top bar: height must match --app-top in globals.css */}
      <nav
        aria-label="Top"
        className="min-[950px]:hidden z-50 fixed top-0 left-0 right-0 pt-[env(safe-area-inset-top)] bg-white/90 backdrop-blur-md border-b border-line"
      >
        <div className="h-14 flex items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 text-decoration-none">
            <Image src="/Images/logo-blue.svg" alt="" width={28} height={28} />
            <span className="text-lg font-bold text-ink tracking-tight">Lingo</span>
          </Link>
          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={() => void triggerInstallPrompt()}
                className="h-9 px-3 rounded-full bg-surface-soft text-primary text-xs font-bold flex items-center gap-1.5 border-0 outline-none cursor-pointer"
              >
                <Download size={14} aria-hidden />
                Install
              </button>
            )}
            <Link
              href="/account"
              aria-label="My account"
              className="w-10 h-10 flex items-center justify-center rounded-full"
            >
              <RiAccountCircleFill size={30} className="text-brand" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Mobile bottom tab bar: height must match --app-bottom in globals.css */}
      <nav
        aria-label="Main"
        className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-line pb-[env(safe-area-inset-bottom)] min-[950px]:hidden z-40"
      >
        <div className="h-16 grid grid-cols-5">
          {mobileTabs.map((item) => {
            const activePath = pendingHref ?? pathname;
            const isActive =
              item.href === "/" ? activePath === "/" : activePath.startsWith(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                prefetch
                onClick={() => setPendingHref(item.href)}
                aria-current={isActive ? "page" : undefined}
                className="text-decoration-none flex items-center justify-center active:scale-95 transition-transform duration-150"
              >
                <div
                  className={`flex flex-col items-center gap-1 transition-colors ${isActive ? "text-brand" : "text-slate-400"}`}
                >
                  <span
                    className={`h-7 w-11 rounded-full flex items-center justify-center transition-colors ${isActive ? "bg-brand/10" : ""}`}
                  >
                    <item.icon size={20} className={isActive ? "stroke-[2.5px]" : ""} />
                  </span>
                  <span className={`text-[11px] ${isActive ? "font-bold" : "font-semibold"}`}>
                    {item.name}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default Sidebar;
