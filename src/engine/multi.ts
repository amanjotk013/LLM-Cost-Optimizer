import pricingRaw from "../../data/pricing.json";
import { centsToUsd } from "./baseline";
import { EFFICIENCY_SAVINGS_THRESHOLD_CENTS, optimizeWorkload } from "./optimize";
import { buildLineReason } from "./reasons";
import { buildTop3Models } from "./top3";
import {
  EfficiencyReason,
  LeverKey,
  LineReport,
  MultiLineReport,
  OptimizationStatus,
  WaterfallStep,
  WorkloadLineInput,
  WorkloadLineInputSchema,
} from "./types";

const LEVER_META: Array<{ lever: LeverKey; label: string }> = [
  { lever: "structural", label: "Model Downgrade / Routing" },
  { lever: "caching", label: "Prompt Caching" },
  { lever: "batch", label: "Batch Processing" },
  { lever: "committed", label: "Committed Capacity (20%)" },
];

export function optimizeMultiLine(rawLines: WorkloadLineInput[]): MultiLineReport {
  const lineReports: LineReport[] = rawLines.map((rawLine) => {
    const parsedLine = WorkloadLineInputSchema.parse(rawLine);
    const result = optimizeWorkload(parsedLine);
    return {
      id: parsedLine.id,
      name: parsedLine.name,
      result,
      reason: buildLineReason(result),
      top3Models: buildTop3Models(result.input),
    };
  });

  const baselineCents = lineReports.reduce((sum, l) => sum + l.result.baselineCents, 0);
  const finalCents = lineReports.reduce((sum, l) => sum + l.result.finalCents, 0);
  const totalSavingsCents = baselineCents - finalCents;

  let runningCents = baselineCents;
  const waterfall: WaterfallStep[] = LEVER_META.map(({ lever, label }) => {
    const savingsCents = lineReports.reduce((sum, line) => {
      const step = line.result.waterfall.find((s) => s.lever === lever);
      return sum + (step ? step.savingsCents : 0);
    }, 0);
    const beforeCents = runningCents;
    const afterCents = beforeCents - savingsCents;
    runningCents = afterCents;

    return {
      lever,
      label,
      applied: savingsCents > 0,
      beforeCents,
      afterCents,
      savingsCents,
      beforeMonthlyUsd: centsToUsd(beforeCents),
      afterMonthlyUsd: centsToUsd(afterCents),
      savingsMonthlyUsd: centsToUsd(savingsCents),
      details:
        savingsCents > 0
          ? `Saves ${centsToUsd(savingsCents).toFixed(2)}/mo across ${lineReports.length} workload line(s).`
          : "No savings applied on this lever.",
    };
  });

  let status: OptimizationStatus = "optimizable";
  let efficiencyReason: EfficiencyReason = "optimizable";

  if (baselineCents === 0) {
    status = "efficient";
    efficiencyReason = "zero_traffic";
  } else if (lineReports.every((l) => l.result.isAlreadyCheapest) && totalSavingsCents === 0) {
    status = "efficient";
    efficiencyReason = "already_cheapest";
  } else if (totalSavingsCents < EFFICIENCY_SAVINGS_THRESHOLD_CENTS) {
    status = "efficient";
    efficiencyReason = lineReports.every((l) => l.result.isAlreadyCheapest)
      ? "already_cheapest"
      : "below_threshold";
  } else if (lineReports.every((l) => l.result.isAlreadyCheapest)) {
    status = "efficient";
    efficiencyReason = "already_cheapest";
  }

  const savingsPercent =
    baselineCents > 0 ? Number(((totalSavingsCents / baselineCents) * 100).toFixed(2)) : 0;

  return {
    priceVersion: pricingRaw.checked_on,
    status,
    efficiencyReason,
    baselineMonthlyUsd: centsToUsd(baselineCents),
    finalMonthlyUsd: centsToUsd(finalCents),
    totalSavingsMonthlyUsd: centsToUsd(totalSavingsCents),
    baselineCents,
    finalCents,
    totalSavingsCents,
    savingsPercent,
    waterfall,
    lines: lineReports,
  };
}
