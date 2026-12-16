import { getPriceByModelId } from "./catalog";
import { NormalizedWorkloadInput } from "./types";

export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function centsToUsd(cents: number): number {
  return cents / 100;
}

export function computeModelMonthlyDollars(
  modelId: string,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  share = 1,
): number {
  if (requestsPerMonth <= 0 || share <= 0) {
    return 0;
  }
  const price = getPriceByModelId(modelId);
  const effectiveRequests = requestsPerMonth * share;
  const inputCost = (effectiveRequests * avgInputTokens * price.input_per_1m) / 1_000_000;
  const outputCost = (effectiveRequests * avgOutputTokens * price.output_per_1m) / 1_000_000;
  return inputCost + outputCost;
}

export function computeBaselineCents(input: NormalizedWorkloadInput): number {
  const dollars = computeModelMonthlyDollars(
    input.modelId,
    input.requestsPerMonth,
    input.avgInputTokens,
    input.avgOutputTokens,
    1,
  );
  return toCents(dollars);
}
