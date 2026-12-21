import { z } from "zod";
import { WorkloadLineInputSchema } from "@/engine/types";
import {
  STORAGE_KEY,
  createDefaultLine,
  createDefaultWorkspace,
  type FieldConfidence,
  type LineProvenance,
  type StoredWorkspace,
  type WorkspaceMode,
} from "@/lib/workspace-defaults";

export { STORAGE_KEY, createDefaultLine, createDefaultWorkspace };
export type { FieldConfidence, LineProvenance, StoredWorkspace, WorkspaceMode };

export const FieldConfidenceSchema = z.enum(["stated", "inferred"]);

export const LineProvenanceSchema = z.record(z.string(), FieldConfidenceSchema);

export const WorkspaceModeSchema = z.enum(["intake", "review", "manual", "report"]);

export const StoredWorkspaceSchema = z.object({
  version: z.literal(1),
  mode: WorkspaceModeSchema,
  intakeText: z.string().max(5000),
  lines: z.array(WorkloadLineInputSchema).min(1),
  provenanceByLineId: z.record(z.string(), LineProvenanceSchema).default({}),
  updatedAt: z.string(),
});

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
