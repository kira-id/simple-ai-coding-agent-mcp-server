import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import * as yaml from "js-yaml";
import type { Category } from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "..", "data", "categories");

/**
 * Load a single category from YAML file
 */
export function loadCategory(filename: string): Category {
  const filePath = path.join(DATA_DIR, filename);
  const content = fs.readFileSync(filePath, "utf8");
  const data = yaml.load(content) as Category;
  return data;
}

/**
 * Load all categories from YAML files
 */
export function loadAllCategories(): Record<string, Category> {
  const categories: Record<string, Category> = {};

  if (!fs.existsSync(DATA_DIR)) {
    throw new Error(`Data directory not found: ${DATA_DIR}`);
  }

  const files = fs.readdirSync(DATA_DIR);

  for (const file of files) {
    if (file.endsWith(".yaml") || file.endsWith(".yml")) {
      try {
        const category = loadCategory(file);
        categories[category.key] = category;
      } catch (error) {
        console.error(`Error loading category from ${file}:`, error);
      }
    }
  }

  return categories;
}

/**
 * Get list of all category files
 */
export function getCategoryFiles(): string[] {
  if (!fs.existsSync(DATA_DIR)) {
    return [];
  }
  return fs.readdirSync(DATA_DIR).filter(f => f.endsWith(".yaml") || f.endsWith(".yml"));
}