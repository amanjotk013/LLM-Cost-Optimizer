"use client";

import { MAX_INTAKE_CHARS } from "@/lib/intake-schema";

interface IntakeBoxProps {
  text: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  onSwitchToManual: () => void;
  isLoading: boolean;
  errorMessage: string | null;
}

const SAMPLE_PROMPTS = [
  "We run 250k customer support chats/month on GPT-6.3 Astra (~1,800 input tokens, 400 output tokens, 60% shared system policy) and 80k nightly document summaries on Claude Opus 5.5 (100% batchable).",
  "100k coding assistant requests/month on Claude Opus 5.5 (must stay frontier, same provider only, 3,000 in / 800 out) plus 500k ticket classifications on GPT-6.2 Sol.",
];

export function IntakeBox({
  text,
  onChangeText,
  onSubmit,
  onSwitchToManual,
  isLoading,
  errorMessage,
}: IntakeBoxProps) {
  const remaining = MAX_INTAKE_CHARS - text.length;

  return (
    <section
      aria-label="Plain-English workload intake"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Describe Your LLM Stack</h2>
          <p className="text-xs text-slate-700">
            AI extracts structured fields only—all pricing and savings math runs deterministically.
          </p>
        </div>
        <span
          className={`font-mono text-xs ${remaining < 100 ? "font-semibold text-amber-800" : "text-slate-700"}`}
        >
          {text.length} / {MAX_INTAKE_CHARS} chars
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-4"
      >
        <textarea
          rows={5}
          maxLength={MAX_INTAKE_CHARS}
          value={text}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder="Example: We send 200,000 support chat requests per month to GPT-6.3 Astra averaging 1,500 input tokens and 350 output tokens, with a shared system prompt..."
          aria-label="Plain-English workload description"
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        />

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-slate-700">Try sample:</span>
          {SAMPLE_PROMPTS.map((sample, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onChangeText(sample)}
              className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Sample {i + 1}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-900"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onSwitchToManual}
            className="rounded text-sm font-medium text-slate-800 underline hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Enter workloads manually instead
          </button>

          <button
            type="submit"
            disabled={isLoading || text.trim().length === 0}
            className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Extracting Workloads..." : "Extract & Review Workloads"}
          </button>
        </div>
      </form>
    </section>
  );
}
