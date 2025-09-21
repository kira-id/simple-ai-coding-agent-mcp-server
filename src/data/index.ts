import { loadAllCategories } from "./loader.js";
import type { Category } from "../types.js";

export const categories: Record<string, Category> = loadAllCategories();

export function listCategories(): Category[] {
  return Object.values(categories);
}
