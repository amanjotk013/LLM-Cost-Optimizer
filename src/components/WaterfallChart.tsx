import type { MultiLineReport } from "@/engine/types";

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function WaterfallChart({ report }: { report: MultiLineReport }) {
  const maxVal = Math.max(report.baselineMonthlyUsd, 1);

  return (
    <section
      aria-labelledby="waterfall-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="waterfall-heading" className="text-lg font-bold text-slate-900">
            Savings Waterfall
          </h2>
          <p className="text-xs text-slate-700">
            Levers apply sequentially and sum exactly to baseline minus final spend.
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-slate-700">
          {formatUsd(report.baselineMonthlyUsd)} − {formatUsd(report.totalSavingsMonthlyUsd)} ={" "}
          {formatUsd(report.finalMonthlyUsd)}
        </span>
      </div>

      {/* Screen-reader text alternative summarizing the visual waterfall */}
      <p className="sr-only">
        Waterfall summary: Baseline spend is {formatUsd(report.baselineMonthlyUsd)} per month.{" "}
        {report.waterfall
          .map(
            (step) =>
              `${step.label} saves ${formatUsd(step.savingsMonthlyUsd)} (remaining ${formatUsd(step.afterMonthlyUsd)}).`,
          )
          .join(" ")}{" "}
        Final optimized monthly spend is {formatUsd(report.finalMonthlyUsd)}.
      </p>

      <div className="space-y-3" aria-hidden="true">
        {/* Baseline bar */}
        <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
          <div className="text-xs font-semibold text-slate-900 sm:col-span-4">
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
              <div className="text-xs text-slate-800 sm:col-span-4">
                <span className="font-medium text-slate-900">{step.label}</span>
                {!step.applied && <span className="ml-1.5 text-slate-700">(not applied)</span>}
              </div>
              <div className="sm:col-span-6">
                <div className="relative h-6 w-full rounded bg-slate-100 p-0.5">
                  {step.savingsMonthlyUsd > 0 ? (
                    <div
                      className="h-full rounded bg-emerald-700 transition-all"
                      style={{
                        marginLeft: `${Math.min(100, offsetPct)}%`,
                        width: `${Math.max(1.5, Math.min(100 - offsetPct, dropPct))}%`,
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center pl-2 font-mono text-[11px] text-slate-700">
                      $0.00
                    </div>
                  )}
                </div>
              </div>
              <div
                className={`text-right font-mono text-xs font-semibold sm:col-span-2 ${
                  step.savingsMonthlyUsd > 0 ? "text-emerald-800" : "text-slate-700"
                }`}
              >
                {step.savingsMonthlyUsd > 0 ? `-${formatUsd(step.savingsMonthlyUsd)}` : "$0.00"}
              </div>
            </div>
          );
        })}

        {/* Final bar */}
        <div className="grid grid-cols-1 items-center gap-2 border-t border-slate-200 pt-3 sm:grid-cols-12">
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
          <div className="text-right font-mono text-xs font-bold text-emerald-900 sm:col-span-2">
            {formatUsd(report.finalMonthlyUsd)}
          </div>
        </div>
      </div>

      {/* Keyboard-accessible tabular text alternative */}
      <details className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
        <summary className="cursor-pointer rounded text-xs font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
          Accessible text table of waterfall levers
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-xs">
            <caption className="sr-only">Monthly spend waterfall by optimization lever</caption>
            <thead>
              <tr className="border-b border-slate-300 text-slate-800">
                <th scope="col" className="py-1.5 pr-3 font-semibold">
                  Step
                </th>
                <th scope="col" className="py-1.5 pr-3 text-right font-semibold">
                  Before
                </th>
                <th scope="col" className="py-1.5 pr-3 text-right font-semibold">
                  Savings
                </th>
                <th scope="col" className="py-1.5 text-right font-semibold">
                  After
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono text-slate-900">
              {report.waterfall.map((step) => (
                <tr key={step.lever}>
                  <th scope="row" className="py-1.5 pr-3 font-sans font-medium text-slate-900">
                    {step.label}
                  </th>
                  <td className="py-1.5 pr-3 text-right">{formatUsd(step.beforeMonthlyUsd)}</td>
                  <td className="py-1.5 pr-3 text-right font-semibold text-emerald-800">
                    -{formatUsd(step.savingsMonthlyUsd)}
                  </td>
                  <td className="py-1.5 text-right">{formatUsd(step.afterMonthlyUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
