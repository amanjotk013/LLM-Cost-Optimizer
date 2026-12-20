import { getModelById, getTaskConfig } from "./catalog";
import { OptimizationResult } from "./types";

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Deterministic template-based one-sentence explanation for a single workload line.
 */
export function buildLineReason(result: OptimizationResult): string {
  const current = getModelById(result.input.modelId);
  const taskLabel = getTaskConfig(result.input.taskType).label;

  if (result.efficiencyReason === "zero_traffic") {
    return `${current.display_name} has zero monthly requests configured, so baseline and optimized spend are both $0.00/mo.`;
  }

  if (result.status === "efficient") {
    if (result.efficiencyReason === "already_cheapest") {
      return `${current.display_name} is already the lowest-cost eligible model for ${taskLabel}, leaving no material savings.`;
    }
    return `Keeping ${current.display_name} on ${taskLabel} is already efficient because estimated savings (${formatMoney(result.totalSavingsMonthlyUsd)}/mo) are under the $50.00/mo materiality threshold.`;
  }

  const activeParts: string[] = [];
  if (result.structuralStrategy === "downgrade" && result.activeAllocations[0]) {
    const target = getModelById(result.activeAllocations[0].modelId);
    activeParts.push(`downgrading from ${current.display_name} to ${target.display_name}`);
  } else if (result.structuralStrategy === "routing" && result.activeAllocations.length === 2) {
    const fast = getModelById(result.activeAllocations[0].modelId);
    const fastPct = Math.round(result.activeAllocations[0].share * 100);
    activeParts.push(
      `routing ${fastPct}% of ${taskLabel} traffic to ${fast.display_name} while keeping complex turns on ${current.display_name}`,
    );
  } else if (result.structuralStrategy === "blocked_frontier") {
    activeParts.push(`keeping ${current.display_name} under the frontier quality lock`);
  }

  const cachingStep = result.waterfall.find((s) => s.lever === "caching");
  if (cachingStep && cachingStep.savingsCents > 0) {
    activeParts.push("enabling prompt caching on repeated prefixes");
  }

  const batchStep = result.waterfall.find((s) => s.lever === "batch");
  if (batchStep && batchStep.savingsCents > 0) {
    activeParts.push("moving async traffic to the Batch API");
  }

  const committedStep = result.waterfall.find((s) => s.lever === "committed");
  if (committedStep && committedStep.savingsCents > 0) {
    activeParts.push("applying a 20% committed capacity tier");
  }

  const actionSummary =
    activeParts.length > 0 ? activeParts.join(", ") : `optimizing ${current.display_name}`;

  return `By ${actionSummary}, monthly spend drops from ${formatMoney(result.baselineMonthlyUsd)} to ${formatMoney(result.finalMonthlyUsd)} (${result.savingsPercent}% saved).`;
}
