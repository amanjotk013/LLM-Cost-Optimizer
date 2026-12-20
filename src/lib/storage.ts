import { z } from "zod";
import { WorkloadLineInputSchema, type NormalizedWorkloadLineInput } from "@/engine/types";

export const STORAGE_KEY = "tokendiet:workspace:v1";

export const FieldConfidenceSchema = z.enum(["stated", "inferred"]);
export type FieldConfidence = z.infer<typeof FieldConfidenceSchema>;

export const LineProvenanceSchema = z.record(z.string(), FieldConfidenceSchema);
export type LineProvenance = z.infer<typeof LineProvenanceSchema>;

export const WorkspaceModeSchema = z.enum(["intake", "review", "manual", "report"]);
export type WorkspaceMode = z.infer<typeof WorkspaceModeSchema>;

export const StoredWorkspaceSchema = z.object({
  version: z.literal(1),
  mode: WorkspaceModeSchema,
  intakeText: z.string().max(5000),
  lines: z.array(WorkloadLineInputSchema).min(1),
  provenanceByLineId: z.record(z.string(), LineProvenanceSchema).default({}),
  updatedAt: z.string(),
});

export type StoredWorkspace = z.infer<typeof StoredWorkspaceSchema>;

export function createDefaultLine(index = 1): NormalizedWorkloadLineInput {
  return {
    id: `line-${index}`,
    name: index === 1 ? "Customer Support Chat" : `Workload Line ${index}`,
    modelId: "gpt-6.3-astra",
    taskType: "support_chat",
    requestsPerMonth: 150_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 350,
    cacheablePrefixShare: 0.6,
    mustStayFrontier: false,
    sameProviderOnly: false,
    batchEligible: false,
    batchableShare: 0.25,
    committedEligible: false,
  };
}

export function createDefaultWorkspace(): StoredWorkspace {
  return {
    version: 1,
    mode: "intake",
    intakeText: "",
    lines: [createDefaultLine(1)],
    provenanceByLineId: {},
    updatedAt: new Date(0).toISOString(),
  };
}

export function parseStoredWorkspace(raw: string | null): StoredWorkspace | null {
  if (!raw) return null;
  try {
    const parsedJson: unknown = JSON.parse(raw);
    const result = StoredWorkspaceSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function loadWorkspaceFromStorage(): StoredWorkspace {
  if (typeof window === "undefined") {
    return createDefaultWorkspace();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return parseStoredWorkspace(raw) ?? createDefaultWorkspace();
  } catch {
    return createDefaultWorkspace();
  }
}

export function saveWorkspaceToStorage(state: StoredWorkspace): void {
  if (typeof window === "undefined") return;
  try {
    const validated = StoredWorkspaceSchema.safeParse(state);
    if (validated.success) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validated.data));
    }
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}
