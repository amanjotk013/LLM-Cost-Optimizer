import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { optimizeMultiLine, WorkloadLineInputSchema } from "@/engine";
import { getSupabaseAdmin } from "@/lib/supabase";

const CreateReportSchema = z.object({
  lines: z.array(WorkloadLineInputSchema).min(1).max(20),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid workload lines." },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured on this server." },
      { status: 503 },
    );
  }

  const report = optimizeMultiLine(parsed.data.lines);
  const normalizedLines = report.lines.map((l) => l.result.input);

  const { data, error } = await supabase
    .from("reports")
    .insert({
      lines: normalizedLines,
      result: report,
      price_version: report.priceVersion,
    })
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Failed to save report snapshot." }, { status: 500 });
  }

  return NextResponse.json({
    id: data.id,
    url: `/r/${data.id}`,
  });
}
