import { conventionSets, getConventionSet, listConventionSets } from "../conventions/index.js";
import type { ConventionGuideline, ConventionSet } from "../types.js";

export type ConventionsPromptOptions = {
  includeCatalog?: boolean;
  intro?: string;
  headingLevel?: number;
};

function formatGuideline(guideline: ConventionGuideline): string {
  const label = guideline.level.toUpperCase();
  const details = guideline.details ? ` — ${guideline.details}` : "";
  const refs = guideline.references?.length ? ` (refs: ${guideline.references.join(", ")})` : "";
  return `- **${label} · ${guideline.statement}**${details}${refs}`;
}

function formatConventionSection(set: ConventionSet, headingLevel: number): string {
  const prefix = "#".repeat(Math.max(2, headingLevel));
  const header = `${prefix} ${set.title} (${set.key})`;
  const scope = set.scope.map(item => `- ${item}`).join("\n");
  const guidelines = set.guidelines.map(formatGuideline).join("\n");

  const tags = set.tags?.length ? `\nTags: ${set.tags.join(", ")}` : "";

  return [
    header,
    set.description,
    "Scope:",
    scope,
    "Guidelines:",
    guidelines,
    tags
  ].filter(Boolean).join("\n");
}

export function buildConventionsPrompt(keys?: string[], options: ConventionsPromptOptions = {}): string {
  const headingLevel = options.headingLevel ?? 2;
  const intro = options.intro ?? "Follow these conventions when delivering work:";

  const targetSets: ConventionSet[] = (keys && keys.length > 0)
    ? (() => {
        const missing = keys.filter(key => !conventionSets[key]);
        if (missing.length) {
          throw new Error(`Unknown convention keys: ${missing.join(", ")}`);
        }
        return keys
          .map(key => getConventionSet(key))
          .filter((set): set is ConventionSet => Boolean(set));
      })()
    : listConventionSets();

  if (targetSets.length === 0) {
    const available = Object.keys(conventionSets);
    throw new Error(`No convention sets found. Available keys: ${available.join(", ")}`);
  }

  const sections = targetSets
    .sort((a, b) => a.title.localeCompare(b.title))
    .map(set => formatConventionSection(set, headingLevel));

  const catalog = options.includeCatalog
    ? `\nAvailable convention keys: ${Object.keys(conventionSets).sort().join(", ")}`
    : "";

  return [intro, "", ...sections, catalog].filter(Boolean).join("\n\n");
}
