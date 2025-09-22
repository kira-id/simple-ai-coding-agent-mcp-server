import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import * as yaml from "js-yaml";
import type { ConventionSet } from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "..", "data", "conventions");

export function loadConvention(filename: string): ConventionSet {
  const filePath = path.join(DATA_DIR, filename);
  const content = fs.readFileSync(filePath, "utf8");
  const data = yaml.load(content) as ConventionSet;
  return data;
}

export function loadAllConventions(): Record<string, ConventionSet> {
  const conventions: Record<string, ConventionSet> = {};

  if (!fs.existsSync(DATA_DIR)) {
    return conventions;
  }

  const files = fs.readdirSync(DATA_DIR);
  for (const file of files) {
    if (file.endsWith(".yaml") || file.endsWith(".yml")) {
      try {
        const convention = loadConvention(file);
        conventions[convention.key] = convention;
      } catch (error) {
        console.error(`Error loading convention from ${file}:`, error);
      }
    }
  }

  return conventions;
}

export function getConventionFiles(): string[] {
  if (!fs.existsSync(DATA_DIR)) {
    return [];
  }
  return fs.readdirSync(DATA_DIR).filter(f => f.endsWith(".yaml") || f.endsWith(".yml"));
}
