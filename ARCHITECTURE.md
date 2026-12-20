# TokenDiet Architecture & Abuse Protection (`ARCHITECTURE.md`)

## 1. Core Architectural Principle

All cost calculations, tier filtering, caching hit-rate math, batch discounts, committed capacity discounts, top-3 comparisons, and one-sentence explanations are **100% deterministic TypeScript** (`src/engine/`).

An LLM (`gemini-3.5-flash-lite`) is used **only** for optional plain-English workload extraction (`POST /api/intake`), returning strict Zod-validated JSON where every extracted field is tagged `"stated"` or `"inferred"`. Users review and edit `"Estimated"` fields before any cost calculation executes.

## 2. Data Flow

1. **Input**: Plain-English description (up to 1,500 chars via `POST /api/intake`) or direct multi-line manual entry (`src/components/WorkloadForm.tsx`), persisted to `localStorage` with Zod-validated restore (`src/lib/storage.ts`).
2. **Review**: Extracted lines render with `"Estimated"` / `"Stated"` badges (`mode === "review"`) prior to cost execution.
3. **Deterministic Engine**: `optimizeMultiLine` computes:
   - `baseline`
   - `structural` (`downgrade` vs `routing`, picking the lower cost; blocked when `mustStayFrontier` is true)
   - `caching` (Poisson warm-cache hit rate against provider TTL on active post-structural models only; `0` for replaced models)
   - `batch` (provider batch discount scaled by `batchableShare`)
   - `committed` (flat 20% discount applied last)
   - Waterfall invariant: sum of lever savings equals `baseline - final` in integer cents.
4. **Persistence & Sharing**:
   - `POST /api/reports` stores immutable report snapshots (`lines`, `result`, `price_version`, `created_at`) in Supabase `reports`.
   - `GET /r/[id]` renders public snapshot pages using `anon` RLS read access only (no `email` or `company` fields ever leave `leads`).
   - `GET /api/og/[id]` generates dynamic `1200x630` OpenGraph / Twitter cards via `@vercel/og`.

## 3. Abuse Protection (`src/lib/abuse.ts`)

| Control                    | Scope              | Limit                                                         | Behavior on Trigger                                      |
| :------------------------- | :----------------- | :------------------------------------------------------------ | :------------------------------------------------------- |
| Input length cap           | `POST /api/intake` | Max `1,500` characters                                        | HTTP `400` validation error                              |
| Output token cap           | `POST /api/intake` | `maxOutputTokens: 1024`                                       | Truncates runaway generation                             |
| Timeout & retry            | `POST /api/intake` | `8s` timeout + 1 retry                                        | Falls back to manual mode preserving user text           |
| Feature flag               | `POST /api/intake` | `AI_ENABLED=true`                                             | Immediate manual-mode fallback with banner               |
| Per-IP rate limit (intake) | `POST /api/intake` | `10` req / `10 min` sliding window (Upstash)                  | HTTP `429` + manual-mode fallback preserving text        |
| Per-IP rate limit (leads)  | `POST /api/leads`  | `5` req / `10 min` sliding window (Upstash)                   | HTTP `429` error                                         |
| Global daily spend cap     | `POST /api/intake` | `$2.00 / UTC day` (`2,000,000` microdollars in Upstash Redis) | Switches UI to manual mode with banner & preserved text  |
| Honeypot field             | `POST /api/leads`  | Hidden `website` field                                        | Silently accepts (`200`) without DB insert or email send |

## 4. Database Security (Supabase RLS)

See [supabase/migrations/001_init.sql](supabase/migrations/001_init.sql):

- RLS is enabled on both `public.reports` and `public.leads`.
- `anon` / `authenticated` roles have `SELECT` access **only** on `public.reports`.
- `public.leads` has zero public policies; inserts occur exclusively server-side via `SUPABASE_SERVICE_ROLE_KEY`.
