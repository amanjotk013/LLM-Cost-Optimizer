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
