# FormSaathi — Voice-First Scholarship & Student Opportunity Platform

FormSaathi helps Indian students—especially first-generation learners and students from rural and semi-urban areas—discover **scholarships, internships, fresher jobs, research fellowships, hackathons, and student leadership programmes** in **English**, **Hindi (हिन्दी)**, and **Bengali (বাংলা)**.

---

## Key Highlights

- **Guest vs. Signed-In Experience:**
  - **Guest Mode (No Sign-In):** Explore clearly labelled **DEMONSTRATION** scholarships and opportunities safely without creating an account.
  - **Signed-In Mode (Email or Google OAuth):** Unlocks **real, official, and live** opportunities across all categories (with demo entries hidden), cloud profile sync via Supabase, and the **60-Second Eligibility Check**.
- **Privacy-First by Design:** FormSaathi **never** collects Aadhaar numbers, bank passwords, OTPs, or sensitive documents on its servers, and **never** submits applications automatically.
- **Plain-Language Guidance & Rejection Shield:** Every scholarship includes a **3-bullet summary** (*How much you get*, *Who qualifies*, *Exact documents needed*), a **"Ready to Apply" document cross-check**, and a **Pre-Application Rejection Shield** warning against common pitfalls (NPCI-DBT Aadhaar seeding, name/DOB mismatches, outdated certificates, scan size limits).

---

## Application Routes & Features

| Route | Purpose |
| :--- | :--- |
| `/` | **Home Dashboard** — Voice assistant widget, readiness progress, diversified opportunity feed, and quick actions. |
| `/recommendations` | **For You** — Unified Opportunity Intelligence Engine ranking scholarships, internships, jobs, hackathons, and fellowships with pagination, filters, and tracking. |
| `/scholarships` | **Find Scholarships** — National (NSP, AICTE, UGC), West Bengal (SVMCM, Aikyashree, OASIS), and Corporate (HDFC Parivartan, Reliance Foundation) schemes + `.ics` reminders. |
| `/opportunities` | **Internships, Research & Jobs** — Live APIs (Himalayas, Remotive, Devpost) + official Indian research & career directories (`?category=internship \| research \| job`). |
| `/eligibility` | **60-Second Eligibility Quiz** *(Signed-In Only)* — 6-step profile quiz with **100% Match Mode** toggle against official scholarships. |
| `/documents` | **Document Checklist & Optimizer** — Interactive per-scholarship checklist + browser-only **Portal Document Size & Photo Optimizer** (Free size check; Pro 1-click compression). |
| `/assistant` | **Application Assistant** — Multilingual voice & text assistant (`en-IN`, `hi-IN`, `bn-IN`) using Web Speech API with confirm-before-saving profile extraction. |
| `/progress` | **My Progress & Renewal Tracker** — Readiness scores, saved items, status tracking, **Renewal Due** dates, **Google Calendar / `.ics` reminders**, and smart header bell alerts. |
| `/helpdesk` | **Cyber Café & College Helpdesk Mode** — 20-second walk-in student eligibility desk with **Copy Slip** & **Print Slip** (plus Pro branding, shift history, and batch CSV check). |
| `/pro` | **FormSaathi Pro Studio** — Free vs. Pro comparison, **SOP & Financial-Need Statement Studio** (EN/HI/BN), and **Fresher Resume & Skill-Gap Snapshot**. |
| `/profile` | **My Profile** — Student education, income, state, category, and branch preferences synced to `localStorage` and Supabase. |
| `/login` | **Authentication** — Email/password Sign In, Sign Up, Password Reset, and **Continue with Google** via Supabase Auth. |
| `/help` | **Help & Support** — Voice diagnostics, searchable FAQs, official portal safety links, and **About Us** founder card. |

---

## API Endpoints

- `GET /api/recommendations` — Unified aggregator combining scholarships, internships, jobs, and competitions with deduplication and 5-minute server caching (`?refresh=1` to bypass cache).
- `GET /api/scholarships` — Aggregates National, West Bengal, Corporate, and Demo scholarship providers.
- `GET /api/internships` — Live internships from Himalayas & Remotive + official Indian internship/research directories (`q`, `country`, `page`, `refresh`).
- `GET /api/jobs` — Fresher and entry-level engineering/IT jobs (`q`, `country`, `page`, `refresh`).
- `GET /api/competitions` — Live hackathons (Devpost) + official Indian innovation & student ambassador directories (`category`, `country`, `mode`, `q`, `page`, `refresh`).

---

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, Turbopack)
- **UI & Language:** React `19.3.0`, TypeScript `5`, Tailwind CSS `v4`, `lucide-react`
- **Backend & Auth:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) with Row-Level Security (RLS) and Google OAuth
- **Voice:** Browser Web Speech API (`SpeechRecognition` / `SpeechSynthesis`)
- **Testing:** Node.js built-in test runner (`tests/*.test.ts`)

---

## Project Structure

```text
src/
├── app/                  # App Router pages & /api/* route handlers
├── components/           # AppShell, AssistantWidget, ProDocOptimizer, ScholarshipModal, ToastContainer, VoiceControls
├── context/              # AppContext.tsx (auth, profile, plan, tracking, localStorage + Supabase sync)
├── data/                 # Static/demo catalogs (scholarships.json, opportunities.json)
├── lib/
│   ├── calendar.ts       # .ics generator & Google Calendar URL builder
│   ├── i18n.ts           # English, Hindi, and Bengali UI strings
│   ├── opportunities/    # Providers, classifiers, matchers, unified ranker & deduplicator
│   ├── scholarships/     # Scholarship matcher, guidance/rejection shield, and providers
│   ├── supabase/         # Browser/server clients, config, redirect sanitization, DB helpers
│   └── voiceEngine.ts    # Web Speech API wrappers & multilingual NLP parser
└── types/                # Shared TypeScript interfaces
supabase/
└── migrations/           # 0001_formsaathi_schema.sql, 0002_extended_student_profile.sql, 0003_opportunities_discovery.sql
tests/
└── phase6.test.ts        # Core matching, classification, deduplication, ranking, and security tests
```

---

## Local Setup & Commands

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and add your public Supabase credentials (optional for Guest/local demo mode; required for Sign-In, Google OAuth, and cloud sync):
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
```

### 3. Database & Google OAuth (Supabase)
- Run the SQL migrations in `supabase/migrations/` (`0001`, `0002`, `0003`) in your Supabase SQL Editor.
- To enable **Continue with Google**, configure your Google OAuth Client ID/Secret in **Supabase Dashboard → Authentication → Providers → Google** and add `/auth/callback` to **Redirect URLs**.

### 4. Run, Lint, Test & Build
```bash
npm run dev     # Start local development server at http://localhost:3000
npm run lint    # Run ESLint
npx tsc --noEmit # Type-check TypeScript
npm test        # Run all unit tests in tests/*.test.ts
npm run build   # Build production bundle
```

---

## Disclaimer

Match scores, eligibility badges, and document readiness indicators are **indicative guidance only**. FormSaathi never charges fees for government schemes—always verify final eligibility, deadlines, and rules directly on official portals such as [scholarships.gov.in](https://scholarships.gov.in).

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, verification checks, multilingual/privacy guidelines, and pull request conventions.

---

## Author

**Kusal Sarkar** — Founder & Creator, FormSaathi  
LinkedIn: [linkedin.com/in/kusalsarkar](https://www.linkedin.com/in/kusalsarkar/)
