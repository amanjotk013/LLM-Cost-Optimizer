import { PRICE_VERSION, PROVIDERS } from "@/lib/catalog-client";
import { Badge } from "./Badge";

const SAMPLE_WATERFALL = [
  { label: "Baseline", value: "$14,200", pct: 100, offset: 0, kind: "base" as const },
  { label: "Model Routing", value: "-$5,100", pct: 36, offset: 64, kind: "drop" as const },
  { label: "Prompt Caching", value: "-$2,100", pct: 15, offset: 49, kind: "drop" as const },
  { label: "Batch API", value: "-$1,100", pct: 8, offset: 41.5, kind: "drop" as const },
  { label: "Optimized", value: "$5,900", pct: 41.5, offset: 0, kind: "final" as const },
];

export function HeroSection() {
  return (
    <section
      aria-label="TokenDiet overview"
      className="border-b border-emerald-100 bg-gradient-to-b from-emerald-50/90 via-emerald-50/35 to-slate-50"
    >
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Headline + Trust Row */}
          <div className="lg:col-span-7">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Cut your <span className="text-emerald-800">LLM spend</span> without guessing.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg">
              Model-level pricing across {PROVIDERS.length} providers, deterministic waterfall
              savings, and workload-aware routing—built with transparent math.
            </p>

            {/* Trust row */}
            <ul
              aria-label="Platform guarantees"
              className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-800"
            >
              <li className="rounded-full border border-slate-200 bg-white px-3 py-1 shadow-2xs">
                No login
              </li>
              <li className="rounded-full border border-slate-200 bg-white px-3 py-1 shadow-2xs">
                Prices verified {PRICE_VERSION}
              </li>
              <li className="rounded-full border border-slate-200 bg-white px-3 py-1 shadow-2xs">
                {PROVIDERS.length} providers
              </li>
              <li className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-900 shadow-2xs">
                Free
              </li>
            </ul>
          </div>

          {/* Right: Static Sample Report Teaser Card */}
          <aside
            aria-label="Sample optimization report preview"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Sample Report
                </p>
                <p className="text-[11px] text-slate-700">
                  Illustrative multi-line stack (not your data)
                </p>
              </div>
              <Badge variant="amber">Sample · 58.5% saved</Badge>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-slate-700">Monthly Spend</div>
                <div className="font-mono text-lg font-bold text-slate-900">
                  $14,200/mo <span className="text-slate-700">→</span>{" "}
                  <span className="text-emerald-800">$5,900/mo</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-slate-700">Annual Savings</div>
                <div className="font-mono text-2xl font-extrabold text-amber-800">$99,600/yr</div>
              </div>
            </div>

            {/* Mini waterfall bars */}
            <div className="mt-4 space-y-2" aria-hidden="true">
              {SAMPLE_WATERFALL.map((row) => (
                <div key={row.label} className="grid grid-cols-12 items-center gap-2 text-[11px]">
                  <span className="col-span-4 truncate font-medium text-slate-800">
                    {row.label}
                  </span>
                  <div className="col-span-5 h-3.5 rounded bg-slate-100 p-0.5">
                    <div
                      className={`h-full rounded ${
                        row.kind === "base"
                          ? "bg-slate-700"
                          : row.kind === "final"
                            ? "bg-emerald-700"
                            : "bg-gradient-to-r from-amber-500 to-emerald-600"
                      }`}
                      style={{
                        marginLeft: `${row.offset}%`,
                        width: `${row.pct}%`,
                      }}
                    />
                  </div>
                  <span
                    className={`col-span-3 text-right font-mono font-semibold ${
                      row.kind === "drop"
                        ? "text-amber-800"
                        : row.kind === "final"
                          ? "text-emerald-800"
                          : "text-slate-900"
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
