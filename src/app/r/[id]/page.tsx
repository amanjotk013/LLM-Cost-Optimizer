import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { ReportView } from "@/components/ReportView";
import { fetchPublicReportSnapshot } from "@/lib/supabase";

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const snapshot = await fetchPublicReportSnapshot(id);

  const title = snapshot
    ? `Save ${formatUsd(snapshot.result.totalSavingsMonthlyUsd)}/mo (${snapshot.result.savingsPercent}%) — TokenDiet Report`
    : "TokenDiet Optimization Report";
  const description = snapshot
    ? `Monthly LLM spend reduced from ${formatUsd(snapshot.result.baselineMonthlyUsd)} to ${formatUsd(snapshot.result.finalMonthlyUsd)} across ${snapshot.result.lines.length} workload(s).`
    : "Deterministic LLM cost optimization report.";
  const ogImageUrl = `/api/og/${id}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `/r/${id}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function ReportSnapshotBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const snapshot = await fetchPublicReportSnapshot(id);

  if (!snapshot) {
    notFound();
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Saved Snapshot • {new Date(snapshot.createdAt).toLocaleDateString("en-US")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Shared LLM Cost Optimization Report
          </h1>
        </div>
        <Link
          href="/"
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Run Your Own Estimate
        </Link>
      </div>

      <ReportView report={snapshot.result} />
    </>
  );
}

export default function PublicReportPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              Loading optimization report...
            </div>
          }
        >
          <ReportSnapshotBody params={params} />
        </Suspense>
      </main>
    </div>
  );
}
