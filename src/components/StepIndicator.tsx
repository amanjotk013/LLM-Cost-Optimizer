import type { WorkspaceMode } from "@/lib/storage";

const STEPS = [
  { id: "describe", number: 1, label: "Describe" },
  { id: "review", number: 2, label: "Review" },
  { id: "report", number: 3, label: "Report" },
] as const;

function getStepIndex(mode: WorkspaceMode): number {
  if (mode === "review") return 1;
  if (mode === "report") return 2;
  return 0;
}

export function StepIndicator({ mode }: { mode: WorkspaceMode }) {
  const activeIndex = getStepIndex(mode);

  return (
    <nav aria-label="Optimization workflow steps" className="mb-6">
      <ol className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs sm:gap-3">
        {STEPS.map((step, idx) => {
          const isCurrent = idx === activeIndex;
          const isCompleted = idx < activeIndex;

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                isCurrent
                  ? "bg-emerald-800 text-white"
                  : isCompleted
                    ? "bg-emerald-50 text-emerald-900"
                    : "text-slate-700"
              }`}
            >
              <span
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
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
