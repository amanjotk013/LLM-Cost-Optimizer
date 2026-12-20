import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { MultiLineReport, NormalizedWorkloadLineInput } from "@/engine/types";

export interface ReportSnapshotRecord {
  id: string;
  lines: NormalizedWorkloadLineInput[];
  result: MultiLineReport;
  priceVersion: string;
  createdAt: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

export function getSupabasePublic(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const RawReportRowSchema = z.object({
  id: z.string(),
  lines: z.array(z.unknown()),
  result: z.object({
    baselineMonthlyUsd: z.number(),
    finalMonthlyUsd: z.number(),
    totalSavingsMonthlyUsd: z.number(),
    savingsPercent: z.number(),
    status: z.enum(["optimizable", "efficient"]),
    waterfall: z.array(z.unknown()),
    lines: z.array(z.unknown()),
  }),
  price_version: z.string(),
  created_at: z.string(),
});

export async function fetchPublicReportSnapshot(id: string): Promise<ReportSnapshotRecord | null> {
  if (!isValidUuid(id)) return null;
  const supabase = getSupabasePublic() ?? getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("reports")
    .select("id, lines, result, price_version, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  const parsed = RawReportRowSchema.safeParse(data);
  if (!parsed.success) return null;

  return {
    id: parsed.data.id,
    lines: data.lines as NormalizedWorkloadLineInput[],
    result: data.result as MultiLineReport,
    priceVersion: parsed.data.price_version,
    createdAt: parsed.data.created_at,
  };
}
