# zera.id — Wellness & Fitness Training PWA

`zera.id` is a mobile-first Progressive Web Application (PWA) combining subscription-based daily wellness tracking (**Sleep**, **Meal**, **Water**, **Steps**) with in-app **Online** and **Hybrid** training programs.

- **Daily Tracking Subscription (`Tracking Pass`)**: Unlocks daily habit logging, personalized calorie/hydration metrics, and longitudinal history. Active program enrollment also grants daily tracking access during the active program period.
- **Online Programs (`ONLINE`)**: 100% digital day-by-day training, recovery, and custom task protocols.
- **Hybrid Programs (`HYBRID`)**: Combines daily digital protocols with scheduled batch sessions (**Virtual Meeting** or **On-Site Meetup**).
- **Coach & Community Loop**: Coaches and Partner Admins monitor student progress/metrics in `/admin` and run two-way feedback via linked third-party chat channels (`communityLink`).

---

## 1. Production Tech Stack

- **Framework**: Next.js 16 (App Router, React Server Components, Server Actions), React 18, TypeScript
- **Database (Single Source of Truth)**: PostgreSQL (Supabase) via Prisma ORM (`DATABASE_URL` via Transaction Pooler `:6543?pgbouncer=true`, `DIRECT_URL` via `:5432` for migrations)
- **Media Storage**: Supabase Storage (private signed URLs for protected media, image processing via `sharp`)
- **Payments**: Midtrans QRIS (`POST /api/webhooks/midtrans` + atomic PostgreSQL row locks)
- **Messaging & Monitoring**: Resend (transactional email), Web Push (`web-push`), Sentry (`@sentry/nextjs`)
- **Styling**: Tailwind CSS, CSS custom properties, hardware-accelerated mobile PWA layout
- **Testing & CI**: Vitest + Testing Library, Playwright E2E, GitHub Actions (`.github/workflows/ci.yml`)

---

## 2. Non-Negotiable Architecture & Security Invariants

1. **Single Source of Truth (No Local Business DB)**
   - All accounts, sessions, entitlements, daily logs, custom water vessels, body weight history, program enrollments, and transactions live strictly in **Supabase PostgreSQL** (and **Supabase Storage** for files).
   - Never store business state, paid access, or health logs in client-side databases. `localStorage` is restricted to non-sensitive UI state only.
2. **Account Security & Lifecycle Integrity**
   - Server actions and API routes must **never** trust `userId` or `role` from client payloads; identity is resolved exclusively from the verified `HttpOnly` JWT session.
   - Sessions validate live `UserStatus.ACTIVE` and `tokenVersion` on sensitive operations (instant session revocation on sign-out, password change/reset, or account suspension).
   - Enforce email OTP verification before full activation, anti-hijack protection on unverified accounts, anti-enumeration on password reset, and strict auth rate-limiting.
   - Self-account deletion anonymizes PII while preserving financial transaction ledgers for audit integrity and blocking deletion of the sole `SUPERADMIN`.
3. **5-Role Content & Tenant Authorization**
   - Roles: `USER`, `COACH`, `PARTNER_ADMIN`, `ADMIN`, `SUPERADMIN`.
   - `USER`: Writes daily logs only with an active `TrackingPass` or active `Enrollment`; accesses program media/tasks only for purchased programs and unlocked schedule days.
   - `COACH` / `PARTNER_ADMIN`: Strictly scoped to their own organization's programs, batches, and enrolled students (zero cross-organization read/write).
   - `ADMIN` / `SUPERADMIN`: Platform governance, approvals, settlements, and audit oversight.
4. **Single-Gate Payment Integrity**
   - Clients never submit prices or self-activate subscriptions/programs; all prices are read server-side from PostgreSQL.
   - Paid activations (`TrackingPass` and `Program` enrollments) execute **exclusively** through `src/wellness/services/payment-orchestrator.ts` via verified `POST /api/webhooks/midtrans`:
     - Cryptographic `SHA-512` Midtrans signature verification + exact DB `gross_amount` match.
     - Atomic PostgreSQL transaction with row-level `FOR UPDATE` locks (`lockProgramRow`, `lockUserRow`) preventing double-activation and batch seat overbooking.
     - Payment simulation endpoints/actions are hard-blocked when `NODE_ENV=production`.
5. **Canonical WIB Timezone (`Asia/Jakarta`)**
   - All program batch start/end dates, `00:00 WIB` daily unlocks, `23:59 WIB` cutoffs, and daily log date keys (`YYYY-MM-DD`) use `Asia/Jakarta` (`UTC+7`).

---

## 3. Application Surface Map

- `/` — Landing & Auth Gateway (Email/Password, 6-digit Email OTP, Google OAuth)
- `/onboarding` — 5-step member profile & baseline setup
- `/dashboard` — Member mobile-first 4-tab PWA shell:
  - **Home (`MyPlanTab`)**: Date strip, Buddy character + profile summary, daily check-ins (`Sleep`, `Meal`, `Water`, `Steps`, `More Training`), clickable `Metrics` detail & history pages, compact `My Program` bar.
  - **Explore (`ExplorePlanTab`)**: Sports categories (`More`), `Online Programs`, `Hybrid Programs`, city filter, `Top Community` (top 5), curated widgets, catalog search/filter/sort.
  - **My Program (`MyProgramsTab`)**: Explore-style program cards with `All`, `Active`, `Upcoming`, and `History` (past/completed programs) filters + program detail view.
  - **Profile (`ProfileTab`)**: Compact identity header, language toggle (`EN`/`ID`), personal/emergency/security settings, inbox & payment history, share progress, sign-out.
- `/admin` — Desktop-guarded console scoped by staff/coach role

---

## 4. Codebase Directory Map

```text
prisma/
  schema.prisma                 # PostgreSQL models, enums, indexes
  migrations/                   # SQL migrations deployed via Prisma
src/
  app/
    layout.tsx, globals.css     # Root PWA shell & global styles
    dashboard/page.tsx          # SSR loader for member dashboard
    admin/                      # Role-gated admin & coach console
    api/webhooks/midtrans/      # Single-gate verified QRIS payment webhook
    api/                        # Auth, explore catalog, avatar/media signed routes
  components/
    dashboard/DashboardClient.tsx
    dashboard/tabs/             # MyPlanTab, ExplorePlanTab, MyProgramsTab, ProfileTab, shared
    dashboard/tabs/my-plan/     # BodyChatHero, CohortPerformanceCard, DailyCheckIn
    checkout/                   # QrisCheckoutModal
  wellness/
    actions/                    # Server Actions (auth, daily-log, account, tracking-pass, refunds)
    services/                   # payment-orchestrator, tracking-entitlement, daily-log
    security/                   # RBAC guards, CSRF, rate-limiting, session validation
    integrations/               # Midtrans, Supabase storage, Resend email, audit logs
    utils/                      # timezone (WIB), wellness-metrics, timeline, nutrition
    validators/                 # Zod input schemas
  __tests__/                    # Vitest unit, security, API, and component suites
```

---

## 5. Development, CI & Environment

- **Local Setup**: `npm install` -> `npx prisma generate` -> `npm run dev`
- **Fast Local Check**: `npx tsc --noEmit` and `npx eslint --quiet src/`
- **GitHub Actions CI (`.github/workflows/ci.yml`)**: Runs automatically on `push` / `pull_request` to `main` (Typecheck, ESLint, Vitest coverage, security scripts, production build, PostgreSQL 16 migrations/seed, row-lock quota concurrency, Playwright E2E).
- **Required Environment Keys (Names Only)**:
  - Core: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `APP_URL`, `NODE_ENV`
  - Storage & Auth: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
  - Billing & Comms: `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`, `RESEND_API_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`

---

## 6. Documentation Index

- `AGENTS.md` — Core AI agent operating rules, execution workflow, and safety guardrails.
- `docs/UI-UX-VISUAL.md` — Mobile-first PWA layout, interaction patterns, and component standards.
- `docs/PRODUCT-RULES.md` — `Tracking Pass`, `Online`/`Hybrid` program rules, metrics formulas, and Coach workflow.
- `docs/SECURITY-AND-PAYMENT.md` — Account protection, 5-role authorization matrix, and single-gate QRIS payment rules.
- `docs/DATA-AND-ARCHITECTURE.md` — Supabase PostgreSQL schema invariants, media storage, and WIB (`Asia/Jakarta`) rules.
