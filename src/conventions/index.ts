import { loadAllConventions } from "./loader.js";
import type { ConventionSet } from "../types.js";

export const conventionSets: Record<string, ConventionSet> = loadAllConventions();

export function listConventionSets(): ConventionSet[] {
  return Object.values(conventionSets);
}

export function getConventionSet(key: string): ConventionSet | undefined {
  return conventionSets[key];
}

export function resolveConventionKeys(keys: string[]): { sets: ConventionSet[]; missing: string[] } {
  const sets: ConventionSet[] = [];
  const missing: string[] = [];

  for (const key of keys) {
    const set = conventionSets[key];
    if (!set) {
      missing.push(key);
      continue;
    }
    sets.push(set);
  }

  return { sets, missing };
}
