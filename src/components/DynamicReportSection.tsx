"use client";

import { useMemo } from "react";
import { optimizeMultiLine, type NormalizedWorkloadLineInput } from "@/engine";
import { LeadCapturePanel } from "./LeadCapturePanel";
import { ReportView } from "./ReportView";

export function DynamicReportSection({
  lines,
  onEdit,
  onCalculationError,
}: {
  lines: NormalizedWorkloadLineInput[];
  onEdit: () => void;
  onCalculationError: (message: string) => void;
}) {
  const { report, errorMessage } = useMemo(() => {
    try {
      return { report: optimizeMultiLine(lines), errorMessage: null };
    } catch (err) {
      return {
        report: null,
        errorMessage:
          err instanceof Error
            ? err.message
            : "One or more workload lines reference an unavailable model or invalid value.",
      };
    }
  }, [lines]);

  if (!report) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
      >
        <p className="font-semibold">Could not calculate optimization report</p>
        <p className="mt-1 text-xs">{errorMessage}</p>
        <button
          type="button"
          onClick={() => {
            if (errorMessage) onCalculationError(errorMessage);
            onEdit();
          }}
          className="mt-3 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
        >
          Back to Workload Form
        </button>
      </div>
    );
  }

  return (
    <ReportView
      report={report}
      onEdit={onEdit}
      afterResultsSlot={<LeadCapturePanel lines={lines} report={report} />}
    />
  );
}
