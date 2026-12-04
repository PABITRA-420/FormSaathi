"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  ExternalLink,
  Clock,
  ShieldCheck,
  Lock,
  LogIn,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  COURSE_OPTIONS,
  INCOME_OPTIONS,
  INSTITUTION_OPTIONS,
  STATE_OPTIONS,
  YEAR_OPTIONS,
} from "@/lib/scholarships";
import { matchNormalizedScholarship } from "@/lib/scholarships/matcher";
import {
  evaluateDocumentReadiness,
  getPlainLanguageSummary,
} from "@/lib/scholarships/guidance";
import { NormalizedScholarship, StudentProfile } from "@/types";
import { t, tf, UI_TEXT } from "@/lib/i18n";

const CATEGORY_OPTIONS: Array<StudentProfile["category"]> = [
  "General",
  "OBC",
  "SC",
  "ST",
  "EWS",
];

export default function EligibilityPage() {
  const {
    lang,
    user,
    profile,
    checkedDocs,
    updateProfile,
    showToast,
    logActivity,
  } = useApp();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [completed, setCompleted] = useState(false);
  const [exactMatchOnly, setExactMatchOnly] = useState(true);
  const [liveScholarships, setLiveScholarships] = useState<NormalizedScholarship[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/scholarships")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.scholarships)) {
          setLiveScholarships(data.scholarships);
        }
        setLoadingLive(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingLive(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const steps = [
    {
      key: "course" as const,
      question:
        lang === "hi"
          ? "1. आप कौन सा पाठ्यक्रम (कोर्स) पढ़ रहे हैं?"
          : lang === "bn"
          ? "১. আপনি কোন কোর্সে পড়াশোনা করছেন?"
          : "1. What course are you studying?",
      options: COURSE_OPTIONS,
    },
    {
      key: "year" as const,
      question:
        lang === "hi"
          ? "2. आप किस वर्ष में हैं?"
          : lang === "bn"
          ? "২. আপনি কোন বর্ষে পড়ছেন?"
          : "2. Which year are you in?",
      options: YEAR_OPTIONS,
    },
    {
      key: "institutionType" as const,
      question:
        lang === "hi"
          ? "3. आपके संस्थान का प्रकार क्या है?"
          : lang === "bn"
          ? "৩. আপনার প্রতিষ্ঠানের ধরন কী?"
          : "3. What is your institution type?",
      options: INSTITUTION_OPTIONS as string[],
    },
    {
      key: "annualIncome" as const,
      question:
        lang === "hi"
          ? "4. आपके परिवार की अनुमानित वार्षिक आय क्या है?"
          : lang === "bn"
          ? "৪. আপনার পরিবারের আনুমানিক বার্ষিক আয় কত?"
          : "4. What is your approximate family income?",
      options: INCOME_OPTIONS.map((i) => i.value),
    },
    {
      key: "state" as const,
      question:
        lang === "hi"
          ? "5. आप किस राज्य में रहते हैं?"
          : lang === "bn"
          ? "৫. আপনি কোন রাজ্যে থাকেন?"
          : "5. Which state do you live in?",
      options: STATE_OPTIONS,
    },
    {
      key: "category" as const,
      question:
        lang === "hi"
          ? "6. आपकी श्रेणी (कैटेगरी) क्या है?"
          : lang === "bn"
          ? "৬. আপনার ক্যাটাগরি কী?"
          : "6. What is your social category?",
      options: CATEGORY_OPTIONS as string[],
    },
  ];

  const currentStep = steps[step];
  const progressPct = completed ? 100 : Math.round(((step + 1) / steps.length) * 100);

  const handleSelectOption = (val: string) => {
    setDraft((prev) => ({ ...prev, [currentStep.key]: val }));
  };

  const handleFinish = () => {
    updateProfile(draft);
    setCompleted(true);
    logActivity(
      {
        en: "Completed 60-second Eligibility Quiz",
        hi: "60-सेकंड पात्रता क्विज़ पूरा किया",
        bn: "৬০-সেকেন্ডের যোগ্যতা যাচাই কুইজ সম্পন্ন করেছেন",
      },
      "/eligibility"
    );
    showToast("Eligibility Checked", "Showing your matched scholarships.", "success");
  };

  const evaluatedLive = liveScholarships
    .filter((s) => !s.isDemo)
    .map((sch) => ({
      sch,
      match: matchNormalizedScholarship(draft, sch),
    }))
    .filter(({ match }) =>
      exactMatchOnly
        ? match.status === "INDICATIVE_MATCH"
        : match.status === "INDICATIVE_MATCH" ||
          match.status === "NEEDS_VERIFICATION" ||
          match.status === "NEEDS_INFORMATION"
    )
    .sort((a, b) => b.match.percentage - a.match.percentage);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="rounded-2xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 shadow-sm p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400 flex items-center justify-center mx-auto border border-stone-200 dark:border-zinc-800">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-950 dark:text-zinc-50">
              {t(UI_TEXT.eligibility.signInTitle, lang)}
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
              {t(UI_TEXT.eligibility.signInDesc, lang)}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/login?next=/eligibility"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 px-6 py-3 text-sm font-bold text-white shadow-md"
            >
              <LogIn className="w-4 h-4" />
              {t(UI_TEXT.eligibility.signInBtn, lang)}
            </Link>
            <Link
              href="/scholarships"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#131316] hover:bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-zinc-300"
            >
              {t(UI_TEXT.eligibility.browseDemoBtn, lang)}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 dark:bg-teal-950/50 border border-stone-200 dark:border-zinc-800 px-3 py-1 text-xs font-bold text-teal-700 dark:text-teal-400 mb-1.5">
            <Clock className="w-3.5 h-3.5" />
            {t(UI_TEXT.eligibility.badge, lang)}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-zinc-50">
            {t(UI_TEXT.nav.eligibility, lang)}
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1">
            {t(UI_TEXT.eligibility.subtitle, lang)}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold text-zinc-950 dark:text-zinc-50 mb-2">
          <span>
            {completed
              ? t(UI_TEXT.eligibility.assessmentComplete, lang)
              : tf(UI_TEXT.eligibility.stepOf, lang, { step: step + 1, total: steps.length })}
          </span>
          <span className="text-teal-700 dark:text-teal-400">{progressPct}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-stone-100 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {!completed ? (
        <section className="rounded-2xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 shadow-sm p-6 sm:p-8 space-y-6">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-zinc-50">
            {currentStep.question}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentStep.options.map((opt) => {
              const selected = draft[currentStep.key] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className={`p-3.5 rounded-2xl border text-left text-sm font-semibold transition flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer ${
                    selected
                      ? "bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 text-white border-transparent shadow-md"
                      : "bg-stone-50 dark:bg-zinc-900 hover:bg-stone-100 text-zinc-950 dark:text-zinc-50 border-stone-200 dark:border-zinc-800"
                  }`}
                >
                  <span>{opt}</span>
                  {selected && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-zinc-800/80">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-zinc-400 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {t(UI_TEXT.eligibility.back, lang)}
            </button>

            {step < steps.length - 1 ? (
              <button
                type="button"
                disabled={!draft[currentStep.key]}
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 disabled:opacity-40 text-white text-sm font-bold shadow-sm cursor-pointer"
              >
                {t(UI_TEXT.eligibility.next, lang)}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!draft[currentStep.key]}
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-sm font-bold shadow-sm cursor-pointer"
              >
                <BadgeCheck className="w-4 h-4" />
                {t(UI_TEXT.eligibility.seeMatches, lang)}
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="space-y-5">
          <div className="rounded-2xl bg-teal-50/70 border border-emerald-200 dark:border-emerald-800/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50">
                {loadingLive
                  ? t(UI_TEXT.eligibility.checkingLive, lang)
                  : tf(UI_TEXT.eligibility.matchedCount, lang, { count: evaluatedLive.length })}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-1">
                {draft.course} • {draft.year} • {draft.institutionType} •{" "}
                {draft.annualIncome} • {draft.state} • {draft.category}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {t(UI_TEXT.eligibility.indicativeSaved, lang)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setExactMatchOnly((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  exactMatchOnly
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white dark:bg-[#131316] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-slate-50"
                }`}
              >
                {exactMatchOnly
                  ? t(UI_TEXT.eligibility.exactMatchOn, lang)
                  : t(UI_TEXT.eligibility.showAllPossible, lang)}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompleted(false);
                  setStep(0);
                }}
                className="px-4 py-2 rounded-xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-stone-100 cursor-pointer"
              >
                {t(UI_TEXT.eligibility.recheck, lang)}
              </button>
            </div>
          </div>

          {/* Official / Live Matched Scholarships (Signed-in only) */}
          {evaluatedLive.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                {t(UI_TEXT.eligibility.officialVerifiedHeading, lang)}
              </h3>
              <div className="grid grid-cols-1 gap-4">
                {evaluatedLive.map(({ sch, match }) => {
                  const summary3 = getPlainLanguageSummary(sch, lang);
                  const docReadiness = evaluateDocumentReadiness(
                    summary3.exactDocs,
                    checkedDocs
                  );
                  return (
                    <div
                      key={sch.id}
                      className="rounded-2xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 p-5 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 dark:bg-zinc-800 text-teal-800 dark:text-teal-300">
                              {sch.dataSourceType}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:text-emerald-300">
                              {tf(UI_TEXT.eligibility.matchLabel, lang, { pct: match.percentage })}
                            </span>
                            {docReadiness.totalCount > 0 && (
                              <Link
                                href="/documents"
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  docReadiness.isReady
                                    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60"
                                    : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 border border-amber-200 dark:border-amber-800/60"
                                }`}
                              >
                                {docReadiness.isReady
                                  ? tf(UI_TEXT.eligibility.readyDocsBadge, lang, {
                                      ready: docReadiness.readyCount,
                                      total: docReadiness.totalCount,
                                    })
                                  : tf(UI_TEXT.eligibility.docsCountBadge, lang, {
                                      ready: docReadiness.readyCount,
                                      total: docReadiness.totalCount,
                                    })}
                              </Link>
                            )}
                          </div>
                          <h4 className="font-bold text-base text-zinc-950 dark:text-zinc-50">
                            {sch.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-zinc-400">{sch.provider}</p>
                        </div>

                        {sch.applicationUrl && (
                          <a
                            href={sch.applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 text-white text-xs font-bold shrink-0 self-start"
                          >
                            {t(UI_TEXT.eligibility.officialPortal, lang)}
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      <ul className="rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800/80 p-3 space-y-1 text-xs text-slate-700 dark:text-zinc-300">
                        <li>
                          <strong className="text-zinc-950 dark:text-zinc-50">{t(UI_TEXT.eligibility.howMuch, lang)}</strong>{" "}
                          {summary3.howMuch}
                        </li>
                        <li>
                          <strong className="text-zinc-950 dark:text-zinc-50">{t(UI_TEXT.eligibility.whoQualifies, lang)}</strong>{" "}
                          {summary3.whoQualifies}
                        </li>
                        <li>
                          <strong className="text-zinc-950 dark:text-zinc-50">{t(UI_TEXT.eligibility.exactDocs, lang)}</strong>{" "}
                          {summary3.exactDocs.join(", ")}
                        </li>
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </section>
      )}
    </div>
  );
}
