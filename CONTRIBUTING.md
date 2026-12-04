# Contributing to FormSaathi

Thank you for your interest in contributing to **FormSaathi** — a voice-first scholarship and student opportunity platform supporting English, Hindi (हिन्दी), and Bengali (বাংলা).

---

## Prerequisites

- **Node.js:** `22.15+` or `24 LTS` (required for `node:module`'s `registerHooks` used by the test loader in `tests/register-alias.mjs`)
- **npm:** `10+`
- **Git**

---

## Fork & Local Setup

1. **Fork** [kusalar/FormSaathi](https://github.com/kusalar/FormSaathi) on GitHub.
2. **Clone your fork and configure `upstream`:**
   ```bash
   git clone https://github.com/<your-username>/FormSaathi.git
   cd FormSaathi
   git remote add upstream https://github.com/kusalar/FormSaathi.git
   ```
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Configure environment variables (optional for Guest/Demo mode):**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` only if testing sign-in, Google OAuth, or cloud profile sync. If configuring a Supabase project, run the SQL files in `supabase/migrations/` in order (`0001` → `0002` → `0003`).
5. **Start the development server:**
   ```bash
   npm run dev
   ```

---

## Verification Checks

Run all four checks before opening a pull request (this matches `.github/workflows/ci.yml`):

```bash
npx tsc --noEmit   # Type-check TypeScript
npm run lint       # Run ESLint
npm test           # Run all unit tests in tests/*.test.ts
npm run build      # Verify Next.js production build
```

---

## Project Guidelines & Guardrails

- **Privacy-First by Design:** Never ask for, store, or transmit Aadhaar numbers, bank passwords, OTPs, or sensitive identity documents, and never auto-submit external applications.
- **Guest vs. Signed-In Separation:** Guest mode only displays clearly labelled `DEMO` items; signed-in mode unlocks official/live sources and hides demo entries.
- **Multilingual Parity (EN / HI / BN):** Place shared UI copy in `src/lib/i18n.ts` using `UI_TEXT` and `t(entry, lang)` with complete `en`, `hi`, and `bn` translations. `tests/i18n.test.ts` enforces non-empty strings across all three languages.
- **Official Data Integrity:** Never fabricate scholarship amounts, eligibility rules, or deadlines. Mark unverified windows clearly so students confirm on official portals.
- **Tests:** Add or update unit tests in `tests/*.test.ts` for matching, NLP parsing, calendar generation, guidance, or routing changes.

---

## Branch & Commit Conventions

1. Create a focused branch from an up-to-date `main`:
   ```bash
   git checkout main
   git pull upstream main
   git checkout -b feat/short-description
   ```
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) matching the repository history (for example: `feat: ...`, `fix: ...`, `docs: ...`, `test: ...`, `chore: ...`).
3. Keep pull requests focused on a single concern, describe what changed and why, and note which verification commands you ran.
