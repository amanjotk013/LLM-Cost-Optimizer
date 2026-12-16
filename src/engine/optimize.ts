import { computeBaselineCents, centsToUsd } from "./baseline";
import { computeBatchLever } from "./batch";
import { computeCachingLever } from "./caching";
import { getModelById } from "./catalog";
import { computeCommittedLever } from "./committed";
import { computeStructuralLever } from "./structural";
import {
  EfficiencyReason,
  OptimizationResult,
  OptimizationStatus,
  WaterfallStep,
  WorkloadInput,
  WorkloadInputSchema,
} from "./types";

export const EFFICIENCY_SAVINGS_THRESHOLD_CENTS = 5000; // $50.00/month

export function optimizeWorkload(rawInput: WorkloadInput): OptimizationResult {
  const input = WorkloadInputSchema.parse(rawInput);
  const currentModel = getModelById(input.modelId);

  const baselineCents = computeBaselineCents(input);
  const structural = computeStructuralLever(input, baselineCents);
  const caching = computeCachingLever(input, structural.allocations, structural.afterCents);
  const batch = computeBatchLever(input, caching.allocationCosts, caching.afterCents);
  const committed = computeCommittedLever(input, batch.afterCents);

  const finalCents = committed.afterCents;
  const totalSavingsCents = baselineCents - finalCents;

  const waterfall: WaterfallStep[] = [
    {
      lever: "structural",
      label:
        structural.strategy === "routing"
          ? "Model Routing"
          : structural.strategy === "downgrade"
            ? "Model Downgrade"
            : "Model Selection / Routing",
      applied: baselineCents - structural.afterCents > 0,
      beforeCents: baselineCents,
      afterCents: structural.afterCents,
      savingsCents: baselineCents - structural.afterCents,
      beforeMonthlyUsd: centsToUsd(baselineCents),
      afterMonthlyUsd: centsToUsd(structural.afterCents),
      savingsMonthlyUsd: centsToUsd(baselineCents - structural.afterCents),
      details: structural.details,
    },
    {
      lever: "caching",
      label: "Prompt Caching",
      applied: structural.afterCents - caching.afterCents > 0,
      beforeCents: structural.afterCents,
      afterCents: caching.afterCents,
      savingsCents: structural.afterCents - caching.afterCents,
      beforeMonthlyUsd: centsToUsd(structural.afterCents),
      afterMonthlyUsd: centsToUsd(caching.afterCents),
      savingsMonthlyUsd: centsToUsd(structural.afterCents - caching.afterCents),
      details: caching.details,
    },
    {
      lever: "batch",
      label: "Batch Processing",
      applied: caching.afterCents - batch.afterCents > 0,
      beforeCents: caching.afterCents,
      afterCents: batch.afterCents,
      savingsCents: caching.afterCents - batch.afterCents,
      beforeMonthlyUsd: centsToUsd(caching.afterCents),
      afterMonthlyUsd: centsToUsd(batch.afterCents),
      savingsMonthlyUsd: centsToUsd(caching.afterCents - batch.afterCents),
      details: batch.details,
    },
    {
      lever: "committed",
      label: "Committed Capacity (20%)",
      applied: batch.afterCents - finalCents > 0,
      beforeCents: batch.afterCents,
      afterCents: finalCents,
      savingsCents: batch.afterCents - finalCents,
      beforeMonthlyUsd: centsToUsd(batch.afterCents),
      afterMonthlyUsd: centsToUsd(finalCents),
      savingsMonthlyUsd: centsToUsd(batch.afterCents - finalCents),
      details: committed.details,
    },
  ];

  let status: OptimizationStatus = "optimizable";
  let efficiencyReason: EfficiencyReason = "optimizable";

  if (baselineCents === 0) {
    status = "efficient";
    efficiencyReason = "zero_traffic";
  } else if (structural.isAlreadyCheapest && totalSavingsCents === 0) {
    status = "efficient";
    efficiencyReason = "already_cheapest";
  } else if (totalSavingsCents < EFFICIENCY_SAVINGS_THRESHOLD_CENTS) {
    status = "efficient";
    efficiencyReason = structural.isAlreadyCheapest ? "already_cheapest" : "below_threshold";
  } else if (structural.isAlreadyCheapest) {
    status = "efficient";
    efficiencyReason = "already_cheapest";
  }

  const savingsPercent =
    baselineCents > 0 ? Number(((totalSavingsCents / baselineCents) * 100).toFixed(2)) : 0;

  return {
    status,
    efficiencyReason,
    input,
    baselineMonthlyUsd: centsToUsd(baselineCents),
    finalMonthlyUsd: centsToUsd(finalCents),
    totalSavingsMonthlyUsd: centsToUsd(totalSavingsCents),
    baselineCents,
    finalCents,
    totalSavingsCents,
    savingsPercent,
    structuralStrategy: structural.strategy,
    activeAllocations: structural.allocations,
    isAlreadyCheapest: structural.isAlreadyCheapest,
    cachingBreakdown: caching.breakdown,
    replacedModelCacheSavingsUsd: caching.replacedModelCacheSavingsUsd,
    waterfall,
    currentTier: currentModel.capability_tier,
  };
}
