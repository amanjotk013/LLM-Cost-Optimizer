import { z } from "zod";
import { CapabilityTier, TaskTypeIdSchema } from "@/data/schemas";

export const MAX_REQUESTS_PER_MONTH = 1_000_000_000;
export const MAX_TOKENS_PER_REQUEST = 1_000_000;

export const WorkloadInputSchema = z.object({
  modelId: z.string().min(1),
  taskType: TaskTypeIdSchema,
  requestsPerMonth: z.number().finite().nonnegative().max(MAX_REQUESTS_PER_MONTH),
  avgInputTokens: z.number().finite().nonnegative().max(MAX_TOKENS_PER_REQUEST),
  avgOutputTokens: z.number().finite().nonnegative().max(MAX_TOKENS_PER_REQUEST),
  cacheablePrefixShare: z.number().finite().min(0).max(1).default(0.5),
  mustStayFrontier: z.boolean().default(false),
  sameProviderOnly: z.boolean().default(false),
  batchEligible: z.boolean().default(false),
  batchableShare: z.number().min(0).max(1).optional(),
  committedEligible: z.boolean().default(false),
});

export const WorkloadLineInputSchema = WorkloadInputSchema.extend({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
});

export type WorkloadLineInput = z.input<typeof WorkloadLineInputSchema>;
export type NormalizedWorkloadLineInput = z.infer<typeof WorkloadLineInputSchema>;

export type WorkloadInput = z.input<typeof WorkloadInputSchema>;
export type NormalizedWorkloadInput = z.infer<typeof WorkloadInputSchema>;

export interface ModelAllocation {
  modelId: string;
  share: number;
  role: "current" | "downgrade" | "routing_fast" | "routing_heavy";
}

export type LeverKey = "structural" | "caching" | "batch" | "committed";

export type StructuralStrategy = "none" | "downgrade" | "routing" | "blocked_frontier";

export interface WaterfallStep {
  lever: LeverKey;
  label: string;
  applied: boolean;
  beforeMonthlyUsd: number;
  afterMonthlyUsd: number;
  savingsMonthlyUsd: number;
  beforeCents: number;
  afterCents: number;
  savingsCents: number;
  details: string;
}

export interface CachingModelBreakdown {
  modelId: string;
  share: number;
  supportsCaching: boolean;
  ttlMinutes: number | null;
  hitRate: number;
  savingsCents: number;
  savingsMonthlyUsd: number;
}

export type OptimizationStatus = "optimizable" | "efficient";
export type EfficiencyReason =
  "optimizable" | "zero_traffic" | "already_cheapest" | "below_threshold";

export interface OptimizationResult {
  status: OptimizationStatus;
  efficiencyReason: EfficiencyReason;
  input: NormalizedWorkloadInput;
  baselineMonthlyUsd: number;
  finalMonthlyUsd: number;
  totalSavingsMonthlyUsd: number;
  baselineCents: number;
  finalCents: number;
  totalSavingsCents: number;
  savingsPercent: number;
  structuralStrategy: StructuralStrategy;
  activeAllocations: ModelAllocation[];
  isAlreadyCheapest: boolean;
  cachingBreakdown: CachingModelBreakdown[];
  replacedModelCacheSavingsUsd: number;
  waterfall: WaterfallStep[];
  currentTier: CapabilityTier;
}

export interface TopModelComparison {
  modelId: string;
  displayName: string;
  provider: string;
  capabilityTier: CapabilityTier;
  inputPer1m: number;
  outputPer1m: number;
  monthlyUsd: number;
  savingsVsCurrentUsd: number;
  sourceUrl: string;
  isCurrent: boolean;
}

export interface LineReport {
  id: string;
  name: string;
  result: OptimizationResult;
  reason: string;
  top3Models: TopModelComparison[];
}

export interface MultiLineReport {
  priceVersion: string;
  status: OptimizationStatus;
  efficiencyReason: EfficiencyReason;
  baselineMonthlyUsd: number;
  finalMonthlyUsd: number;
  totalSavingsMonthlyUsd: number;
  baselineCents: number;
  finalCents: number;
  totalSavingsCents: number;
  savingsPercent: number;
  waterfall: WaterfallStep[];
  lines: LineReport[];
}
