export { listCategories, categories as Catalog } from "./data/index.js";
export type { Category, PkgInfo } from "./types.js";
export { mergeFromCategories } from "./tools/merge.js";
export type { Plan } from "./tools/merge.js";
export { buildCategorySelectionPrompt } from "./tools/prompt.js";
export { buildConventionSelectionPrompt } from "./tools/conventionSelectionPrompt.js";
export { buildConventionsPrompt } from "./tools/conventionsPrompt.js";
export { readCurrentDependencies, readPackageJson, applyPlanToPackageJson } from "./tools/packageJson.js";
export {
  listConventionSets,
  conventionSets as ConventionCatalog,
  getConventionSet,
  resolveConventionKeys,
} from "./conventions/index.js";
export type { ConventionSet, ConventionGuideline, ConventionLevel } from "./types.js";

import { categories as CATALOG } from "./data/index.js";
import { mergeFromCategories, type Plan } from "./tools/merge.js";
import { applyPlanToPackageJson } from "./tools/packageJson.js";

export function resolveDependenciesForCategoryKeys(keys: string[]) {
  const chosen = keys.map(k => CATALOG[k]).filter(Boolean);
  return mergeFromCategories(chosen as any);
}

export async function resolveAndApply(options: {
  categories?: string[];
  plan?: Plan;
  projectPath?: string;
  createIfMissing?: boolean;
}) {
  let plan = options.plan;
  if (!plan && options.categories?.length) {
    plan = resolveDependenciesForCategoryKeys(options.categories);
  }
  if (!plan) throw new Error("Provide either categories or plan");
  const outcome = await applyPlanToPackageJson(plan, options.projectPath ?? ".", options.createIfMissing ?? true);
  return { plan, outcome };
}
