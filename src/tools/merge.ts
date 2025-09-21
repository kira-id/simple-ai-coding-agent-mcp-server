import semver from "semver";
import type { Category, PkgInfo } from "../types.js";

export type Plan = {
  dependencies: Record<string, PkgInfo>;
  devDependencies: Record<string, PkgInfo>;
};

export function mergeFromCategories(cats: Category[]): Plan {
  const depMap = new Map<string, PkgInfo>();
  const devMap = new Map<string, PkgInfo>();

  const take = (map: Map<string, PkgInfo>, name: string, pkg: PkgInfo) => {
    const existing = map.get(name);
    if (!existing) {
      map.set(name, pkg);
    } else {
      // prefer highest semver if both look like semver ranges
      const a = semver.coerce(existing.version || "");
      const b = semver.coerce(pkg.version || "");
      if (a && b) {
        const cmp = semver.compare(a, b);
        if (cmp < 0) map.set(name, pkg);
      } else {
        // fallback: keep existing
      }
    }
  };

  for (const c of cats) {
    if (c.dependencies) {
      for (const [name, meta] of Object.entries(c.dependencies)) {
        take(depMap, name, meta);
      }
    }
    if (c.devDependencies) {
      for (const [name, meta] of Object.entries(c.devDependencies)) {
        take(devMap, name, meta);
      }
    }
  }

  return {
    dependencies: Object.fromEntries(depMap),
    devDependencies: Object.fromEntries(devMap),
  };
}
