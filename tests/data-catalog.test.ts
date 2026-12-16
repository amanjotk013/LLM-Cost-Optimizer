import { describe, expect, it } from "vitest";
import modelsData from "../data/models.json";
import pricingData from "../data/pricing.json";
import tiersData from "../data/tiers.json";
import { ModelsFileSchema, PricingFileSchema, TiersFileSchema } from "../src/data/schemas";

describe("models, pricing, and tiers data files", () => {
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

  it("validates tiers.json covering 3 tiers x 6 task types with valid model references", () => {
    const models = ModelsFileSchema.parse(modelsData);
    const tiers = TiersFileSchema.parse(tiersData);
    const validModelIds = new Set(models.models.map((m) => m.id));

    const seenPairs = new Set<string>();
    for (const placement of tiers.placements) {
      const key = `${placement.task_type}::${placement.tier}`;
      expect(seenPairs.has(key)).toBe(false);
      seenPairs.add(key);

      expect(validModelIds.has(placement.primary_model_id)).toBe(true);
      for (const candidate of placement.candidate_model_ids) {
        expect(validModelIds.has(candidate)).toBe(true);
      }
    }
    expect(seenPairs.size).toBe(18);
  });
});
