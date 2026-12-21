import modelsRaw from "../../data/models.json";
import pricingRaw from "../../data/pricing.json";
import tiersRaw from "../../data/tiers.json";
import type { ModelEntry, PriceEntry, Provider, TaskTypeConfig } from "@/data/schemas";

const modelsFile = modelsRaw as unknown as {
  providers: Provider[];
  models: ModelEntry[];
};
const pricingFile = pricingRaw as unknown as {
  checked_on: string;
  prices: PriceEntry[];
};
const tiersFile = tiersRaw as unknown as {
  task_types: TaskTypeConfig[];
};

export const PROVIDERS: Provider[] = modelsFile.providers;
export const MODELS: ModelEntry[] = modelsFile.models;
export const PRICES: PriceEntry[] = pricingFile.prices;
export const TASK_TYPES: TaskTypeConfig[] = tiersFile.task_types;
export const PRICE_VERSION: string = pricingFile.checked_on;

const priceByModelMap = new Map<string, PriceEntry>(PRICES.map((p) => [p.model_id, p]));
const providerByIdMap = new Map<string, Provider>(PROVIDERS.map((p) => [p.id, p]));
const modelByIdMap = new Map<string, ModelEntry>(MODELS.map((m) => [m.id, m]));

export function getCatalogPrice(modelId: string): PriceEntry | undefined {
  return priceByModelMap.get(modelId);
}

export function getCatalogProvider(providerId: string): Provider | undefined {
  return providerByIdMap.get(providerId);
}

export function getCatalogModel(modelId: string): ModelEntry | undefined {
  return modelByIdMap.get(modelId);
}

export function getModelsForProvider(providerId: string): ModelEntry[] {
  return MODELS.filter((m) => m.provider === providerId);
}
