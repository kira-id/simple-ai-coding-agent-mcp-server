import { listCategories } from "../data/index.js";

export function buildCategorySelectionPrompt(workflowGuidance?: string): string {
  const cats = listCategories();
  const catLines = cats.map(c => {
    const deps = Object.keys(c.dependencies ?? {}).length;
    const dev = Object.keys(c.devDependencies ?? {}).length;
    return `- ${c.key}: ${c.description} (deps: ${deps}, devDeps: ${dev})`;
  }).join("\n");

  return `You are an expert library selector.
Given a user's task, pick **one or more** relevant categories from the catalog below.
Return a compact JSON with { "categories": string[] } listing the best category keys in priority order.
If it is a web game, include three-d-graphics and/or two-d-graphics as applicable, plus game-physics-* and pathfinding-ai as needed.

Catalog:
${catLines}

${workflowGuidance ?? ""}

Rules:
- Only use category keys that appear in the catalog.
- Prefer minimal sets that cover the task (no bloat).
- If you are unsure, include "core-web-framework" and "ui-styling-components" as a baseline for web apps.
- Do not invent new categories.
`;
}
