"use client";

import { useEffect, useMemo, useState } from "react";
import { optimizeMultiLine, type NormalizedWorkloadLineInput } from "@/engine";
import {
  createDefaultLine,
  createDefaultWorkspace,
  loadWorkspaceFromStorage,
  saveWorkspaceToStorage,
  type LineProvenance,
  type StoredWorkspace,
} from "@/lib/storage";
import { Badge } from "./Badge";
import { IntakeBox } from "./IntakeBox";
import { LeadCapturePanel } from "./LeadCapturePanel";
import { Navbar } from "./Navbar";
import { ReportView } from "./ReportView";
import { WorkloadForm } from "./WorkloadForm";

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
  const [hydrated, setHydrated] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [fallbackBanner, setFallbackBanner] = useState<string | null>(null);
  const [capReached, setCapReached] = useState(false);
  const [calculationError, setCalculationError] = useState<string | null>(null);

  const report = useMemo(() => {
    if (workspace.mode !== "report") return null;
    try {
      return optimizeMultiLine(workspace.lines);
    } catch {
      return null;
    }
  }, [workspace.mode, workspace.lines]);

  useEffect(() => {
    const restored = loadWorkspaceFromStorage();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWorkspace(restored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveWorkspaceToStorage(workspace);
  }, [workspace, hydrated]);

  const updateLines = (lines: NormalizedWorkloadLineInput[]) => {
    setWorkspace((prev) => ({
      ...prev,
      lines,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleCalculate = () => {
    setFallbackBanner(null);
    setCalculationError(null);
    try {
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Cut your LLM spend without guessing.
            </h1>
            <p className="mt-2 max-w-2xl text-base text-slate-700">
              Model-level pricing across 6 providers, deterministic waterfall savings, and
              workload-aware routing.
            </p>
          </div>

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
            <button
              type="button"
              onClick={() => {
                setFallbackBanner(null);
                setIntakeError(null);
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
        </div>

        {fallbackBanner && (
          <div
            role={capReached ? "alert" : "status"}
            className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          >
            {capReached && (
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-amber-900">
                Daily AI Spend Cap Reached — Manual Mode Active
              </p>
            )}
            <p className="font-semibold">{fallbackBanner}</p>
            {workspace.intakeText && (
              <p className="mt-2 rounded-md border border-amber-200 bg-white px-3 py-2 text-xs text-slate-800">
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
              onCalculate={handleCalculate}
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
            onCalculate={handleCalculate}
          />
        )}

        {workspace.mode === "report" && report && (
          <ReportView
            report={report}
            onEdit={() =>
              setWorkspace((prev) => ({
                ...prev,
                mode: Object.keys(prev.provenanceByLineId).length > 0 ? "review" : "manual",
                updatedAt: new Date().toISOString(),
              }))
            }
            afterResultsSlot={<LeadCapturePanel lines={workspace.lines} report={report} />}
          />
        )}
      </main>
    </div>
  );
}
