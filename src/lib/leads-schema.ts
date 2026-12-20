import { z } from "zod";
import { WorkloadLineInputSchema } from "@/engine/types";

export const SpendBandSchema = z.enum(["<$500/mo", "$500-$2k/mo", "$2k-$10k/mo", "$10k+/mo"]);
export type SpendBand = z.infer<typeof SpendBandSchema>;

export const LeadIntentSchema = z.enum(["report_link", "price_drop_alert"]);
export type LeadIntent = z.infer<typeof LeadIntentSchema>;

export const LeadCaptureRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid work email address."),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  spendBand: SpendBandSchema.optional(),
  intent: LeadIntentSchema.default("report_link"),
  reportId: z.string().uuid().optional(),
  lines: z.array(WorkloadLineInputSchema).min(1).max(20).optional(),
  // Honeypot field: real users leave this empty
  website: z.string().optional().default(""),
});

export type LeadCaptureRequest = z.input<typeof LeadCaptureRequestSchema>;

export function isHoneypotTriggered(website: string | undefined): boolean {
  return Boolean(website && website.trim().length > 0);
}

export type CtaTier = "meterline" | "standard" | "efficient";

export function selectCtaTier(totalSavingsMonthlyUsd: number): CtaTier {
  if (totalSavingsMonthlyUsd > 1000) return "meterline";
  if (totalSavingsMonthlyUsd < 50) return "efficient";
  return "standard";
}
