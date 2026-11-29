"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  Printer,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import {
  COURSE_OPTIONS,
  INCOME_OPTIONS,
  INSTITUTION_OPTIONS,
  STATE_OPTIONS,
  YEAR_OPTIONS,
} from "@/lib/scholarships";
import { matchNormalizedScholarship } from "@/lib/scholarships/matcher";
import {
  getPlainLanguageSummary,
  PRE_APPLICATION_MISTAKES,
} from "@/lib/scholarships/guidance";
import { useApp } from "@/context/AppContext";
import { NormalizedScholarship, StudentProfile } from "@/types";

const INITIAL_DESK_PROFILE: StudentProfile = {
  name: "",
  course: "B.Tech",
  year: "1st Year",
  institutionType: "Government",
  annualIncome: "Below ₹2.5 Lakh",
  state: "West Bengal",
  category: "General",
  firstGen: false,
  skills: "",
};

export default function HelpdeskPage() {
  const { lang, showToast } = useApp();
  const [deskProfile, setDeskProfile] =
    useState<StudentProfile>(INITIAL_DESK_PROFILE);
  const [includeVerify, setIncludeVerify] = useState(false);
  const [scholarships, setScholarships] = useState<NormalizedScholarship[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/scholarships")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.scholarships)) {
          setScholarships(data.scholarships.filter((s: NormalizedScholarship) => !s.isDemo));
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const results = useMemo(() => {
    return scholarships
      .map((sch) => ({
        sch,
        match: matchNormalizedScholarship(deskProfile, sch),
      }))
      .filter(({ match }) =>
        includeVerify
          ? match.status === "INDICATIVE_MATCH" ||
            match.status === "NEEDS_VERIFICATION"
          : match.status === "INDICATIVE_MATCH"
      )
      .sort((a, b) => b.match.percentage - a.match.percentage);
  }, [scholarships, deskProfile, includeVerify]);

  const handleCopySlip = async () => {
    const lines = [
      `FormSaathi Helpdesk Slip (${deskProfile.state} | ${deskProfile.course} ${deskProfile.year} | ${deskProfile.category} | ${deskProfile.annualIncome})`,
      "",
      ...results.slice(0, 8).map(({ sch }, idx) => {
        const s3 = getPlainLanguageSummary(sch, lang);
        return `${idx + 1}. ${sch.title} (${s3.howMuch})\n   Docs: ${s3.exactDocs.join(", ")}\n   Portal: ${sch.applicationUrl || sch.officialSourceUrl}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showToast("Student slip copied", "Ready to paste on WhatsApp or print.", "success");
    } catch {
      showToast("Copy failed", "Use Print Slip instead.", "warning");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Building2 className="w-3.5 h-3.5" />
            Cyber Café &amp; College Helpdesk Mode
          </div>
          <h1 className="text-2xl font-extrabold">
            20-Second Student Eligibility Desk
          </h1>
          <p className="text-xs sm:text-sm text-indigo-100">
            Check eligibility for walk-in students without affecting your personal account. Print or copy an exact document slip in seconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDeskProfile(INITIAL_DESK_PROFILE)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Student
          </button>
          <button
            type="button"
            onClick={() => void handleCopySlip()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Slip
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white text-indigo-950 hover:bg-indigo-50 px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Slip
          </button>
        </div>
      </div>

      {/* Fast 6-Field Intake Bar */}
      <section className="rounded-3xl bg-white border border-indigo-100 p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-indigo-950 mb-1">
              State / Domicile
            </label>
            <select
              value={deskProfile.state}
              onChange={(e) =>
                setDeskProfile((p) => ({ ...p, state: e.target.value }))
              }
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 px-3 py-2 text-sm font-medium"
            >
              {STATE_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-950 mb-1">
              Course / Degree
            </label>
            <select
              value={deskProfile.course}
              onChange={(e) =>
                setDeskProfile((p) => ({ ...p, course: e.target.value }))
              }
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 px-3 py-2 text-sm font-medium"
            >
              {COURSE_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-950 mb-1">
              Academic Year
            </label>
            <select
              value={deskProfile.year}
              onChange={(e) =>
                setDeskProfile((p) => ({ ...p, year: e.target.value }))
              }
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 px-3 py-2 text-sm font-medium"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-950 mb-1">
              Family Annual Income
            </label>
            <select
              value={deskProfile.annualIncome}
              onChange={(e) =>
                setDeskProfile((p) => ({ ...p, annualIncome: e.target.value }))
              }
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 px-3 py-2 text-sm font-medium"
            >
              {INCOME_OPTIONS.map((inc) => (
                <option key={inc.value} value={inc.value}>
                  {inc.value}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-950 mb-1">
              Category
            </label>
            <select
              value={deskProfile.category}
              onChange={(e) =>
                setDeskProfile((p) => ({
                  ...p,
                  category: e.target.value as StudentProfile["category"],
                }))
              }
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 px-3 py-2 text-sm font-medium"
            >
              {["General", "OBC", "SC", "ST", "EWS"].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-950 mb-1">
              Institution Type
            </label>
            <select
              value={deskProfile.institutionType}
              onChange={(e) =>
                setDeskProfile((p) => ({
                  ...p,
                  institutionType: e.target.value as StudentProfile["institutionType"],
                }))
              }
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 px-3 py-2 text-sm font-medium"
            >
              {INSTITUTION_OPTIONS.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-600">
            {loading
              ? "Loading official schemes..."
              : `Found ${results.length} matching official schemes for this student`}
          </p>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-950 cursor-pointer">
            <input
              type="checkbox"
              checked={includeVerify}
              onChange={(e) => setIncludeVerify(e.target.checked)}
              className="rounded border-indigo-300 text-indigo-600"
            />
            Include &ldquo;Verify on Portal&rdquo; schemes
          </label>
        </div>
      </section>

      {/* Printable Results */}
      {results.length === 0 && !loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          No 100% matches found for this combination. Try enabling &ldquo;Include Verify on Portal schemes&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {results.map(({ sch, match }) => {
            const s3 = getPlainLanguageSummary(sch, lang);
            return (
              <div
                key={sch.id}
                className="rounded-2xl bg-white border border-indigo-100 p-5 shadow-xs space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" />
                        {match.percentage}% Match
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {sch.provider}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-indigo-950">
                      {sch.title}
                    </h2>
                  </div>

                  {sch.applicationUrl && (
                    <a
                      href={sch.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shrink-0 self-start"
                    >
                      Open Portal
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <li>
                    <strong className="text-indigo-950 block">Benefit:</strong>
                    {s3.howMuch}
                  </li>
                  <li>
                    <strong className="text-indigo-950 block">Eligibility:</strong>
                    {s3.whoQualifies}
                  </li>
                  <li>
                    <strong className="text-indigo-950 block">
                      Documents to Collect:
                    </strong>
                    {s3.exactDocs.join(", ")}
                  </li>
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Desk Quick Rejection Checklist */}
      <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-4 text-xs text-rose-900 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Operator Verification Checklist:</p>
          <p className="mt-0.5">
            {PRE_APPLICATION_MISTAKES.map((m) => m.title[lang]).join(" • ")}
          </p>
        </div>
      </div>
    </div>
  );
}
