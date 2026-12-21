import type { WorkspaceMode } from "@/lib/workspace-defaults";

export type StepId = "describe" | "review" | "report";

const STEPS: ReadonlyArray<{ id: StepId; number: number; label: string }> = [
  { id: "describe", number: 1, label: "Describe" },
  { id: "review", number: 2, label: "Review" },
  { id: "report", number: 3, label: "Report" },
];

function getStepIndex(mode: WorkspaceMode): number {
  if (mode === "review" || mode === "manual") return 1;
  if (mode === "report") return 2;
  return 0;
}

export function StepIndicator({
  mode,
  onSelectStep,
}: {
  mode: WorkspaceMode;
  onSelectStep: (step: StepId) => void;
}) {
  const activeIndex = getStepIndex(mode);

  return (
    <nav aria-label="Optimization workflow steps" className="mb-6">
      <ol className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs sm:gap-3">
        {STEPS.map((step, idx) => {
          const isCurrent = idx === activeIndex;
          const isCompleted = idx < activeIndex;

          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:text-sm ${
                  isCurrent
                    ? "bg-emerald-800 text-white"
                    : isCompleted
                      ? "bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                    isCurrent
                      ? "bg-white text-emerald-900"
                      : isCompleted
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-200 text-slate-800"
                  }`}
                >
                  {isCompleted ? "✓" : step.number}
                </span>
                <span>{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
