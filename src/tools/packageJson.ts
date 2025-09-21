import { promises as fs } from "node:fs";
import path from "node:path";
import stripJsonComments from "strip-json-comments";
import type { Plan } from "./merge.js";
import type { PkgInfo } from "../types.js";

export type Pkg = {
  name?: string;
  version?: string;
  private?: boolean;
  type?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [k: string]: unknown;
};

async function readJsonMaybe(file: string): Promise<any | null> {
  try {
    const raw = await fs.readFile(file, "utf-8");
    return JSON.parse(stripJsonComments(raw));
  } catch (e: any) {
    if (e && e.code === "ENOENT") return null;
    throw e;
  }
}

async function writeJson(file: string, obj: any) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(obj, null, 2) + "\n", "utf-8");
}

export async function readPackageJson(projectPath = "."): Promise<Pkg | null> {
  const file = path.resolve(projectPath, "package.json");
  return await readJsonMaybe(file);
}

export async function readCurrentDependencies(projectPath = ".") {
  const pkg = await readPackageJson(projectPath);
  const deps = pkg?.dependencies ?? {};
  const devDeps = pkg?.devDependencies ?? {};
  return { dependencies: deps, devDependencies: devDeps };
}

export async function applyPlanToPackageJson(plan: Plan, projectPath = ".", createIfMissing = true) {
  const file = path.resolve(projectPath, "package.json");
  const before = (await readJsonMaybe(file)) as Pkg | null;

  let pkg: Pkg;
  let created = false;
  if (!before) {
    if (!createIfMissing) {
      throw new Error("package.json not found and createIfMissing=false");
    }
    created = true;
    pkg = {
      name: "my-app",
      version: "0.1.0",
      private: true,
      type: "module",
      dependencies: {},
      devDependencies: {},
    };
  } else {
    pkg = structuredClone(before);
    pkg.dependencies = pkg.dependencies ?? {};
    pkg.devDependencies = pkg.devDependencies ?? {};
  }

  const added: { dependencies: Record<string, string>; devDependencies: Record<string, string> } = {
    dependencies: {},
    devDependencies: {},
  };
  const changed: { dependencies: Record<string, { from: string; to: string }>; devDependencies: Record<string, { from: string; to: string }> } = {
    dependencies: {},
    devDependencies: {},
  };

  const merge = (target: Record<string, string>, source: Record<string, PkgInfo>, addedTarget: Record<string, string>, changedTarget: Record<string, { from: string; to: string }>) => {
    for (const [name, meta] of Object.entries(source)) {
      const existing = target[name];
      if (!existing) {
        target[name] = meta.version;
        addedTarget[name] = meta.version;
      } else if (existing !== meta.version) {
        changedTarget[name] = { from: existing, to: meta.version };
        target[name] = meta.version;
      }
    }
  };

  merge(pkg.dependencies!, plan.dependencies, added.dependencies, changed.dependencies);
  merge(pkg.devDependencies!, plan.devDependencies, added.devDependencies, changed.devDependencies);

  await writeJson(file, pkg);

  const after = pkg;

  return { created, updated: !created, before, after, added, changed, file };
}
