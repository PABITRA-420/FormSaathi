"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Home,
  User,
  GraduationCap,
  Briefcase,
  BriefcaseBusiness,
  FlaskConical,
  CheckSquare,
  FileText,
  Mic,
  BarChart3,
  HelpCircle,
  Globe,
  Bell,
  Menu,
  X,
  ShieldCheck,
  LogIn,
  LogOut,
  CloudUpload,
  Sparkles,
  Building2,
  Crown,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { LANGUAGE_META, t, tf, UI_TEXT } from "@/lib/i18n";
import { Language } from "@/types";

interface NavItemConfig {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  matchCategory?: string;
}

function SidebarNavLinks({
  navItems,
  pathname,
  onNavigate,
}: {
  navItems: NavItemConfig[];
  pathname: string;
  onNavigate: () => void;
}) {
  const searchParams = useSearchParams();
  const currentCategory = searchParams.get("category");

  return (
    <>
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.matchCategory
          ? pathname === "/opportunities" && currentCategory === item.matchCategory
          : pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-3.5 py-2 rounded-2xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-violet-400 ${
              active
                ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-950/40"
                : "text-indigo-100/85 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    lang,
    setLang,
    profile,
    overallProgress,
    activities,
    applicationTracking,
    user,
    pendingLocalMigration,
    migrateLocalToSupabase,
    dismissLocalMigration,
    signOut,
  } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const urgentRenewals = Object.values(applicationTracking)
    .map((item) => {
      if (!item.renewalDate) return null;
      const target = new Date(`${item.renewalDate}T00:00:00`);
      if (Number.isNaN(target.getTime())) return null;
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const daysLeft = Math.ceil(
        (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysLeft > 30) return null;
      return { ...item, daysLeft };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const navItems: NavItemConfig[] = [
    { href: "/", icon: Home, label: t(UI_TEXT.nav.home, lang) },
    { href: "/recommendations", icon: Sparkles, label: t(UI_TEXT.nav.recommendations, lang) },
    {
      href: "/opportunities?category=internship",
      icon: BriefcaseBusiness,
      label: t(UI_TEXT.nav.findInternships, lang),
      matchCategory: "internship",
    },
    {
      href: "/opportunities?category=research",
      icon: FlaskConical,
      label: t(UI_TEXT.nav.findResearch, lang),
      matchCategory: "research",
    },
    {
      href: "/opportunities?category=job",
      icon: Briefcase,
      label: t(UI_TEXT.nav.findJobs, lang),
      matchCategory: "job",
    },
    { href: "/profile", icon: User, label: t(UI_TEXT.nav.profile, lang) },
    { href: "/scholarships", icon: GraduationCap, label: t(UI_TEXT.nav.scholarships, lang) },
    { href: "/eligibility", icon: CheckSquare, label: t(UI_TEXT.nav.eligibility, lang) },
    { href: "/documents", icon: FileText, label: t(UI_TEXT.nav.documents, lang) },
    { href: "/assistant", icon: Mic, label: t(UI_TEXT.nav.assistant, lang) },
    { href: "/progress", icon: BarChart3, label: t(UI_TEXT.nav.progress, lang) },
    { href: "/helpdesk", icon: Building2, label: t(UI_TEXT.nav.helpdesk, lang) },
    { href: "/pro", icon: Crown, label: t(UI_TEXT.nav.pro, lang) },
    { href: "/help", icon: HelpCircle, label: t(UI_TEXT.nav.help, lang) },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#1e1b4b] via-[#2e1065] to-[#1e1b4b] text-white select-none">
      {/* Brand Header */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-3 border-b border-white/10">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
          <GraduationCap className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0">
          <span className="font-extrabold text-lg tracking-tight block leading-none">
            FormSaathi
          </span>
          <span className="text-[11px] text-indigo-200 block mt-1 truncate">
            {t(UI_TEXT.brandTagline, lang)}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary Navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <Suspense fallback={null}>
          <SidebarNavLinks
            navItems={navItems}
            pathname={pathname}
            onNavigate={() => setMobileNavOpen(false)}
          />
        </Suspense>
      </nav>

      {/* Bottom Patriotic EdTech Motif */}
      <div className="px-5 py-4 border-t border-white/10 bg-indigo-950/50">
        <p className="text-center text-xs font-semibold italic text-indigo-200">
          Padhega India
        </p>
        <p className="text-center text-xs font-semibold italic text-violet-200">
          Badhega India
        </p>
        <div className="mt-2 h-1.5 w-full rounded-full overflow-hidden flex opacity-90">
          <span className="flex-1 bg-orange-400" />
          <span className="flex-1 bg-white" />
          <span className="flex-1 bg-emerald-500" />
        </div>
        <p className="mt-2 text-[10px] text-center text-indigo-300/80 flex items-center justify-center gap-1">
          <ShieldCheck className="w-3 h-3" />
          {t(UI_TEXT.shell.privacyDemo, lang)}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen shadow-xl z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-indigo-950/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label={t(UI_TEXT.shell.closeMenu, lang)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 text-white hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-indigo-100/80 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t(UI_TEXT.shell.openMenu, lang)}
              className="lg:hidden p-2 rounded-xl bg-indigo-50 text-indigo-900 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-indigo-900/80 bg-indigo-50/80 border border-indigo-100 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{t(UI_TEXT.shell.progress, lang)}: {overallProgress}%</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Language Switcher */}
            <div className="flex items-center gap-1.5 bg-white border border-indigo-200 rounded-full px-2.5 py-1 shadow-xs">
              <Globe className="w-4 h-4 text-indigo-600 shrink-0" />
              <label htmlFor="lang-select" className="sr-only">
                {t(UI_TEXT.shell.selectLanguage, lang)}
              </label>
              <select
                id="lang-select"
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                className="bg-transparent text-xs sm:text-sm font-semibold text-indigo-950 focus:outline-none cursor-pointer pr-1"
              >
                {(Object.keys(LANGUAGE_META) as Language[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_META[code].nativeName}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                aria-label={t(UI_TEXT.shell.recentNotifications, lang)}
                className="relative p-2 rounded-full bg-white border border-indigo-100 text-indigo-800 hover:bg-indigo-50 shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {urgentRenewals.length > 0 ? (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {urgentRenewals.length}
                  </span>
                ) : (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-violet-600" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-indigo-100 shadow-xl p-3 z-40 space-y-3">
                  {urgentRenewals.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-amber-100">
                        <span className="text-xs font-bold text-amber-800">
                          {tf(UI_TEXT.shell.renewalReminders, lang, { count: urgentRenewals.length })}
                        </span>
                        <Link
                          href="/progress"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          {t(UI_TEXT.shell.manage, lang)}
                        </Link>
                      </div>
                      <ul className="space-y-1.5 max-h-36 overflow-y-auto">
                        {urgentRenewals.map((r) => (
                          <li key={r.opportunityId} className="text-xs">
                            <Link
                              href="/progress"
                              onClick={() => setNotifOpen(false)}
                              className="block p-2 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-100"
                            >
                              <p className="font-semibold text-amber-950 truncate">
                                {r.opportunityTitle}
                              </p>
                              <p className="text-[10px] font-bold text-amber-700 mt-0.5">
                                {r.daysLeft < 0
                                  ? tf(UI_TEXT.shell.overdueBy, lang, { days: Math.abs(r.daysLeft), date: r.renewalDate || "" })
                                  : r.daysLeft === 0
                                  ? tf(UI_TEXT.shell.dueToday, lang, { date: r.renewalDate || "" })
                                  : tf(UI_TEXT.shell.dueIn, lang, { days: r.daysLeft, date: r.renewalDate || "" })}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                      <span className="text-xs font-bold text-indigo-950">{t(UI_TEXT.shell.recentActivity, lang)}</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-indigo-600 hover:underline cursor-pointer"
                      >
                        {t(UI_TEXT.shell.close, lang)}
                      </button>
                    </div>
                    <ul className="space-y-2 max-h-52 overflow-y-auto">
                      {activities.slice(0, 5).map((act) => (
                        <li key={act.id} className="text-xs">
                          <Link
                            href={act.href}
                            onClick={() => setNotifOpen(false)}
                            className="block p-2 rounded-xl hover:bg-indigo-50 text-slate-700"
                          >
                            <p className="font-medium text-indigo-950">{t(act.label, lang)}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{act.timestamp}</p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Auth Controls */}
            <Link
              href="/profile"
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 transition focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center">
                {(profile.name?.[0] || "G").toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-indigo-950 max-w-[90px] truncate">
                {profile.name === "GUEST" || !profile.name ? t(UI_TEXT.shell.guest, lang) : profile.name}
              </span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  router.push("/");
                  router.refresh();
                }}
                title={`Signed in as ${user.email || "student"}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-indigo-200 hover:bg-rose-50 hover:border-rose-200 text-xs font-semibold text-indigo-950 hover:text-rose-700 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t(UI_TEXT.shell.signOut, lang)}</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-xs hover:from-indigo-700 hover:to-violet-700 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t(UI_TEXT.shell.signIn, lang)}</span>
              </Link>
            )}
          </div>
        </header>

        {/* Explicit One-Time LocalStorage -> Supabase Migration Banner */}
        {pendingLocalMigration && user && (
          <div className="bg-indigo-50 border-b border-indigo-200 px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-indigo-950">
              <CloudUpload className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <p>
                {t(UI_TEXT.shell.importBanner, lang)} (<strong>{user.email}</strong>)?
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void migrateLocalToSupabase()}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                {t(UI_TEXT.shell.importToAccount, lang)}
              </button>
              <button
                type="button"
                onClick={dismissLocalMigration}
                className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
              >
                {t(UI_TEXT.shell.dismiss, lang)}
              </button>
            </div>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in-up">
          {children}
        </main>
      </div>
    </div>
  );
}
