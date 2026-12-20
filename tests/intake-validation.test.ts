import { describe, expect, it } from "vitest";
import {
  IntakeRequestSchema,
  MAX_INTAKE_CHARS,
  parseAndValidateIntakeJson,
} from "../src/lib/intake-schema";

function makeValidPayload(overrides: Record<string, unknown> = {}) {
  return {
    lines: [
      {
        name: { value: "Support Bot", confidence: "stated" },
        modelId: { value: "gpt-6.3-astra", confidence: "stated" },
        taskType: { value: "support_chat", confidence: "stated" },
        requestsPerMonth: { value: 100_000, confidence: "stated" },
        avgInputTokens: { value: 1_200, confidence: "inferred" },
        avgOutputTokens: { value: 300, confidence: "inferred" },
        cacheablePrefixShare: { value: 0.5, confidence: "inferred" },
        mustStayFrontier: { value: false, confidence: "inferred" },
        sameProviderOnly: { value: false, confidence: "inferred" },
        batchableShare: { value: 0, confidence: "inferred" },
        committedEligible: { value: false, confidence: "inferred" },
        ...overrides,
      },
    ],
  };
}

describe("intake output validation", () => {
  it("rejects bad or non-JSON responses", () => {
    expect(() => parseAndValidateIntakeJson("not json at all")).toThrow(/invalid JSON/);
    expect(() => parseAndValidateIntakeJson('{"lines": [')).toThrow(/invalid JSON/);
    expect(() => parseAndValidateIntakeJson("{}")).toThrow();
  });

  it("rejects unknown model IDs outside the verified catalog", () => {
    const payload = makeValidPayload({
      modelId: { value: "gpt-99-unknown", confidence: "stated" },
    });
    expect(() => parseAndValidateIntakeJson(JSON.stringify(payload))).toThrow(/Unknown modelId/);
  });

  it("rejects out-of-range token counts and shares", () => {
    const negativeInput = makeValidPayload({
      avgInputTokens: { value: -10, confidence: "stated" },
    });
    expect(() => parseAndValidateIntakeJson(JSON.stringify(negativeInput))).toThrow();

    const hugeOutput = makeValidPayload({
      avgOutputTokens: { value: 2_000_000, confidence: "inferred" },
    });
    expect(() => parseAndValidateIntakeJson(JSON.stringify(hugeOutput))).toThrow();

    const invalidShare = makeValidPayload({
      cacheablePrefixShare: { value: 1.5, confidence: "inferred" },
    });
    expect(() => parseAndValidateIntakeJson(JSON.stringify(invalidShare))).toThrow();
  });

  it("accepts valid fenced JSON and preserves stated vs inferred provenance", () => {
    const fenced = "```json\n" + JSON.stringify(makeValidPayload()) + "\n```";
    const parsed = parseAndValidateIntakeJson(fenced);

    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0]?.modelId).toBe("gpt-6.3-astra");
    expect(parsed.provenanceByLineId["intake-line-1"]?.modelId).toBe("stated");
    expect(parsed.provenanceByLineId["intake-line-1"]?.avgInputTokens).toBe("inferred");
  });

  it("enforces the 1,500 character limit on intake requests", () => {
    const tooLong = "a".repeat(MAX_INTAKE_CHARS + 1);
    expect(IntakeRequestSchema.safeParse({ text: tooLong }).success).toBe(false);
    expect(IntakeRequestSchema.safeParse({ text: "   " }).success).toBe(false);
    expect(
      IntakeRequestSchema.safeParse({ text: "100k support chats on gpt-6.3-astra" }).success,
    ).toBe(true);
  });
});
