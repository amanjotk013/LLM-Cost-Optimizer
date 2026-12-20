# AI Usage Notes

Notes on AI-assisted mistakes, tool friction, and fixes during TokenDiet development (for `RETRO.md`):

## 2026-12-16 — Session 1

1. **`create-next-app` directory naming assumption**: Ran `create-next-app .` in `LLM Cost Optimizer`, which failed npm package naming validation due to spaces and capital letters. Fixed by scaffolding into `./tokendiet` and moving files to root.
2. **PowerShell `npm.ps1` execution policy**: Calling `npm` directly failed under Windows PowerShell due to `npm.ps1` script signing policy. Switched to `npm.cmd` and `npx.cmd`.
3. **Standalone `tsc --noEmit` vs Next.js `LayoutProps`**: The Next.js 16 template's `LayoutProps<"/">` type requires `.next/types` to be generated first, causing `npm run typecheck` (`tsc --noEmit`) to fail on a clean tree. Replaced with explicit `Readonly<{ children: React.ReactNode }>` so CI typecheck passes without a prior Next build.
4. **Vitest 5 `@types/node` peer conflict**: `create-next-app` defaulted `@types/node` to `^20`, which broke `vitest@5.1.2` installation (`peerOptional @types/node@"^22.0.0 || >=24.0.0"`). Fixed by updating `@types/node` to `^22`.
5. **Floating-point precision in routing split**: `1 - 0.7` in `src/engine/structural.ts` produced `0.30000000000000004`, caught immediately by `src/engine/optimize.test.ts`. Fixed with `Number((1 - fastShare).toFixed(4))`.
6. **Vitest `--reporter=json` default output behavior**: Assumed Vitest 5 prints `--reporter=json` to stdout, whereas Vitest 5 writes to `.vitest/json/output.json` by default unless `--outputFile` is passed. Updated `scripts/generate-tests-doc.mjs` to pass `--outputFile` in `os.tmpdir()` and clean up `.vitest/`.

## 2026-12-20 — Session 2

1. **Zod `z.input` vs `z.infer` mismatch in React state**: `StoredWorkspaceSchema` inferred `NormalizedWorkloadLineInput[]` (required defaulted fields), while `WorkloadForm` initially accepted `WorkloadLineInput[]` (`z.input` with optional defaulted fields), causing `tsc --noEmit` errors. Standardized form and storage props on `NormalizedWorkloadLineInput`.
2. **Next.js 16 `cacheComponents` build incompatibilities**: Added `export const runtime = "nodejs"` to `api/og/[id]/route.tsx` and un-suspended `params` access in `r/[id]/page.tsx`, both rejected by `next build` with `cacheComponents: true`. Fixed by removing `runtime` and wrapping `ReportSnapshotBody` in `<Suspense>`.
3. **PowerShell double-quoted commit message interpolation**: Passed `"feat: add Upstash rate limits, $2 daily spend cap, and ARCHITECTURE.md"` in double quotes under PowerShell, causing `$2` to expand to empty string in commit `15ae449`. Switched to single-quoted commit strings in PowerShell.
4. **Git author email pending**: Repo-local `user.name` is set to `amanjotk013`, while `user.email` was not yet provided by the user and still falls back to global `ahsanarshiyan2@gmail.com` until set locally.
