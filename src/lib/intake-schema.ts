import { z } from "zod";
import { TaskTypeIdSchema } from "@/data/schemas";
import type { NormalizedWorkloadLineInput } from "@/engine/types";
import { MODELS } from "./catalog-client";
import type { LineProvenance } from "./storage";

export const MAX_INTAKE_CHARS = 1500;

const VALID_MODEL_IDS = new Set(MODELS.map((m) => m.id));

export const IntakeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Please describe your LLM workload first.")
    .max(MAX_INTAKE_CHARS, `Description must be ${MAX_INTAKE_CHARS} characters or fewer.`),
});

export const ProvenanceSchema = z.enum(["stated", "inferred"]);

function taggedField<T extends z.ZodTypeAny>(schema: T) {
  return z.object({
    value: schema,
    confidence: ProvenanceSchema,
  });
}

export const ExtractedModelIdSchema = z
  .string()
  .min(1)
  .refine((id) => VALID_MODEL_IDS.has(id), {
    message: "Unknown modelId not found in verified TokenDiet catalog.",
  });

export const ExtractedWorkloadLineSchema = z.object({
  name: taggedField(z.string().trim().min(1).max(80)),
  modelId: taggedField(ExtractedModelIdSchema),
  taskType: taggedField(TaskTypeIdSchema),
  requestsPerMonth: taggedField(z.number().finite().min(0).max(1_000_000_000)),
  avgInputTokens: taggedField(z.number().finite().min(0).max(1_000_000)),
  avgOutputTokens: taggedField(z.number().finite().min(0).max(1_000_000)),
  cacheablePrefixShare: taggedField(z.number().finite().min(0).max(1)),
  mustStayFrontier: taggedField(z.boolean()),
  sameProviderOnly: taggedField(z.boolean()),
  batchableShare: taggedField(z.number().finite().min(0).max(1)),
  committedEligible: taggedField(z.boolean()),
});

export const IntakeExtractionOutputSchema = z.object({
  lines: z.array(ExtractedWorkloadLineSchema).min(1).max(10),
});

export type ExtractedWorkloadLine = z.infer<typeof ExtractedWorkloadLineSchema>;
export type IntakeExtractionOutput = z.infer<typeof IntakeExtractionOutputSchema>;

export interface ConvertedIntakeResult {
  lines: NormalizedWorkloadLineInput[];
  provenanceByLineId: Record<string, LineProvenance>;
}

export function parseAndValidateIntakeJson(rawText: string): ConvertedIntakeResult {
  const trimmed = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(trimmed);
  } catch {
    throw new Error("Intake model returned invalid JSON.");
  }

  const validated = IntakeExtractionOutputSchema.parse(parsedJson);
  const provenanceByLineId: Record<string, LineProvenance> = {};

  const lines: NormalizedWorkloadLineInput[] = validated.lines.map((item, idx) => {
    const id = `intake-line-${idx + 1}`;
    const batchShare = item.batchableShare.value;

    provenanceByLineId[id] = {
      name: item.name.confidence,
      modelId: item.modelId.confidence,
      taskType: item.taskType.confidence,
      requestsPerMonth: item.requestsPerMonth.confidence,
      avgInputTokens: item.avgInputTokens.confidence,
      avgOutputTokens: item.avgOutputTokens.confidence,
      cacheablePrefixShare: item.cacheablePrefixShare.confidence,
      mustStayFrontier: item.mustStayFrontier.confidence,
      sameProviderOnly: item.sameProviderOnly.confidence,
      batchableShare: item.batchableShare.confidence,
      committedEligible: item.committedEligible.confidence,
    };

    return {
      id,
      name: item.name.value,
      modelId: item.modelId.value,
      taskType: item.taskType.value,
      requestsPerMonth: Math.round(item.requestsPerMonth.value),
      avgInputTokens: Math.round(item.avgInputTokens.value),
      avgOutputTokens: Math.round(item.avgOutputTokens.value),
      cacheablePrefixShare: Number(item.cacheablePrefixShare.value.toFixed(2)),
      mustStayFrontier: item.mustStayFrontier.value,
      sameProviderOnly: item.sameProviderOnly.value,
      batchEligible: batchShare > 0,
      batchableShare: Number(batchShare.toFixed(2)),
      committedEligible: item.committedEligible.value,
    };
  });

  return { lines, provenanceByLineId };
}
