import { toCents } from "./baseline";
import { AllocationCostState } from "./caching";
import { getModelById, getPriceByModelId } from "./catalog";
import { NormalizedWorkloadInput } from "./types";

export interface BatchOutcome {
  afterCents: number;
  allocationCosts: AllocationCostState[];
  details: string;
}

export function computeBatchLever(
  input: NormalizedWorkloadInput,
  allocationCosts: AllocationCostState[],
  afterCachingCents: number,
): BatchOutcome {
  if (!input.batchEligible || afterCachingCents <= 0) {
    return {
      afterCents: afterCachingCents,
      allocationCosts,
      details: input.batchEligible
        ? "Zero remaining spend; batch discount not applicable."
        : "Workload requires synchronous latency (batch API disabled).",
    };
  }

  let totalAfterBatchDollars = 0;
  const nextAllocations: AllocationCostState[] = [];
  const discountedModels: string[] = [];

  for (const alloc of allocationCosts) {
    const model = getModelById(alloc.modelId);
    const price = getPriceByModelId(alloc.modelId);
    const discount =
      model.supports_batch && price.batch_discount !== null && price.batch_discount > 0
        ? price.batch_discount
        : 0;

    if (discount > 0) {
      discountedModels.push(`${alloc.modelId} (${Math.round(discount * 100)}%)`);
    }

    const discountedDollars = alloc.currentDollars * (1 - discount);
    nextAllocations.push({
      modelId: alloc.modelId,
      share: alloc.share,
      currentDollars: discountedDollars,
    });
    totalAfterBatchDollars += discountedDollars;
  }

  const afterCents = Math.min(afterCachingCents, toCents(totalAfterBatchDollars));
  const savedCents = afterCachingCents - afterCents;

  return {
    afterCents,
    allocationCosts: nextAllocations,
    details:
      savedCents > 0
        ? `Applied async Batch API discount on ${discountedModels.join(", ")}.`
        : "Active model(s) do not offer a Batch API discount.",
  };
}
