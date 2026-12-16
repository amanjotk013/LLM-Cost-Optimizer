import { describe, expect, it } from "vitest";
import { computeCacheHitRate, optimizeWorkload } from "./index";

describe("TokenDiet cost optimization engine", () => {
  it("computes deterministic baseline monthly cost from verified prices", () => {
    // gpt-6.3-astra: $8.00 / 1M input, $40.00 / 1M output
    // 100,000 req * (1000 in + 500 out) = 100M in ($800) + 50M out ($2,000) = $2,800.00
    const result = optimizeWorkload({
      modelId: "gpt-6.3-astra",
      taskType: "complex_reasoning",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      mustStayFrontier: true,
      cacheablePrefixShare: 0,
      batchEligible: false,
      committedEligible: false,
    });

    expect(result.baselineMonthlyUsd).toBe(2800);
    expect(result.finalMonthlyUsd).toBe(2800);
    expect(result.totalSavingsMonthlyUsd).toBe(0);
    expect(result.status).toBe("efficient");
  });

  it("ensures waterfall lever savings sum exactly to baseline minus final", () => {
    const scenarios = [
      {
        modelId: "gpt-6.3-astra",
        taskType: "support_chat" as const,
        requestsPerMonth: 250_000,
        avgInputTokens: 1_800,
        avgOutputTokens: 400,
        cacheablePrefixShare: 0.65,
        batchEligible: true,
        committedEligible: true,
      },
      {
        modelId: "claude-opus-5-5",
        taskType: "coding_debugging" as const,
        requestsPerMonth: 80_000,
        avgInputTokens: 3_200,
        avgOutputTokens: 900,
        sameProviderOnly: true,
        cacheablePrefixShare: 0.5,
        batchEligible: true,
        committedEligible: true,
      },
      {
        modelId: "gemini-4-carbon",
        taskType: "complex_reasoning" as const,
        requestsPerMonth: 60_000,
        avgInputTokens: 2_500,
        avgOutputTokens: 700,
        mustStayFrontier: true,
        cacheablePrefixShare: 0.7,
        batchEligible: true,
        committedEligible: true,
      },
    ];

    for (const scenario of scenarios) {
      const result = optimizeWorkload(scenario);
      const sumCents = result.waterfall.reduce((acc, step) => acc + step.savingsCents, 0);
      expect(sumCents).toBe(result.baselineCents - result.finalCents);
      expect(sumCents).toBe(result.totalSavingsCents);

      const sumUsd = Number(
        result.waterfall.reduce((acc, step) => acc + step.savingsMonthlyUsd, 0).toFixed(2),
      );
      expect(sumUsd).toBe(Number((result.baselineMonthlyUsd - result.finalMonthlyUsd).toFixed(2)));
    }
  });

  it("picks downgrade when 100% downgrade is cheaper than routing", () => {
    const result = optimizeWorkload({
      modelId: "gpt-6.3-astra",
      taskType: "classification_extraction",
      requestsPerMonth: 500_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 100,
      sameProviderOnly: true,
      cacheablePrefixShare: 0,
    });

    expect(result.structuralStrategy).toBe("downgrade");
    expect(result.activeAllocations).toEqual([
      { modelId: "gpt-6-luna", share: 1, role: "downgrade" },
    ]);
    expect(result.waterfall[0]?.savingsMonthlyUsd).toBeGreaterThan(0);
    expect(result.status).toBe("optimizable");
  });

  it("picks routing when partial fast-lane routing beats full downgrade", () => {
    // Anthropic sameProviderOnly on coding_debugging:
    // min_full_downgrade_tier is "strong" -> claude-sonnet-5-5 ($2 / $10)
    // routing is 70% claude-haiku-5-5 ($0.10 / $0.50) + 30% claude-opus-5-5 ($4 / $20)
    // blended rate = $1.27 / $6.35, which beats $2 / $10!
    const result = optimizeWorkload({
      modelId: "claude-opus-5-5",
      taskType: "coding_debugging",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      sameProviderOnly: true,
      cacheablePrefixShare: 0,
    });

    expect(result.structuralStrategy).toBe("routing");
    expect(result.activeAllocations).toHaveLength(2);
    expect(result.activeAllocations[0]).toMatchObject({
      modelId: "claude-haiku-5-5",
      share: 0.7,
      role: "routing_fast",
    });
    expect(result.activeAllocations[1]).toMatchObject({
      modelId: "claude-opus-5-5",
      share: 0.3,
      role: "routing_heavy",
    });
  });

  it("gives 0 caching savings for a replaced model when replacement lacks caching", () => {
    // gpt-6.3-astra supports caching ($0.40 read), but classification_extraction
    // downgrades 100% to ministral-3b-2512 ($0.10/$0.10) which has supports_caching: false.
    const result = optimizeWorkload({
      modelId: "gpt-6.3-astra",
      taskType: "classification_extraction",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      cacheablePrefixShare: 0.8,
      batchEligible: false,
      committedEligible: false,
    });

    expect(result.structuralStrategy).toBe("downgrade");
    expect(result.activeAllocations[0]?.modelId).toBe("ministral-3b-2512");
    expect(result.replacedModelCacheSavingsUsd).toBe(0);
    const cachingStep = result.waterfall.find((s) => s.lever === "caching");
    expect(cachingStep?.savingsCents).toBe(0);
    expect(result.cachingBreakdown.map((b) => b.modelId)).toEqual(["ministral-3b-2512"]);
  });

  it("computes caching on post-structural model only, never on replaced baseline model", () => {
    // Same-provider downgrade: gpt-6.3-astra ($8/$40) -> gpt-6-luna ($0.10/$0.50).
    // Even with 1M requests, caching savings cannot exceed gpt-6-luna's input spend.
    const result = optimizeWorkload({
      modelId: "gpt-6.3-astra",
      taskType: "classification_extraction",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      sameProviderOnly: true,
      cacheablePrefixShare: 0.8,
    });

    const cachingStep = result.waterfall.find((s) => s.lever === "caching");
    expect(result.replacedModelCacheSavingsUsd).toBe(0);
    expect(result.activeAllocations[0]?.modelId).toBe("gpt-6-luna");
    // gpt-6-luna post-structural cost is $200/mo ($100 in + $100 out); caching <= $80/mo
    expect(cachingStep?.savingsMonthlyUsd).toBeGreaterThan(0);
    expect(cachingStep?.savingsMonthlyUsd).toBeLessThan(80);
  });

  it("scales cache hit rate with requests/month against provider TTL and skips net-loss caching", () => {
    const lowTrafficHit = computeCacheHitRate(500, 5);
    const highTrafficHit = computeCacheHitRate(200_000, 5);
    expect(highTrafficHit).toBeGreaterThan(lowTrafficHit);
    expect(highTrafficHit).toBeGreaterThan(0.99);

    // Very sparse traffic (200 req/mo) on Anthropic 5m TTL with 1.25x cache write surcharge
    // would lose money on cache writes, so engine skips caching (0 savings).
    const sparseResult = optimizeWorkload({
      modelId: "claude-opus-5-5",
      taskType: "complex_reasoning",
      requestsPerMonth: 200,
      avgInputTokens: 10_000,
      avgOutputTokens: 500,
      mustStayFrontier: true,
      cacheablePrefixShare: 0.8,
    });

    const cachingStep = sparseResult.waterfall.find((s) => s.lever === "caching");
    expect(cachingStep?.savingsCents).toBe(0);
  });

  it("blocks both downgrade and routing when mustStayFrontier is enabled", () => {
    const result = optimizeWorkload({
      modelId: "gpt-6.3-astra",
      taskType: "classification_extraction",
      requestsPerMonth: 500_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      mustStayFrontier: true,
      cacheablePrefixShare: 0.6,
      batchEligible: true,
      committedEligible: true,
    });

    expect(result.structuralStrategy).toBe("blocked_frontier");
    expect(result.activeAllocations).toEqual([
      { modelId: "gpt-6.3-astra", share: 1, role: "current" },
    ]);
    expect(result.waterfall[0]?.savingsCents).toBe(0);
    // Downstream levers still optimize the frontier workload
    expect(result.waterfall[1]?.savingsCents).toBeGreaterThan(0);
    expect(result.waterfall[2]?.savingsCents).toBeGreaterThan(0);
    expect(result.waterfall[3]?.savingsCents).toBeGreaterThan(0);
    expect(result.status).toBe("optimizable");
  });

  it("applies batch discount only when supported and committed 20% last", () => {
    // Mistral Large 4 supports 50% batch discount; Together Kimi-K3 has 0% text batch discount
    const mistralResult = optimizeWorkload({
      modelId: "mistral-large-4-0",
      taskType: "complex_reasoning",
      requestsPerMonth: 500_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      mustStayFrontier: true,
      cacheablePrefixShare: 0,
      batchEligible: true,
      committedEligible: true,
    });

    // Baseline: 500k * (1k*$0.70 + 500*$2.10)/1M = $350 + $525 = $875
    // Batch 50%: $437.50 savings -> $437.50 remaining
    // Committed 20% (applied last): $87.50 savings -> $350.00 final
    expect(mistralResult.baselineMonthlyUsd).toBe(875);
    expect(mistralResult.waterfall[2]?.savingsMonthlyUsd).toBe(437.5);
    expect(mistralResult.waterfall[3]?.savingsMonthlyUsd).toBe(87.5);
    expect(mistralResult.finalMonthlyUsd).toBe(350);

    const togetherResult = optimizeWorkload({
      modelId: "moonshotai/Kimi-K3",
      taskType: "complex_reasoning",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      mustStayFrontier: true,
      cacheablePrefixShare: 0,
      batchEligible: true,
      committedEligible: true,
    });
    expect(togetherResult.waterfall[2]?.savingsCents).toBe(0);
    expect(togetherResult.waterfall[3]?.savingsCents).toBeGreaterThan(0);
  });

  it("returns 'efficient' when total savings are under $50/month", () => {
    // Small spend on gpt-6.2-sol ($2/$10): 5,000 req * (1000 in + 200 out)
    // Baseline = $10 + $10 = $20.00/mo -> even 95% savings < $50
    const result = optimizeWorkload({
      modelId: "gpt-6.2-sol",
      taskType: "classification_extraction",
      requestsPerMonth: 5_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
    });

    expect(result.totalSavingsMonthlyUsd).toBeLessThan(50);
    expect(result.status).toBe("efficient");
    expect(result.efficiencyReason).toBe("below_threshold");
  });

  it("returns 'efficient' when already on the cheapest model", () => {
    const result = optimizeWorkload({
      modelId: "ministral-3b-2512",
      taskType: "classification_extraction",
      requestsPerMonth: 5_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      batchEligible: false,
      committedEligible: false,
    });

    expect(result.isAlreadyCheapest).toBe(true);
    expect(result.structuralStrategy).toBe("none");
    expect(result.totalSavingsCents).toBe(0);
    expect(result.status).toBe("efficient");
    expect(result.efficiencyReason).toBe("already_cheapest");
  });

  it("handles zero-traffic edge case cleanly without NaN or negative costs", () => {
    const result = optimizeWorkload({
      modelId: "gpt-6.3-astra",
      taskType: "support_chat",
      requestsPerMonth: 0,
      avgInputTokens: 1_500,
      avgOutputTokens: 400,
      cacheablePrefixShare: 0.7,
      batchEligible: true,
      committedEligible: true,
    });

    expect(result.baselineMonthlyUsd).toBe(0);
    expect(result.finalMonthlyUsd).toBe(0);
    expect(result.totalSavingsMonthlyUsd).toBe(0);
    expect(result.savingsPercent).toBe(0);
    expect(result.status).toBe("efficient");
    expect(result.efficiencyReason).toBe("zero_traffic");
    for (const step of result.waterfall) {
      expect(step.savingsCents).toBe(0);
    }
  });

  it("throws a clear error when given an unknown modelId", () => {
    expect(() =>
      optimizeWorkload({
        modelId: "nonexistent-model",
        taskType: "support_chat",
        requestsPerMonth: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
      }),
    ).toThrow(/Unknown model_id/);
  });
});
