import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { optimizeMultiLine, optimizeWorkload } from "../src/engine";
import { MAX_REQUESTS_PER_MONTH, MAX_TOKENS_PER_REQUEST } from "../src/engine/types";

describe("Phase 4b edge cases", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.AI_ENABLED;
    delete process.env.GEMINI_API_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.RESEND_API_KEY;
    delete process.env.RESEND_FROM_EMAIL;
  });

  it("handles empty workload list cleanly without throwing", () => {
    const report = optimizeMultiLine([]);
    expect(report.lines).toEqual([]);
    expect(report.baselineMonthlyUsd).toBe(0);
    expect(report.finalMonthlyUsd).toBe(0);
    expect(report.totalSavingsMonthlyUsd).toBe(0);
    expect(report.status).toBe("efficient");
    expect(report.efficiencyReason).toBe("zero_traffic");
  });

  it("handles maximum allowed huge values safely and rejects overflow beyond bounds", () => {
    const maxResult = optimizeWorkload({
      modelId: "gpt-6.3-astra",
      taskType: "complex_reasoning",
      requestsPerMonth: MAX_REQUESTS_PER_MONTH,
      avgInputTokens: MAX_TOKENS_PER_REQUEST,
      avgOutputTokens: MAX_TOKENS_PER_REQUEST,
      mustStayFrontier: true,
    });

    expect(Number.isFinite(maxResult.baselineMonthlyUsd)).toBe(true);
    expect(Number.isSafeInteger(maxResult.baselineCents)).toBe(true);
    expect(maxResult.finalCents).toBe(maxResult.baselineCents - maxResult.totalSavingsCents);

    expect(() =>
      optimizeWorkload({
        modelId: "gpt-6.3-astra",
        taskType: "complex_reasoning",
        requestsPerMonth: MAX_REQUESTS_PER_MONTH * 10,
        avgInputTokens: 1000,
        avgOutputTokens: 200,
      }),
    ).toThrow();
  });

  it("throws an explicit error when a model is removed from the price table", () => {
    expect(() =>
      optimizeMultiLine([
        {
          id: "retired-1",
          name: "Legacy Job",
          modelId: "gpt-4-legacy-removed",
          taskType: "support_chat",
          requestsPerMonth: 50_000,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
        },
      ]),
    ).toThrow(/Unknown model_id/);
  });

  it("handles failed Resend email send while still saving report snapshot and returning warning", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test";
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.RESEND_FROM_EMAIL = "reports@tokendiet.dev";

    vi.doMock("../src/lib/supabase", () => ({
      getSupabaseAdmin: () => ({
        from: (table: string) => ({
          insert: () =>
            table === "reports"
              ? {
                  select: () => ({
                    single: async () => ({
                      data: { id: "11111111-1111-4111-8111-111111111111" },
                      error: null,
                    }),
                  }),
                }
              : Promise.resolve({ error: null }),
        }),
      }),
    }));

    vi.doMock("resend", () => ({
      Resend: class MockResend {
        emails = {
          send: async () => ({
            data: null,
            error: { message: "Resend 503 failure" },
          }),
        };
      },
    }));

    const { POST } = await import("../src/app/api/leads/route");
    const req = new NextRequest("http://localhost:3000/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "ops@acme.com",
        intent: "report_link",
        lines: [
          {
            id: "l1",
            name: "Chat",
            modelId: "gpt-6.3-astra",
            taskType: "support_chat",
            requestsPerMonth: 100_000,
            avgInputTokens: 1000,
            avgOutputTokens: 200,
          },
        ],
      }),
    });

    const res = await POST(req);
    const json = (await res.json()) as {
      ok: boolean;
      emailSent: boolean;
      reportUrl: string | null;
      warning?: string;
    };

    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.emailSent).toBe(false);
    expect(json.reportUrl).toBe("/r/11111111-1111-4111-8111-111111111111");
    expect(json.warning).toMatch(/email delivery failed/i);
  });

  it("switches /api/intake to manual fallback with preserved text when $2 daily cap is reached", async () => {
    process.env.AI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "test-gemini-key";

    vi.doMock("../src/lib/abuse", async () => {
      const actual = await vi.importActual<typeof import("../src/lib/abuse")>("../src/lib/abuse");
      return {
        ...actual,
        checkIntakeRateLimit: async () => ({ allowed: true, remaining: 9 }),
        getDailyIntakeSpendMicros: async () => actual.DAILY_SPEND_CAP_MICROS,
      };
    });

    const { POST } = await import("../src/app/api/intake/route");
    const description = "We run 200k support chats per month on GPT-6.3 Astra.";
    const req = new NextRequest("http://localhost:3000/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: description }),
    });

    const res = await POST(req);
    const json = (await res.json()) as {
      ok: boolean;
      fallbackToManual: boolean;
      reason: string;
      preservedText: string;
    };

    expect(res.status).toBe(200);
    expect(json.ok).toBe(false);
    expect(json.fallbackToManual).toBe(true);
    expect(json.reason).toBe("daily_cap_reached");
    expect(json.preservedText).toBe(description);
  });
});
