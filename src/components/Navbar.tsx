import Link from "next/link";
import { PRICE_VERSION } from "@/lib/catalog-client";
import { Badge } from "./Badge";

export function Navbar() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-slate-900 focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-emerald-500"
      >
        Skip to main content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 font-mono text-sm font-bold text-white"
            >
              TD
            </span>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">TokenDiet</span>
              <span className="ml-2 hidden text-xs text-slate-700 sm:inline">
                Deterministic LLM Cost Optimizer
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Badge variant="emerald">Prices verified {PRICE_VERSION}</Badge>
          </div>
        </div>
      </header>
    </>
  );
}
