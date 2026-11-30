"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  COURSE_OPTIONS,
  INCOME_OPTIONS,
  INSTITUTION_OPTIONS,
  SCHOLARSHIPS,
  STATE_OPTIONS,
  YEAR_OPTIONS,
  evaluateEligibility,
} from "@/lib/scholarships";
import { matchNormalizedScholarship } from "@/lib/scholarships/matcher";
import {
  evaluateDocumentReadiness,
  getPlainLanguageSummary,
} from "@/lib/scholarships/guidance";
import { NormalizedScholarship, StudentProfile } from "@/types";
import { t, UI_TEXT } from "@/lib/i18n";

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
    setSelectedScholarship,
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

  const matchedDemoScholarships = SCHOLARSHIPS.filter(
    (s) => evaluateEligibility(draft, s, lang).status === "eligible"
  );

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

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-100 px-3 py-1 text-xs font-bold text-indigo-700 mb-1.5">
            <Clock className="w-3.5 h-3.5" />
            60-Second Eligibility Quiz
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-indigo-950">
            {t(UI_TEXT.nav.eligibility, lang)}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Answer 6 quick questions to see scholarships matching your profile — no 5-page PDFs required.
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rounded-2xl bg-white border border-indigo-100 p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold text-indigo-950 mb-2">
          <span>
            {completed ? "Assessment Complete" : `Step ${step + 1} of ${steps.length}`}
          </span>
          <span className="text-indigo-600">{progressPct}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-indigo-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {!completed ? (
        <section className="rounded-3xl bg-white border border-indigo-100 shadow-sm p-6 sm:p-8 space-y-6">
          <h2 className="text-lg sm:text-xl font-bold text-indigo-950">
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
                  className={`p-3.5 rounded-2xl border text-left text-sm font-semibold transition flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer ${
                    selected
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-md"
                      : "bg-indigo-50/50 hover:bg-indigo-100/70 text-indigo-950 border-indigo-100"
                  }`}
                >
                  <span>{opt}</span>
                  {selected && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            {step < steps.length - 1 ? (
              <button
                type="button"
                disabled={!draft[currentStep.key]}
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-bold shadow-sm cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!draft[currentStep.key]}
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-40 text-white text-sm font-bold shadow-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                See Matched Scholarships
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="space-y-5">
          <div className="rounded-3xl bg-gradient-to-r from-emerald-50 to-indigo-50 border border-emerald-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-indigo-950">
                {!user
                  ? `Demo Match: ${matchedDemoScholarships.length} Demonstration Scholarships`
                  : loadingLive
                  ? "Checking official & live scholarships..."
                  : `${evaluatedLive.length} Official & Verified Scholarships Matched`}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {draft.course} • {draft.year} • {draft.institutionType} •{" "}
                {draft.annualIncome} • {draft.state} • {draft.category}
              </p>
              <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Indicative results saved to your profile. Always verify final rules on official portals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setExactMatchOnly((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  exactMatchOnly
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {exactMatchOnly ? "100% Match Mode: ON" : "Showing All Possible"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompleted(false);
                  setStep(0);
                }}
                className="px-4 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-indigo-800 hover:bg-indigo-50 cursor-pointer"
              >
                Re-check
              </button>
            </div>
          </div>

          {!user && (
            <div className="rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-indigo-950">
              <p>
                <strong>Guest Demo Mode:</strong> Showing demonstration scholarships only. Sign in to check your eligibility against all real official &amp; CSR scholarships.
              </p>
              <Link
                href="/login?next=/eligibility"
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shrink-0 self-start sm:self-auto"
              >
                Sign In for Real Schemes
              </Link>
            </div>
          )}

          {/* Official / Live Matched Scholarships (Signed-in only) */}
          {user && evaluatedLive.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Official &amp; Verified Scholarships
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
                      className="rounded-2xl bg-white border border-indigo-100 p-5 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                              {sch.dataSourceType}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              {match.percentage}% Match
                            </span>
                            {docReadiness.totalCount > 0 && (
                              <Link
                                href="/documents"
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  docReadiness.isReady
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border border-amber-200"
                                }`}
                              >
                                {docReadiness.isReady
                                  ? `Ready (${docReadiness.readyCount}/${docReadiness.totalCount} docs)`
                                  : `Docs: ${docReadiness.readyCount}/${docReadiness.totalCount}`}
                              </Link>
                            )}
                          </div>
                          <h4 className="font-bold text-base text-indigo-950">
                            {sch.title}
                          </h4>
                          <p className="text-xs text-slate-500">{sch.provider}</p>
                        </div>

                        {sch.applicationUrl && (
                          <a
                            href={sch.applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shrink-0 self-start"
                          >
                            Official Portal
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      <ul className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1 text-xs text-slate-700">
                        <li>
                          <strong className="text-indigo-950">How much you get:</strong>{" "}
                          {summary3.howMuch}
                        </li>
                        <li>
                          <strong className="text-indigo-950">Who qualifies:</strong>{" "}
                          {summary3.whoQualifies}
                        </li>
                        <li>
                          <strong className="text-indigo-950">Exact documents needed:</strong>{" "}
                          {summary3.exactDocs.join(", ")}
                        </li>
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Demo Matched Scholarships (Guest only) */}
          {!user && matchedDemoScholarships.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Practice / Demonstration Scholarships
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {matchedDemoScholarships.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl bg-white border border-indigo-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        DEMO
                      </span>
                      <h4 className="font-bold text-sm text-indigo-950 mt-1">
                        {t(s.name, lang)}
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {t(s.amountLabel, lang)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedScholarship(s)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      {t(UI_TEXT.common.viewDetails, lang)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
