# TokenDiet Retrospective (`RETRO.md`)

> Synthesized from `AI_USAGE_NOTES.md` and `BUILD_LOG.md` across Phases 1–4.

## What Worked Well

- **Deterministic TypeScript core (`src/engine/`)**: Keeping all cost math, waterfall accounting, caching hit rates, and template reasons out of the LLM prevented hallucinated pricing and made `34` unit tests fast and repeatable.
- **Zod at every boundary**: Validating `data/*.json`, `localStorage`, `/api/intake`, `/api/reports`, and `/api/leads` caught mismatched types and bad inputs early.
- **Small Conventional Commits**: Committing after every coherent sub-step with `lint + typecheck + vitest` kept regressions isolated and easy to trace.

## What Broke or Needed Correction (from `AI_USAGE_NOTES.md`)

1. **Scaffold & Windows tooling**: `create-next-app .` rejected the workspace folder name (`LLM Cost Optimizer`); `npm.ps1` failed under PowerShell policy (`npm.cmd` worked).
2. **Next.js 16 strict typegen & `cacheComponents`**: `LayoutProps<"/">` broke standalone `tsc --noEmit` without `.next/types`, and `cacheComponents: true` rejected `export const runtime = "nodejs"` in `api/og/[id]/route.tsx` and un-suspended `params` in `r/[id]/page.tsx`.
3. **Vitest 5 & IEEE-754 nuances**: `@types/node@^20` conflicted with `vitest@5.1.2`; `1 - 0.7` produced `0.30000000000000004` in routing shares; `vitest --reporter=json` wrote to `.vitest/json/output.json` instead of stdout.
4. **PowerShell commit interpolation**: Double quotes caused `$2` to expand to an empty string in commit `15ae449`.
5. **Deferred external verification**: Live Vercel deployment and Lighthouse mobile scoring remain to be executed once production secrets are configured.

## What I Would Do Differently Next Time

- TODO: Add personal reflections after live Vercel deploy, Supabase verification, and Lighthouse audit.
