import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { MotionProvider } from "@/components/MotionProvider";
import { AppProvider } from "@/context/AppContext";
import { AppShell } from "@/components/AppShell";
import { ToastContainer } from "@/components/ToastContainer";
import { ScholarshipModal } from "@/components/ScholarshipModal";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FormSaathi — Multilingual Scholarship & Career Companion",
  description:
    "Discover verified scholarships, check indicative eligibility, and prepare portal-ready documents using voice or text in English, Hindi, and Bengali.",
  keywords: [
    "FormSaathi",
    "scholarship assistant",
    "voice-first EdTech",
    "Indian students",
    "Hindi Bengali English",
  ],
  openGraph: {
    title: "FormSaathi — Multilingual Scholarship & Career Companion",
    description:
      "Voice and document guidance for scholarships, internships, and portal readiness in English, Hindi, and Bengali.",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "FormSaathi — Multilingual Scholarship & Career Companion",
    description:
      "Helping Indian students discover scholarships and prepare portal documents cleanly.",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('formsathi_theme');var d=(t==='dark')||(t!=='light'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full selection:bg-teal-600 selection:text-white">
        <Script id="formsathi-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeProvider>
          <MotionProvider>
            <AppProvider>
              <AppShell>{children}</AppShell>
              <ScholarshipModal />
              <ToastContainer />
            </AppProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
