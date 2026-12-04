"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { ActionButton } from "@/components/ui/Primitives";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (error) {
      console.error("[FormSaathi Route Error]", error);
    }
  }, [error]);

  return (
    <div className="max-w-xl mx-auto py-12 sm:py-16">
      <div className="rounded-2xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 shadow-sm p-8 text-center space-y-5">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Something went wrong loading this view
          </h1>
          <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
            Your saved profile and checklist remain safe on this device. Retry rendering this view or return to the dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <ActionButton variant="primary" onClick={reset} className="px-4 py-2.5 text-sm">
            <RotateCcw className="w-4 h-4" />
            Try Again
          </ActionButton>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-stone-100 dark:bg-zinc-900 hover:bg-stone-200 dark:hover:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 px-4 py-2.5 text-sm font-semibold transition"
          >
            <Home className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
