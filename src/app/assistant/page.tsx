"use client";

import React from "react";
import { Sparkles, ShieldCheck, MessageSquare } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AssistantWidget } from "@/components/AssistantWidget";
import { t, UI_TEXT } from "@/lib/i18n";
import { Language } from "@/types";

const SAMPLE_PROMPTS: Record<Language, string[]> = {
  en: [
    "I am a 3rd year B.Tech ECE student in a Government college, West Bengal.",
    "How do I avoid scholarship rejection and NPCI DBT issues?",
    "Show closing soon opportunities for me.",
    "Switch to Hindi.",
  ],
  hi: [
    "मैं बीटेक तीसरे वर्ष ECE का छात्र हूँ, सरकारी कॉलेज, आय 2 लाख, उत्तर प्रदेश।",
    "छात्रवृत्ति अस्वीकृत होने और NPCI DBT से कैसे बचें?",
    "मेरे लिए छात्रवृत्ति और दस्तावेज़ सूची दिखाएं।",
    "Switch to Bengali.",
  ],
  bn: [
    "আমি বি.টেক ২য় বর্ষে সরকারি কলেজে পড়ি, আয় ২ লক্ষ, পশ্চিমবঙ্গ।",
    "বৃত্তি বাতিল হওয়া ও NPCI DBT সমস্যা কীভাবে এড়াব?",
    "আমার জন্য সেরা বৃত্তি ও নথিপত্রের তালিকা দেখাও।",
    "Switch to English.",
  ],
};

export default function AssistantPage() {
  const { lang, sendMessage, profile } = useApp();
  const notSet = t(UI_TEXT.voice.notSetYet, lang);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-indigo-950">
          {t(UI_TEXT.nav.assistant, lang)}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {t(UI_TEXT.voice.pageSubtitle, lang)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <AssistantWidget fullHeight />
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-3xl bg-white border border-indigo-100 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              {t(UI_TEXT.voice.tryAsking, lang)}
            </h2>
            <div className="space-y-2">
              {SAMPLE_PROMPTS[lang].map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendMessage(p)}
                  className="w-full text-left p-3 rounded-2xl bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-100 text-xs font-medium text-indigo-950 transition cursor-pointer"
                >
                  &ldquo;{p}&rdquo;
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100 p-5 space-y-2">
            <h2 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600" />
              {t(UI_TEXT.voice.detectedContext, lang)}
            </h2>
            <ul className="text-xs text-slate-700 space-y-1">
              <li>{t(UI_TEXT.voice.ctxCourse, lang)}: {profile.course || notSet}</li>
              <li>{t(UI_TEXT.voice.ctxBranch, lang)}: {profile.branch || notSet}</li>
              <li>{t(UI_TEXT.voice.ctxYear, lang)}: {profile.year || notSet}</li>
              <li>{t(UI_TEXT.voice.ctxInstitution, lang)}: {profile.institutionType || notSet}</li>
              <li>{t(UI_TEXT.voice.ctxIncome, lang)}: {profile.annualIncome || notSet}</li>
              <li>{t(UI_TEXT.voice.ctxState, lang)}: {profile.state || notSet}</li>
              <li>{t(UI_TEXT.voice.ctxCategory, lang)}: {profile.category || notSet}</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>{t(UI_TEXT.privacyBanner, lang)}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
