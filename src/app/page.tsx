"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  Mic,
  ArrowRight,
  CheckCircle2,
  Circle,
  Lightbulb,
  Landmark,
  FileText,
  BadgeCheck,
  HelpCircle,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Radio,
  Bookmark,
  Layers,
  AudioLines,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { SCHOLARSHIPS, evaluateEligibility } from "@/lib/scholarships";
import { NATIONAL_OFFICIAL_SCHOLARSHIPS } from "@/lib/scholarships/providers/national";
import { WEST_BENGAL_SCHOLARSHIPS } from "@/lib/scholarships/providers/westBengal";
import { CORPORATE_SCHOLARSHIPS } from "@/lib/scholarships/providers/corporate";
import { matchNormalizedScholarship } from "@/lib/scholarships/matcher";
import { OFFICIAL_INDIAN_INTERNSHIP_SOURCES } from "@/lib/opportunities/providers/indianOfficialSources";
import { OFFICIAL_INDIAN_JOB_SOURCES } from "@/lib/opportunities/providers/indianOfficialJobs";
import { OFFICIAL_COMPETITION_DIRECTORIES } from "@/lib/opportunities/competitions/providers/officialDirectories";
import { matchCompetition } from "@/lib/opportunities/competitions/matcher";
import { matchOpportunity } from "@/lib/opportunities/matcher";
import {
  getDiversifiedDashboardFeed,
  rankUnifiedOpportunities,
} from "@/lib/opportunities/unified/rank";
import {
  RankedUnifiedOpportunity,
  UnifiedRecommendationsResponse,
} from "@/lib/opportunities/unified/types";
import { Opportunity } from "@/types";
import { t, UI_TEXT } from "@/lib/i18n";
import { AssistantWidget } from "@/components/AssistantWidget";
import {
  AnimatedProgressBar,
  SPRING_GENTLE,
  SurfaceCard,
} from "@/components/ui/Primitives";

export default function HomePage() {
  const {
    lang,
    user,
    profile,
    overallProgress,
    profileCompleteness,
    docProgress,
    savedScholarships,
    toggleSaveScholarship,
    applicationTracking,
    activities,
    setSelectedScholarship,
    sendMessage,
    showToast,
  } = useApp();

  const [tipIndex, setTipIndex] = useState(0);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [unifiedFeed, setUnifiedFeed] = useState<{
    items: RankedUnifiedOpportunity[];
    loading: boolean;
    error: string | null;
  }>({
    items: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/recommendations")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        const payload = data as UnifiedRecommendationsResponse;
        if (!ok || !payload.ok || !Array.isArray(payload.items)) {
          setUnifiedFeed({
            items: [],
            loading: false,
            error: "Unable to load unified recommendations right now.",
          });
          return;
        }
        const scoped = payload.items.filter((i) => (user ? !i.isDemo : i.isDemo));
        const ranked = rankUnifiedOpportunities(
          scoped,
          profile,
          payload.todayIso
        );
        setUnifiedFeed({
          items: getDiversifiedDashboardFeed(ranked, 5),
          loading: false,
          error: null,
        });
      })
      .catch(() => {
        if (!active) return;
        setUnifiedFeed({
          items: [],
          loading: false,
          error: "Unable to load unified recommendations right now.",
        });
      });
    return () => {
      active = false;
    };
  }, [profile, user]);

  const [liveInternship, setLiveInternship] = useState<{
    opp: Opportunity | null;
    isLive: boolean;
    loading: boolean;
    error: string | null;
    fetchedAt: string | null;
  }>({
    opp: null,
    isLive: false,
    loading: true,
    error: null,
    fetchedAt: null,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/internships?country=IN&page=1")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.ok || !Array.isArray(data.opportunities) || data.opportunities.length === 0) {
          setLiveInternship({
            opp: null,
            isLive: false,
            loading: false,
            error: data.error || "Live internship provider temporarily unavailable.",
            fetchedAt: data.lastSuccessfulFetchAt || null,
          });
          return;
        }
        const liveOnly = (data.opportunities as Opportunity[]).filter(
          (o) => o.sourceBadge === "LIVE API"
        );
        const best = liveOnly
          .map((o) => ({ opp: o, match: matchOpportunity(profile, o) }))
          .sort((a, b) => b.match.percentage - a.match.percentage)[0];
        setLiveInternship({
          opp: best?.opp || liveOnly[0] || null,
          isLive: liveOnly.length > 0,
          loading: false,
          error: liveOnly.length === 0 ? "No live remote internships matched." : null,
          fetchedAt: data.fetchedAt || null,
        });
      })
      .catch(() => {
        if (!active) return;
        setLiveInternship({
          opp: null,
          isLive: false,
          loading: false,
          error: "Live internship provider temporarily unavailable.",
          fetchedAt: null,
        });
      });
    return () => {
      active = false;
    };
  }, [profile]);

  const [liveJob, setLiveJob] = useState<{
    opp: Opportunity | null;
    isLive: boolean;
    loading: boolean;
    error: string | null;
  }>({
    opp: null,
    isLive: false,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/jobs?country=IN&page=1")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.ok || !Array.isArray(data.opportunities)) {
          setLiveJob({
            opp: null,
            isLive: false,
            loading: false,
            error: "Live job provider temporarily unavailable.",
          });
          return;
        }
        const liveOnly = (data.opportunities as Opportunity[]).filter(
          (o) => o.sourceBadge === "LIVE API"
        );
        const best = liveOnly
          .map((o) => ({ opp: o, match: matchOpportunity(profile, o) }))
          .sort((a, b) => b.match.percentage - a.match.percentage)[0];
        setLiveJob({
          opp: best?.opp || liveOnly[0] || null,
          isLive: liveOnly.length > 0,
          loading: false,
          error: liveOnly.length === 0 ? "No live fresher/entry jobs matched." : null,
        });
      })
      .catch(() => {
        if (!active) return;
        setLiveJob({
          opp: null,
          isLive: false,
          loading: false,
          error: "Live job provider temporarily unavailable.",
        });
      });
    return () => {
      active = false;
    };
  }, [profile]);

  const [liveComp, setLiveComp] = useState<{
    opp: Opportunity | null;
    isLive: boolean;
    loading: boolean;
    error: string | null;
  }>({
    opp: null,
    isLive: false,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/competitions?country=IN&page=1")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.ok || !Array.isArray(data.opportunities)) {
          setLiveComp({
            opp: null,
            isLive: false,
            loading: false,
            error: "Live competition API temporarily unavailable.",
          });
          return;
        }
        const liveOnly = (data.opportunities as Opportunity[]).filter(
          (o) => o.sourceBadge === "LIVE API"
        );
        const best = liveOnly
          .map((o) => ({ opp: o, match: matchCompetition(profile, o) }))
          .sort((a, b) => b.match.percentage - a.match.percentage)[0];
        setLiveComp({
          opp: best?.opp || liveOnly[0] || null,
          isLive: liveOnly.length > 0,
          loading: false,
          error: liveOnly.length === 0 ? "No live hackathons available right now." : null,
        });
      })
      .catch(() => {
        if (!active) return;
        setLiveComp({
          opp: null,
          isLive: false,
          loading: false,
          error: "Live competition API temporarily unavailable.",
        });
      });
    return () => {
      active = false;
    };
  }, [profile]);

  const topInternshipMatch = liveInternship.opp
    ? matchOpportunity(profile, liveInternship.opp)
    : null;
  const topLiveJobMatch = liveJob.opp ? matchOpportunity(profile, liveJob.opp) : null;

  const topIndianResearch = OFFICIAL_INDIAN_INTERNSHIP_SOURCES.map((o) => ({
    opp: o,
    match: matchOpportunity(profile, o),
  })).sort((a, b) => b.match.percentage - a.match.percentage)[0];

  const officialScholarshipsPool = [
    ...NATIONAL_OFFICIAL_SCHOLARSHIPS,
    ...WEST_BENGAL_SCHOLARSHIPS,
    ...CORPORATE_SCHOLARSHIPS,
  ]
    .map((sch) => ({
      sch,
      match: matchNormalizedScholarship(profile, sch),
    }))
    .filter((x) => x.match.status !== "NOT_ELIGIBLE" && x.match.status !== "CLOSED")
    .sort((a, b) => b.match.percentage - a.match.percentage)
    .slice(0, 3);

  const topOfficialComp = OFFICIAL_COMPETITION_DIRECTORIES.map((o) => ({
    opp: o,
    match: matchCompetition(profile, o),
  })).sort((a, b) => b.match.percentage - a.match.percentage)[0];

  const topAmbassador = OFFICIAL_COMPETITION_DIRECTORIES.filter(
    (o) => o.competitionSubCategory === "student_ambassador"
  )
    .map((o) => ({ opp: o, match: matchCompetition(profile, o) }))
    .sort((a, b) => b.match.percentage - a.match.percentage)[0];

  const topJob = OFFICIAL_INDIAN_JOB_SOURCES.map((o) => ({
    opp: o,
    match: matchOpportunity(profile, o),
  })).sort((a, b) => b.match.percentage - a.match.percentage)[0];

  const trackedCount = Object.keys(applicationTracking).length;

  const recommendedScholarships = [...SCHOLARSHIPS]
    .sort((a, b) => {
      const scoreA = evaluateEligibility(profile, a, lang).score;
      const scoreB = evaluateEligibility(profile, b, lang).score;
      return scoreB - scoreA;
    })
    .slice(0, 3);

  const progressSteps = [
    {
      label: { en: "Profile Created", hi: "प्रोफ़ाइल बनाई गई", bn: "প্রোফাইল তৈরি" },
      done: profileCompleteness >= 50,
    },
    {
      label: { en: "Eligibility Check", hi: "पात्रता जांच", bn: "যোগ্যতা যাচাই" },
      done: profileCompleteness === 100,
    },
    {
      label: { en: "Find Scholarships", hi: "छात्रवृत्ति खोजें", bn: "বৃত্তি খুঁজুন" },
      done: savedScholarships.length > 0,
    },
    {
      label: { en: "Prepare Documents", hi: "दस्तावेज़ तैयार करें", bn: "নথিপত্র প্রস্তুত" },
      done: docProgress >= 50,
    },
    {
      label: { en: "Ready to Apply", hi: "आवेदन के लिए तैयार", bn: "আবেদনের জন্য প্রস্তুত" },
      done: overallProgress >= 90,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* Editorial Hero Card */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_GENTLE}
            className="relative overflow-hidden rounded-2xl bg-white border border-stone-200/90 shadow-[0_2px_8px_rgba(20,20,19,0.04),0_16px_40px_-16px_rgba(20,20,19,0.08)] p-6 sm:p-8"
          >
            <div className="absolute inset-0 bg-paper-grid opacity-55 pointer-events-none" />
            <div className="relative grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 border border-stone-200 text-zinc-800 text-[11px] font-semibold">
                  <AudioLines className="w-3.5 h-3.5 text-teal-700" />
                  {t(UI_TEXT.hero.badge, lang)}
                </span>

                <h1 className="text-2xl sm:text-4xl font-bold text-zinc-950 tracking-tight leading-[1.15]">
                  {profile.name ? `Hello, ${profile.name}!` : t(UI_TEXT.hero.title, lang)}{" "}
                  <span className="block text-teal-700 mt-1">
                    {t(UI_TEXT.hero.subtitle, lang)}
                  </span>
                </h1>

                <p className="text-sm sm:text-[15px] text-stone-600 leading-relaxed">
                  {t(UI_TEXT.hero.desc, lang)}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href="/assistant"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-teal-800 text-white font-semibold text-sm shadow-xs transition focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <Mic className="w-4 h-4" />
                    {t(UI_TEXT.hero.talkBtn, lang)}
                  </Link>

                  <Link
                    href="/scholarships"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 text-zinc-900 border border-stone-200 font-semibold text-sm transition focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {t(UI_TEXT.hero.exploreBtn, lang)}
                    <ArrowRight className="w-4 h-4 text-teal-700" />
                  </Link>
                </div>

                {/* Try Saying Sample Prompt */}
                <motion.button
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.99 }}
                  type="button"
                  onClick={() =>
                    sendMessage(
                      "I am a third-year B.Tech student. I want to find scholarships I can apply for."
                    )
                  }
                  className="inline-flex items-center gap-2 text-xs text-zinc-700 hover:text-zinc-950 bg-[#faf9f6] hover:bg-teal-50/70 border border-stone-200 hover:border-teal-300 rounded-xl px-3 py-1.5 transition cursor-pointer"
                >
                  <span className="font-semibold text-teal-800">Try saying:</span>
                  <span className="italic text-stone-600 truncate max-w-[260px] sm:max-w-sm">
                    &ldquo;I am a third-year B.Tech student. I want to find scholarships...&rdquo;
                  </span>
                </motion.button>
              </div>

              <div className="md:col-span-5 flex flex-col items-center">
                <div className="relative w-full max-w-[260px] aspect-[4/3] rounded-2xl overflow-hidden shadow-md border border-stone-200 bg-stone-100">
                  <Image
                    src="/images/hero-scholar.jpg"
                    alt="Indian college student smiling with books"
                    fill
                    priority
                    sizes="260px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-2.5 text-xs font-semibold tracking-wide text-stone-500">
                  Dream Big... Apply Smart!
                </p>
              </div>
            </div>
          </motion.section>

          {/* Progress & Quick Links Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <SurfaceCard delay={0.05} className="md:col-span-7 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 tracking-tight">
                  Your Progress
                </h2>
                <span className="text-sm font-bold text-teal-700 tabular-nums">
                  {overallProgress}% Complete
                </span>
              </div>

              <AnimatedProgressBar percent={overallProgress} className="mb-3" />

              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <div className="rounded-xl bg-stone-50 border border-stone-200/80 px-3 py-2">
                  <p className="text-[11px] text-stone-500 font-medium">Application Prep</p>
                  <p className="text-sm font-bold text-zinc-950 tabular-nums mt-0.5">
                    {profileCompleteness}%
                  </p>
                </div>
                <div className="rounded-xl bg-teal-50/70 border border-teal-200/70 px-3 py-2">
                  <p className="text-[11px] text-teal-800 font-medium">Document Checklist</p>
                  <p className="text-sm font-bold text-teal-900 tabular-nums mt-0.5">
                    {docProgress}%
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <ul className="space-y-2 flex-1">
                  {progressSteps.map((step, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-xs sm:text-sm">
                      {step.done ? (
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-stone-300 shrink-0" />
                      )}
                      <span
                        className={
                          step.done ? "font-semibold text-zinc-900" : "text-stone-500"
                        }
                      >
                        {t(step.label, lang)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="hidden sm:block relative w-28 h-28 rounded-xl overflow-hidden border border-stone-200 shrink-0">
                  <Image
                    src="/images/scholarship-trophy.jpg"
                    alt="Scholarship books and trophy"
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                </div>
              </div>
            </SurfaceCard>

            <div className="md:col-span-5 flex flex-col gap-4">
              <SurfaceCard delay={0.08} className="p-5 flex-1">
                <h2 className="text-sm font-bold text-zinc-950 mb-3 tracking-tight">
                  Quick Links
                </h2>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/help"
                    className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200/80 text-zinc-800 text-xs font-semibold text-center transition"
                  >
                    <Landmark className="w-4 h-4 text-teal-700" />
                    Govt. Portals
                  </Link>
                  <Link
                    href="/documents"
                    className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200/80 text-zinc-800 text-xs font-semibold text-center transition"
                  >
                    <FileText className="w-4 h-4 text-zinc-700" />
                    Documents
                  </Link>
                  <Link
                    href="/eligibility"
                    className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-teal-50/70 hover:bg-teal-100/70 border border-teal-200/80 text-teal-950 text-xs font-semibold text-center transition"
                  >
                    <BadgeCheck className="w-4 h-4 text-teal-700" />
                    Eligibility
                  </Link>
                  <Link
                    href="/help"
                    className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200/80 text-amber-950 text-xs font-semibold text-center transition"
                  >
                    <HelpCircle className="w-4 h-4 text-amber-700" />
                    FAQs
                  </Link>
                </div>
              </SurfaceCard>

              <SurfaceCard delay={0.1} className="bg-[#faf9f6] p-4 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                    <Lightbulb className="w-4 h-4 text-amber-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900">Did you know?</p>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={tipIndex}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        className="text-xs text-stone-600 mt-0.5 leading-snug"
                      >
                        {t(UI_TEXT.tips[tipIndex], lang)}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => setTipIndex((i) => (i + 1) % UI_TEXT.tips.length)}
                  aria-label="Next tip"
                  className="p-2 rounded-lg bg-zinc-900 hover:bg-teal-800 text-white shrink-0 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </motion.button>
              </SurfaceCard>
            </div>
          </div>

          {/* Recommended Scholarships (Demo) */}
          <SurfaceCard delay={0.12} className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 tracking-tight">
                  Recommended Scholarships (Demo)
                </h2>
                <p className="text-xs text-stone-500">
                  Simulated examples ranked by your current profile match
                </p>
              </div>
              <Link
                href="/scholarships"
                className="text-xs sm:text-sm font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
              >
                {t(UI_TEXT.common.viewAll, lang)}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recommendedScholarships.map((s) => {
                const elig = evaluateEligibility(profile, s, lang);
                const isExpanded = expandedCardId === s.id;
                return (
                  <motion.article
                    key={s.id}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16 }}
                    className="rounded-xl border border-stone-200/90 bg-[#faf9f6] p-4 flex flex-col justify-between hover:border-stone-300 hover:shadow-sm transition-shadow"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {t(UI_TEXT.common.demoTag, lang)}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white text-stone-700 border border-stone-200">
                          {s.category}
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-zinc-950 leading-snug">
                        {t(s.name, lang)}
                      </h3>
                      <p className="text-xs text-stone-600 mt-1 line-clamp-2">
                        {t(s.summary, lang)}
                      </p>

                      <p className="text-xs font-bold text-teal-700 mt-2 tabular-nums">
                        {t(s.amountLabel, lang)}
                      </p>

                      {isExpanded && (
                        <div className="mt-3 pt-2.5 border-t border-stone-200 text-xs text-stone-600 space-y-1">
                          <p className="font-semibold text-zinc-900">
                            Status:{" "}
                            {elig.status === "eligible"
                              ? "Likely Eligible (Demo)"
                              : elig.status === "partial"
                              ? "Complete profile to check"
                              : "Criteria mismatch"}
                          </p>
                          <p>Documents needed: {s.requiredDocuments.length}</p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedScholarship(s)}
                        className="w-full py-2 px-3 rounded-lg bg-zinc-900 hover:bg-teal-800 text-white text-xs font-semibold shadow-2xs transition focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                      >
                        {t(UI_TEXT.common.checkEligibility, lang)}
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedCardId(isExpanded ? null : s.id)}
                        className="w-full py-1.5 px-2 rounded-lg text-xs font-medium text-stone-600 hover:text-zinc-900 hover:bg-stone-200/60 inline-flex items-center justify-center gap-1 transition cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            Hide Quick Info <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            Quick Info <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </SurfaceCard>

          {/* Official Scholarship Portals */}
          <SurfaceCard delay={0.14} className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 tracking-tight">
                  Official Scholarship Sources{" "}
                  {profile.state === "West Bengal" ? "(Including West Bengal)" : ""}
                </h2>
                <p className="text-xs text-stone-500">
                  Indicative matches from NSP, AICTE, SVMCM, Aikyashree &amp; HDFC Parivartan
                </p>
              </div>
              <Link
                href="/scholarships"
                className="text-xs sm:text-sm font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
              >
                Explore Scholarships
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {officialScholarshipsPool.length === 0 ? (
              <p className="text-xs text-stone-600">
                No verified current match found for your filters. Visit{" "}
                <Link href="/scholarships" className="font-semibold text-teal-700 underline">
                  Find Scholarships
                </Link>{" "}
                to browse official NSP, State, and Corporate portals.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {officialScholarshipsPool.map(({ sch, match }) => (
                  <div
                    key={sch.id}
                    className="rounded-xl border border-stone-200 bg-[#faf9f6] p-4 flex flex-col justify-between hover:border-teal-300 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white text-zinc-800 border border-stone-200">
                          {sch.dataSourceType}
                        </span>
                        <span className="text-xs font-bold text-teal-700 tabular-nums">
                          {match.percentage}%
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-zinc-950 leading-snug">
                        {sch.title}
                      </h3>
                      <p className="text-xs text-stone-600 mt-1">{sch.provider}</p>
                    </div>
                    <Link
                      href="/scholarships"
                      className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                    >
                      Check Eligibility <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>

          {/* Personalised Internships & Jobs */}
          <SurfaceCard delay={0.16} className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 tracking-tight">
                  Personalised Internships &amp; Jobs
                </h2>
                <p className="text-xs text-stone-500 tabular-nums">
                  Saved: {savedScholarships.length} • Tracked Applications: {trackedCount}
                </p>
              </div>
              <Link
                href="/opportunities"
                className="text-xs sm:text-sm font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
              >
                Explore All Opportunities
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topIndianResearch && (
                <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-stone-200 text-zinc-800 uppercase">
                        OFFICIAL SOURCE
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {topIndianResearch.match.percentage}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950">
                      {topIndianResearch.opp.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {topIndianResearch.opp.organisation}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                  >
                    View Indian Programmes <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {liveInternship.loading ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 animate-pulse space-y-2">
                  <div className="h-4 w-32 bg-stone-200 rounded" />
                  <div className="h-4 w-3/4 bg-stone-200 rounded" />
                  <div className="h-3 w-1/2 bg-stone-100 rounded" />
                </div>
              ) : liveInternship.isLive && liveInternship.opp && topInternshipMatch ? (
                <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-100 text-teal-900 uppercase">
                        <Radio className="w-3 h-3" />
                        LIVE • Himalayas
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {topInternshipMatch.percentage}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950">
                      {liveInternship.opp.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {liveInternship.opp.organisation} • {liveInternship.opp.workMode}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                  >
                    View Live Internships <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold text-rose-800">
                      Live Internships Temporarily Unavailable
                    </p>
                    <p className="text-[11px] text-rose-700 mt-1">
                      {liveInternship.error || "Unable to reach Himalayas right now."}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-zinc-800 hover:underline inline-flex items-center gap-1"
                  >
                    Open Opportunities Page <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {liveJob.loading ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 animate-pulse space-y-2">
                  <div className="h-4 w-28 bg-stone-200 rounded" />
                  <div className="h-4 w-3/4 bg-stone-200 rounded" />
                </div>
              ) : liveJob.isLive && liveJob.opp && topLiveJobMatch ? (
                <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-100 text-teal-900 uppercase">
                        <Radio className="w-3 h-3" />
                        LIVE JOB • {liveJob.opp.sourceName}
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {topLiveJobMatch.percentage}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950">
                      {liveJob.opp.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {liveJob.opp.organisation} • {liveJob.opp.workMode}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                  >
                    Explore Live Jobs <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : topJob ? (
                <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-stone-200 text-zinc-800 uppercase">
                        OFFICIAL SOURCE • JOB
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {topJob.match.percentage}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950">
                      {topJob.opp.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {topJob.opp.organisation} • {topJob.opp.workMode}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                  >
                    Explore Career Portals <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : null}
            </div>
          </SurfaceCard>

          {/* Competitions You Might Like */}
          <SurfaceCard delay={0.18} className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 tracking-tight">
                  Competitions You Might Like
                </h2>
                <p className="text-xs text-stone-500">
                  Live hackathons (Devpost), Indian innovation challenges &amp; student ambassador programmes
                </p>
              </div>
              <Link
                href="/opportunities"
                className="text-xs sm:text-sm font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
              >
                Explore All Competitions
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {liveComp.loading ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 animate-pulse space-y-2">
                  <div className="h-4 w-28 bg-stone-200 rounded" />
                  <div className="h-4 w-3/4 bg-stone-200 rounded" />
                </div>
              ) : liveComp.isLive && liveComp.opp ? (
                <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-100 text-teal-900 uppercase">
                        <Radio className="w-3 h-3" />
                        LIVE API • Devpost
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {matchCompetition(profile, liveComp.opp).percentage}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950 leading-snug">
                      {liveComp.opp.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {liveComp.opp.eventDatesLabel || liveComp.opp.location}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                  >
                    View Live Hackathons <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold text-rose-800">
                      Live Hackathons Temporarily Unavailable
                    </p>
                    <p className="text-[11px] text-rose-700 mt-1">
                      {liveComp.error || "Devpost could not be reached right now."}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-zinc-800 hover:underline inline-flex items-center gap-1"
                  >
                    Open Competitions <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {topOfficialComp && (
                <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-stone-200 text-zinc-800 uppercase">
                        OFFICIAL DIRECTORY
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {topOfficialComp.match.percentage}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950 leading-snug">
                      {topOfficialComp.opp.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {topOfficialComp.opp.organisation}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                  >
                    Explore Official Portal <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {topAmbassador && (
                <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 border border-amber-200 text-amber-900 uppercase">
                        STUDENT AMBASSADOR
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {topAmbassador.match.percentage}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950 leading-snug">
                      {topAmbassador.opp.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {topAmbassador.opp.organisation}
                    </p>
                  </div>
                  <Link
                    href="/opportunities"
                    className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                  >
                    View Ambassador Programmes <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </SurfaceCard>

          {/* Unified Matched Feed */}
          <SurfaceCard delay={0.2} className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-800 mb-1">
                  <Layers className="w-3.5 h-3.5" />
                  Matched Opportunity Feed
                </div>
                <h2 className="text-lg font-bold text-zinc-950 tracking-tight">
                  Your Opportunity Feed
                </h2>
                <p className="text-xs text-stone-500">
                  Top diversified matches across scholarships, internships, jobs, hackathons, and leadership — preliminary guidance only.
                </p>
              </div>
              <Link
                href="/recommendations"
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-teal-800 px-3.5 py-2 text-xs font-semibold text-white shrink-0 transition"
              >
                Explore all recommendations
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {unifiedFeed.loading ? (
              <p className="text-xs text-stone-500 py-4">
                Ranking your personalised opportunities...
              </p>
            ) : unifiedFeed.error || unifiedFeed.items.length === 0 ? (
              <p className="text-xs text-stone-500 py-4">
                {unifiedFeed.error || "Open Recommendations to browse all matches."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {unifiedFeed.items.map((item) => {
                  const isSaved = savedScholarships.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-stone-200 bg-[#faf9f6] hover:border-stone-300 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-white border border-stone-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-800">
                            {item.category}
                          </span>
                          <span className="rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-bold text-teal-800 tabular-nums">
                            {item.match.percentage}% Match
                          </span>
                          <span className="rounded-md bg-stone-100 border border-stone-200 px-2 py-0.5 text-[10px] font-medium text-stone-700">
                            {item.dataSourceType}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-zinc-950 truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-stone-600 truncate">
                          {item.organisation} • {item.stipendOrReward}
                          {item.deadline ? ` • Deadline: ${item.deadline}` : ""}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {item.match.summary}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            toggleSaveScholarship(item.id);
                            showToast(
                              isSaved ? "Removed from saved" : "Saved opportunity",
                              item.title,
                              "info"
                            );
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer transition ${
                            isSaved
                              ? "bg-teal-50 text-teal-900 border-teal-300"
                              : "bg-white text-zinc-700 border-stone-200 hover:bg-stone-100"
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${isSaved ? "fill-teal-700 text-teal-700" : ""}`}
                          />
                          {isSaved ? "Saved" : "Save"}
                        </button>
                        {(item.applicationUrl || item.officialSourceUrl) && (
                          <a
                            href={item.applicationUrl || item.officialSourceUrl || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-zinc-900 hover:bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white transition"
                          >
                            Portal →
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SurfaceCard>

          {/* Recent Activity Section */}
          <SurfaceCard delay={0.22} className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-zinc-950 tracking-tight">
                Recent Activity
              </h2>
              <Link
                href="/progress"
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Full Progress →
              </Link>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activities.slice(0, 4).map((act) => (
                <li key={act.id}>
                  <Link
                    href={act.href}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[#faf9f6] hover:bg-stone-100 border border-stone-200/80 transition"
                  >
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 truncate">
                        {t(act.label, lang)}
                      </p>
                      <p className="text-[11px] text-stone-400 tabular-nums">{act.timestamp}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>

        {/* Right Column: Sticky Live Assistant Desk */}
        <div className="xl:col-span-4 xl:sticky xl:top-20">
          <AssistantWidget />
        </div>
      </div>
    </div>
  );
}
