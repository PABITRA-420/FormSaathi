"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  Crown,
  FileText,
  Lock,
  Printer,
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

export default function ProStudioPage() {
  const { isPro, setPlan, profile, lang, showToast } = useApp();

  // SOP Studio state
  const [schemeName, setSchemeName] = useState("SVMCM / Merit-cum-Means Scholarship");
  const [achievement, setAchievement] = useState(
    "maintained consistent academic performance and actively participated in technical/community projects"
  );
  const [financialContext, setFinancialContext] = useState(
    "my family has limited annual income, and tuition plus study material costs are a major challenge"
  );
  const [careerGoal, setCareerGoal] = useState(
    "complete my degree without financial disruption and contribute to India's engineering and social sector"
  );
  const [sopLang, setSopLang] = useState<"en" | "hi" | "bn">(lang);

  const generatedSop = useMemo(() => {
    const studentName = profile.name || "a dedicated student";
    const course = profile.course || "undergraduate";
    const branch = profile.branch ? ` in ${profile.branch}` : "";
    const inst = profile.collegeName || `a ${profile.institutionType || "recognised"} institution`;
    const state = profile.state || "India";

    if (sopLang === "hi") {
      return `महोदय/महोदया,\n\nमैं ${studentName}, ${state} से ${course}${branch} (${profile.year || "वर्तमान वर्ष"}) का/की छात्र/छात्रा हूँ और वर्तमान में ${inst} में अध्ययनरत हूँ। मैं ${schemeName} के लिए अपना आवेदन प्रस्तुत कर रहा/रही हूँ।\n\nअपनी शैक्षणिक यात्रा के दौरान मैंने ${achievement}। हालाँकि, ${financialContext}।\n\nयह छात्रवृत्ति मुझे बिना किसी आर्थिक बाधा के अपनी पढ़ाई जारी रखने में मदद करेगी। मेरा लक्ष्य है कि मैं ${careerGoal}।\n\nभवदीय,\n${profile.name || "आवेदक"}`;
    }
    if (sopLang === "bn") {
      return `মহাশয়/মহাশয়া,\n\nআমি ${studentName}, ${state}-এর ${inst}-এ ${course}${branch} (${profile.year || "চলতি বর্ষ"})-এর একজন শিক্ষার্থী। আমি ${schemeName}-এর জন্য বিনীতভাবে আবেদন করছি।\n\nআমার শিক্ষাজীবনে আমি ${achievement}। তবে, ${financialContext}।\n\nএই বৃত্তি আমাকে আর্থিক দুশ্চিন্তা ছাড়াই পড়াশোনা চালিয়ে যেতে সাহায্য করবে। আমার লক্ষ্য হলো ${careerGoal}।\n\nবিনীত,\n${profile.name || "আবেদনকারী"}`;
    }

    return `Dear Selection Committee,\n\nI am ${studentName}, a ${profile.year || "current"} ${course}${branch} student at ${inst} in ${state}. I am writing to apply for the ${schemeName}.\n\nThroughout my academic journey, I have ${achievement}. However, ${financialContext}.\n\nReceiving this scholarship will significantly ease my financial burden and allow me to focus fully on my studies and skill development. My goal is to ${careerGoal}.\n\nThank you for considering my application.\n\nSincerely,\n${profile.name || "Applicant"}`;
  }, [schemeName, achievement, financialContext, careerGoal, sopLang, profile]);

  const wordCount = generatedSop.trim().split(/\s+/).filter(Boolean).length;

  const suggestedSkills = useMemo(() => {
    const branch = (profile.branch || "").toLowerCase();
    const existing = (profile.skills || "").toLowerCase();
    const pool =
      branch.includes("ece") || branch.includes("eee") || branch.includes("vlsi")
        ? ["Verilog / SystemVerilog", "Embedded C", "FPGA Prototyping", "Digital Electronics", "PCB Design"]
        : branch.includes("cs") || branch.includes("it") || branch.includes("software")
        ? ["TypeScript / JavaScript", "React / Next.js", "SQL & Databases", "Git & GitHub", "Data Structures"]
        : ["MS Excel / Data Analysis", "Technical Writing", "Communication", "Domain Mini-Projects", "Git / Portfolio"];

    return pool.map((skill) => ({
      skill,
      hasIt: existing.includes(skill.toLowerCase().split(" ")[0]),
    }));
  }, [profile.branch, profile.skills]);

  const handleCopySop = async () => {
    try {
      await navigator.clipboard.writeText(generatedSop);
      showToast("Statement copied", `${wordCount} words ready to paste.`, "success");
    } catch {
      showToast("Copy failed", "Please select and copy manually.", "warning");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 px-3 py-1 text-xs font-bold text-amber-200">
              <Crown className="w-3.5 h-3.5" />
              FormSaathi Pro Studio
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {isPro
                ? "Pro Studio Unlocked"
                : "Upgrade to FormSaathi Pro"}
            </h1>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Core scholarship discovery is always free. FormSaathi Pro unlocks SOP &amp; financial-need drafting, 1-click browser document compression, fresher resume snapshots, and Helpdesk Pro tools.
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                isPro
                  ? "bg-emerald-400/20 text-emerald-200 border border-emerald-300/30"
                  : "bg-white/10 text-indigo-100 border border-white/20"
              }`}
            >
              Current Plan: {isPro ? "PRO ACTIVE (PREVIEW)" : "FREE"}
            </span>
            <button
              type="button"
              onClick={() => {
                const next = isPro ? "free" : "pro";
                setPlan(next);
                showToast(
                  next === "pro" ? "Pro Preview Activated" : "Switched to Free Plan",
                  next === "pro"
                    ? "All Pro tools are now unlocked on this device."
                    : "Pro-only tools are now locked.",
                  "info"
                );
              }}
              className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold shadow-md cursor-pointer transition ${
                isPro
                  ? "bg-white/15 hover:bg-white/25 text-white border border-white/25"
                  : "bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950"
              }`}
            >
              <Zap className="w-4 h-4" />
              {isPro ? "Switch to Free Plan" : "Activate Pro Preview (Free MVP)"}
            </button>
          </div>
        </div>
      </section>

      {/* Free vs Pro Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Free Forever</h2>
            <span className="text-sm font-bold text-slate-600">₹0</span>
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              All official &amp; live scholarships, internships, jobs &amp; hackathons
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              60-second eligibility quiz, 3-bullet summaries &amp; rejection shield
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              1-click .ics &amp; Google Calendar reminders + renewal tracker
            </li>
          </ul>
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-600" />
              FormSaathi Pro
            </h2>
            <span className="text-sm font-extrabold text-indigo-700">₹199 / year</span>
          </div>
          <ul className="space-y-2 text-xs text-indigo-950/90">
            <li className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              SOP &amp; Financial-Need Statement Studio (EN / HI / BN)
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              1-Click Browser Photo &amp; Scan Auto-Compressor (on /documents)
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              Helpdesk Pro: Café/College Branding, Shift History &amp; Batch CSV
            </li>
          </ul>
        </div>
      </section>

      {/* Pro Tool 1: SOP & Financial-Need Statement Studio */}
      <section className="rounded-3xl bg-white border border-indigo-100 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-indigo-950 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              SOP &amp; Financial-Need Statement Studio
            </h2>
            <p className="text-xs text-slate-500">
              Generate a structured scholarship statement tailored to your profile.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 self-start">
            PRO ONLY
          </span>
        </div>

        {!isPro ? (
          <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-8 text-center space-y-3">
            <Lock className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-800">
              SOP &amp; Financial-Need Statement Studio is a Pro feature
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Activate the Pro Preview above to test instant multilingual SOP generation for Tata, Reliance, SVMCM, and research fellowships.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 space-y-3">
              <div>
                <label className="block text-xs font-bold text-indigo-950 mb-1">
                  Target Scholarship / Fellowship
                </label>
                <input
                  type="text"
                  value={schemeName}
                  onChange={(e) => setSchemeName(e.target.value)}
                  className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-950 mb-1">
                  Key Academic / Project Achievement
                </label>
                <textarea
                  rows={2}
                  value={achievement}
                  onChange={(e) => setAchievement(e.target.value)}
                  className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-950 mb-1">
                  Financial Need / Family Context
                </label>
                <textarea
                  rows={2}
                  value={financialContext}
                  onChange={(e) => setFinancialContext(e.target.value)}
                  className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-indigo-950 mb-1">
                    Career Goal
                  </label>
                  <input
                    type="text"
                    value={careerGoal}
                    onChange={(e) => setCareerGoal(e.target.value)}
                    className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-950 mb-1">
                    Output Language
                  </label>
                  <select
                    value={sopLang}
                    onChange={(e) => setSopLang(e.target.value as "en" | "hi" | "bn")}
                    className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-xs bg-white"
                  >
                    <option value="en">English</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                    <option value="bn">বাংলা (Bengali)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl bg-indigo-50/50 border border-indigo-100 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-indigo-950">Generated Draft</span>
                <span className="font-semibold text-indigo-700">{wordCount} words</span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 leading-relaxed flex-1">
                {generatedSop}
              </pre>
              <button
                type="button"
                onClick={() => void handleCopySop()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Statement
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Pro Tool 2: Fresher Resume & Skill-Gap Snapshot */}
      <section className="rounded-3xl bg-white border border-indigo-100 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-indigo-950 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-indigo-600" />
              Fresher Resume &amp; Skill-Gap Snapshot
            </h2>
            <p className="text-xs text-slate-500">
              Auto-built from your saved profile for internships and entry-level jobs.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 self-start">
            PRO ONLY
          </span>
        </div>

        {!isPro ? (
          <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-8 text-center space-y-2">
            <Lock className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-800">
              Resume &amp; Skill-Gap Snapshot requires Pro
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 p-5 space-y-2 bg-white">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {profile.name || "Student Name (Update in My Profile)"}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {profile.course || "Degree"} {profile.branch ? `• ${profile.branch}` : ""} •{" "}
                    {profile.year || "Year"} • {profile.state || "India"}
                  </p>
                  {profile.collegeName && (
                    <p className="text-xs text-slate-500">{profile.collegeName}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>
              <div className="text-xs space-y-1.5 pt-1">
                <p>
                  <strong className="text-indigo-950">Skills:</strong>{" "}
                  {profile.skills || "Add your skills in My Profile to populate this resume."}
                </p>
                <p>
                  <strong className="text-indigo-950">Target Roles:</strong>{" "}
                  {profile.preferredCategories?.join(", ") || "Internships, Entry-Level Roles, Research"}
                </p>
                <Link
                  href="/profile"
                  className="inline-block text-indigo-600 font-bold hover:underline pt-1"
                >
                  Edit Profile Details →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-violet-50/60 border border-violet-100 p-4 space-y-2.5">
              <p className="text-xs font-bold text-violet-950">
                Recommended Skills for {profile.branch || "Your Branch"}
              </p>
              <ul className="space-y-1.5 text-xs">
                {suggestedSkills.map((item) => (
                  <li key={item.skill} className="flex items-center justify-between">
                    <span className="text-slate-700">{item.skill}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.hasIt
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.hasIt ? "On Profile" : "Add / Learn"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
