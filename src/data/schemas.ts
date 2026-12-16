import { z } from "zod";

export const ProviderTierSchema = z.enum(["flagship", "mid", "smallest"]);
export const CapabilityTierSchema = z.enum(["frontier", "strong", "cheap"]);

export const ProviderSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(["proprietary", "hosted_open_weight"]),
  pricing_url: z.string().url(),
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const ModelEntrySchema = z.object({
  id: z.string().min(1),
  provider: z.string().min(1),
  display_name: z.string().min(1),
  provider_tier: ProviderTierSchema,
  capability_tier: CapabilityTierSchema,
  context_window: z.number().int().positive().nullable(),
  supports_caching: z.boolean(),
  supports_batch: z.boolean(),
  source_url: z.string().url(),
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().optional(),
});

export const ModelsFileSchema = z.object({
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  providers: z.array(ProviderSchema).min(6),
  models: z.array(ModelEntrySchema).min(1),
  unverified: z.array(
    z.object({
      provider: z.string(),
      item: z.string(),
      reason: z.string(),
    }),
  ),
});

export const PriceEntrySchema = z.object({
  model_id: z.string().min(1),
  provider: z.string().min(1),
  input_per_1m: z.number().nonnegative(),
  output_per_1m: z.number().nonnegative(),
  cache_write_per_1m: z.number().nonnegative().nullable(),
  cache_read_per_1m: z.number().nonnegative().nullable(),
  cache_ttl_minutes: z.number().positive().nullable(),
  batch_discount: z.number().min(0).max(1).nullable(),
  source_url: z.string().url(),
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().optional(),
});

export const PricingFileSchema = z.object({
  currency: z.literal("USD"),
  unit: z.literal("per_1m_tokens"),
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  prices: z.array(PriceEntrySchema).min(1),
  unverified: z.array(
    z.object({
      provider: z.string(),
      field: z.string(),
      reason: z.string(),
    }),
  ),
});

export const TaskTypeIdSchema = z.enum([
  "classification_extraction",
  "summarization_rag",
  "support_chat",
  "coding_debugging",
  "complex_reasoning",
  "agentic_tool_use",
]);

export const TaskTypeSchema = z.object({
  id: TaskTypeIdSchema,
  label: z.string().min(1),
  description: z.string().min(1),
  min_full_downgrade_tier: CapabilityTierSchema,
  routing_fast_tier: CapabilityTierSchema,
  routing_fast_share: z.number().min(0).max(1),
});

export const TierPlacementSchema = z.object({
  task_type: TaskTypeIdSchema,
  tier: CapabilityTierSchema,
  primary_model_id: z.string().min(1),
  candidate_model_ids: z.array(z.string().min(1)).min(1),
  source_url: z.string().url(),
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  judgment: z.string().min(1),
});

export const TiersFileSchema = z.object({
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  task_types: z.array(TaskTypeSchema).length(6),
  placements: z.array(TierPlacementSchema).length(18),
});

export type Provider = z.infer<typeof ProviderSchema>;
export type ModelEntry = z.infer<typeof ModelEntrySchema>;
export type PriceEntry = z.infer<typeof PriceEntrySchema>;
export type CapabilityTier = z.infer<typeof CapabilityTierSchema>;
export type TaskTypeId = z.infer<typeof TaskTypeIdSchema>;
export type TaskTypeConfig = z.infer<typeof TaskTypeSchema>;
export type TierPlacement = z.infer<typeof TierPlacementSchema>;
