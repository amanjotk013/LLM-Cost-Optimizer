import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const tiersPath = path.join(rootDir, "data", "tiers.json");
const modelsPath = path.join(rootDir, "data", "models.json");
const outPath = path.join(rootDir, "MODEL_TIERS.md");

const tiersData = JSON.parse(fs.readFileSync(tiersPath, "utf8"));
const modelsData = JSON.parse(fs.readFileSync(modelsPath, "utf8"));

const modelById = new Map(modelsData.models.map((m) => [m.id, m]));
const placementByKey = new Map(tiersData.placements.map((p) => [`${p.task_type}::${p.tier}`, p]));

const lines = [
  "# TokenDiet Model Tiers",
  "",
  `> Auto-generated from \`data/tiers.json\` and \`data/models.json\` via \`scripts/generate-model-tiers.mjs\`.`,
  `> Last verified on: **${tiersData.checked_on}**`,
  "",
  "## Task Types & Structural Optimization Policy",
  "",
  "| Task Type | Min Full-Downgrade Tier | Routing Fast Tier | Fast-Path Share | Description |",
  "| :--- | :--- | :--- | ---: | :--- |",
];

for (const task of tiersData.task_types) {
  lines.push(
    `| \`${task.id}\` (${task.label}) | ${task.min_full_downgrade_tier} | ${task.routing_fast_tier} | ${Math.round(task.routing_fast_share * 100)}% | ${task.description} |`,
  );
}

lines.push("", "## Tier Matrix (Frontier / Strong / Cheap x 6 Task Types)", "");

for (const task of tiersData.task_types) {
  lines.push(`### ${task.label} (\`${task.id}\`)`, "");
  lines.push("| Tier | Primary Model | Candidates | Checked On | Source | Judgment |");
  lines.push("| :--- | :--- | :--- | :--- | :--- | :--- |");

  for (const tier of ["frontier", "strong", "cheap"]) {
    const placement = placementByKey.get(`${task.id}::${tier}`);
    if (!placement) continue;
    const primary = modelById.get(placement.primary_model_id);
    const primaryLabel = primary
      ? `\`${primary.id}\` (${primary.display_name})`
      : `\`${placement.primary_model_id}\``;
    const candidates = placement.candidate_model_ids.map((id) => `\`${id}\``).join(", ");

    lines.push(
      `| **${tier}** | ${primaryLabel} | ${candidates} | ${placement.checked_on} | [link](${placement.source_url}) | ${placement.judgment} |`,
    );
  }
  lines.push("");
}

fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log(`Generated ${outPath}`);
