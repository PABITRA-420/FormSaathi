"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  AlertCircle,
  Square,
  Headphones,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  getSpeechRecognitionConstructor,
  SpeechRecognitionLike,
} from "@/lib/voiceEngine";
import { LANGUAGE_META, t, UI_TEXT } from "@/lib/i18n";
import { SelectMenu } from "./ui/Primitives";

interface VoiceControlsProps {
  compact?: boolean;
  onTranscript?: (text: string) => void;
}

const emptySubscribe = () => () => {};

const SPEED_OPTIONS: Array<{
  value: "0.85" | "1" | "1.15";
  labelKey: "speedSlow" | "speedNormal" | "speedFast";
}> = [
  { value: "0.85", labelKey: "speedSlow" },
  { value: "1", labelKey: "speedNormal" },
  { value: "1.15", labelKey: "speedFast" },
];

export function VoiceControls({ compact = false, onTranscript }: VoiceControlsProps) {
  const {
    lang,
    sendMessage,
    autoSpeak,
    setAutoSpeak,
    speechRate,
    setSpeechRate,
    handsFree,
    setHandsFree,
    isSpeaking,
    speechEndTick,
    stopVoice,
    showToast,
  } = useApp();

  const [textInput, setTextInput] = useState("");
  const [status, setStatus] = useState<"idle" | "listening" | "processing">("idle");
  const [interimTranscript, setInterimTranscript] = useState("");
  const browserSupportsSpeech = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionConstructor()),
    () => true
  );
  const [runtimeUnsupported, setRuntimeUnsupported] = useState<boolean>(false);
  const speechSupported = browserSupportsSpeech && !runtimeUnsupported;
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortedRef = useRef(false);
  const lastHandledEndTickRef = useRef(speechEndTick);

  useEffect(() => {
    return () => {
      abortedRef.current = true;
      recognitionRef.current?.abort();
    };
  }, []);

  const submitTranscript = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      if (onTranscript) {
        onTranscript(cleaned);
      } else {
        sendMessage(cleaned);
      }
    },
    [onTranscript, sendMessage]
  );

  const startListening = useCallback(() => {
    setErrorMsg(null);
    setInterimTranscript("");
    abortedRef.current = false;

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setRuntimeUnsupported(true);
      setErrorMsg(t(UI_TEXT.voice.errUnsupported, lang));
      return;
    }

    try {
      stopVoice();
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = LANGUAGE_META[lang].speechCode;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        let finalText = "";
        let interimText = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript || "";
          if (result.isFinal) {
            finalText += ` ${text}`;
          } else {
            interimText += ` ${text}`;
          }
        }

        if (interimText.trim()) {
          setInterimTranscript(interimText.trim());
        }

        if (finalText.trim()) {
          setStatus("processing");
          setInterimTranscript("");
          if (!abortedRef.current) {
            submitTranscript(finalText);
          }
          setStatus("idle");
        }
      };

      recognition.onerror = (event) => {
        setStatus("idle");
        setInterimTranscript("");
        if (abortedRef.current) return;

        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setHandsFree(false);
          setErrorMsg(t(UI_TEXT.voice.errDenied, lang));
          inputRef.current?.focus();
        } else if (event.error === "no-speech") {
          setErrorMsg(t(UI_TEXT.voice.errNoSpeech, lang));
          inputRef.current?.focus();
        } else if (event.error === "network") {
          setHandsFree(false);
          setErrorMsg(t(UI_TEXT.voice.errNetwork, lang));
          inputRef.current?.focus();
        } else if (event.error === "audio-capture") {
          setHandsFree(false);
          setErrorMsg(t(UI_TEXT.voice.errNoAudio, lang));
          inputRef.current?.focus();
        } else if (event.error !== "aborted") {
          setErrorMsg(t(UI_TEXT.voice.errUnclear, lang));
          inputRef.current?.focus();
        }
      };

      recognition.onend = () => {
        setInterimTranscript("");
        setStatus((prev) => (prev === "listening" ? "idle" : prev));
      };

      recognitionRef.current = recognition;
      setStatus("listening");
      recognition.start();
    } catch {
      setStatus("idle");
      setInterimTranscript("");
      setErrorMsg(t(UI_TEXT.voice.errStart, lang));
      inputRef.current?.focus();
      showToast(t(UI_TEXT.voice.errStart, lang), undefined, "warning");
    }
  }, [lang, setHandsFree, showToast, stopVoice, submitTranscript]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setStatus("idle");
  }, []);

  const cancelListening = useCallback(() => {
    abortedRef.current = true;
    recognitionRef.current?.abort();
    setInterimTranscript("");
    setStatus("idle");
  }, []);

  const handleToggleListening = useCallback(() => {
    if (status === "listening") {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, status, stopListening]);

  // Hands-free conversational loop
  useEffect(() => {
    if (speechEndTick === lastHandledEndTickRef.current) return;
    lastHandledEndTickRef.current = speechEndTick;
    if (!handsFree || !autoSpeak || !speechSupported || status !== "idle") return;

    const timer = setTimeout(() => {
      startListening();
    }, 450);
    return () => clearTimeout(timer);
  }, [autoSpeak, handsFree, speechEndTick, speechSupported, startListening, status]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        handleToggleListening();
      } else if (e.key === "Escape" && status === "listening") {
        e.preventDefault();
        cancelListening();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cancelListening, handleToggleListening, status]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    setErrorMsg(null);
    submitTranscript(textInput);
    setTextInput("");
  };

  const speedMenuOptions = useMemo(
    () =>
      SPEED_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t(UI_TEXT.voice[opt.labelKey], lang),
      })),
    [lang]
  );

  return (
    <div className="space-y-2.5">
      {!speechSupported && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-950 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>{t(UI_TEXT.voice.errUnsupported, lang)}</span>
        </div>
      )}

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            role="alert"
            className="flex items-start justify-between gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-900 dark:text-rose-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {speechSupported && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={startListening}
                className="rounded-lg bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-800 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 shrink-0 cursor-pointer transition"
              >
                {t(UI_TEXT.voice.retryMic, lang)}
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Streaming Interim Captions */}
      <AnimatePresence>
        {status === "listening" && interimTranscript && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-xl bg-teal-50/90 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-3 py-2 text-xs text-teal-950 dark:text-teal-100"
          >
            <p className="truncate">
              <span className="font-semibold text-teal-800 dark:text-teal-300 mr-1.5">
                {t(UI_TEXT.voice.hearingLive, lang)}
              </span>
              <span className="italic">&ldquo;{interimTranscript}&rdquo;</span>
            </p>
            <button
              type="button"
              onClick={cancelListening}
              className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-zinc-900 border border-teal-200 dark:border-zinc-700 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-stone-50 shrink-0 cursor-pointer"
            >
              <X className="w-3 h-3" />
              {t(UI_TEXT.voice.cancelListening, lang)}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tactile Microphone Dock & Mode Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <AnimatePresence>
              {status === "listening" && (
                <motion.span
                  initial={{ scale: 0.9, opacity: 0.6 }}
                  animate={{ scale: 1.45, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 1.3, ease: "easeOut" }}
                  className="absolute inset-0 rounded-full bg-rose-500/40"
                />
              )}
            </AnimatePresence>
            <motion.button
              whileTap={{ scale: 0.91 }}
              whileHover={{ scale: 1.05 }}
              type="button"
              onClick={handleToggleListening}
              aria-label={
                status === "listening"
                  ? t(UI_TEXT.voice.stopMicLabel, lang)
                  : t(UI_TEXT.voice.startMicLabel, lang)
              }
              className={`relative z-10 flex items-center justify-center rounded-full shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-600 cursor-pointer ${
                compact ? "w-10 h-10" : "w-12 h-12"
              } ${
                status === "listening"
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : status === "processing"
                  ? "bg-amber-600 text-white"
                  : "bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 dark:hover:bg-teal-500 text-white"
              }`}
            >
              {status === "listening" ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </motion.button>
          </div>

          <div className="flex items-center gap-2" aria-live="polite">
            <div className="flex items-center gap-0.5 h-5" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <motion.span
                  key={i}
                  animate={
                    status === "listening"
                      ? { scaleY: [0.35, 1, 0.4] }
                      : { scaleY: 0.35 }
                  }
                  transition={
                    status === "listening"
                      ? { repeat: Infinity, duration: 0.75, delay: i * 0.1 }
                      : { duration: 0.2 }
                  }
                  className={`w-0.5 h-4 rounded-full origin-center ${
                    status === "listening"
                      ? "bg-rose-500"
                      : "bg-stone-300 dark:bg-zinc-700"
                  }`}
                />
              ))}
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                status === "listening"
                  ? "text-rose-700 dark:text-rose-400"
                  : status === "processing"
                  ? "text-amber-700 dark:text-amber-400"
                  : isSpeaking
                  ? "text-teal-700 dark:text-teal-400"
                  : "text-stone-600 dark:text-zinc-400"
              }`}
            >
              {status === "listening"
                ? t(UI_TEXT.hero.listeningBtn, lang)
                : status === "processing"
                ? t(UI_TEXT.voice.processingStatus, lang)
                : isSpeaking
                ? t(UI_TEXT.voice.speakingStatus, lang)
                : `${t(UI_TEXT.voice.idleHint, lang)} (${LANGUAGE_META[lang].nativeName})`}
            </span>
          </div>
        </div>

        {/* Utility Controls */}
        <div className="flex items-center gap-1.5">
          {isSpeaking && (
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={stopVoice}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-semibold transition cursor-pointer"
            >
              <Square className="w-2.5 h-2.5 fill-rose-600 dark:fill-rose-400" />
              {t(UI_TEXT.common.stopVoice, lang)}
            </motion.button>
          )}

          {speechSupported && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => setHandsFree(!handsFree)}
              aria-pressed={handsFree}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                handsFree
                  ? "bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-300"
                  : "bg-stone-50 dark:bg-zinc-900 border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Headphones className="w-3 h-3" />
              {handsFree ? t(UI_TEXT.voice.handsFreeOn, lang) : t(UI_TEXT.voice.handsFreeOff, lang)}
            </motion.button>
          )}

          <SelectMenu
            size="xs"
            placement="top"
            align="right"
            ariaLabel="Voice speech rate"
            value={String(speechRate) as "0.85" | "1" | "1.15"}
            onChange={(val) => setSpeechRate(Number(val) as 0.85 | 1 | 1.15)}
            options={speedMenuOptions}
            className="tabular-nums"
          />
        </div>
      </div>

      {/* Unified Composer Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-1 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/15 shadow-2xs transition"
      >
        <motion.button
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={() => {
            if (autoSpeak) stopVoice();
            setAutoSpeak(!autoSpeak);
          }}
          title={autoSpeak ? t(UI_TEXT.voice.autoSpeakOn, lang) : t(UI_TEXT.voice.autoSpeakOff, lang)}
          aria-label={autoSpeak ? t(UI_TEXT.voice.autoSpeakOn, lang) : t(UI_TEXT.voice.autoSpeakOff, lang)}
          className={`p-2 rounded-lg transition focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer ${
            autoSpeak
              ? "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/50"
              : "bg-transparent text-stone-400 dark:text-zinc-500 hover:bg-stone-100 dark:hover:bg-zinc-800 hover:text-stone-600"
          }`}
        >
          {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </motion.button>

        <input
          ref={inputRef}
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder={t(UI_TEXT.common.typePlaceholder, lang)}
          aria-label={t(UI_TEXT.common.typePlaceholder, lang)}
          className="flex-1 min-w-0 bg-transparent px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
        />

        <motion.button
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.03 }}
          type="submit"
          aria-label={t(UI_TEXT.common.send, lang)}
          className="p-2 rounded-lg bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 dark:hover:bg-teal-500 text-white shadow-2xs focus:outline-none focus:ring-2 focus:ring-teal-600 transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </motion.button>
      </form>
    </div>
  );
}
