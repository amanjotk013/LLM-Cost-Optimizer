"use client";

import type { TaskTypeId } from "@/data/schemas";
import { centsToUsd, computeModelMonthlyDollars, toCents } from "@/engine/baseline";
import type { NormalizedWorkloadLineInput } from "@/engine/types";
import {
  getCatalogModel,
  getCatalogPrice,
  getModelsForProvider,
  PROVIDERS,
  TASK_TYPES,
} from "@/lib/catalog-client";
import type { FieldConfidence, LineProvenance } from "@/lib/storage";
import { Badge } from "./Badge";

interface WorkloadFormProps {
  lines: NormalizedWorkloadLineInput[];
  onChangeLines: (lines: NormalizedWorkloadLineInput[]) => void;
  onCalculate: () => void;
  provenanceByLineId?: Record<string, LineProvenance>;
  submitLabel?: string;
  showEstimatedBadges?: boolean;
}

function FieldBadge({ confidence, show }: { confidence?: FieldConfidence; show: boolean }) {
  if (!show || !confidence) return null;
  return (
    <Badge variant={confidence === "inferred" ? "estimated" : "stated"}>
      {confidence === "inferred" ? "Estimated" : "Stated"}
    </Badge>
  );
}

export function WorkloadForm({
  lines,
  onChangeLines,
  onCalculate,
  provenanceByLineId = {},
  submitLabel = "Calculate Optimization Report",
  showEstimatedBadges = false,
}: WorkloadFormProps) {
  const updateLine = (id: string, patch: Partial<NormalizedWorkloadLineInput>) => {
    onChangeLines(lines.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  };

  const addLine = () => {
    const nextNum = lines.length + 1;
    const newId = `line-${Date.now()}-${nextNum}`;
    onChangeLines([
      ...lines,
      {
        id: newId,
        name: `Workload Line ${nextNum}`,
        modelId: "gpt-6.2-sol",
        taskType: "classification_extraction",
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        cacheablePrefixShare: 0.5,
        mustStayFrontier: false,
        sameProviderOnly: false,
        batchEligible: false,
        batchableShare: 0.25,
        committedEligible: false,
      },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((line) => line.id !== id));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (lines.length === 0) return;
        onCalculate();
      }}
      className="space-y-6"
    >
      {lines.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-800">No workload lines configured yet.</p>
          <p className="mt-1 text-xs text-slate-700">
            Add at least one LLM workload line to estimate baseline spend and optimization savings.
          </p>
          <button
            type="button"
            onClick={addLine}
            className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            + Add Workload Line
          </button>
        </div>
      )}

      {lines.map((line, index) => {
        const currentModel = getCatalogModel(line.modelId);
        const isRemovedModel = !currentModel;
        const currentProviderId = currentModel?.provider ?? PROVIDERS[0].id;
        const providerModels = getModelsForProvider(currentProviderId);
        const currentPrice = getCatalogPrice(line.modelId);
        const provenance = provenanceByLineId[line.id] ?? {};
        const prefixPct = Math.round((line.cacheablePrefixShare ?? 0.5) * 100);
        const batchPct = Math.round((line.batchableShare ?? (line.batchEligible ? 1 : 0)) * 100);
        const currentSpendUsd = !isRemovedModel
          ? centsToUsd(
              toCents(
                computeModelMonthlyDollars(
                  line.modelId,
                  line.requestsPerMonth,
                  line.avgInputTokens,
                  line.avgOutputTokens,
                  1,
                ),
              ),
            )
          : null;

        return (
          <section
            key={line.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:border-emerald-200 hover:shadow-md sm:p-6"
            aria-label={`Workload line ${index + 1}`}
          >
            {isRemovedModel && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
              >
                Model <code className="font-mono font-semibold">{line.modelId}</code> is no longer
                in the verified pricing table. Choose an active model below before calculating.
              </div>
            )}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex flex-1 items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 font-mono text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <input
                  type="text"
                  aria-label={`Line ${index + 1} name`}
                  value={line.name}
                  onChange={(e) => updateLine(line.id, { name: e.target.value })}
                  required
                  maxLength={80}
                  className="w-full max-w-xs rounded-md border border-slate-300 px-2.5 py-1 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                />
                <FieldBadge confidence={provenance.name} show={showEstimatedBadges} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentSpendUsd !== null && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-900">
                    Current spend: $
                    {currentSpendUsd.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    /mo
                  </span>
                )}
                {currentPrice && (
                  <span className="font-mono text-xs text-slate-700">
                    ${currentPrice.input_per_1m} in / ${currentPrice.output_per_1m} out per 1M
                  </span>
                )}
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* Provider */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-provider`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Provider
                  </label>
                </div>
                <select
                  id={`${line.id}-provider`}
                  value={currentProviderId}
                  onChange={(e) => {
                    const nextModels = getModelsForProvider(e.target.value);
                    if (nextModels[0]) {
                      updateLine(line.id, { modelId: nextModels[0].id });
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Model */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-model`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Current Model
                  </label>
                  <FieldBadge confidence={provenance.modelId} show={showEstimatedBadges} />
                </div>
                <select
                  id={`${line.id}-model`}
                  value={line.modelId}
                  onChange={(e) => updateLine(line.id, { modelId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                >
                  {isRemovedModel && (
                    <option value={line.modelId} disabled>
                      {line.modelId} (removed from price table)
                    </option>
                  )}
                  {providerModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.display_name} ({m.capability_tier})
                    </option>
                  ))}
                </select>
              </div>

              {/* Task Type */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-task`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Task Type
                  </label>
                  <FieldBadge confidence={provenance.taskType} show={showEstimatedBadges} />
                </div>
                <select
                  id={`${line.id}-task`}
                  value={line.taskType}
                  onChange={(e) => updateLine(line.id, { taskType: e.target.value as TaskTypeId })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Requests / Month */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-requests`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Requests / Month
                  </label>
                  <FieldBadge confidence={provenance.requestsPerMonth} show={showEstimatedBadges} />
                </div>
                <input
                  id={`${line.id}-requests`}
                  type="number"
                  min={0}
                  max={1000000000}
                  step={1000}
                  required
                  value={line.requestsPerMonth}
                  onChange={(e) =>
                    updateLine(line.id, {
                      requestsPerMonth: Math.min(
                        1_000_000_000,
                        Math.max(0, Number(e.target.value) || 0),
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              {/* Avg Input Tokens */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-input-tokens`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Avg Input Tokens / Req
                  </label>
                  <FieldBadge confidence={provenance.avgInputTokens} show={showEstimatedBadges} />
                </div>
                <input
                  id={`${line.id}-input-tokens`}
                  type="number"
                  min={0}
                  max={1000000}
                  step={50}
                  required
                  value={line.avgInputTokens}
                  onChange={(e) =>
                    updateLine(line.id, {
                      avgInputTokens: Math.min(1_000_000, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              {/* Avg Output Tokens */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-output-tokens`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Avg Output Tokens / Req
                  </label>
                  <FieldBadge confidence={provenance.avgOutputTokens} show={showEstimatedBadges} />
                </div>
                <input
                  id={`${line.id}-output-tokens`}
                  type="number"
                  min={0}
                  max={1000000}
                  step={25}
                  required
                  value={line.avgOutputTokens}
                  onChange={(e) =>
                    updateLine(line.id, {
                      avgOutputTokens: Math.min(
                        1_000_000,
                        Math.max(0, Number(e.target.value) || 0),
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
              {/* Quality Requirement (Segmented Control) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span
                    id={`${line.id}-quality-label`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Quality Requirement
                  </span>
                  <FieldBadge confidence={provenance.mustStayFrontier} show={showEstimatedBadges} />
                </div>
                <div
                  role="group"
                  aria-labelledby={`${line.id}-quality-label`}
                  className="grid grid-cols-2 rounded-lg border border-slate-300 bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    aria-pressed={!line.mustStayFrontier}
                    onClick={() => updateLine(line.id, { mustStayFrontier: false })}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                      !line.mustStayFrontier
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-700 hover:text-slate-950"
                    }`}
                  >
                    Flexible
                  </button>
                  <button
                    type="button"
                    aria-pressed={Boolean(line.mustStayFrontier)}
                    onClick={() => updateLine(line.id, { mustStayFrontier: true })}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                      line.mustStayFrontier
                        ? "bg-emerald-800 text-white shadow-2xs"
                        : "text-slate-700 hover:text-slate-950"
                    }`}
                  >
                    Must stay frontier
                  </button>
                </div>
                <label className="mt-2.5 flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(line.sameProviderOnly)}
                    onChange={(e) => updateLine(line.id, { sameProviderOnly: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  />
                  Keep same provider only
                </label>
              </div>

              {/* Repeated-prefix share */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-prefix`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Repeated-Prefix Share
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-900">
                      {prefixPct}%
                    </span>
                    <FieldBadge
                      confidence={provenance.cacheablePrefixShare}
                      show={showEstimatedBadges}
                    />
                  </div>
                </div>
                <input
                  id={`${line.id}-prefix`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={prefixPct}
                  onChange={(e) =>
                    updateLine(line.id, {
                      cacheablePrefixShare: Number(e.target.value) / 100,
                    })
                  }
                  className="mt-2 w-full accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                />
                <p className="mt-1 text-xs text-slate-700">
                  Share of input tokens reused across requests (system prompt, docs).
                </p>
              </div>

              {/* Batchable share */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${line.id}-batch`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Batchable Share
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-900">
                      {batchPct}%
                    </span>
                    <FieldBadge confidence={provenance.batchableShare} show={showEstimatedBadges} />
                  </div>
                </div>
                <input
                  id={`${line.id}-batch`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={batchPct}
                  onChange={(e) => {
                    const share = Number(e.target.value) / 100;
                    updateLine(line.id, {
                      batchableShare: share,
                      batchEligible: share > 0,
                    });
                  }}
                  className="mt-2 w-full accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                />
                <label className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(line.committedEligible)}
                    onChange={(e) => updateLine(line.id, { committedEligible: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  />
                  Committed capacity eligible (20% last)
                </label>
              </div>
            </div>
          </section>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={addLine}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          + Add Another Workload Line
        </button>

        <button
          type="submit"
          disabled={lines.length === 0}
          className="rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
