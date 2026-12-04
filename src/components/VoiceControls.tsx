"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  AlertCircle,
  Square,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  getSpeechRecognitionConstructor,
  SpeechRecognitionLike,
} from "@/lib/voiceEngine";
import { LANGUAGE_META, t, UI_TEXT } from "@/lib/i18n";

interface VoiceControlsProps {
  compact?: boolean;
  onTranscript?: (text: string) => void;
}

const emptySubscribe = () => () => {};

const SPEED_OPTIONS: Array<{ value: 0.85 | 1 | 1.15; labelKey: "speedSlow" | "speedNormal" | "speedFast" }> = [
  { value: 0.85, labelKey: "speedSlow" },
  { value: 1, labelKey: "speedNormal" },
  { value: 1.15, labelKey: "speedFast" },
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

  // Hands-free conversational loop: re-arm mic automatically after TTS completes
  useEffect(() => {
    if (speechEndTick === lastHandledEndTickRef.current) return;
    lastHandledEndTickRef.current = speechEndTick;
    if (!handsFree || !autoSpeak || !speechSupported || status !== "idle") return;

    const timer = setTimeout(() => {
      startListening();
    }, 450);
    return () => clearTimeout(timer);
  }, [autoSpeak, handsFree, speechEndTick, speechSupported, startListening, status]);

  // Keyboard shortcuts: Alt+M toggles mic, Escape cancels active listening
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

  return (
    <div className="space-y-2.5">
      {!speechSupported && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{t(UI_TEXT.voice.errUnsupported, lang)}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          {speechSupported && (
            <button
              type="button"
              onClick={startListening}
              className="rounded-lg bg-white border border-rose-200 px-2 py-0.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 shrink-0 cursor-pointer"
            >
              {t(UI_TEXT.voice.retryMic, lang)}
            </button>
          )}
        </div>
      )}

      {/* Live Streaming Interim Captions */}
      {status === "listening" && interimTranscript && (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-xl bg-indigo-50/90 border border-indigo-200 px-3 py-2 text-xs text-indigo-950"
        >
          <p className="truncate">
            <span className="font-bold text-indigo-700 mr-1.5">
              {t(UI_TEXT.voice.hearingLive, lang)}
            </span>
            <span className="italic">&ldquo;{interimTranscript}&rdquo;</span>
          </p>
          <button
            type="button"
            onClick={cancelListening}
            className="inline-flex items-center gap-1 rounded-lg bg-white border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 shrink-0"
          >
            <X className="w-3 h-3" />
            {t(UI_TEXT.voice.cancelListening, lang)}
          </button>
        </div>
      )}

      {/* Microphone + Sound Wave Row */}
      <div className="flex items-center justify-center gap-3 py-1">
        <div
          className={`flex items-center gap-1 h-7 transition-opacity ${
            status === "listening" ? "opacity-100" : "opacity-30"
          }`}
          aria-hidden="true"
        >
          {[0, 1, 2, 3].map((i) => (
            <span
              key={`l-${i}`}
              className={`w-1 rounded-full bg-indigo-500 ${
                status === "listening" ? "animate-wave-bar h-6" : "h-2.5"
              }`}
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </div>

        <div className="relative">
          {status === "listening" && (
            <span className="absolute inset-0 rounded-full bg-violet-500/40 animate-pulse-ring" />
          )}
          <button
            type="button"
            onClick={handleToggleListening}
            aria-label={
              status === "listening"
                ? t(UI_TEXT.voice.stopMicLabel, lang)
                : t(UI_TEXT.voice.startMicLabel, lang)
            }
            className={`relative z-10 flex items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 focus:outline-none focus:ring-4 focus:ring-indigo-300 cursor-pointer ${
              compact ? "w-12 h-12" : "w-14 h-14"
            } ${
              status === "listening"
                ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/30"
                : status === "processing"
                ? "bg-amber-500 text-white"
                : "bg-gradient-to-br from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-indigo-500/30"
            }`}
          >
            {status === "listening" ? (
              <MicOff className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>
        </div>

        <div
          className={`flex items-center gap-1 h-7 transition-opacity ${
            status === "listening" ? "opacity-100" : "opacity-30"
          }`}
          aria-hidden="true"
        >
          {[0, 1, 2, 3].map((i) => (
            <span
              key={`r-${i}`}
              className={`w-1 rounded-full bg-violet-500 ${
                status === "listening" ? "animate-wave-bar h-6" : "h-2.5"
              }`}
              style={{ animationDelay: `${(3 - i) * 0.12}s` }}
            />
          ))}
        </div>
      </div>

      {/* Live Status + Hands-Free + Speed Controls */}
      <div className="flex flex-wrap items-center justify-center gap-1.5" aria-live="polite">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
            status === "listening"
              ? "bg-rose-100 text-rose-800"
              : status === "processing"
              ? "bg-amber-100 text-amber-800"
              : isSpeaking
              ? "bg-emerald-100 text-emerald-800"
              : "bg-indigo-50 text-indigo-700"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              status === "listening"
                ? "bg-rose-500 animate-ping"
                : status === "processing"
                ? "bg-amber-500"
                : isSpeaking
                ? "bg-emerald-500 animate-pulse"
                : "bg-indigo-400"
            }`}
          />
          {status === "listening"
            ? t(UI_TEXT.hero.listeningBtn, lang)
            : status === "processing"
            ? t(UI_TEXT.voice.processingStatus, lang)
            : isSpeaking
            ? t(UI_TEXT.voice.speakingStatus, lang)
            : `${t(UI_TEXT.voice.idleHint, lang)} (${LANGUAGE_META[lang].nativeName})`}
        </span>

        {isSpeaking && (
          <button
            type="button"
            onClick={stopVoice}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition cursor-pointer"
          >
            <Square className="w-2.5 h-2.5 fill-rose-600" />
            {t(UI_TEXT.common.stopVoice, lang)}
          </button>
        )}

        {speechSupported && (
          <button
            type="button"
            onClick={() => setHandsFree(!handsFree)}
            aria-pressed={handsFree}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
              handsFree
                ? "bg-violet-100 border-violet-300 text-violet-900"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            {handsFree ? t(UI_TEXT.voice.handsFreeOn, lang) : t(UI_TEXT.voice.handsFreeOff, lang)}
          </button>
        )}

        <select
          aria-label="Voice speech rate"
          value={speechRate}
          onChange={(e) => setSpeechRate(Number(e.target.value) as 0.85 | 1 | 1.15)}
          className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          {SPEED_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {t(UI_TEXT.voice[opt.labelKey], lang)}
            </option>
          ))}
        </select>
      </div>

      {/* Text Fallback Input + Auto-speak Toggle */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (autoSpeak) stopVoice();
            setAutoSpeak(!autoSpeak);
          }}
          title={autoSpeak ? t(UI_TEXT.voice.autoSpeakOn, lang) : t(UI_TEXT.voice.autoSpeakOff, lang)}
          aria-label={autoSpeak ? t(UI_TEXT.voice.autoSpeakOn, lang) : t(UI_TEXT.voice.autoSpeakOff, lang)}
          className={`p-2.5 rounded-xl border transition focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer ${
            autoSpeak
              ? "bg-indigo-50 border-indigo-200 text-indigo-700"
              : "bg-slate-50 border-slate-200 text-slate-400"
          }`}
        >
          {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <input
          ref={inputRef}
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder={t(UI_TEXT.common.typePlaceholder, lang)}
          aria-label={t(UI_TEXT.common.typePlaceholder, lang)}
          className="flex-1 min-w-0 rounded-xl border border-indigo-100 bg-white px-3.5 py-2.5 text-sm text-indigo-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <button
          type="submit"
          aria-label={t(UI_TEXT.common.send, lang)}
          className="p-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
