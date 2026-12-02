# AGENTS.md — Core AI Operating Directives (`zera.id`)

This file defines the mandatory operating rules for AI coding agents working in this repository. Follow every rule below without exception.

---

## 1. Context Loading & Token Efficiency

1. **Read Selectively**: Start with `README.md` for project topology, then read **only** the single `docs/*.md` guide matching the task domain:
   - Visual / layout / mobile PWA changes -> `docs/UI-UX-VISUAL.md`
   - Subscriptions, `Online`/`Hybrid` programs, metrics, or Coach flows -> `docs/PRODUCT-RULES.md`
   - Auth, account lifecycle, RBAC, or billing/webhooks -> `docs/SECURITY-AND-PAYMENT.md`
   - Prisma schema, queries, storage, or WIB scheduling -> `docs/DATA-AND-ARCHITECTURE.md`
2. **Avoid Redundant Scans**: Use the directory map in `README.md` to jump directly to target files instead of broad repository searches.
3. **Clarify Before Large Refactors**: When product requirements or UX behavior are ambiguous, ask concise clarifying questions before editing multiple files.

---

## 2. Hard Security, Account & Payment Invariants

1. **Server-Resolved Identity Only**
   - Never accept `userId`, `role`, or `organizationId` from client arguments as authority. Resolve caller identity strictly from the verified `HttpOnly` JWT session on the server.
   - Validate `UserStatus.ACTIVE` and current `tokenVersion` on sensitive reads/mutations.
2. **Strict 5-Role Authorization (`USER`, `COACH`, `PARTNER_ADMIN`, `ADMIN`, `SUPERADMIN`)**
   - `USER`: Must hold an active `TrackingPass` or active `Enrollment` to write daily logs; can access program content/media only for purchased programs and unlocked schedule days.
   - `COACH` / `PARTNER_ADMIN`: Strictly isolated to their own organization's programs, batches, and enrolled students. Never expose cross-tenant records.
   - `ADMIN` / `SUPERADMIN`: Enforce explicit role guards on all `/admin` routes and administrative Server Actions.
3. **Single-Gate Payment Rule**
   - Never trust client-submitted prices or allow client-triggered paid activation.
   - All paid `TrackingPass` and `Program` activations must pass exclusively through `src/wellness/services/payment-orchestrator.ts` via `POST /api/webhooks/midtrans` (verified `SHA-512` signature, exact DB `gross_amount` match, atomic PostgreSQL `FOR UPDATE` row locks, and hard production guard blocking simulation when `NODE_ENV=production`).
4. **Account Deletion & Secret Hygiene**
   - Account self-deletion must anonymize PII while keeping financial transaction ledgers intact and protecting the sole `SUPERADMIN`.
   - Never write secrets, API keys, demo passwords, or private endpoints into source code or `.md` files.

---

## 3. Data, Timezone & Engineering Discipline

1. **Supabase PostgreSQL Single Source of Truth**
   - Persist all user data, entitlements, daily logs, custom vessels, body metrics, and program progress in PostgreSQL (and media in Supabase Storage).
   - Never create client-side business databases; `localStorage` is strictly for lightweight, non-sensitive UI preferences.
2. **Canonical WIB Timezone (`Asia/Jakarta`)**
   - Compute all date keys (`YYYY-MM-DD`), `00:00 WIB` unlocks, and `23:59 WIB` cutoffs using shared helpers in `src/wellness/utils/timezone.ts` (`Asia/Jakarta`, `UTC+7`) so SSR and client never drift.
3. **Centralized Shared Logic (DRY)**
   - Reuse existing calculators and validators in `src/wellness/utils/wellness-metrics.ts`, `src/wellness/services/`, and `src/wellness/validators/` rather than duplicating formulas inside UI components.
4. **Mobile-First PWA Performance**
   - Optimize for iOS Safari & Android Chrome PWA: edge-to-edge safe-area support (`viewport-fit=cover`), GPU-friendly transforms (`transform`/`opacity`), zero `N+1` database queries, and clean SSR hydration.

---

## 4. Verification, CI & Git Workflow

1. **Fast Local Verification (Default Gate)**
   - After modifying TypeScript/React code, run fast local static checks:
     ```bash
     npx tsc --noEmit
     npx eslint --quiet src/
     ```
   - If you change behavior covered by an existing unit test in `src/__tests__/`, update that test file so GitHub Actions CI stays green.
2. **GitHub Actions CI (`.github/workflows/ci.yml`)**
   - Full Vitest coverage, security scripts, Next.js production build, PostgreSQL 16 migrations/seed, row-lock concurrency tests, and Playwright E2E execute automatically in CI on push/PR to `main`.
3. **Explicit Git Push Policy**
   - **Never** run `git commit` or `git push` automatically after completing code edits; wait until the user explicitly instructs `git push`.
4. **Documentation Maintenance**
   - Keep every `.md` file concise (**strictly < 200 lines**) and free of outdated claims when architecture or product rules evolve.
