"use client";

import React from "react";
import { motion } from "motion/react";
import { UserCheck, ShieldCheck, MessageSquare, ArrowRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AssistantWidget } from "@/components/AssistantWidget";
import { t, UI_TEXT } from "@/lib/i18n";
import { Language } from "@/types";
import { SurfaceCard } from "@/components/ui/Primitives";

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

  const contextRows = [
    { label: t(UI_TEXT.voice.ctxCourse, lang), value: profile.course || notSet },
    { label: t(UI_TEXT.voice.ctxBranch, lang), value: profile.branch || notSet },
    { label: t(UI_TEXT.voice.ctxYear, lang), value: profile.year || notSet },
    { label: t(UI_TEXT.voice.ctxInstitution, lang), value: profile.institutionType || notSet },
    { label: t(UI_TEXT.voice.ctxIncome, lang), value: profile.annualIncome || notSet },
    { label: t(UI_TEXT.voice.ctxState, lang), value: profile.state || notSet },
    { label: t(UI_TEXT.voice.ctxCategory, lang), value: profile.category || notSet },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 dark:border-zinc-800 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t(UI_TEXT.nav.assistant, lang)}
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-400 mt-1 max-w-2xl">
          {t(UI_TEXT.voice.pageSubtitle, lang)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <AssistantWidget fullHeight />
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <SurfaceCard className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              {t(UI_TEXT.voice.tryAsking, lang)}
            </h2>
            <div className="space-y-2">
              {SAMPLE_PROMPTS[lang].map((p, idx) => (
                <motion.button
                  key={idx}
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => sendMessage(p)}
                  className="group w-full flex items-center justify-between gap-2 text-left p-3 rounded-xl bg-stone-50 dark:bg-zinc-900 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 border border-stone-200/90 dark:border-zinc-800 hover:border-teal-300 dark:hover:border-teal-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  <span>&ldquo;{p}&rdquo;</span>
                  <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0 transition-colors" />
                </motion.button>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard delay={0.05} className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              {t(UI_TEXT.voice.detectedContext, lang)}
            </h2>
            <dl className="divide-y divide-stone-100 dark:divide-zinc-800 text-xs">
              {contextRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between py-1.5 gap-3">
                  <dt className="text-stone-500 dark:text-zinc-400">{row.label}</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-100 text-right truncate max-w-[60%]">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </SurfaceCard>

          <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/60 p-4 text-xs text-teal-950 dark:text-teal-200 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{t(UI_TEXT.privacyBanner, lang)}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
