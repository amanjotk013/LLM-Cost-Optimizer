# TokenDiet Architecture (`ARCHITECTURE.md`)

## 1. System Diagram

```mermaid
flowchart TD
  U["User Browser (Plain-English or Manual)"] -->|"POST /api/intake (<=1500 chars)"| RL["Upstash Rate Limit & $2/day Cap"]
  RL -->|"AI_ENABLED=true & under cap"| G["Gemini 3.5 Flash-Lite (8s timeout, 1 retry)"]
  RL -->|"Cap hit / AI disabled / timeout"| MAN["Manual Mode Fallback (Text Preserved)"]
  G -->|"Zod-validated JSON (stated/inferred)"| REV["Review Screen (Estimated Badges)"]
  REV -->|"User confirms lines"| ENG["Deterministic TS Engine (src/engine/)"]
  U -->|"Manual Form + localStorage"| ENG
  ENG -->|"Waterfall + Top-3 + Reasons"| RPT["Report View + Conditional CTA"]
  RPT -->|"POST /api/reports"| SB["Supabase reports (RLS: public SELECT)"]
  RPT -->|"POST /api/leads (honeypot + RL)"| SB2["Supabase leads (service-role only)"]
  RPT -->|"Resend email"| EM["Public Link /r/[id]"]
  SB --> PUB["GET /r/[id] + GET /api/og/[id]"]
```

## 2. End-to-End Data Flow

1. **Intake & Local Persistence**: Users either describe their stack in plain English (`IntakeBox.tsx`) or enter workload lines directly (`WorkloadForm.tsx`). Workspace state persists to `localStorage` under `tokendiet:workspace:v1` using `StoredWorkspaceSchema` (`src/lib/storage.ts`).
2. **Pre-Calculation Review**: When `POST /api/intake` succeeds, `TokenDietApp.tsx` switches to `mode === "review"` with `"Estimated"` / `"Stated"` badges on every field **before** any cost engine function runs.
3. **Deterministic Engine (`src/engine/`)**:
   - `baseline.ts`: computes monthly USD in integer cents from verified rates in `data/pricing.json`.
   - `structural.ts`: compares 100% downgrade vs. task-specific fast/heavy routing from `data/tiers.json`, picking the lower cost (unless `mustStayFrontier` locks the model).
   - `caching.ts`: models warm-cache hit probability via $1 - e^{-\lambda \cdot \text{ttl}}$ from monthly request density against provider TTL, evaluated strictly on active post-structural models (and skipped if write overhead exceeds hit savings).
   - `batch.ts`: applies `price.batch_discount` scaled by `batchableShare`.
   - `committed.ts`: applies a flat `20%` discount last.
   - `optimize.ts` / `multi.ts`: aggregates the 4-lever waterfall (`sum(levers) === baseline - final`), flags `< $50/mo` or already-cheapest workloads as `"efficient"`, and attaches template reasons (`reasons.ts`) plus Top-3 comparisons (`top3.ts`).
4. **Public Snapshots & Lead Capture**:
   - `POST /api/reports` recomputes the report server-side and stores `{ lines, result, price_version }` in `public.reports`.
   - `GET /r/[id]` reads only `public.reports` (`anon` RLS policy) inside `<Suspense>` and serves dynamic OpenGraph/Twitter images via `GET /api/og/[id]` (`@vercel/og`).
   - `POST /api/leads` enforces honeypot filtering (`website`), per-IP rate limiting, inserts into `public.leads` via `SUPABASE_SERVICE_ROLE_KEY`, and emails the `/r/[id]` link via Resend (returning a copyable link + warning if email delivery fails).

## 3. Stack Rationale

- **Next.js App Router + TypeScript strict**: Colocates SSR public report routes (`/r/[id]`), OG image generation, and serverless API endpoints in one deployable unit.
- **Zod**: Enforces schema boundaries at every untrusted edge: static pricing JSON (`src/data/schemas.ts`), `localStorage` restore, `/api/intake` LLM output, `/api/reports`, and `/api/leads`.
- **Vitest**: Fast deterministic test runner for pricing math, waterfall invariants, intake validation, and API edge cases.
- **Supabase + RLS**: Public reads touch only `reports` snapshots; `leads` (emails/companies) remain strictly private to server routes.
- **Upstash Redis**: Serverless HTTP-based rate limiting and atomic UTC-daily spend tracking with zero connection-pool overhead.
- **Resend + `@vercel/og`**: Transactional link delivery and dynamic `1200x630` PNG social cards with minimal operational setup.

## 4. How Cost and Latency Are Bounded

| Control                | Limit                                                            | Effect                                                                                                |
| :--------------------- | :--------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- |
| Input size cap         | `1,500` chars max                                                | Caps prompt tokens and prevents prompt-stuffing bills (`HTTP 400` above limit).                       |
| Output token cap       | `maxOutputTokens: 1024`                                          | Bounds Gemini generation cost and response latency.                                                   |
| Timeout & retry        | `8s` `AbortSignal.timeout` + max `1` retry                       | Prevents serverless function hangs; falls back to manual mode preserving text.                        |
| Per-IP sliding window  | `10` req / `10m` (`/api/intake`), `5` req / `10m` (`/api/leads`) | Mitigates scripted abuse via Upstash Ratelimit.                                                       |
| Global daily spend cap | `$2.00 / UTC day` (`2,000,000` microdollars)                     | Stops AI intake cleanly (`reason: "daily_cap_reached"`) and switches UI to manual mode with a banner. |
| Engine latency         | Pure in-memory math (`<5ms`)                                     | Zero database or network calls during interactive recalculation.                                      |

## 5. What Changes at 10,000 Reports / Day

At `10,000` reports/day (`~7` reports/min average, ~`30-50` req/min peak):

1. **Caching `/r/[id]` and `/api/og/[id]`**: Add `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800` on immutable report snapshots and generated OG PNGs so Vercel's CDN serves repeat social/link views without hitting Supabase or re-rendering `@vercel/og`.
2. **Async Email Queue**: Move `resend.emails.send` off the synchronous `POST /api/leads` request path onto a background queue (e.g., Upstash QStash) with retries and dead-letter logging so Resend latency never stalls lead responses.
3. **Database Scaling & Indexing**: Enable Supabase Supavisor transaction pooling for serverless bursts, add monthly partitioning or cold archival on `reports` (`~300k` rows/month), and enforce deduplication/content-hash keys so identical workload submissions reuse an existing snapshot.
4. **Atomic Redis Cap Check + Intake Budget**: Replace separate `GET` + `INCRBY` daily spend checks with a single atomic Lua script (`INCRBY` + cap check in one round trip) so concurrent intake bursts cannot overshoot `$2.00` during race windows, and raise/tier the daily cap or move intake behind Turnstile if bots exhaust it.
5. **Pricing Catalog Versioning**: Store `data/pricing.json` snapshots keyed by `price_version` in object storage/DB so historical `/r/[id]` reports can re-render or compare against current pricing without relying on a single checked-in JSON file.
