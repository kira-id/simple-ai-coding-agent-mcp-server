import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import { z } from "zod";
import type { Category } from "../types.js";

const DATA_DIR = path.join(process.cwd(), "data", "categories");

// Zod schema for validating category data
const PackageInfoSchema = z.object({
  version: z.string(),
  mainUse: z.string(),
  docs: z.string()
});

const CategorySchema = z.object({
  key: z.string(),
  description: z.string(),
  dependencies: z.record(PackageInfoSchema).optional(),
  devDependencies: z.record(PackageInfoSchema).optional()
});

/**
 * Validate a single category YAML file
 */
export function validateCategory(filePath: string): { valid: boolean; errors: string[] } {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    const data = yaml.load(content);

    const result = CategorySchema.safeParse(data);
    if (!result.success) {
      return {
        valid: false,
        errors: result.error.errors.map(err => `${err.path.join('.')}: ${err.message}`)
      };
    }

    return { valid: true, errors: [] };
  } catch (error) {
    return {
      valid: false,
      errors: [`Failed to parse YAML: ${error instanceof Error ? error.message : String(error)}`]
    };
  }
}

/**
 * Validate all category files
 */
export function validateAllCategories(): { valid: boolean; errors: Array<{ file: string; errors: string[] }> } {
  const allErrors: Array<{ file: string; errors: string[] }> = [];

  if (!fs.existsSync(DATA_DIR)) {
    return { valid: false, errors: [{ file: DATA_DIR, errors: ["Data directory not found"] }] };
  }

  const files = fs.readdirSync(DATA_DIR);

  for (const file of files) {
    if (file.endsWith(".yaml") || file.endsWith(".yml")) {
      const filePath = path.join(DATA_DIR, file);
      const result = validateCategory(filePath);

      if (!result.valid) {
        allErrors.push({ file, errors: result.errors });
      }
    }
  }

  return { valid: allErrors.length === 0, errors: allErrors };
}

/**
 * Get validation summary
 */
export function getValidationSummary(): { total: number; valid: number; invalid: number; errors: string[] } {
  const result = validateAllCategories();
  const total = result.errors.length;
  const valid = total - result.errors.reduce((sum, err) => sum + err.errors.length, 0);
  const invalid = result.errors.reduce((sum, err) => sum + err.errors.length, 0);

  return {
    total,
    valid,
    invalid,
    errors: result.errors.flatMap(err => err.errors.map(error => `${err.file}: ${error}`))
  };
}