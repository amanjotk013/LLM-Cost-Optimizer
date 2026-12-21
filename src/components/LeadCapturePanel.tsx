"use client";

import { useState } from "react";
import type { MultiLineReport, NormalizedWorkloadLineInput } from "@/engine/types";
import { selectCtaTier, type SpendBand } from "@/lib/leads-schema";

interface LeadCapturePanelProps {
  lines: NormalizedWorkloadLineInput[];
  report: MultiLineReport;
}

export function LeadCapturePanel({ lines, report }: LeadCapturePanelProps) {
  const ctaTier = selectCtaTier(report.totalSavingsMonthlyUsd);
  const isEfficientAlert = ctaTier === "efficient";

  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<SpendBand>("$500-$2k/mo");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [deliveryWarning, setDeliveryWarning] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDeliveryWarning(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          company: isEfficientAlert ? "" : company,
          role: isEfficientAlert ? "" : role,
          spendBand: isEfficientAlert ? undefined : spendBand,
          intent: isEfficientAlert ? "price_drop_alert" : "report_link",
          lines,
          website,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        reportUrl?: string | null;
        emailSent?: boolean;
        warning?: string | null;
      };

      if (!res.ok) {
        setError(data.error ?? "Unable to save request.");
        return;
      }

      setSubmittedUrl(data.reportUrl ?? "/");
      setEmailSent(Boolean(data.emailSent));
      setDeliveryWarning(data.warning ?? null);
    } catch {
      setError("Network error submitting your request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Conditional CTA: >$1,000/mo Meterline panel vs <$50/mo honest copy */}
      {ctaTier === "meterline" && (
        <section
          aria-label="Meterline enterprise optimization"
          className="rounded-xl border border-emerald-300 bg-emerald-950 p-6 text-white shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                High-Impact Spend Detected (&gt;$1,000/mo savings)
              </p>
              <h3 className="mt-1 text-xl font-bold">
                Deploy routing &amp; caching automatically with Meterline
              </h3>
              <p className="mt-2 text-sm text-emerald-100">
                You have{" "}
                <span className="font-mono font-bold">
                  $
                  {report.totalSavingsMonthlyUsd.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  /mo
                </span>{" "}
                in verifiable savings on the table. Meterline enforces fallback routing, prompt
                prefix caching, and spend caps at the gateway without code rewrites.
              </p>
            </div>
            <a
              href="#email-report-capture"
              className="shrink-0 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Get Snapshot &amp; Meterline Brief
            </a>
          </div>
        </section>
      )}

      {ctaTier === "efficient" && (
        <section
          aria-label="Already efficient workload notice"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h3 className="text-base font-bold text-slate-900">
            Your stack is already cost-efficient
          </h3>
          <p className="mt-1.5 text-sm text-slate-700">
            Estimated savings are under $50/month (or your lines are already on the lowest-cost
            eligible models). We don&apos;t recommend paying for an optimization tool right now—sign
            up below and we&apos;ll email you if verified provider pricing drops for your models.
          </p>
        </section>
      )}

      {/* Email capture shown ONLY after results */}
      <section
        id="email-report-capture"
        aria-label={isEfficientAlert ? "Price drop alert signup" : "Email shareable report"}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h3 className="text-base font-bold text-slate-900">
          {isEfficientAlert ? "Tell me when prices drop" : "Email & Save Shareable Report Link"}
        </h3>
        <p className="mt-1 text-xs text-slate-700">
          {isEfficientAlert
            ? "Get a single notification when verified rates change for your current models."
            : "Generates an immutable public snapshot (/r/[id]) with zero email or company info exposed."}
        </p>

        {submittedUrl ? (
          <div
            className={`mt-4 rounded-lg border p-4 text-sm ${
              emailSent
                ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            <p className="font-semibold">
              {emailSent
                ? "Report link sent to your inbox!"
                : deliveryWarning || "Report snapshot saved!"}
            </p>
            {submittedUrl !== "/" && (
              <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-xs">
                <span>Public link:</span>
                <a href={submittedUrl} className="font-semibold text-emerald-900 underline">
                  {submittedUrl}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const full = `${window.location.origin}${submittedUrl}`;
                    void navigator.clipboard?.writeText(full);
                    setCopied(true);
                  }}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 font-sans text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  {copied ? "Copied" : "Copy Link"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Honeypot field — visually hidden from real users */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="lead-website">Website</label>
              <input
                id="lead-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className={isEfficientAlert ? "sm:col-span-2" : ""}>
                <label
                  htmlFor="lead-email"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Work Email
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              {!isEfficientAlert && (
                <>
                  <div>
                    <label
                      htmlFor="lead-company"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Company (optional)
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      maxLength={120}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Acme AI"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lead-role"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Role (optional)
                    </label>
                    <input
                      id="lead-role"
                      type="text"
                      maxLength={80}
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Engineering Lead"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lead-spend-band"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Monthly LLM Spend
                    </label>
                    <select
                      id="lead-spend-band"
                      value={spendBand}
                      onChange={(e) => setSpendBand(e.target.value as SpendBand)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    >
                      <option value="<$500/mo">&lt;$500/mo</option>
                      <option value="$500-$2k/mo">$500–$2k/mo</option>
                      <option value="$2k-$10k/mo">$2k–$10k/mo</option>
                      <option value="$10k+/mo">$10k+/mo</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting
                ? "Sending..."
                : isEfficientAlert
                  ? "Tell Me When Prices Drop"
                  : "Send Report Link"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
