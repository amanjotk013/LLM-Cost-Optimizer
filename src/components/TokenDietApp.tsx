"use client";

import { useEffect, useState } from "react";
import {
  optimizeMultiLine,
  type MultiLineReport,
  type NormalizedWorkloadLineInput,
} from "@/engine";
import {
  createDefaultLine,
  createDefaultWorkspace,
  loadWorkspaceFromStorage,
  saveWorkspaceToStorage,
  type StoredWorkspace,
} from "@/lib/storage";
import { Navbar } from "./Navbar";
import { WorkloadForm } from "./WorkloadForm";

export function TokenDietApp() {
  const [workspace, setWorkspace] = useState<StoredWorkspace>(() => createDefaultWorkspace());
  const [hydrated, setHydrated] = useState(false);
  const [report, setReport] = useState<MultiLineReport | null>(null);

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
    const computed = optimizeMultiLine(workspace.lines);
    setReport(computed);
    setWorkspace((prev) => ({
      ...prev,
      mode: "report",
      updatedAt: new Date().toISOString(),
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Cut your LLM spend without guessing.
            </h1>
            <p className="mt-2 max-w-2xl text-base text-slate-700">
              Model-level pricing across 6 providers, deterministic waterfall savings, and
              workload-aware routing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setReport(null);
              setWorkspace({
                version: 1,
                mode: "manual",
                intakeText: "",
                lines: [createDefaultLine(1)],
                provenanceByLineId: {},
                updatedAt: new Date().toISOString(),
              });
            }}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Reset Sample
          </button>
        </div>

        <WorkloadForm
          lines={workspace.lines}
          onChangeLines={updateLines}
          onCalculate={handleCalculate}
        />

        {report && (
          <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            Calculated: ${report.baselineMonthlyUsd.toFixed(2)}/mo → $
            {report.finalMonthlyUsd.toFixed(2)}/mo (${report.totalSavingsMonthlyUsd.toFixed(2)}/mo
            saved)
          </div>
        )}
      </main>
    </div>
  );
}
