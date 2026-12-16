import { CapabilityTier } from "@/data/schemas";
import { computeModelMonthlyDollars, toCents } from "./baseline";
import { getAllModels, getModelById, getPlacement, getTaskConfig } from "./catalog";
import { ModelAllocation, NormalizedWorkloadInput, StructuralStrategy } from "./types";

const TIER_RANK: Record<CapabilityTier, number> = {
  cheap: 0,
  strong: 1,
  frontier: 2,
};

export interface StructuralOutcome {
  strategy: StructuralStrategy;
  afterCents: number;
  allocations: ModelAllocation[];
  isAlreadyCheapest: boolean;
  details: string;
}

function getEligibleTiersAtOrAbove(minTier: CapabilityTier): CapabilityTier[] {
  const minRank = TIER_RANK[minTier];
  return (["cheap", "strong", "frontier"] as CapabilityTier[]).filter(
    (tier) => TIER_RANK[tier] >= minRank,
  );
}

function findCheapestModelForTiers(
  input: NormalizedWorkloadInput,
  allowedTiers: CapabilityTier[],
  usePlacementPool: boolean,
): { modelId: string; costDollars: number } | null {
  const currentModel = getModelById(input.modelId);
  const allowedSet = new Set(allowedTiers);

  let candidateIds: string[];
  if (usePlacementPool) {
    const pool = new Set<string>();
    for (const tier of allowedTiers) {
      const placement = getPlacement(input.taskType, tier);
      for (const id of placement.candidate_model_ids) {
        pool.add(id);
      }
    }
    candidateIds = Array.from(pool);
  } else {
    candidateIds = getAllModels()
      .filter((m) => allowedSet.has(m.capability_tier))
      .map((m) => m.id);
  }

  let best: { modelId: string; costDollars: number } | null = null;
  for (const id of candidateIds) {
    const candidate = getModelById(id);
    if (!allowedSet.has(candidate.capability_tier)) continue;
    if (input.sameProviderOnly && candidate.provider !== currentModel.provider) continue;

    const costDollars = computeModelMonthlyDollars(
      id,
      input.requestsPerMonth,
      input.avgInputTokens,
      input.avgOutputTokens,
      1,
    );

    if (!best || costDollars < best.costDollars) {
      best = { modelId: id, costDollars };
    }
  }

  return best;
}

export function computeStructuralLever(
  input: NormalizedWorkloadInput,
  baselineCents: number,
): StructuralOutcome {
  const currentModel = getModelById(input.modelId);

  if (input.requestsPerMonth <= 0 || baselineCents <= 0) {
    return {
      strategy: "none",
      afterCents: baselineCents,
      allocations: [{ modelId: input.modelId, share: 1, role: "current" }],
      isAlreadyCheapest: true,
      details: "Zero traffic; structural optimization not applicable.",
    };
  }

  if (input.mustStayFrontier) {
    return {
      strategy: "blocked_frontier",
      afterCents: baselineCents,
      allocations: [{ modelId: input.modelId, share: 1, role: "current" }],
      isAlreadyCheapest: false,
      details: "Locked by 'must stay frontier' constraint (blocks downgrade and routing).",
    };
  }

  const taskConfig = getTaskConfig(input.taskType);
  const currentCostDollars = computeModelMonthlyDollars(
    input.modelId,
    input.requestsPerMonth,
    input.avgInputTokens,
    input.avgOutputTokens,
    1,
  );

  // 1. Evaluate full downgrade across tiers >= min_full_downgrade_tier
  const downgradeTiers = getEligibleTiersAtOrAbove(taskConfig.min_full_downgrade_tier);
  const bestDowngrade =
    findCheapestModelForTiers(input, downgradeTiers, true) ??
    findCheapestModelForTiers(input, downgradeTiers, false);

  const downgradeCents =
    bestDowngrade && bestDowngrade.costDollars < currentCostDollars - 1e-9
      ? toCents(bestDowngrade.costDollars)
      : baselineCents;

  // 2. Evaluate routing (fast_share to routing_fast_tier, remainder stays on currentModel)
  const fastTier = taskConfig.routing_fast_tier;
  const fastShare = taskConfig.routing_fast_share;
  const heavyShare = Number((1 - fastShare).toFixed(4));
  const bestFastModel =
    findCheapestModelForTiers(input, [fastTier], true) ??
    findCheapestModelForTiers(input, [fastTier], false);

  let routingCents = baselineCents;
  let routingFastModelId: string | null = null;
  if (bestFastModel && bestFastModel.modelId !== input.modelId && fastShare > 0) {
    const routedDollars =
      computeModelMonthlyDollars(
        bestFastModel.modelId,
        input.requestsPerMonth,
        input.avgInputTokens,
        input.avgOutputTokens,
        fastShare,
      ) +
      computeModelMonthlyDollars(
        input.modelId,
        input.requestsPerMonth,
        input.avgInputTokens,
        input.avgOutputTokens,
        heavyShare,
      );

    if (routedDollars < currentCostDollars - 1e-9) {
      routingCents = toCents(routedDollars);
      routingFastModelId = bestFastModel.modelId;
    }
  }

  const hasDowngradeGain = bestDowngrade !== null && downgradeCents < baselineCents;
  const hasRoutingGain = routingFastModelId !== null && routingCents < baselineCents;

  if (!hasDowngradeGain && !hasRoutingGain) {
    // Check if current model is already cheapest among all models under provider constraint
    const overallCheapest = findCheapestModelForTiers(
      input,
      ["cheap", "strong", "frontier"],
      false,
    );
    const isAlreadyCheapest =
      overallCheapest === null || currentCostDollars <= overallCheapest.costDollars + 1e-9;

    return {
      strategy: "none",
      afterCents: baselineCents,
      allocations: [{ modelId: input.modelId, share: 1, role: "current" }],
      isAlreadyCheapest,
      details: isAlreadyCheapest
        ? `${currentModel.display_name} is already the lowest-cost model for this workload.`
        : "No cheaper eligible downgrade or routing configuration improves cost.",
    };
  }

  if (hasDowngradeGain && (!hasRoutingGain || downgradeCents <= routingCents) && bestDowngrade) {
    return {
      strategy: "downgrade",
      afterCents: downgradeCents,
      allocations: [{ modelId: bestDowngrade.modelId, share: 1, role: "downgrade" }],
      isAlreadyCheapest: false,
      details: `Downgraded 100% of traffic from ${input.modelId} to ${bestDowngrade.modelId}.`,
    };
  }

  if (routingFastModelId) {
    return {
      strategy: "routing",
      afterCents: routingCents,
      allocations: [
        { modelId: routingFastModelId, share: fastShare, role: "routing_fast" },
        { modelId: input.modelId, share: heavyShare, role: "routing_heavy" },
      ],
      isAlreadyCheapest: false,
      details: `Routed ${Math.round(fastShare * 100)}% of traffic to ${routingFastModelId} and kept ${Math.round(heavyShare * 100)}% on ${input.modelId}.`,
    };
  }

  return {
    strategy: "none",
    afterCents: baselineCents,
    allocations: [{ modelId: input.modelId, share: 1, role: "current" }],
    isAlreadyCheapest: false,
    details: "No structural savings available.",
  };
}
