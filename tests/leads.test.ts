import { describe, expect, it } from "vitest";
import {
  isHoneypotTriggered,
  LeadCaptureRequestSchema,
  selectCtaTier,
} from "../src/lib/leads-schema";

describe("lead capture schema, honeypot, and conditional CTA tiers", () => {
  it("detects populated honeypot fields while allowing empty ones", () => {
    expect(isHoneypotTriggered("")).toBe(false);
    expect(isHoneypotTriggered("   ")).toBe(false);
    expect(isHoneypotTriggered(undefined)).toBe(false);
    expect(isHoneypotTriggered("https://spam.example.com")).toBe(true);
  });

  it("validates lead email and spend band fields", () => {
    expect(
      LeadCaptureRequestSchema.safeParse({
        email: "not-an-email",
      }).success,
    ).toBe(false);

    const ok = LeadCaptureRequestSchema.safeParse({
      email: "eng@acme.com",
      company: "Acme",
      role: "CTO",
      spendBand: "$2k-$10k/mo",
      intent: "report_link",
    });
    expect(ok.success).toBe(true);
  });

  it("selects Meterline above $1,000/mo, efficient below $50/mo, and standard in between", () => {
    expect(selectCtaTier(1000.01)).toBe("meterline");
    expect(selectCtaTier(1000)).toBe("standard");
    expect(selectCtaTier(50)).toBe("standard");
    expect(selectCtaTier(49.99)).toBe("efficient");
    expect(selectCtaTier(0)).toBe("efficient");
  });
});
