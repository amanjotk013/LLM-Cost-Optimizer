import type { ReactNode } from "react";
import type { MultiLineReport } from "@/engine/types";
import { getCatalogModel, TASK_TYPES } from "@/lib/catalog-client";
import { Badge } from "./Badge";
import { WaterfallChart } from "./WaterfallChart";

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const TASK_LABEL_MAP = new Map(TASK_TYPES.map((t) => [t.id, t.label]));

interface ReportViewProps {
  report: MultiLineReport;
  onEdit?: () => void;
  afterResultsSlot?: ReactNode;
}

export function ReportView({ report, onEdit, afterResultsSlot }: ReportViewProps) {
  const annualizedSavings = report.totalSavingsMonthlyUsd * 12;

  return (
    <div className="space-y-6">
      {/* Headline metrics */}
      <section aria-label="Headline savings summary" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">Optimization Report</h2>
            <Badge variant={report.status === "optimizable" ? "emerald" : "neutral"}>
              {report.status === "optimizable" ? "Optimizable" : "Efficient"}
            </Badge>
            <Badge variant="neutral">Pricing v{report.priceVersion}</Badge>
          </div>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Edit Workload Lines
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Current Baseline
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900">
              {formatUsd(report.baselineMonthlyUsd)}
              <span className="text-xs font-normal text-slate-700">/mo</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Optimized Spend
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-800">
              {formatUsd(report.finalMonthlyUsd)}
              <span className="text-xs font-normal text-slate-700">/mo</span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
              Monthly Savings
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-900">
              {formatUsd(report.totalSavingsMonthlyUsd)}
              <span className="ml-1.5 text-sm font-semibold">({report.savingsPercent}%)</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Annualized Impact
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900">
              {formatUsd(annualizedSavings)}
              <span className="text-xs font-normal text-slate-700">/yr</span>
            </div>
          </div>
        </div>
      </section>

      {/* Waterfall chart */}
      <WaterfallChart report={report} />

      {/* Per-line breakdown */}
      <section aria-label="Per-line breakdown" className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Per-Line Breakdown & Top-3 Comparison</h2>

        {report.lines.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-700">
            No workload lines were included in this report. Add a workload line to see per-line
            recommendations and model comparisons.
          </div>
        )}

        {report.lines.map((line) => {
          const currentModel = getCatalogModel(line.result.input.modelId);
          const taskLabel =
            TASK_LABEL_MAP.get(line.result.input.taskType) ?? line.result.input.taskType;

          return (
            <article
              key={line.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{line.name}</h3>
                    <Badge variant="neutral">{taskLabel}</Badge>
                    {!currentModel && <Badge variant="amber">Retired Model</Badge>}
                    {line.result.input.mustStayFrontier && (
                      <Badge variant="indigo">Frontier Locked</Badge>
                    )}
                    <Badge variant={line.result.status === "optimizable" ? "emerald" : "neutral"}>
                      {line.result.status === "optimizable" ? "Optimizable" : "Efficient"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">
                    Current:{" "}
                    <span className="font-semibold">
                      {currentModel?.display_name ?? line.result.input.modelId}
                    </span>{" "}
                    • {line.result.input.requestsPerMonth.toLocaleString("en-US")} req/mo •{" "}
                    {line.result.input.avgInputTokens} in / {line.result.input.avgOutputTokens} out
                    tokens
                  </p>
                </div>

                <div className="text-right font-mono">
                  <div className="text-sm font-bold text-slate-900">
                    {formatUsd(line.result.baselineMonthlyUsd)} →{" "}
                    <span className="text-emerald-800">
                      {formatUsd(line.result.finalMonthlyUsd)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-emerald-800">
                    Save {formatUsd(line.result.totalSavingsMonthlyUsd)}/mo (
                    {line.result.savingsPercent}%)
                  </div>
                </div>
              </div>

              {/* Template-based one-sentence reason */}
              <p className="mt-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
                {line.reason}
              </p>

              {/* Active allocation & lever chips */}
              <div className="mt-3 flex flex-wrap gap-2">
                {line.result.activeAllocations.map((alloc) => {
                  const allocModel = getCatalogModel(alloc.modelId);
                  return (
                    <Badge key={`${alloc.modelId}-${alloc.role}`} variant="slate">
                      {Math.round(alloc.share * 100)}% → {allocModel?.display_name ?? alloc.modelId}
                    </Badge>
                  );
                })}
                {line.result.waterfall
                  .filter((w) => w.applied)
                  .map((w) => (
                    <Badge key={w.lever} variant="emerald">
                      {w.label}: -{formatUsd(w.savingsMonthlyUsd)}
                    </Badge>
                  ))}
              </div>

              {/* Top-3 model comparison table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-700">
                      <th scope="col" className="py-2 pr-3 font-semibold">
                        Top Eligible Models
                      </th>
                      <th scope="col" className="py-2 pr-3 font-semibold">
                        Tier
                      </th>
                      <th scope="col" className="py-2 pr-3 font-semibold">
                        Rate (In / Out per 1M)
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-semibold">
                        Est. Monthly
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-semibold">
                        vs. Current
                      </th>
                      <th scope="col" className="py-2 text-right font-semibold">
                        Source
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {line.top3Models.map((candidate) => (
                      <tr key={candidate.modelId}>
                        <td className="py-2 pr-3 font-medium text-slate-900">
                          {candidate.displayName}
                          {candidate.isCurrent && (
                            <span className="ml-1.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800">
                              Current
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3 capitalize text-slate-700">
                          {candidate.capabilityTier}
                        </td>
                        <td className="py-2 pr-3 font-mono text-slate-700">
                          ${candidate.inputPer1m} / ${candidate.outputPer1m}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono font-semibold text-slate-900">
                          {formatUsd(candidate.monthlyUsd)}
                        </td>
                        <td
                          className={`py-2 pr-3 text-right font-mono font-semibold ${
                            candidate.savingsVsCurrentUsd > 0
                              ? "text-emerald-700"
                              : "text-slate-600"
                          }`}
                        >
                          {candidate.savingsVsCurrentUsd > 0
                            ? `-${formatUsd(candidate.savingsVsCurrentUsd)}`
                            : candidate.savingsVsCurrentUsd < 0
                              ? `+${formatUsd(Math.abs(candidate.savingsVsCurrentUsd))}`
                              : "$0.00"}
                        </td>
                        <td className="py-2 text-right">
                          <a
                            href={candidate.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-emerald-700 underline hover:text-emerald-900"
                          >
                            Pricing
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
      </section>

      {afterResultsSlot}
    </div>
  );
}
