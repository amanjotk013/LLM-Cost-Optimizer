# TokenDiet Test Suite

> Auto-generated from live Vitest execution via `scripts/generate-tests-doc.mjs`.
> Run date: **2026-12-21** | Status: **PASS** | Passed: **34/34** tests across **16** suites

## Summary by File

| File                              | Suite                                                    | Passed | Failed | Duration (ms) |
| :-------------------------------- | :------------------------------------------------------- | -----: | -----: | ------------: |
| `tests/abuse.test.ts`             | abuse protection and daily spend cap                     |      3 |      0 |            20 |
| `tests/data-catalog.test.ts`      | models, pricing, and tiers data files                    |      2 |      0 |           192 |
| `tests/edge-cases.test.ts`        | Phase 4b edge cases                                      |      5 |      0 |           140 |
| `tests/intake-validation.test.ts` | intake output validation                                 |      5 |      0 |           133 |
| `tests/leads.test.ts`             | lead capture schema, honeypot, and conditional CTA tiers |      3 |      0 |            44 |
| `tests/smoke.test.ts`             | scaffold                                                 |      1 |      0 |            35 |
| `tests/storage-and-multi.test.ts` | multi-line optimization and Zod storage restore          |      2 |      0 |            45 |
| `src/engine/optimize.test.ts`     | TokenDiet cost optimization engine                       |     13 |      0 |            32 |

## Test Cases

### `tests/abuse.test.ts`

| Status | Test                                                                                                                    | Duration (ms) |
| :----- | :---------------------------------------------------------------------------------------------------------------------- | ------------: |
| PASS   | abuse protection and daily spend cap computes deterministic microdollar spend from Gemini Flash-Lite token rates        |            13 |
| PASS   | abuse protection and daily spend cap triggers the $2.00 daily cap once accumulated spend reaches 2,000,000 microdollars |             2 |
| PASS   | abuse protection and daily spend cap formats UTC-day Redis spend keys deterministically                                 |             5 |

### `tests/data-catalog.test.ts`

| Status | Test                                                                                                                   | Duration (ms) |
| :----- | :--------------------------------------------------------------------------------------------------------------------- | ------------: |
| PASS   | models, pricing, and tiers data files validates models.json and pricing.json against Zod schemas                       |            48 |
| PASS   | models, pricing, and tiers data files validates tiers.json covering 3 tiers x 6 task types with valid model references |           144 |

### `tests/edge-cases.test.ts`

| Status | Test                                                                                                          | Duration (ms) |
| :----- | :------------------------------------------------------------------------------------------------------------ | ------------: |
| PASS   | Phase 4b edge cases handles empty workload list cleanly without throwing                                      |             6 |
| PASS   | Phase 4b edge cases handles maximum allowed huge values safely and rejects overflow beyond bounds             |             5 |
| PASS   | Phase 4b edge cases throws an explicit error when a model is removed from the price table                     |             2 |
| PASS   | Phase 4b edge cases handles failed Resend email send while still saving report snapshot and returning warning |            99 |
| PASS   | Phase 4b edge cases switches /api/intake to manual fallback with preserved text when $2 daily cap is reached  |            28 |

### `tests/intake-validation.test.ts`

| Status | Test                                                                                           | Duration (ms) |
| :----- | :--------------------------------------------------------------------------------------------- | ------------: |
| PASS   | intake output validation rejects bad or non-JSON responses                                     |             8 |
| PASS   | intake output validation rejects unknown model IDs outside the verified catalog                |             8 |
| PASS   | intake output validation rejects out-of-range token counts and shares                          |           109 |
| PASS   | intake output validation accepts valid fenced JSON and preserves stated vs inferred provenance |             2 |
| PASS   | intake output validation enforces the 1,500 character limit on intake requests                 |             4 |

### `tests/leads.test.ts`

| Status | Test                                                                                                                                        | Duration (ms) |
| :----- | :------------------------------------------------------------------------------------------------------------------------------------------ | ------------: |
| PASS   | lead capture schema, honeypot, and conditional CTA tiers detects populated honeypot fields while allowing empty ones                        |            17 |
| PASS   | lead capture schema, honeypot, and conditional CTA tiers validates lead email and spend band fields                                         |            25 |
| PASS   | lead capture schema, honeypot, and conditional CTA tiers selects Meterline above $1,000/mo, efficient below $50/mo, and standard in between |             3 |

### `tests/smoke.test.ts`

| Status | Test                                           | Duration (ms) |
| :----- | :--------------------------------------------- | ------------: |
| PASS   | scaffold runs Vitest in TypeScript strict mode |            35 |

### `tests/storage-and-multi.test.ts`

| Status | Test                                                                                                                           | Duration (ms) |
| :----- | :----------------------------------------------------------------------------------------------------------------------------- | ------------: |
| PASS   | multi-line optimization and Zod storage restore aggregates waterfall savings across multiple lines and supports batchableShare |            40 |
| PASS   | multi-line optimization and Zod storage restore safely rejects invalid or corrupted localStorage payloads                      |             5 |

### `src/engine/optimize.test.ts`

| Status | Test                                                                                                                         | Duration (ms) |
| :----- | :--------------------------------------------------------------------------------------------------------------------------- | ------------: |
| PASS   | TokenDiet cost optimization engine computes deterministic baseline monthly cost from verified prices                         |            11 |
| PASS   | TokenDiet cost optimization engine ensures waterfall lever savings sum exactly to baseline minus final                       |             4 |
| PASS   | TokenDiet cost optimization engine picks downgrade when 100% downgrade is cheaper than routing                               |             2 |
| PASS   | TokenDiet cost optimization engine picks routing when partial fast-lane routing beats full downgrade                         |             5 |
| PASS   | TokenDiet cost optimization engine gives 0 caching savings for a replaced model when replacement lacks caching               |             1 |
| PASS   | TokenDiet cost optimization engine computes caching on post-structural model only, never on replaced baseline model          |             1 |
| PASS   | TokenDiet cost optimization engine scales cache hit rate with requests/month against provider TTL and skips net-loss caching |             2 |
| PASS   | TokenDiet cost optimization engine blocks both downgrade and routing when mustStayFrontier is enabled                        |             1 |
| PASS   | TokenDiet cost optimization engine applies batch discount only when supported and committed 20% last                         |             2 |
| PASS   | TokenDiet cost optimization engine returns 'efficient' when total savings are under $50/month                                |             0 |
| PASS   | TokenDiet cost optimization engine returns 'efficient' when already on the cheapest model                                    |             0 |
| PASS   | TokenDiet cost optimization engine handles zero-traffic edge case cleanly without NaN or negative costs                      |             0 |
| PASS   | TokenDiet cost optimization engine throws a clear error when given an unknown modelId                                        |             1 |
