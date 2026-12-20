import { describe, expect, it } from "vitest";
import {
  computeIntakeSpendMicros,
  DAILY_SPEND_CAP_MICROS,
  getDailySpendKey,
  isDailyCapReached,
} from "../src/lib/abuse";

describe("abuse protection and daily spend cap", () => {
  it("computes deterministic microdollar spend from Gemini Flash-Lite token rates", () => {
    // 1000 input ($0.30/1M = 300 micros) + 500 output ($2.50/1M = 1250 micros) = 1550 micros
    expect(computeIntakeSpendMicros(1000, 500)).toBe(1550);
  });

  it("triggers the $2.00 daily cap once accumulated spend reaches 2,000,000 microdollars", () => {
    expect(isDailyCapReached(0)).toBe(false);
    expect(isDailyCapReached(DAILY_SPEND_CAP_MICROS - 1)).toBe(false);
    expect(isDailyCapReached(DAILY_SPEND_CAP_MICROS)).toBe(true);
    expect(isDailyCapReached(DAILY_SPEND_CAP_MICROS + 500)).toBe(true);
  });

  it("formats UTC-day Redis spend keys deterministically", () => {
    const key = getDailySpendKey(new Date("2026-12-20T15:00:00Z"));
    expect(key).toBe("tokendiet:intake:daily_spend_micros:2026-12-20");
  });
});
