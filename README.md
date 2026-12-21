# TokenDiet — Deterministic LLM Cost Optimizer

TokenDiet helps engineering teams, AI product leads, and FinOps owners audit their monthly LLM spend across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, and Together AI) and produce an exact, auditable optimization waterfall.

All pricing math, tier filtering, caching hit-rate modeling, batch discounts, committed capacity, and explanations are **100% deterministic TypeScript** (`src/engine/`). An LLM (`gemini-3.5-flash-lite`) is used strictly for optional plain-English intake extraction, with every inferred field clearly badged **"Estimated"** on a pre-calculation review screen.

## Screenshots

- ![Intake and Estimated Review Screen](docs/screenshots/intake-review.png) _(TODO: add screenshot after Vercel deploy)_
- ![Deterministic Waterfall and Top-3 Report](docs/screenshots/report-waterfall.png) _(TODO: add screenshot after Vercel deploy)_
- ![Public /r/[id] Snapshot and OG Card](docs/screenshots/public-og.png) _(TODO: add screenshot after Vercel deploy)_

## Quick Start

```bash
npm install
cp .env.example .env.local
# Fill in env vars in .env.local (app runs in manual mode out of the box with AI_ENABLED=false)
npm run dev
```

Apply the Supabase database schema (`reports` + `leads` with Row-Level Security):

- Run [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) in the Supabase SQL Editor.

Verify locally:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Deploy on Render

A Render Blueprint is included in [`render.yaml`](render.yaml) (configured for Node 22 on the free web service tier):

1. In the Render Dashboard, choose **New + -> Blueprint** (or **New Web Service**) and connect `amanjotk013/LLM-Cost-Optimizer` (`main`).
2. Confirm settings:
   - **Runtime**: Node (`22`, also pinned via `.nvmrc` and `package.json` `engines`)
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/`
3. Add the environment variables from the table below in Render's **Environment** tab (`RENDER_EXTERNAL_URL` is also automatically used as a fallback for `metadataBase` and emailed `/r/[id]` links if `NEXT_PUBLIC_SITE_URL` is left unset).
4. Note: Render Free tier web services spin down after 15 minutes of inactivity (cold start on first request).

## Environment Variables

| Variable                        | Required                   | Purpose                                                                                                       |
| :------------------------------ | :------------------------- | :------------------------------------------------------------------------------------------------------------ |
| `AI_ENABLED`                    | No (`false` default)       | Enables `POST /api/intake` LLM extraction; when `false`, switches immediately to manual mode preserving text. |
| `GEMINI_API_KEY`                | For AI intake              | Google AI Studio key for `gemini-3.5-flash-lite`.                                                             |
| `NEXT_PUBLIC_SUPABASE_URL`      | For `/r/[id]` & leads      | Supabase project URL.                                                                                         |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For `/r/[id]` reads        | Public anon key used strictly for RLS-scoped `SELECT` on `reports`.                                           |
| `SUPABASE_SERVICE_ROLE_KEY`     | For saving reports/leads   | Server-only key used by `POST /api/reports` and `POST /api/leads`.                                            |
| `UPSTASH_REDIS_REST_URL`        | For rate limits & `$2` cap | Upstash Redis REST endpoint.                                                                                  |
| `UPSTASH_REDIS_REST_TOKEN`      | For rate limits & `$2` cap | Upstash Redis REST token.                                                                                     |
| `RESEND_API_KEY`                | For report emails          | Resend API key for sending `/r/[id]` links and price-drop alerts.                                             |
| `RESEND_FROM_EMAIL`             | For report emails          | Verified sender address in Resend.                                                                            |
| `NEXT_PUBLIC_SITE_URL`          | Recommended in prod        | Canonical origin for `metadataBase`, OG/Twitter images, and emailed links.                                    |

## 5 Real Engineering Decisions & Trade-Offs

1. **Deterministic TypeScript Engine vs. LLM-Generated Recommendations**
   - _Decision_: Restrict the LLM strictly to structured intake parsing (`POST /api/intake`), and compute every dollar figure, routing split, caching hit rate, and one-sentence explanation deterministically in `src/engine/`.
   - _Trade-off_: Explanations follow structured templates rather than free-form prose, but every recommendation is reproducible, testable (`34` unit tests), and impossible for the model to hallucinate.
2. **Together AI Instead of Groq for Hosted Open-Weight Pricing**
   - _Decision_: Checked Groq's official model table first, found key open-weight chat models (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) listed as `Contact Sales`, and switched to Together AI (`together.ai/pricing`) where flagship, mid, and smallest models have public per-1M token and cached-input rates.
   - _Trade-off_: Together AI has `0%` Batch discount for text models (vs. Groq's 50% on supported models), which is accurately reflected in `data/pricing.json` and `batch.ts`.
3. **Integer-Cent Step Accounting for the Waterfall**
   - _Decision_: Round each sequential step boundary (`baseline`, `afterStructural`, `afterCaching`, `afterBatch`, `final`) to integer cents and compute lever savings as `beforeCents - afterCents`.
   - _Trade-off_: Sub-cent amounts round to `$0.01`, so tiny test workloads can lose sub-cent precision, in exchange for guaranteeing `sum(levers) === baseline - final` with zero IEEE-754 drift.
4. **Post-Structural Caching Evaluated Only on Active Models**
   - _Decision_: Compute prompt caching only after the structural lever (downgrade or routing) chooses the active model allocation; replaced baseline models always contribute `$0` caching savings.
   - _Trade-off_: Slightly more complex allocation state passed from `structural.ts` to `caching.ts`, but prevents double-counting expensive flagship cache discounts onto a cheap replacement model (and accurately yields `$0` when downgrading to models without caching like `ministral-3b-2512`).
5. **Next.js 16 `cacheComponents` + `<Suspense>` on `/r/[id]` with `anon` RLS**
   - _Decision_: Keep `cacheComponents: true`, wrap dynamic snapshot loading in `<Suspense>` inside `src/app/r/[id]/page.tsx`, and grant `anon` `SELECT` access solely to `reports` while keeping `leads` service-role only.
   - _Trade-off_: `/r/[id]` streams snapshot data rather than statically pre-rendering unknown UUIDs, while guaranteeing zero email or company PII can ever leak through public queries or OG images.
