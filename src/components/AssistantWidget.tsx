"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Volume2,
  Square,
  Check,
  Copy,
  Edit3,
  RotateCcw,
  Sparkles,
  ArrowUpRight,
  BookOpen,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { SCHOLARSHIPS } from "@/lib/scholarships";
import { t, UI_TEXT } from "@/lib/i18n";
import { VoiceControls } from "./VoiceControls";

interface AssistantWidgetProps {
  fullHeight?: boolean;
}

export function AssistantWidget({ fullHeight = false }: AssistantWidgetProps) {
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

  return (
    <section
      aria-label="FormSaathi Voice & Chat Assistant"
      className={`flex flex-col rounded-3xl bg-white border border-indigo-100 shadow-xl shadow-indigo-950/5 overflow-hidden ${
        fullHeight ? "h-[calc(100vh-12rem)] min-h-[540px]" : "h-[600px]"
      }`}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 px-4 py-3.5 text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-11 h-11 rounded-2xl overflow-hidden border border-white/20 bg-indigo-800 shrink-0">
            <Image
              src="/images/assistant-bot.jpg"
              alt="FormSaathi Assistant Mascot"
              fill
              sizes="44px"
              className="object-cover"
            />
            <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-indigo-950 z-10" />
          </div>
          <div>
            <h2 className="font-bold text-sm sm:text-base leading-tight">
              {t(UI_TEXT.voice.assistantTitle, lang)}
            </h2>
            <p className="text-[11px] text-indigo-200 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {isSpeaking
                ? t(UI_TEXT.voice.speakingStatus, lang)
                : t(UI_TEXT.voice.onlineStatus, lang)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearMessages}
          title={t(UI_TEXT.voice.resetChat, lang)}
          aria-label={t(UI_TEXT.voice.resetChat, lang)}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 transition focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Message List */}
      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-gradient-to-b from-indigo-50/40 to-white"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                msg.role === "user"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-br-sm"
                  : "bg-white border border-indigo-100 text-indigo-950 rounded-bl-sm"
              }`}
            >
              <p>{msg.text}</p>

              {/* Grounded RAG Source Citations */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-2 pt-2 border-t border-indigo-50 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                      <BookOpen className="w-3 h-3" />
                      {t(UI_TEXT.voice.sourcesHeading, lang)}
                    </span>
                    {msg.retrievalMode && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-bold">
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
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-900 max-w-full"
                        >
                          <span className="truncate max-w-[170px]">{cit.title}</span>
                          <ArrowUpRight className="w-2.5 h-2.5 shrink-0 text-indigo-500" />
                        </a>
                      ) : cit.url ? (
                        <Link
                          key={cit.id}
                          href={cit.url}
                          title={cit.snippet}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-900 max-w-full"
                        >
                          <span className="truncate max-w-[170px]">{cit.title}</span>
                          <ArrowUpRight className="w-2.5 h-2.5 shrink-0 text-indigo-500" />
                        </Link>
                      ) : (
                        <span
                          key={cit.id}
                          title={cit.snippet}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900"
                        >
                          <span className="truncate max-w-[170px]">{cit.title}</span>
                        </span>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Repeat Spoken Response & Copy Controls */}
              {msg.role === "assistant" && (
                <div className="mt-2 flex items-center justify-between gap-2 pt-1.5 border-t border-indigo-50">
                  <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.text)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-800 px-2 py-0.5 rounded-lg hover:bg-indigo-50 transition cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedId === msg.id
                        ? t(UI_TEXT.voice.copiedReply, lang)
                        : t(UI_TEXT.voice.copyReply, lang)}
                    </button>
                    {speakingMessageId === msg.id && isSpeaking ? (
                      <button
                        type="button"
                        onClick={stopVoice}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800 px-2 py-0.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Square className="w-3 h-3 fill-rose-600" />
                        {t(UI_TEXT.common.stopVoice, lang)}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => speakMessage(msg.text, msg.lang, msg.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 px-2 py-0.5 rounded-lg hover:bg-indigo-50 transition focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {t(UI_TEXT.common.repeatVoice, lang)}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Matched Demonstration Scholarships with Reasons */}
            {msg.matchedScholarships && msg.matchedScholarships.length > 0 && (
              <div className="mt-2 space-y-2 max-w-[92%] w-full">
                {msg.matchedScholarships.map((item) => {
                  const fullSch = SCHOLARSHIPS.find((s) => s.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-white border border-indigo-200 p-3 shadow-xs space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              !item.badge || item.badge === "DEMO"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {item.badge || "DEMO"}
                          </span>
                          <p className="text-xs font-bold text-indigo-950 mt-0.5">
                            {item.name}
                          </p>
                          <p className="text-[11px] font-semibold text-indigo-600">
                            {item.amount}
                          </p>
                        </div>
                        {item.url ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shrink-0"
                          >
                            {t(UI_TEXT.voice.openLink, lang)}
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        ) : (
                          fullSch && (
                            <button
                              type="button"
                              onClick={() => setSelectedScholarship(fullSch)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shrink-0"
                            >
                              {t(UI_TEXT.voice.viewDetails, lang)}
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          )
                        )}
                      </div>
                      {item.reasons.length > 0 && (
                        <ul className="text-[11px] text-slate-600 space-y-0.5 pt-1 border-t border-indigo-50">
                          {item.reasons.map((r, i) => (
                            <li key={i}>• {r}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Confirmation Prompt Buttons */}
            {msg.confirmation && !msg.confirmation.confirmed && (
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => confirmPendingDetails(msg.id, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <Check className="w-3.5 h-3.5" />
                  {t(UI_TEXT.common.confirmYes, lang)}
                </button>
                <button
                  type="button"
                  onClick={() => confirmPendingDetails(msg.id, false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {t(UI_TEXT.common.confirmEdit, lang)}
                </button>
              </div>
            )}

            {/* Quick Action Chips */}
            {msg.actions && msg.actions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                {msg.actions.map((act, idx) =>
                  act.href ? (
                    <Link
                      key={idx}
                      href={act.href}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 text-indigo-800 text-xs font-semibold shadow-xs transition focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    >
                      <Sparkles className="w-3 h-3 text-violet-600" />
                      {act.label}
                    </Link>
                  ) : (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(act.promptText || act.label)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    >
                      {act.label}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        ))}

        {isAssistantTyping && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm bg-white border border-indigo-100 px-3.5 py-2.5 text-xs text-indigo-800 shadow-sm flex items-center gap-2">
              <span className="flex gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.3s]" />
              </span>
              <span className="font-medium">{t(UI_TEXT.voice.searchingKb, lang)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Voice & Text Input Footer */}
      <div className="p-3.5 bg-white border-t border-indigo-100">
        <VoiceControls compact />
      </div>
    </section>
  );
}
