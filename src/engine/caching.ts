import { computeModelMonthlyDollars, toCents } from "./baseline";
import { getModelById, getPriceByModelId } from "./catalog";
import { CachingModelBreakdown, ModelAllocation, NormalizedWorkloadInput } from "./types";

const MINUTES_PER_MONTH = 30 * 24 * 60; // 43,200 minutes
const DEFAULT_IMPLICIT_TTL_MINUTES = 5;

export interface AllocationCostState {
  modelId: string;
  share: number;
  currentDollars: number;
}

export interface CachingOutcome {
  afterCents: number;
  allocationCosts: AllocationCostState[];
  breakdown: CachingModelBreakdown[];
  replacedModelCacheSavingsUsd: number;
  details: string;
}

/**
 * Poisson warm-cache probability: likelihood that consecutive requests
 * arrive within the provider cache TTL window.
 */
export function computeCacheHitRate(requestsPerMonth: number, ttlMinutes: number): number {
  if (requestsPerMonth <= 0 || ttlMinutes <= 0) {
    return 0;
  }
  const arrivalsPerMinute = requestsPerMonth / MINUTES_PER_MONTH;
  return 1 - Math.exp(-arrivalsPerMinute * ttlMinutes);
}

export function computeCachingLever(
  input: NormalizedWorkloadInput,
  allocations: ModelAllocation[],
  afterStructuralCents: number,
): CachingOutcome {
  const allocationCosts: AllocationCostState[] = [];
  const breakdown: CachingModelBreakdown[] = [];

  if (
    input.requestsPerMonth <= 0 ||
    input.avgInputTokens <= 0 ||
    input.cacheablePrefixShare <= 0 ||
    afterStructuralCents <= 0
  ) {
    for (const alloc of allocations) {
      const baseDollars = computeModelMonthlyDollars(
        alloc.modelId,
        input.requestsPerMonth,
        input.avgInputTokens,
        input.avgOutputTokens,
        alloc.share,
      );
      allocationCosts.push({
        modelId: alloc.modelId,
        share: alloc.share,
        currentDollars: baseDollars,
      });
      breakdown.push({
        modelId: alloc.modelId,
        share: alloc.share,
        supportsCaching: getModelById(alloc.modelId).supports_caching,
        ttlMinutes: getPriceByModelId(alloc.modelId).cache_ttl_minutes,
        hitRate: 0,
        savingsCents: 0,
        savingsMonthlyUsd: 0,
      });
    }

    return {
      afterCents: afterStructuralCents,
      allocationCosts,
      breakdown,
      replacedModelCacheSavingsUsd: 0,
      details: "No cacheable traffic or input tokens.",
    };
  }

  let totalAfterCachingDollars = 0;

  for (const alloc of allocations) {
    const model = getModelById(alloc.modelId);
    const price = getPriceByModelId(alloc.modelId);
    const baseDollars = computeModelMonthlyDollars(
      alloc.modelId,
      input.requestsPerMonth,
      input.avgInputTokens,
      input.avgOutputTokens,
      alloc.share,
    );

    if (!model.supports_caching || price.cache_read_per_1m === null) {
      allocationCosts.push({
        modelId: alloc.modelId,
        share: alloc.share,
        currentDollars: baseDollars,
      });
      breakdown.push({
        modelId: alloc.modelId,
        share: alloc.share,
        supportsCaching: false,
        ttlMinutes: price.cache_ttl_minutes,
        hitRate: 0,
        savingsCents: 0,
        savingsMonthlyUsd: 0,
      });
      totalAfterCachingDollars += baseDollars;
      continue;
    }

    const effectiveTtl = price.cache_ttl_minutes ?? DEFAULT_IMPLICIT_TTL_MINUTES;
    const effectiveRequests = input.requestsPerMonth * alloc.share;
    const hitRate = computeCacheHitRate(effectiveRequests, effectiveTtl);

    const cacheableTokensTotal =
      (effectiveRequests * input.avgInputTokens * input.cacheablePrefixShare) / 1_000_000;
    const uncacheableTokensTotal =
      (effectiveRequests * input.avgInputTokens * (1 - input.cacheablePrefixShare)) / 1_000_000;
    const outputTokensTotal = (effectiveRequests * input.avgOutputTokens) / 1_000_000;

    const writePrice =
      price.cache_write_per_1m !== null && price.cache_write_per_1m > 0
        ? price.cache_write_per_1m
        : price.input_per_1m;

    const cachedCostDollars =
      cacheableTokensTotal * (hitRate * price.cache_read_per_1m + (1 - hitRate) * writePrice) +
      uncacheableTokensTotal * price.input_per_1m +
      outputTokensTotal * price.output_per_1m;

    // Only adopt caching on an allocation if net caching cost is strictly cheaper
    const finalAllocDollars = cachedCostDollars < baseDollars ? cachedCostDollars : baseDollars;
    const savingsDollars = Math.max(0, baseDollars - finalAllocDollars);
    const savingsCents = toCents(savingsDollars);

    allocationCosts.push({
      modelId: alloc.modelId,
      share: alloc.share,
      currentDollars: finalAllocDollars,
    });
    breakdown.push({
      modelId: alloc.modelId,
      share: alloc.share,
      supportsCaching: true,
      ttlMinutes: effectiveTtl,
      hitRate: cachedCostDollars < baseDollars ? hitRate : 0,
      savingsCents,
      savingsMonthlyUsd: savingsCents / 100,
    });
    totalAfterCachingDollars += finalAllocDollars;
  }

  const afterCents = Math.min(afterStructuralCents, toCents(totalAfterCachingDollars));
  const savedCents = afterStructuralCents - afterCents;

  const avgHitRate = breakdown.reduce((acc, item) => acc + item.hitRate * item.share, 0) * 100;

  return {
    afterCents,
    allocationCosts,
    breakdown,
    // Replaced baseline models are never cached once swapped out in structural step
    replacedModelCacheSavingsUsd: 0,
    details:
      savedCents > 0
        ? `Applied prompt caching on active model(s) (~${avgHitRate.toFixed(1)}% weighted TTL hit rate).`
        : "Caching skipped (unsupported on active model or cache write overhead exceeds hit savings).",
  };
}
