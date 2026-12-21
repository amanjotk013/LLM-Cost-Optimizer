import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { optimizeMultiLine } from "@/engine";
import { checkLeadRateLimit, extractClientIp } from "@/lib/abuse";
import { isHoneypotTriggered, LeadCaptureRequestSchema } from "@/lib/leads-schema";
import { getSupabaseAdmin } from "@/lib/supabase";

function getSiteOrigin(req: NextRequest): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.RENDER_EXTERNAL_URL?.trim();
  if (configured) {
    return configured.startsWith("http") ? configured.replace(/\/$/, "") : `https://${configured}`;
  }
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return req.nextUrl.origin;
}

export async function POST(req: NextRequest) {
  const clientIp = extractClientIp(req.headers);
  const rateLimit = await checkLeadRateLimit(clientIp);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions from this IP. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = LeadCaptureRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid form submission." },
      { status: 400 },
    );
  }

  const data = parsed.data;

  // Honeypot check: silently accept so automated bots do not retry
  if (isHoneypotTriggered(data.website)) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Lead storage is not configured on this server yet." },
      { status: 503 },
    );
  }

  let reportId = data.reportId ?? null;
  let savingsLabel = "";

  if (!reportId && data.lines && data.lines.length > 0) {
    const computed = optimizeMultiLine(data.lines);
    const normalizedLines = computed.lines.map((l) => l.result.input);
    savingsLabel = `$${computed.totalSavingsMonthlyUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo`;

    const { data: insertedReport, error: reportError } = await supabase
      .from("reports")
      .insert({
        lines: normalizedLines,
        result: computed,
        price_version: computed.priceVersion,
      })
      .select("id")
      .single();

    if (!reportError && insertedReport) {
      reportId = insertedReport.id;
    }
  }

  const { error: leadError } = await supabase.from("leads").insert({
    report_id: reportId,
    email: data.email,
    company: data.company || null,
    role: data.role || null,
    spend_band: data.spendBand ?? null,
    intent: data.intent,
  });

  if (leadError) {
    return NextResponse.json({ error: "Failed to record request." }, { status: 500 });
  }

  const reportPath = reportId ? `/r/${reportId}` : null;
  const origin = getSiteOrigin(req);
  const reportUrl = reportPath ? `${origin}${reportPath}` : origin;

  let emailSent = false;
  let emailWarning: string | null = null;
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();

  if (resendKey && fromEmail) {
    try {
      const resend = new Resend(resendKey);
      const subject =
        data.intent === "price_drop_alert"
          ? "TokenDiet: You're subscribed to model price-drop alerts"
          : `Your TokenDiet LLM Optimization Report${savingsLabel ? ` (${savingsLabel} savings)` : ""}`;

      const html =
        data.intent === "price_drop_alert"
          ? `<p>Thanks for running a TokenDiet audit.</p><p>We'll notify you when verified provider prices drop for your stack.</p>${reportPath ? `<p>View your snapshot anytime: <a href="${reportUrl}">${reportUrl}</a></p>` : ""}`
          : `<p>Your TokenDiet optimization report is ready.</p><p>View and share your public snapshot (no email or company info is shown on the report page):</p><p><a href="${reportUrl}">${reportUrl}</a></p>`;

      const { error: sendError } = await resend.emails.send({
        from: fromEmail,
        to: data.email,
        subject,
        html,
      });

      if (sendError) {
        emailSent = false;
        emailWarning =
          "Your report snapshot was saved, but email delivery failed. Copy your public link below.";
      } else {
        emailSent = true;
      }
    } catch {
      emailSent = false;
      emailWarning =
        "Your report snapshot was saved, but email delivery failed. Copy your public link below.";
    }
  } else {
    emailWarning =
      "Your report snapshot was saved (email delivery is not configured). Copy your public link below.";
  }

  return NextResponse.json({
    ok: true,
    reportId,
    reportUrl: reportPath,
    emailSent,
    warning: emailWarning,
  });
}
