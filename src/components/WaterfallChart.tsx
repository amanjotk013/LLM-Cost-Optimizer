import type { MultiLineReport } from "@/engine/types";

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function WaterfallChart({ report }: { report: MultiLineReport }) {
  const maxVal = Math.max(report.baselineMonthlyUsd, 1);

  return (
    <section
      aria-label="Optimization savings waterfall"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Savings Waterfall</h2>
          <p className="text-xs text-slate-600">
            Levers apply sequentially and sum exactly to baseline minus final spend.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-600">
          {formatUsd(report.baselineMonthlyUsd)} − {formatUsd(report.totalSavingsMonthlyUsd)} ={" "}
          {formatUsd(report.finalMonthlyUsd)}
        </span>
      </div>

      <div className="space-y-3">
        {/* Baseline bar */}
        <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
          <div className="text-xs font-semibold text-slate-800 sm:col-span-4">
            Baseline Monthly Spend
          </div>
          <div className="sm:col-span-6">
            <div className="h-6 w-full rounded bg-slate-100 p-0.5">
              <div
                className="h-full rounded bg-slate-700 transition-all"
                style={{
                  width: `${report.baselineMonthlyUsd > 0 ? 100 : 0}%`,
                }}
              />
            </div>
          </div>
          <div className="text-right font-mono text-xs font-semibold text-slate-900 sm:col-span-2">
            {formatUsd(report.baselineMonthlyUsd)}
          </div>
        </div>

        {/* Sequential lever drops */}
        {report.waterfall.map((step) => {
          const offsetPct = Math.max(0, (step.afterMonthlyUsd / maxVal) * 100);
          const dropPct = Math.max(0, (step.savingsMonthlyUsd / maxVal) * 100);

          return (
            <div key={step.lever} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
              <div className="text-xs text-slate-700 sm:col-span-4">
                <span className="font-medium text-slate-900">{step.label}</span>
                {!step.applied && <span className="ml-1.5 text-slate-500">(not applied)</span>}
              </div>
              <div className="sm:col-span-6">
                <div className="relative h-6 w-full rounded bg-slate-100 p-0.5">
                  {step.savingsMonthlyUsd > 0 ? (
                    <div
                      className="h-full rounded bg-emerald-600 transition-all"
                      style={{
                        marginLeft: `${Math.min(100, offsetPct)}%`,
                        width: `${Math.max(1.5, Math.min(100 - offsetPct, dropPct))}%`,
                      }}
                      title={`${step.label}: -${formatUsd(step.savingsMonthlyUsd)}`}
                    />
                  ) : (
                    <div className="flex h-full items-center pl-2 font-mono text-[11px] text-slate-500">
                      $0.00
                    </div>
                  )}
                </div>
              </div>
              <div
                className={`text-right font-mono text-xs font-semibold sm:col-span-2 ${
                  step.savingsMonthlyUsd > 0 ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {step.savingsMonthlyUsd > 0 ? `-${formatUsd(step.savingsMonthlyUsd)}` : "$0.00"}
              </div>
            </div>
          );
        })}

        {/* Final bar */}
        <div className="grid grid-cols-1 items-center gap-2 border-t border-slate-100 pt-3 sm:grid-cols-12">
          <div className="text-xs font-bold text-slate-900 sm:col-span-4">
            Optimized Monthly Spend
          </div>
          <div className="sm:col-span-6">
            <div className="h-6 w-full rounded bg-slate-100 p-0.5">
              <div
                className="h-full rounded bg-emerald-700 transition-all"
                style={{
                  width: `${
                    report.finalMonthlyUsd > 0
                      ? Math.max(2, (report.finalMonthlyUsd / maxVal) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
          <div className="text-right font-mono text-xs font-bold text-emerald-800 sm:col-span-2">
            {formatUsd(report.finalMonthlyUsd)}
          </div>
        </div>
      </div>
    </section>
  );
}
