# AI Usage Notes

Notes on AI-assisted mistakes, tool friction, and fixes during TokenDiet development (for `RETRO.md`):

## 2026-12-16 — Session 1

1. **`create-next-app` directory naming assumption**: Ran `create-next-app .` in `LLM Cost Optimizer`, which failed npm package naming validation due to spaces and capital letters. Fixed by scaffolding into `./tokendiet` and moving files to root.
2. **PowerShell `npm.ps1` execution policy**: Calling `npm` directly failed under Windows PowerShell due to `npm.ps1` script signing policy. Switched to `npm.cmd` and `npx.cmd`.
3. **Standalone `tsc --noEmit` vs Next.js `LayoutProps`**: The Next.js 16 template's `LayoutProps<"/">` type requires `.next/types` to be generated first, causing `npm run typecheck` (`tsc --noEmit`) to fail on a clean tree. Replaced with explicit `Readonly<{ children: React.ReactNode }>` so CI typecheck passes without a prior Next build.
4. **Vitest 5 `@types/node` peer conflict**: `create-next-app` defaulted `@types/node` to `^20`, which broke `vitest@5.1.2` installation (`peerOptional @types/node@"^22.0.0 || >=24.0.0"`). Fixed by updating `@types/node` to `^22`.
5. **Floating-point precision in routing split**: `1 - 0.7` in `src/engine/structural.ts` produced `0.30000000000000004`, caught immediately by `src/engine/optimize.test.ts`. Fixed with `Number((1 - fastShare).toFixed(4))`.
6. **Vitest `--reporter=json` default output behavior**: Assumed Vitest 5 prints `--reporter=json` to stdout, whereas Vitest 5 writes to `.vitest/json/output.json` by default unless `--outputFile` is passed. Updated `scripts/generate-tests-doc.mjs` to pass `--outputFile` in `os.tmpdir()` and clean up `.vitest/`.
