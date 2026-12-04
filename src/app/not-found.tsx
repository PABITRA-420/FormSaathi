"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Compass, GraduationCap, Home, MessageSquare } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ActionButton, SPRING_GENTLE } from "@/components/ui/Primitives";

export default function NotFoundPage() {
  const { setIsChatOpen } = useApp();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_GENTLE}
      className="max-w-xl mx-auto py-12 sm:py-16"
    >
      <div className="rounded-2xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 shadow-sm p-8 text-center space-y-5">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-400 mx-auto">
          <Compass className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400 tabular-nums">
            Error 404
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            This page could not be found
          </h1>
          <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
            The link may have moved or been mistyped. Jump back to scholarships, browse live opportunities, or ask FormSaathi directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 dark:hover:bg-teal-500 text-white px-4 py-2.5 text-sm font-semibold transition"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>
          <Link
            href="/scholarships"
            className="inline-flex items-center gap-2 rounded-xl bg-stone-100 dark:bg-zinc-900 hover:bg-stone-200 dark:hover:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 px-4 py-2.5 text-sm font-semibold transition"
          >
            <GraduationCap className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            Find Scholarships
          </Link>
          <ActionButton
            variant="secondary"
            onClick={() => setIsChatOpen(true)}
            className="px-4 py-2.5 text-sm"
          >
            <MessageSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            Ask Guide
          </ActionButton>
        </div>
      </div>
    </motion.div>
  );
}
