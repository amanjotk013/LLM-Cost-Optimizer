"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { NormalizedWorkloadLineInput } from "@/engine/types";
import {
  STORAGE_KEY,
  createDefaultLine,
  createDefaultWorkspace,
  type LineProvenance,
  type StoredWorkspace,
} from "@/lib/workspace-defaults";
import { Badge } from "./Badge";
import { IntakeBox } from "./IntakeBox";
import { StepIndicator, type StepId } from "./StepIndicator";

const WorkloadForm = dynamic(() => import("./WorkloadForm").then((m) => m.WorkloadForm), {
  loading: () => (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
      Loading workload editor...
    </div>
  ),
});

const DynamicReportSection = dynamic(
  () => import("./DynamicReportSection").then((m) => m.DynamicReportSection),
  {
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
        Calculating optimization report...
      </div>
    ),
  },
);

interface IntakeApiResponse {
  ok: boolean;
  fallbackToManual?: boolean;
  reason?: string;
  message?: string;
  error?: string;
  preservedText?: string;
  lines?: NormalizedWorkloadLineInput[];
  provenanceByLineId?: Record<string, LineProvenance>;
}

export function TokenDietApp() {
  const [workspace, setWorkspace] = useState<StoredWorkspace>(() => createDefaultWorkspace());
  const hydratedRef = useRef(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [fallbackBanner, setFallbackBanner] = useState<string | null>(null);
  const [fallbackIsError, setFallbackIsError] = useState(false);
  const [showPreservedText, setShowPreservedText] = useState(false);
  const [capReached, setCapReached] = useState(false);
  const [calculationError, setCalculationError] = useState<string | null>(null);

  const lastSavedRef = useRef(workspace);

  useEffect(() => {
    let cancelled = false;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        hydratedRef.current = true;
        return;
      }
      void import("@/lib/storage").then(({ parseStoredWorkspace }) => {
        if (cancelled) return;
        const parsed = parseStoredWorkspace(raw);
        if (parsed) {
          setWorkspace(parsed);
          lastSavedRef.current = parsed;
        }
        hydratedRef.current = true;
      });
    } catch {
      hydratedRef.current = true;
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current || workspace === lastSavedRef.current) return;
    lastSavedRef.current = workspace;
    void import("@/lib/storage").then(({ saveWorkspaceToStorage }) => {
      saveWorkspaceToStorage(workspace);
    });
  }, [workspace]);

  const updateLines = (lines: NormalizedWorkloadLineInput[]) => {
    setWorkspace((prev) => ({
      ...prev,
      lines,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleCalculate = async () => {
    setFallbackBanner(null);
    setCalculationError(null);
    try {
      const { optimizeMultiLine } = await import("@/engine/multi");
      optimizeMultiLine(workspace.lines);
      setWorkspace((prev) => ({
        ...prev,
        mode: "report",
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      setCalculationError(
        err instanceof Error
          ? err.message
          : "One or more workload lines reference an unavailable model or invalid value.",
      );
      setWorkspace((prev) => ({
        ...prev,
        mode: "manual",
        updatedAt: new Date().toISOString(),
      }));
    }
  };

  const handleIntakeSubmit = async () => {
    setIntakeError(null);
    setFallbackBanner(null);
    setFallbackIsError(false);
    setShowPreservedText(false);
    setIsExtracting(true);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: workspace.intakeText }),
      });

      const data = (await res.json()) as IntakeApiResponse;

      if (!res.ok) {
        setIntakeError(data.error ?? "Unable to process intake description.");
        return;
      }

      if (data.ok && data.lines && data.lines.length > 0) {
        setWorkspace((prev) => ({
          ...prev,
          mode: "review",
          intakeText: data.preservedText ?? prev.intakeText,
          lines: data.lines ?? prev.lines,
          provenanceByLineId: data.provenanceByLineId ?? {},
          updatedAt: new Date().toISOString(),
        }));
        return;
      }

      if (data.fallbackToManual) {
        if (data.reason === "daily_cap_reached") {
          setCapReached(true);
        }
        setFallbackIsError(data.reason !== "ai_disabled");
        setFallbackBanner(
          data.message ?? "Switched to manual mode. Your original description is preserved below.",
        );
        setWorkspace((prev) => ({
          ...prev,
          mode: "manual",
          intakeText: data.preservedText ?? prev.intakeText,
          updatedAt: new Date().toISOString(),
        }));
      }
    } catch {
      setFallbackIsError(true);
      setFallbackBanner(
        "Network error reaching AI intake. Switched to manual entry with your text preserved.",
      );
      setWorkspace((prev) => ({
        ...prev,
        mode: "manual",
        updatedAt: new Date().toISOString(),
      }));
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSelectStep = (step: StepId) => {
    setCalculationError(null);
    if (step === "describe") {
      setWorkspace((prev) => ({
        ...prev,
        mode: "intake",
        updatedAt: new Date().toISOString(),
      }));
      return;
    }
    if (step === "review") {
      setWorkspace((prev) => ({
        ...prev,
        mode: Object.keys(prev.provenanceByLineId).length > 0 ? "review" : "manual",
        updatedAt: new Date().toISOString(),
      }));
      return;
    }
    void handleCalculate();
  };

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <StepIndicator mode={workspace.mode} onSelectStep={handleSelectStep} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={workspace.mode === "intake"}
            onClick={() =>
              setWorkspace((prev) => ({
                ...prev,
                mode: "intake",
                updatedAt: new Date().toISOString(),
              }))
            }
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
              workspace.mode === "intake"
                ? "bg-slate-900 text-white"
                : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
            }`}
          >
            Plain-English Intake
          </button>
          <button
            type="button"
            aria-pressed={workspace.mode === "manual"}
            onClick={() =>
              setWorkspace((prev) => ({
                ...prev,
                mode: "manual",
                updatedAt: new Date().toISOString(),
              }))
            }
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
              workspace.mode === "manual"
                ? "bg-slate-900 text-white"
                : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
            }`}
          >
            Manual Form
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setFallbackBanner(null);
            setIntakeError(null);
            setCapReached(false);
            setCalculationError(null);
            setWorkspace({
              version: 1,
              mode: "manual",
              intakeText: "",
              lines: [createDefaultLine(1)],
              provenanceByLineId: {},
              updatedAt: new Date().toISOString(),
            });
          }}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Reset Sample
        </button>
      </div>

      {fallbackBanner && (
        <div
          role={fallbackIsError ? "alert" : "status"}
          className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
            fallbackIsError
              ? "border-amber-300 bg-amber-50 text-amber-950"
              : "border-slate-200 bg-white text-slate-800 shadow-2xs"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              {!fallbackIsError ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-700"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.253a.25.25 0 0 1 .244.304l-.459 2.066A1.75 1.75 0 0 0 10.747 15H11a.75.75 0 0 0 0-1.5h-.253a.25.25 0 0 1-.244-.304l.459-2.066A1.75 1.75 0 0 0 9.253 9H9Z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-800"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
              <div>
                {capReached && (
                  <p className="mb-0.5 text-xs font-bold uppercase tracking-wide text-amber-900">
                    Daily AI Spend Cap Reached — Manual Mode Active
                  </p>
                )}
                <p className="font-medium">{fallbackBanner}</p>
              </div>
            </div>

            {workspace.intakeText && (
              <button
                type="button"
                aria-expanded={showPreservedText}
                onClick={() => setShowPreservedText((v) => !v)}
                className="shrink-0 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                {showPreservedText ? "Hide my description" : "Show my description"}
              </button>
            )}
          </div>

          {workspace.intakeText && showPreservedText && (
            <p className="mt-2.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800">
              <span className="font-semibold">Your preserved description:</span>{" "}
              {workspace.intakeText}
            </p>
          )}
        </div>
      )}

      {calculationError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <p className="font-semibold">Could not calculate optimization report</p>
          <p className="mt-1 text-xs">{calculationError}</p>
        </div>
      )}

      {workspace.mode === "intake" && (
        <IntakeBox
          text={workspace.intakeText}
          onChangeText={(text) =>
            setWorkspace((prev) => ({
              ...prev,
              intakeText: text,
              updatedAt: new Date().toISOString(),
            }))
          }
          onSubmit={handleIntakeSubmit}
          onSwitchToManual={() =>
            setWorkspace((prev) => ({
              ...prev,
              mode: "manual",
              updatedAt: new Date().toISOString(),
            }))
          }
          isLoading={isExtracting}
          errorMessage={intakeError}
        />
      )}

      {workspace.mode === "review" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold">Review Extracted Workloads</span>
                <Badge variant="estimated">Estimated = Inferred by AI</Badge>
                <Badge variant="stated">Stated = From your text</Badge>
              </div>
              <button
                type="button"
                onClick={() =>
                  setWorkspace((prev) => ({
                    ...prev,
                    mode: "intake",
                    updatedAt: new Date().toISOString(),
                  }))
                }
                className="text-xs font-semibold underline"
              >
                Edit Description
              </button>
            </div>
            <p className="mt-1 text-xs text-indigo-900">
              No cost calculation has run yet. Verify or edit any estimated values below, then
              calculate your optimization report.
            </p>
          </div>

          <WorkloadForm
            lines={workspace.lines}
            onChangeLines={updateLines}
            onCalculate={() => void handleCalculate()}
            provenanceByLineId={workspace.provenanceByLineId}
            showEstimatedBadges={true}
            submitLabel="Confirm & Calculate Optimization Report"
          />
        </div>
      )}

      {workspace.mode === "manual" && (
        <WorkloadForm
          lines={workspace.lines}
          onChangeLines={updateLines}
          onCalculate={() => void handleCalculate()}
        />
      )}

      {workspace.mode === "report" && (
        <DynamicReportSection
          lines={workspace.lines}
          onEdit={() =>
            setWorkspace((prev) => ({
              ...prev,
              mode: Object.keys(prev.provenanceByLineId).length > 0 ? "review" : "manual",
              updatedAt: new Date().toISOString(),
            }))
          }
          onCalculationError={(msg) => setCalculationError(msg)}
        />
      )}
    </main>
  );
}
