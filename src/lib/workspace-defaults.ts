import type { NormalizedWorkloadLineInput } from "@/engine/types";

export const STORAGE_KEY = "tokendiet:workspace:v1";

export type FieldConfidence = "stated" | "inferred";
export type LineProvenance = Record<string, FieldConfidence>;
export type WorkspaceMode = "intake" | "review" | "manual" | "report";

export interface StoredWorkspace {
  version: 1;
  mode: WorkspaceMode;
  intakeText: string;
  lines: NormalizedWorkloadLineInput[];
  provenanceByLineId: Record<string, LineProvenance>;
  updatedAt: string;
}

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
