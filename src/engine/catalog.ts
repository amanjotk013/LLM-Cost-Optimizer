import modelsRaw from "../../data/models.json";
import pricingRaw from "../../data/pricing.json";
import tiersRaw from "../../data/tiers.json";
import {
  CapabilityTier,
  ModelEntry,
  ModelsFileSchema,
  PriceEntry,
  PricingFileSchema,
  TaskTypeConfig,
  TaskTypeId,
  TierPlacement,
  TiersFileSchema,
} from "@/data/schemas";

const modelsFile = ModelsFileSchema.parse(modelsRaw);
const pricingFile = PricingFileSchema.parse(pricingRaw);
const tiersFile = TiersFileSchema.parse(tiersRaw);

const modelsById = new Map<string, ModelEntry>(modelsFile.models.map((m) => [m.id, m]));
const pricesByModelId = new Map<string, PriceEntry>(pricingFile.prices.map((p) => [p.model_id, p]));
const taskConfigsById = new Map<TaskTypeId, TaskTypeConfig>(
  tiersFile.task_types.map((t) => [t.id, t]),
);
const placementsByKey = new Map<string, TierPlacement>(
  tiersFile.placements.map((p) => [`${p.task_type}::${p.tier}`, p]),
);

export function getModelById(modelId: string): ModelEntry {
  const model = modelsById.get(modelId);
  if (!model) {
    throw new Error(`Unknown model_id: "${modelId}"`);
  }
  return model;
}

export function getPriceByModelId(modelId: string): PriceEntry {
  const price = pricesByModelId.get(modelId);
  if (!price) {
    throw new Error(`Missing pricing entry for model_id: "${modelId}"`);
  }
  return price;
}

export function getTaskConfig(taskType: TaskTypeId): TaskTypeConfig {
  const config = taskConfigsById.get(taskType);
  if (!config) {
    throw new Error(`Unknown task_type: "${taskType}"`);
  }
  return config;
}

export function getPlacement(taskType: TaskTypeId, tier: CapabilityTier): TierPlacement {
  const placement = placementsByKey.get(`${taskType}::${tier}`);
  if (!placement) {
    throw new Error(`Missing tier placement for ${taskType}::${tier}`);
  }
  return placement;
}

export function getAllModels(): ModelEntry[] {
  return modelsFile.models;
}
