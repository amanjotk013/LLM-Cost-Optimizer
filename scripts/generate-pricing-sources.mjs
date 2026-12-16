import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const modelsPath = path.join(rootDir, "data", "models.json");
const pricingPath = path.join(rootDir, "data", "pricing.json");
const outPath = path.join(rootDir, "PRICING_SOURCES.md");

const modelsData = JSON.parse(fs.readFileSync(modelsPath, "utf8"));
const pricingData = JSON.parse(fs.readFileSync(pricingPath, "utf8"));

const priceByModel = new Map(pricingData.prices.map((p) => [p.model_id, p]));
const providerById = new Map(modelsData.providers.map((p) => [p.id, p]));

const fmtUsd = (val) => (val === null || val === undefined ? "—" : `$${val}`);
const fmtPct = (val) => (val === null || val === undefined ? "—" : `${Math.round(val * 100)}%`);
const fmtTtl = (val) => (val === null || val === undefined ? "—" : `${val} min`);

const lines = [
  "# TokenDiet Pricing Sources",
  "",
  `> Auto-generated from \`data/models.json\` and \`data/pricing.json\` via \`scripts/generate-pricing-sources.mjs\`.`,
  `> Last verified on: **${pricingData.checked_on}** | Currency: **${pricingData.currency}** (${pricingData.unit})`,
  "",
  "## Official Provider Pricing Pages",
  "",
  "| Provider | Type | Official Pricing URL | Checked On |",
  "| :--- | :--- | :--- | :--- |",
];

for (const provider of modelsData.providers) {
  lines.push(
    `| ${provider.name} | ${provider.type} | ${provider.pricing_url} | ${provider.checked_on} |`,
  );
}

lines.push(
  "",
  "## Verified Model Pricing (Per 1M Tokens)",
  "",
  "| Provider | Model | Tier | Input | Output | Cache Write | Cache Read | Cache TTL | Batch Discount | Checked On | Source |",
  "| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |",
);

for (const model of modelsData.models) {
  const price = priceByModel.get(model.id);
  const provider = providerById.get(model.provider);
  if (!price) continue;

  lines.push(
    `| ${provider ? provider.name : model.provider} | \`${model.id}\` (${model.display_name}) | ${model.provider_tier} | ${fmtUsd(price.input_per_1m)} | ${fmtUsd(price.output_per_1m)} | ${fmtUsd(price.cache_write_per_1m)} | ${fmtUsd(price.cache_read_per_1m)} | ${fmtTtl(price.cache_ttl_minutes)} | ${fmtPct(price.batch_discount)} | ${price.checked_on} | [link](${price.source_url}) |`,
  );
}

lines.push("", "## Model & Pricing Notes", "");
for (const model of modelsData.models) {
  const price = priceByModel.get(model.id);
  const noteParts = [model.notes, price?.notes].filter(Boolean);
  if (noteParts.length > 0) {
    lines.push(`- **\`${model.id}\`**: ${noteParts.join(" ")}`);
  }
}

lines.push("", "## Unverified Fields & TODOs", "");
for (const item of modelsData.unverified) {
  lines.push(`- **[models / ${item.provider}] \`${item.item}\`**: ${item.reason}`);
}
for (const item of pricingData.unverified) {
  lines.push(`- **[pricing / ${item.provider}] \`${item.field}\`**: ${item.reason}`);
}
lines.push("");

fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log(`Generated ${outPath}`);
