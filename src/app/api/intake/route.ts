import { NextRequest, NextResponse } from "next/server";
import {
  checkIntakeRateLimit,
  computeIntakeSpendMicros,
  extractClientIp,
  getDailyIntakeSpendMicros,
  isDailyCapReached,
  recordDailyIntakeSpendMicros,
} from "@/lib/abuse";
import { buildIntakeUserPrompt, INTAKE_SYSTEM_PROMPT } from "@/lib/intake-prompt";
import { IntakeRequestSchema, parseAndValidateIntakeJson } from "@/lib/intake-schema";

const INTAKE_MODEL = "gemini-3.5-flash-lite";
const INTAKE_TIMEOUT_MS = 8_000;
const INTAKE_MAX_OUTPUT_TOKENS = 1024;
const MAX_ATTEMPTS = 2; // initial attempt + 1 retry

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
}

async function callGeminiIntakeOnce(
  apiKey: string,
  userText: string,
): Promise<{ rawText: string; promptTokens: number; outputTokens: number }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_MODEL}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: INTAKE_SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: buildIntakeUserPrompt(userText) }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const data = (await response.json()) as GeminiGenerateContentResponse;
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Empty response from Gemini intake model.");
  }

  return {
    rawText,
    promptTokens: data.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsedReq = IntakeRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      { error: parsedReq.error.issues[0]?.message ?? "Invalid intake request." },
      { status: 400 },
    );
  }

  const userText = parsedReq.data.text;
  const clientIp = extractClientIp(req.headers);

  const rateLimit = await checkIntakeRateLimit(clientIp);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        reason: "rate_limited",
        message:
          "Too many AI extraction requests from this IP. Switched to manual mode with your description preserved.",
        preservedText: userText,
      },
      { status: 429 },
    );
  }

  const aiEnabled = process.env.AI_ENABLED === "true";
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!aiEnabled || !apiKey) {
    return NextResponse.json({
      ok: false,
      fallbackToManual: true,
      reason: "ai_disabled",
      message:
        "AI intake is disabled in this environment. Switched to manual workload entry with your description preserved.",
      preservedText: userText,
    });
  }

  const currentSpendMicros = await getDailyIntakeSpendMicros();
  if (isDailyCapReached(currentSpendMicros)) {
    return NextResponse.json({
      ok: false,
      fallbackToManual: true,
      reason: "daily_cap_reached",
      message:
        "Daily AI intake budget ($2.00) has been reached. Switched to manual mode with your description preserved.",
      preservedText: userText,
    });
  }

  let lastError = "Unknown extraction error";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { rawText, promptTokens, outputTokens } = await callGeminiIntakeOnce(apiKey, userText);
      const spendMicros = computeIntakeSpendMicros(
        promptTokens || Math.ceil(userText.length / 4) + 450,
        outputTokens || 250,
      );
      await recordDailyIntakeSpendMicros(spendMicros);

      const extracted = parseAndValidateIntakeJson(rawText);
      return NextResponse.json({
        ok: true,
        model: INTAKE_MODEL,
        lines: extracted.lines,
        provenanceByLineId: extracted.provenanceByLineId,
        preservedText: userText,
      });
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Failed to parse intake";
    }
  }

  return NextResponse.json({
    ok: false,
    fallbackToManual: true,
    reason: "extraction_failed",
    message: `Could not extract structured workloads automatically (${lastError}). Switched to manual mode with your description preserved.`,
    preservedText: userText,
  });
}
