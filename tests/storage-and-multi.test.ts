import { describe, expect, it } from "vitest";
import { optimizeMultiLine } from "../src/engine";
import { parseStoredWorkspace } from "../src/lib/storage";

describe("multi-line optimization and Zod storage restore", () => {
  it("aggregates waterfall savings across multiple lines and supports batchableShare", () => {
    const report = optimizeMultiLine([
      {
        id: "line-1",
        name: "Support Bot",
        modelId: "gpt-6.3-astra",
        taskType: "support_chat",
        requestsPerMonth: 200_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 300,
        cacheablePrefixShare: 0.6,
        mustStayFrontier: false,
        sameProviderOnly: false,
        batchEligible: true,
        batchableShare: 0.5,
        committedEligible: true,
      },
      {
        id: "line-2",
        name: "Code Assistant",
        modelId: "claude-opus-5-5",
        taskType: "coding_debugging",
        requestsPerMonth: 100_000,
        avgInputTokens: 2_500,
        avgOutputTokens: 600,
        cacheablePrefixShare: 0.4,
        mustStayFrontier: true,
        sameProviderOnly: true,
        batchEligible: false,
        batchableShare: 0,
        committedEligible: false,
      },
    ]);

    expect(report.lines).toHaveLength(2);
    const sumCents = report.waterfall.reduce((acc, step) => acc + step.savingsCents, 0);
    expect(sumCents).toBe(report.baselineCents - report.finalCents);
    expect(report.lines[0]?.top3Models).toHaveLength(3);
    expect(report.lines[0]?.reason.length).toBeGreaterThan(20);
  });

  it("safely rejects invalid or corrupted localStorage payloads", () => {
    expect(parseStoredWorkspace(null)).toBeNull();
    expect(parseStoredWorkspace("{not-json")).toBeNull();
    expect(parseStoredWorkspace(JSON.stringify({ version: 2, lines: [] }))).toBeNull();

    const valid = parseStoredWorkspace(
      JSON.stringify({
        version: 1,
        mode: "manual",
        intakeText: "test",
        lines: [
          {
            id: "l1",
            name: "Line 1",
            modelId: "gpt-6-luna",
            taskType: "support_chat",
            requestsPerMonth: 10_000,
            avgInputTokens: 500,
            avgOutputTokens: 100,
          },
        ],
        provenanceByLineId: { l1: { modelId: "stated", avgInputTokens: "inferred" } },
        updatedAt: "2026-12-20T00:00:00.000Z",
      }),
    );

    expect(valid).not.toBeNull();
    expect(valid?.lines[0]?.modelId).toBe("gpt-6-luna");
    expect(valid?.provenanceByLineId.l1?.avgInputTokens).toBe("inferred");
  });
});
