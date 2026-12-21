# TokenDiet Build Log

## Session 1 — 2026-12-16 (Phase 1: Scaffold, Verified Pricing Catalog, Tier Matrix & Deterministic Engine)

### What Shipped

- **Project Scaffold & CI (`493274f`)**: Next.js 16.5.2 (App Router, `src/`), TypeScript (`strict: true`), Tailwind CSS v4, Zod v4, ESLint + `eslint-config-prettier`, Prettier, Vitest 5.1.2, `.env.example`, and `.github/workflows/ci.yml` running lint, typecheck, and tests on `main`.
- **Verified Model & Pricing Catalog (`5b4f573`)**: Created `data/models.json`, `data/pricing.json`, and Zod schemas in `src/data/schemas.ts` covering 6 providers (OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, and Together AI as the hosted open-weight provider), with `source_url` and `checked_on: "2026-12-16"` on every entry and explicit `unverified` lists for missing provider fields.
- **Pricing Sources Generator (`a55870c`)**: Added `scripts/generate-pricing-sources.mjs` (`npm run gen:pricing-sources`) and generated `PRICING_SOURCES.md`.
- **Model Tiers & Judgment Matrix (`c30ff03`)**: Created `data/tiers.json` (`frontier` / `strong` / `cheap` across 6 task types, 18 placements with `source_url`, `checked_on`, and engineering `judgment` notes), `scripts/generate-model-tiers.mjs` (`npm run gen:model-tiers`), and generated `MODEL_TIERS.md`.
- **Deterministic Optimization Engine (`8f30565`)**: Implemented `src/engine/` (`baseline.ts`, `structural.ts`, `caching.ts`, `batch.ts`, `committed.ts`, `optimize.ts`, `catalog.ts`, `types.ts`):
  - Structural lever picks the cheaper between full downgrade and fast/heavy routing.
  - Prompt caching uses a Poisson warm-cache hit-rate model against provider TTL on active post-structural models only (replaced models contribute `$0`), skipping caching if write surcharge exceeds hit savings.
  - Batch lever applies provider batch discount on post-caching spend when `batchEligible` is true.
  - Committed capacity applies a flat `20%` discount last.
  - Integer-cent step accounting guarantees waterfall lever savings sum exactly to `baseline - final`.
  - Enforces `mustStayFrontier` (blocks downgrade and routing) and returns `"efficient"` when total savings `< $50/mo`, zero traffic, or already on the cheapest model.
- **Vitest Suite & Test Report (`bcc268c`)**: Wrote 13 unit tests in `src/engine/optimize.test.ts` (16 total passing across 3 test files), plus `scripts/generate-tests-doc.mjs` (`npm run gen:tests-doc`) and `TESTS.md`.

### What Was Hard / Friction Points

- **Windows / Tooling Setup**: PowerShell execution policy blocked `npm.ps1` (had to use `npm.cmd`/`npx.cmd`). `create-next-app .` failed because the workspace folder name `LLM Cost Optimizer` contains spaces and uppercase letters, so we scaffolded into a temporary subfolder and moved files up.
- **Dependency & Typecheck Fixes**: `create-next-app` pinned `@types/node@^20`, which conflicted with `vitest@5.1.2`'s peer dependency (`^22.0.0 || >=24.0.0`); bumped `@types/node` to `^22`. Also Next.js 16's generated `LayoutProps` in `src/app/layout.tsx` broke standalone `tsc --noEmit` in clean checkouts before `.next/types` exists, so we replaced it with `Readonly<{ children: React.ReactNode }>`.
- **Official Pricing Verification**:
  - `https://ai.google.dev/gemini-api/docs/pricing` redirected to `accounts.google.com` (auth-gated in browser), so Google Gemini pricing was verified directly through the official `gemini-api-docs` MCP server (`pricing.md` and `caching.md`).
  - Groq's official models page marks key open-weight models (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) as `Contact Sales`, leaving only 2 public-priced production chat models; switched hosted open-weight provider to Together AI (`together.ai/pricing`), which provides public prices and cache rates for flagship, mid, and smallest models.
  - DeepSeek's official pricing page lists only 2 models (`deepseek-v4-pro` and `deepseek-flash`) and no Batch API.

### What's Next (Phase 2)

- Plain-English intake parser (`POST /api/intake`) using an LLM strictly to extract structured `WorkloadInput` (with Zod validation and clarifying defaults), keeping all cost math deterministic in `src/engine/`.
- Interactive TokenDiet UI (workload form + plain-English intake, waterfall chart/breakdown, lever toggles, `must stay frontier` lock, and shareable results).
- Propose and get approval for Supabase schema, Upstash Redis rate limiting, Resend email reports, and `@vercel/og` share cards (per Rule 8 before adding packages/schema).

## Session 2 — 2026-12-20 (Phase 2 & Phase 3: Multi-Line UI, Intake Parser, Supabase Snapshots, OG Cards, Resend & Upstash Protection)

### What Shipped

- **Approved Dependencies & Env Template (`61ef7aa`)**: Installed `@supabase/supabase-js`, `resend`, `@upstash/redis`, `@upstash/ratelimit`, and `@vercel/og`; added `AI_ENABLED` and `NEXT_PUBLIC_SITE_URL` to `.env.example`.
- **Multi-Line Engine & Workload Form (`fba505c`)**: Extended `src/engine/` (`batchableShare`, `reasons.ts`, `top3.ts`, `multi.ts`), added Zod-validated `localStorage` persistence (`src/lib/storage.ts`), and built the multi-line Tailwind UI (`src/components/WorkloadForm.tsx`, `Navbar.tsx`, `Badge.tsx`, `TokenDietApp.tsx`). Note: `/ui-template` was not present in the repo, so UI components were built directly with Tailwind per user approval.
- **Report View & Waterfall Chart (`aa8f613`)**: Built `src/components/ReportView.tsx` and `src/components/WaterfallChart.tsx` showing headline metrics, sequential lever waterfall, template-based one-sentence per-line reasons, and top-3 eligible model comparison tables.
- **Plain-English Intake & Review Screen (`3075d62`)**: Implemented `POST /api/intake` (`gemini-3.5-flash-lite`, `responseMimeType: "application/json"`, `AI_ENABLED` flag, 8s timeout + 1 retry + manual fallback preserving user text), `PROMPTS.md`, `IntakeBox.tsx`, and the pre-calculation review screen displaying `"Estimated"` vs `"Stated"` badges.
- **Intake Validation Tests (`fae9dad`)**: Added 5 Vitest unit tests in `tests/intake-validation.test.ts` covering bad JSON, unknown models, out-of-range tokens/shares, fenced JSON provenance, and the 1,500-character request cap.
- **Supabase Schema & RLS (`52da0d2`)**: Added `supabase/migrations/001_init.sql` (`reports` and `leads` tables with RLS allowing public `SELECT` only on `reports`) and `src/lib/supabase.ts`.
- **Public Report Snapshot & Dynamic OG Card (`7aaa492`, `f92db35`)**: Added `POST /api/reports`, `GET /r/[id]` (wrapped in `<Suspense>` for Next.js 16 `cacheComponents`), `GET /api/og/[id]` via `@vercel/og`, OpenGraph/Twitter summary_large_image metadata, and `metadataBase` in `src/app/layout.tsx`.
- **Upstash Abuse Protection & Docs (`15ae449`)**: Added `src/lib/abuse.ts` (per-IP sliding-window rate limits on `/api/intake` and `/api/leads`, 1,500-char limit, `maxOutputTokens: 1024`, and `$2.00` UTC daily spend counter in Redis that switches `/api/intake` to manual mode with a banner when hit) and `ARCHITECTURE.md`.
- **Resend Leads, Honeypot & Conditional CTAs (`cd85c01`)**: Added `src/lib/leads-schema.ts`, `POST /api/leads` (honeypot + Resend report link email), `LeadCapturePanel.tsx` (shown only after results; Meterline panel when savings > $1,000/mo; honest efficient copy + `"Tell me when prices drop"` signup when savings < $50/mo), and `tests/leads.test.ts`.

### What Was Hard / Friction Points

- **Missing `/ui-template`**: Stopped to ask the user before proceeding; user approved building directly with Tailwind CSS.
- **Next.js 16 `cacheComponents: true` Build Rules**: `next build` rejected `export const runtime = "nodejs"` in `src/app/api/og/[id]/route.tsx` and rejected un-suspended `await params` + database fetch in `src/app/r/[id]/page.tsx`. Removed `runtime` export and wrapped the async report body in `<Suspense>`.
- **Vercel Deployment & Lighthouse**: `vercel` and `lighthouse` CLIs are not installed locally and live secrets (Supabase, Upstash, Resend, Gemini) are not configured locally; production `next build` verified cleanly and an env-var checklist + deployment/Lighthouse steps are prepared for the user.

### What's Next

- Set environment variables in Vercel and apply `supabase/migrations/001_init.sql` to your Supabase project.
- Deploy to Vercel (`amanjotk013/LLM-Cost-Optimizer`) and run Lighthouse mobile against the live URL to record any failing items.
- Complete `RETRO.md` from `AI_USAGE_NOTES.md`.

## Session 3 — 2026-12-21 (Phase 4: Accessibility, Edge Cases, Documentation & CI Verification)

### What Shipped

- **Git Identity Update**: Updated repo-local `user.email` to `amanjotkaur.87270@gmail.com` (`user.name` remains `amanjotk013`).
- **Accessibility, Contrast & Keyboard Hardening (`25b7fe2`)**: Added skip-to-main-content link in `Navbar.tsx`, `id="main-content"` landmarks, `aria-pressed` mode toggles, WCAG AA contrast adjustments (`slate-700` / `emerald-800` / `placeholder:text-slate-500`), `focus-visible` outlines across all form controls, `src/app/robots.ts`, and a screen-reader + collapsible semantic `<table>` text alternative in `WaterfallChart.tsx`.
- **Edge Case Fixes & Tests (`e78b9dd`)**: Hardened empty states (`WorkloadForm.tsx`, `ReportView.tsx`), finite upper bounds (`MAX_REQUESTS_PER_MONTH = 1_000_000_000`, `MAX_TOKENS_PER_REQUEST = 1_000_000`), removed-model handling (`Retired Model` badge & dropdown warning instead of crashing), Resend `{ error }` inspection with copy-link fallback warning, and `daily_cap_reached` manual-mode banner (`tests/edge-cases.test.ts`, bringing suite to `34/34` passing tests).
- **Documentation (`7d25c6a` + root stubs)**: Rewrote `README.md` (with 5 real trade-off decisions), expanded `ARCHITECTURE.md` (with Mermaid diagram and 10,000 reports/day scaling plan), documented prompt lessons in `PROMPTS.md`, and created `RETRO.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, and `METRICS.md`.

### What Was Hard / Friction Points

- **Lighthouse Mobile Audit**: `lighthouse` and `vercel` CLIs are not installed locally, so automated Lighthouse mobile scoring could not run locally in this environment; all semantic landmark, contrast, keyboard focus, and chart text-alternative fixes were applied directly in components and verified via `next build` and unit tests.
- **Resend SDK Error Handling**: Initial `/api/leads` implementation wrapped `resend.emails.send` in `try/catch` without inspecting `{ error }` in the return object; updated to check `sendError` explicitly and surface a copyable `/r/[id]` link warning.

### What's Next

- Add production environment variables in Vercel and apply `supabase/migrations/001_init.sql`.
- Run Lighthouse mobile against the live Vercel URL and paste scores/screenshot paths into `README.md`.

- **Render Deployment Prep**: Added `render.yaml` Blueprint, `.nvmrc` (`22`), `engines.node >= 22.0.0`, `RENDER_EXTERNAL_URL` + `x-forwarded-host` fallback in `src/app/layout.tsx` and `src/app/api/leads/route.ts`, and Render deploy instructions in `README.md`.

## Session 4 — 2026-12-21 (Visual Polish Pass & Mobile Lighthouse Optimization)

### What Shipped

- **Hero, Sample Card, Trust Row & Stepper (`124dc92`)**: Added `HeroSection.tsx` (green-to-white gradient, brand-highlighted headline, trust pill row using `PRICE_VERSION` and `PROVIDERS.length`, and static `"Sample Report"` teaser card with `$14,200/mo → $5,900/mo`, `$99,600/yr`, and mini waterfall bars) and `StepIndicator.tsx` (`Describe`, `Review`, `Report`), keeping Plain-English Intake as the default tab.
- **Neutral Info Strip & Preserved Text Toggle (`bacb912`)**: Replaced the yellow AI-disabled banner in `TokenDietApp.tsx` with a slim neutral info strip with an icon and a collapsible `"Show my description"` toggle, reserving yellow styling for true errors (`fallbackIsError`).
- **Workload Card Polish (`2ec4b28`)**: Styled `WorkloadForm.tsx` cards with `rounded-2xl`, soft shadow, hover state, a segmented quality requirement control, slider value chips, and a live `"Current spend"` chip per line computed via `computeModelMonthlyDollars`.
- **Report Polish & Count-Up (`f4d4816`)**: Added `AnimatedCurrency.tsx` (count-up honoring `prefers-reduced-motion`), `StickyShareButton.tsx`, gradient waterfall bars with lever labels in `WaterfallChart.tsx`, amber savings emphasis, and per-line savings badges in `ReportView.tsx`.
- **Initial Bundle & Hydration Optimization (`54e819c`)**: Kept `Navbar` and `HeroSection` as Server Components in `src/app/page.tsx`, removed redundant runtime Zod parsing on static catalog JSON (`src/lib/catalog-client.ts`), code-split `WorkloadForm` and `DynamicReportSection` via `next/dynamic`, separated zero-Zod `src/lib/workspace-defaults.ts` from `src/lib/storage.ts` so Zod loads lazily only when saved state exists or changes, and switched `hydrated` gating in `TokenDietApp.tsx` to a ref.

### What Was Hard / Friction Points

- **Mobile Lighthouse TBT Bottleneck**: Initial Lighthouse mobile runs scored `Performance: 71` (`TBT: 2,300 ms`) even after code-splitting `WorkloadForm` and `DynamicReportSection`, because `TokenDietApp.tsx` still pulled `zod` into the initial `/` bundle via `src/lib/storage.ts` and ran a redundant post-hydration `setHydrated(true)` re-render. Extracting `src/lib/workspace-defaults.ts` and moving storage/Zod imports into dynamic `import()` raised local warmed mobile Lighthouse scores to `Performance: 85` (`FCP: 1.5 s`, `LCP: 1.5 s`, `TBT: 550 ms`, `CLS: 0`, `Speed Index: 2.1 s`), `Accessibility: 100`, `Best Practices: 100`, `SEO: 100`.

### What's Next

- Monitor the automated Render redeploy from `main` and optionally run Lighthouse mobile against the live Render URL once deployed.
