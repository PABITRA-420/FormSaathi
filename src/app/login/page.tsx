"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  GraduationCap,
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { motion } from "motion/react";
import { SPRING_SNAPPY } from "@/components/ui/Primitives";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeRedirectPath } from "@/lib/supabase/redirect";
import { useApp } from "@/context/AppContext";

type AuthMode = "signin" | "signup" | "reset";

function formatAuthError(msg: string): string {
  const lower = msg.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your details and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Your email is not verified yet. Please check your inbox and click the verification link first.";
  }
  if (lower.includes("already registered")) {
    return "An account with this email already exists. Please sign in instead.";
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Network error while contacting the authentication service. Please check your connection.";
  }
  return msg;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get("next"), "/profile");
  const callbackError = searchParams.get("error");
  const { lang, showToast } = useApp();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    callbackError === "link_expired"
      ? "Your verification or reset link has expired or was already used. Please sign in or request a new link."
      : callbackError
      ? "Authentication link is invalid or expired. Please try again."
      : null
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  const titles = {
    signin:
      lang === "hi"
        ? "FormSaathi में साइन इन करें"
        : lang === "bn"
        ? "FormSaathi-তে সাইন ইন করুন"
        : "Sign in to FormSaathi",
    signup:
      lang === "hi"
        ? "अपना छात्र खाता बनाएं"
        : lang === "bn"
        ? "আপনার শিক্ষার্থী অ্যাকাউন্ট তৈরি করুন"
        : "Create your student account",
    reset:
      lang === "hi"
        ? "पासवर्ड रीसेट करें"
        : lang === "bn"
        ? "পাসওয়ার্ড রিসেট করুন"
        : "Reset your password",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!configured) {
      setErrorMsg(
        "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local."
      );
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(formatAuthError(error.message));
        } else {
          showToast("Signed in successfully", undefined, "success");
          router.push(nextPath);
          router.refresh();
        }
      } else if (mode === "signup") {
        if (!fullName.trim()) {
          setErrorMsg("Please enter your full name.");
          setLoading(false);
          return;
        }
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile`,
          },
        });
        if (error) {
          setErrorMsg(formatAuthError(error.message));
        } else {
          setInfoMsg(
            lang === "hi"
              ? "खाता बन गया! कृपया अपना ईमेल इनबॉक्स जांचें और सत्यापन लिंक पर क्लिक करें।"
              : lang === "bn"
              ? "অ্যাকাউন্ট তৈরি হয়েছে! অনুগ্রহ করে আপনার ইমেইল চেক করে ভেরিফিকেশন লিঙ্কে ক্লিক করুন।"
              : "Account created! Please check your email inbox and click the verification link to activate your account."
          );
          showToast("Verification email sent", "Check your inbox.", "success");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        });
        if (error) {
          setErrorMsg(formatAuthError(error.message));
        } else {
          setInfoMsg(
            "Password reset instructions have been sent to your email address."
          );
          showToast("Reset email sent", undefined, "info");
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? formatAuthError(err.message)
          : "Unexpected error during authentication. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!configured) {
      setErrorMsg(
        "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local."
      );
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (error) {
        setErrorMsg(formatAuthError(error.message));
        setGoogleLoading(false);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? formatAuthError(err.message)
          : "Unable to start Google Sign-In. Please try again."
      );
      setGoogleLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8 space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#131316] border border-stone-200 dark:border-zinc-800 shadow-xl shadow-zinc-950/5 p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#141413] text-white flex items-center justify-center mx-auto shadow-md">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-zinc-50">
            {titles[mode]}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
            Save your scholarship preferences &amp; document checklist securely.
          </p>
        </div>

        {!configured && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Supabase Setup Pending</p>
              <p className="mt-0.5">
                Add your keys to <code>.env.local</code> to enable cloud sign-in. You
                can still continue using FormSaathi in local demo mode.
              </p>
            </div>
          </div>
        )}

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-stone-200/80">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`relative py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === "signin"
                ? "text-zinc-950 dark:text-zinc-50"
                : "text-stone-600 dark:text-zinc-400 hover:text-zinc-950"
            }`}
          >
            {mode === "signin" && (
              <motion.span
                layoutId="auth-mode-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-white dark:bg-[#131316] shadow-xs"
              />
            )}
            <span className="relative z-10">Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`relative py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === "signup"
                ? "text-zinc-950 dark:text-zinc-50"
                : "text-stone-600 dark:text-zinc-400 hover:text-zinc-950"
            }`}
          >
            {mode === "signup" && (
              <motion.span
                layoutId="auth-mode-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-white dark:bg-[#131316] shadow-xs"
              />
            )}
            <span className="relative z-10">Sign Up</span>
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {mode !== "reset" && (
          <>
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={loading || googleLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-[#131316] hover:bg-slate-50 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-sm shadow-xs disabled:opacity-50 inline-flex items-center justify-center gap-2.5 transition cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              {googleLoading ? "Connecting to Google..." : "Continue with Google"}
            </button>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-slate-200 dark:border-zinc-800" />
              <span className="shrink-0 mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                or with email
              </span>
              <div className="flex-grow border-t border-slate-200 dark:border-zinc-800" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label
                htmlFor="auth-fullname"
                className="block text-xs font-bold text-zinc-950 dark:text-zinc-50 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-bold text-zinc-950 dark:text-zinc-50 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {mode !== "reset" && (
            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-bold text-zinc-950 dark:text-zinc-50 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-teal-700 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3 px-4 rounded-xl bg-zinc-900 dark:bg-teal-600 hover:bg-teal-800 disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-zinc-950/10 inline-flex items-center justify-center gap-2 transition"
          >
            {loading
              ? "Please wait..."
              : mode === "signin"
              ? "Sign In"
              : mode === "signup"
              ? "Create Account"
              : "Send Reset Link"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-zinc-800/80">
          {mode !== "reset" ? (
            <button
              type="button"
              onClick={() => {
                setMode("reset");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
            >
              Forgot password?
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMode("signin")}
              className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
            >
              Back to Sign In
            </button>
          )}

          <Link href="/" className="text-slate-500 dark:text-zinc-400 hover:text-zinc-900 font-medium">
            Continue as Guest →
          </Link>
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <p>
          Privacy Promise: We only store your non-sensitive education preferences and
          document checklist status—never Aadhaar or bank details.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto py-12 text-center text-sm text-teal-700 dark:text-teal-400">
          Loading authentication...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
