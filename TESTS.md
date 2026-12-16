# TokenDiet Test Suite

> Auto-generated from live Vitest execution via `scripts/generate-tests-doc.mjs`.
> Run date: **2026-12-16** | Status: **PASS** | Passed: **16/16** tests across **6** suites

## Summary by File

| File                          | Suite                                 | Passed | Failed | Duration (ms) |
| :---------------------------- | :------------------------------------ | -----: | -----: | ------------: |
| `tests/data-catalog.test.ts`  | models, pricing, and tiers data files |      2 |      0 |            74 |
| `tests/smoke.test.ts`         | scaffold                              |      1 |      0 |             8 |
| `src/engine/optimize.test.ts` | TokenDiet cost optimization engine    |     13 |      0 |            50 |

## Test Cases

### `tests/data-catalog.test.ts`

| Status | Test                                                                                                                   | Duration (ms) |
| :----- | :--------------------------------------------------------------------------------------------------------------------- | ------------: |
| PASS   | models, pricing, and tiers data files validates models.json and pricing.json against Zod schemas                       |            57 |
| PASS   | models, pricing, and tiers data files validates tiers.json covering 3 tiers x 6 task types with valid model references |            17 |

### `tests/smoke.test.ts`

| Status | Test                                           | Duration (ms) |
| :----- | :--------------------------------------------- | ------------: |
| PASS   | scaffold runs Vitest in TypeScript strict mode |             8 |

### `src/engine/optimize.test.ts`

| Status | Test                                                                                                                         | Duration (ms) |
| :----- | :--------------------------------------------------------------------------------------------------------------------------- | ------------: |
| PASS   | TokenDiet cost optimization engine computes deterministic baseline monthly cost from verified prices                         |            13 |
| PASS   | TokenDiet cost optimization engine ensures waterfall lever savings sum exactly to baseline minus final                       |             4 |
| PASS   | TokenDiet cost optimization engine picks downgrade when 100% downgrade is cheaper than routing                               |             6 |
| PASS   | TokenDiet cost optimization engine picks routing when partial fast-lane routing beats full downgrade                         |             7 |
| PASS   | TokenDiet cost optimization engine gives 0 caching savings for a replaced model when replacement lacks caching               |             2 |
| PASS   | TokenDiet cost optimization engine computes caching on post-structural model only, never on replaced baseline model          |             1 |
| PASS   | TokenDiet cost optimization engine scales cache hit rate with requests/month against provider TTL and skips net-loss caching |             2 |
| PASS   | TokenDiet cost optimization engine blocks both downgrade and routing when mustStayFrontier is enabled                        |             3 |
| PASS   | TokenDiet cost optimization engine applies batch discount only when supported and committed 20% last                         |             4 |
| PASS   | TokenDiet cost optimization engine returns 'efficient' when total savings are under $50/month                                |             3 |
| PASS   | TokenDiet cost optimization engine returns 'efficient' when already on the cheapest model                                    |             2 |
| PASS   | TokenDiet cost optimization engine handles zero-traffic edge case cleanly without NaN or negative costs                      |             1 |
| PASS   | TokenDiet cost optimization engine throws a clear error when given an unknown modelId                                        |             2 |
