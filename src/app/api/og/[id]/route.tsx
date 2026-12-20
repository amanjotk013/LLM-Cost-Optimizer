import { ImageResponse } from "@vercel/og";
import type { NextRequest } from "next/server";
import { fetchPublicReportSnapshot } from "@/lib/supabase";

export const runtime = "nodejs";

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const snapshot = await fetchPublicReportSnapshot(id);

  const savingsText = snapshot
    ? `${formatUsd(snapshot.result.totalSavingsMonthlyUsd)}/mo`
    : "LLM Cost Audit";
  const subtitle = snapshot
    ? `${formatUsd(snapshot.result.baselineMonthlyUsd)} -> ${formatUsd(snapshot.result.finalMonthlyUsd)} (${snapshot.result.savingsPercent}% saved across ${snapshot.result.lines.length} workload${snapshot.result.lines.length === 1 ? "" : "s"})`
    : "Deterministic LLM Cost Optimization by TokenDiet";

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#0f172a",
        color: "#f8fafc",
        padding: "64px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              backgroundColor: "#059669",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            TD
          </div>
          <span style={{ fontSize: "30px", fontWeight: 700 }}>TokenDiet</span>
        </div>
        <span style={{ fontSize: "20px", color: "#94a3b8" }}>
          {snapshot ? `Pricing v${snapshot.priceVersion}` : "Verified Provider Pricing"}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <span style={{ fontSize: "24px", color: "#34d399", fontWeight: 600 }}>
          ESTIMATED MONTHLY SAVINGS
        </span>
        <span style={{ fontSize: "84px", fontWeight: 800, lineHeight: 1.05 }}>{savingsText}</span>
        <span style={{ fontSize: "28px", color: "#cbd5e1" }}>{subtitle}</span>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: "1px solid #334155",
          paddingTop: "24px",
          fontSize: "20px",
          color: "#94a3b8",
        }}
      >
        <span>Deterministic TypeScript Waterfall</span>
        <span>tokendiet</span>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
    },
  );
}
