import { CapabilityTier } from "@/data/schemas";
import { centsToUsd, computeModelMonthlyDollars, toCents } from "./baseline";
import { getAllModels, getModelById, getPriceByModelId, getTaskConfig } from "./catalog";
import { NormalizedWorkloadInput, TopModelComparison } from "./types";

const TIER_RANK: Record<CapabilityTier, number> = {
  cheap: 0,
  strong: 1,
  frontier: 2,
};

export function buildTop3Models(input: NormalizedWorkloadInput): TopModelComparison[] {
  const currentModel = getModelById(input.modelId);
  const taskConfig = getTaskConfig(input.taskType);
  const minTier = input.mustStayFrontier ? "frontier" : taskConfig.min_full_downgrade_tier;
  const minRank = TIER_RANK[minTier];

  const currentMonthlyUsd = centsToUsd(
    toCents(
      computeModelMonthlyDollars(
        input.modelId,
        input.requestsPerMonth,
        input.avgInputTokens,
        input.avgOutputTokens,
        1,
      ),
    ),
  );

  const candidates = getAllModels().filter((model) => {
    if (TIER_RANK[model.capability_tier] < minRank) return false;
    if (input.sameProviderOnly && model.provider !== currentModel.provider) return false;
    return true;
  });

  const scored: TopModelComparison[] = candidates.map((model) => {
    const price = getPriceByModelId(model.id);
    const monthlyUsd = centsToUsd(
      toCents(
        computeModelMonthlyDollars(
          model.id,
          input.requestsPerMonth,
          input.avgInputTokens,
          input.avgOutputTokens,
          1,
        ),
      ),
    );
    const savingsVsCurrentUsd = Number((currentMonthlyUsd - monthlyUsd).toFixed(2));

    return {
      modelId: model.id,
      displayName: model.display_name,
      provider: model.provider,
      capabilityTier: model.capability_tier,
      inputPer1m: price.input_per_1m,
      outputPer1m: price.output_per_1m,
      monthlyUsd,
      savingsVsCurrentUsd,
      sourceUrl: price.source_url,
      isCurrent: model.id === input.modelId,
    };
  });

  scored.sort((a, b) => a.monthlyUsd - b.monthlyUsd || a.modelId.localeCompare(b.modelId));
  return scored.slice(0, 3);
}
