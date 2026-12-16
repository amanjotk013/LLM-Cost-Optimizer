import { describe, expect, it } from "vitest";
import modelsData from "../data/models.json";
import pricingData from "../data/pricing.json";
import { ModelsFileSchema, PricingFileSchema } from "../src/data/schemas";

describe("models and pricing data files", () => {
  it("validates models.json and pricing.json against Zod schemas", () => {
    const models = ModelsFileSchema.parse(modelsData);
    const pricing = PricingFileSchema.parse(pricingData);

    const providerIds = new Set(models.providers.map((p) => p.id));
    expect(providerIds).toEqual(
      new Set(["openai", "anthropic", "google", "mistral", "deepseek", "together"]),
    );

    const priceIds = new Set(pricing.prices.map((p) => p.model_id));
    for (const model of models.models) {
      expect(priceIds.has(model.id)).toBe(true);
    }
  });
});
