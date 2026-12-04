"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Volume2,
  Square,
  Check,
  Copy,
  Edit3,
  RotateCcw,
  ArrowUpRight,
  BookOpen,
  AudioLines,
  Minus,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { SCHOLARSHIPS } from "@/lib/scholarships";
import { t, UI_TEXT } from "@/lib/i18n";
import { VoiceControls } from "./VoiceControls";
import { SPRING_SNAPPY } from "./ui/Primitives";

interface AssistantWidgetProps {
  fullHeight?: boolean;
  floating?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onMinimize?: () => void;
}

export function AssistantWidget({
  fullHeight = false,
  floating = false,
  isExpanded = false,
  onToggleExpand,
  onMinimize,
}: AssistantWidgetProps) {
  const {
    messages,
    sendMessage,
    confirmPendingDetails,
    clearMessages,
    speakMessage,
    stopVoice,
    isSpeaking,
    speakingMessageId,
    isAssistantTyping,
    setSelectedScholarship,
    lang,
  } = useApp();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Ignore clipboard permission denials
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isAssistantTyping]);

  const heightCls = fullHeight
    ? "h-[calc(100vh-11.5rem)] min-h-[540px]"
    : floating
    ? isExpanded
      ? "h-[min(700px,calc(100vh-4rem))] min-h-[480px]"
      : "h-[min(590px,calc(100vh-5rem))] min-h-[460px]"
    : "h-[620px]";

  return (
    <section
      aria-label="FormSaathi Voice & Chat Desk"
      className={`flex flex-col rounded-2xl bg-white dark:bg-[#131316] border border-stone-200/90 dark:border-zinc-800 shadow-[0_12px_40px_rgba(20,20,19,0.14)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.6)] overflow-hidden ${heightCls}`}
    >
      {/* Crisp Architectural Header */}
      <div className="bg-[#141413] dark:bg-zinc-950 px-4 py-3 text-white flex items-center justify-between gap-2 border-b border-zinc-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-9 h-9 rounded-xl bg-teal-600/20 border border-teal-500/35 flex items-center justify-center shrink-0">
            <AudioLines className="w-4.5 h-4.5 text-teal-400" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-teal-400 ring-2 ring-[#141413]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold text-sm tracking-tight text-white leading-tight truncate">
              {t(UI_TEXT.voice.assistantTitle, lang)}
            </h2>
            <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSpeaking ? "bg-amber-400 animate-pulse" : "bg-teal-400"
                }`}
              />
              {isSpeaking
                ? t(UI_TEXT.voice.speakingStatus, lang)
                : t(UI_TEXT.voice.onlineStatus, lang)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={clearMessages}
            title={t(UI_TEXT.voice.resetChat, lang)}
            aria-label={t(UI_TEXT.voice.resetChat, lang)}
            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] text-zinc-300 hover:text-white transition focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </motion.button>

          {onToggleExpand && (
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? t(UI_TEXT.voice.shrinkChat, lang) : t(UI_TEXT.voice.expandChat, lang)}
              aria-label={isExpanded ? t(UI_TEXT.voice.shrinkChat, lang) : t(UI_TEXT.voice.expandChat, lang)}
              className="hidden sm:inline-flex p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] text-zinc-300 hover:text-white transition focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </motion.button>
          )}

          {onMinimize && (
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onMinimize}
              title={t(UI_TEXT.voice.minimizeChat, lang)}
              aria-label={t(UI_TEXT.voice.minimizeChat, lang)}
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 border border-white/[0.08] text-zinc-300 hover:text-rose-200 transition focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Message Stream */}
      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#faf9f6] dark:bg-[#0d0d10] bg-paper-grid"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_SNAPPY}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                  msg.role === "user"
                    ? "bg-zinc-900 dark:bg-teal-600 text-zinc-50 rounded-br-xs shadow-sm"
                    : "bg-white dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-bl-xs shadow-[0_1px_2px_rgba(20,20,19,0.04)]"
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {/* Verified Portal & Guide Citations */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-stone-100 dark:border-zinc-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-teal-800 dark:text-teal-400">
                        <BookOpen className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                        {t(UI_TEXT.voice.sourcesHeading, lang)}
                      </span>
                      {msg.retrievalMode && (
                        <span className="px-1.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-[9.5px] font-semibold">
                          {msg.retrievalMode === "rag-llm"
                            ? t(UI_TEXT.voice.ragAiBadge, lang)
                            : t(UI_TEXT.voice.ragGroundedBadge, lang)}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.citations.map((cit) =>
                        cit.url && cit.url.startsWith("http") ? (
                          <a
                            key={cit.id}
                            href={cit.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={cit.snippet}
                            className="inline-flex items-center gap-1 rounded-lg bg-stone-50 dark:bg-zinc-800/80 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-stone-200 dark:border-zinc-700 hover:border-teal-300 px-2 py-1 text-[10.5px] font-medium text-zinc-800 dark:text-zinc-200 max-w-full transition-colors"
                          >
                            <span className="truncate max-w-[175px]">{cit.title}</span>
                            <ArrowUpRight className="w-2.5 h-2.5 shrink-0 text-teal-700 dark:text-teal-400" />
                          </a>
                        ) : cit.url ? (
                          <Link
                            key={cit.id}
                            href={cit.url}
                            title={cit.snippet}
                            className="inline-flex items-center gap-1 rounded-lg bg-stone-50 dark:bg-zinc-800/80 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-stone-200 dark:border-zinc-700 hover:border-teal-300 px-2 py-1 text-[10.5px] font-medium text-zinc-800 dark:text-zinc-200 max-w-full transition-colors"
                          >
                            <span className="truncate max-w-[175px]">{cit.title}</span>
                            <ArrowUpRight className="w-2.5 h-2.5 shrink-0 text-teal-700 dark:text-teal-400" />
                          </Link>
                        ) : (
                          <span
                            key={cit.id}
                            title={cit.snippet}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-50/80 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-1 text-[10.5px] font-medium text-amber-900 dark:text-amber-200"
                          >
                            <span className="truncate max-w-[175px]">{cit.title}</span>
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Repeat Spoken Response & Copy Controls */}
                {msg.role === "assistant" && (
                  <div className="mt-2 flex items-center justify-between gap-2 pt-1.5 border-t border-stone-100 dark:border-zinc-800">
                    <span className="text-[10px] text-stone-400 dark:text-zinc-500 tabular-nums">
                      {msg.timestamp}
                    </span>
                    <div className="flex items-center gap-1">
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white px-2 py-0.5 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedId === msg.id
                          ? t(UI_TEXT.voice.copiedReply, lang)
                          : t(UI_TEXT.voice.copyReply, lang)}
                      </motion.button>
                      {speakingMessageId === msg.id && isSpeaking ? (
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={stopVoice}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-800 px-2 py-0.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                        >
                          <Square className="w-3 h-3 fill-rose-600 dark:fill-rose-400" />
                          {t(UI_TEXT.common.stopVoice, lang)}
                        </motion.button>
                      ) : (
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => speakMessage(msg.text, msg.lang, msg.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:text-teal-900 px-2 py-0.5 rounded-md hover:bg-teal-50 dark:hover:bg-teal-950/50 transition focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {t(UI_TEXT.common.repeatVoice, lang)}
                        </motion.button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Matched Scholarships with Reasons */}
              {msg.matchedScholarships && msg.matchedScholarships.length > 0 && (
                <div className="mt-2 space-y-2 max-w-[92%] w-full">
                  {msg.matchedScholarships.map((item) => {
                    const fullSch = SCHOLARSHIPS.find((s) => s.id === item.id);
                    return (
                      <motion.div
                        key={item.id}
                        whileHover={{ y: -2 }}
                        transition={SPRING_SNAPPY}
                        className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-800 hover:border-teal-500/50 p-3 shadow-2xs space-y-1.5 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide ${
                                !item.badge || item.badge === "DEMO"
                                  ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                  : "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                              }`}
                            >
                              {item.badge || "DEMO"}
                            </span>
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mt-1">
                              {item.name}
                            </p>
                            <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                              {item.amount}
                            </p>
                          </div>
                          {item.url ? (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-teal-800 dark:hover:bg-teal-400 text-white dark:text-zinc-950 text-[11px] font-semibold shrink-0 transition"
                            >
                              {t(UI_TEXT.voice.openLink, lang)}
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          ) : (
                            fullSch && (
                              <motion.button
                                whileTap={{ scale: 0.95 }}
                                type="button"
                                onClick={() => setSelectedScholarship(fullSch)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-teal-800 dark:hover:bg-teal-400 text-white dark:text-zinc-950 text-[11px] font-semibold shrink-0 transition cursor-pointer"
                              >
                                {t(UI_TEXT.voice.viewDetails, lang)}
                                <ArrowUpRight className="w-3 h-3" />
                              </motion.button>
                            )
                          )}
                        </div>
                        {item.reasons.length > 0 && (
                          <ul className="text-[11px] text-stone-600 dark:text-zinc-400 space-y-0.5 pt-1 border-t border-stone-100 dark:border-zinc-800">
                            {item.reasons.map((r, i) => (
                              <li key={i}>• {r}</li>
                            ))}
                          </ul>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Confirmation Prompt Buttons */}
              {msg.confirmation && !msg.confirmation.confirmed && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => confirmPendingDetails(msg.id, true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-2xs transition focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {t(UI_TEXT.common.confirmYes, lang)}
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => confirmPendingDetails(msg.id, false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {t(UI_TEXT.common.confirmEdit, lang)}
                  </motion.button>
                </div>
              )}

              {/* Quick Action Links & Follow-up Prompts */}
              {msg.actions && msg.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                  {msg.actions.map((act, idx) =>
                    act.href ? (
                      <Link
                        key={idx}
                        href={act.href}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 hover:border-teal-600 hover:bg-teal-50/50 dark:hover:bg-teal-950/50 text-zinc-800 dark:text-zinc-200 text-xs font-semibold shadow-2xs transition focus:outline-none focus:ring-2 focus:ring-teal-600"
                      >
                        {act.label}
                        <ArrowUpRight className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                      </Link>
                    ) : (
                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        key={idx}
                        type="button"
                        onClick={() => sendMessage(act.promptText || act.label)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 dark:hover:bg-zinc-700 border border-stone-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                      >
                        {act.label}
                      </motion.button>
                    )
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isAssistantTyping && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start"
          >
            <div className="rounded-2xl rounded-bl-xs bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-700 dark:text-zinc-300 shadow-2xs flex items-center gap-2.5">
              <span className="flex gap-1" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.9,
                      delay: i * 0.15,
                    }}
                    className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400"
                  />
                ))}
              </span>
              <span className="font-medium">{t(UI_TEXT.voice.searchingKb, lang)}</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Voice & Composer Footer */}
      <div className="p-3.5 bg-white dark:bg-[#131316] border-t border-stone-200/90 dark:border-zinc-800">
        <VoiceControls compact />
      </div>
    </section>
  );
}
