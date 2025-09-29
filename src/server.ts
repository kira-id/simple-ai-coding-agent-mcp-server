import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { listCategories, categories as CATALOG } from "./data/index.js";
import { listConventionSets, resolveConventionKeys } from "./conventions/index.js";
import { mergeFromCategories } from "./tools/merge.js";
import { buildCategorySelectionPrompt } from "./tools/prompt.js";
import { buildConventionSelectionPrompt } from "./tools/conventionSelectionPrompt.js";
import { buildConventionsPrompt } from "./tools/conventionsPrompt.js";
import { applyPlanToPackageJson, readCurrentDependencies } from "./tools/packageJson.js";
import { getLintChecks } from "./tools/lintChecks.js";
import { spawnSync } from "child_process";

// Parse command line arguments
const args = process.argv.slice(2);
const disableReadDeps = args.includes('--disable-read-deps');
const disableApplyDeps = args.includes('--disable-apply-deps');

const server = new McpServer({
  name: "kira4i-mcp-nextjs",
  version: "0.1.0"
});

// 1) list_categories
server.registerTool(
  "list_categories",
  {
    description: "List all dependency categories for Next.js projects with descriptions and items.",
    inputSchema: {}
  },
  async () => {
    const payload = { categories: listCategories() };
    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
  }
);

// 2) selection_prompt
server.registerTool(
  "selection_prompt",
  {
    description: "Get a ready-to-use prompt for an LLM to choose categories from the catalog.",
    inputSchema: {
      workflowGuidance: z.string().optional()
    }
  },
  async ({ workflowGuidance }: { workflowGuidance?: string }) => {
    const text = buildCategorySelectionPrompt(workflowGuidance);
    return { content: [{ type: "text", text }] };
  }
);

server.registerTool(
  "conventions_selection_prompt",
  {
    description: "Get a ready-to-use prompt for an LLM to choose convention sets from the catalog.",
    inputSchema: {
      workflowGuidance: z.string().optional()
    }
  },
  async ({ workflowGuidance }: { workflowGuidance?: string }) => {
    const text = buildConventionSelectionPrompt(workflowGuidance);
    return { content: [{ type: "text", text }] };
  }
);

server.registerTool(
  "list_conventions",
  {
    description: "List all convention sets that can inform AGENTS.md or workflow prompts.",
    inputSchema: {}
  },
  async () => {
    const payload = { conventions: listConventionSets() };
    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
  }
);

server.registerTool(
  "conventions_prompt",
  {
    description: "Get a formatted conventions prompt. Pass convention keys to scope the output.",
    inputSchema: {
      keys: z.array(z.string()).optional(),
      intro: z.string().optional(),
      includeCatalog: z.boolean().optional(),
      headingLevel: z.number().int().min(1).max(6).optional()
    }
  },
  async ({ keys, intro, includeCatalog, headingLevel }: { keys?: string[]; intro?: string; includeCatalog?: boolean; headingLevel?: number }) => {
    const text = buildConventionsPrompt(keys, { intro, includeCatalog, headingLevel });
    return { content: [{ type: "text", text }] };
  }
);

server.registerTool(
  "resolve_conventions",
  {
    description: "Resolve detailed guideline sets for the provided convention keys.",
    inputSchema: {
      keys: z.array(z.string()).min(1, "Provide at least one convention key.")
    }
  },
  async ({ keys }: { keys: string[] }) => {
    const { sets, missing } = resolveConventionKeys(keys);
    if (missing.length) {
      return {
        content: [{
          type: "text",
          text: `Unknown convention keys: ${missing.join(", ")}`
        }]
      };
    }

    const payload = {
      conventions: sets
    };

    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }]
    };
  }
);

// 3) resolve_dependencies
server.registerTool(
  "resolve_dependencies",
  {
    description: "Given category keys, merge and return a dependency plan. Optionally apply directly to package.json.",
    inputSchema: {
      categories: z.array(z.string()).min(1, "Provide at least one category key."),
      apply: z.boolean().default(false),
      projectPath: z.string().default("."),
      createIfMissing: z.boolean().default(true)
    }
  },
  async ({ categories, apply, projectPath, createIfMissing }: { categories: string[], apply: boolean, projectPath: string, createIfMissing: boolean }) => {
    const missing: string[] = [];
    const chosen = categories.map((k: string) => {
      const c = CATALOG[k];
      if (!c) missing.push(k);
      return c;
    }).filter(Boolean);
    if (missing.length) {
      return {
        content: [{
          type: "text",
          text: `Unknown categories: ${missing.join(", ")}`
        }]
      };
    }
    const plan = mergeFromCategories(chosen as any);
    const notes = {
      selected: categories,
      totalDependencies: Object.keys(plan.dependencies).length,
      totalDevDependencies: Object.keys(plan.devDependencies).length
    };
    if (apply) {
      const outcome = await applyPlanToPackageJson(plan as any, projectPath, createIfMissing);
      return { content: [{ type: "text", text: JSON.stringify({ plan, applied: true, outcome }, null, 2) }] };
    }
    return { content: [{ type: "text", text: JSON.stringify({ plan, notes, applied: false }, null, 2) }] };
  }
);

// 4) read_current_dependencies
if (!disableReadDeps) {
  server.registerTool(
    "read_current_dependencies",
    {
      description: "Read dependencies/devDependencies from package.json if present.",
      inputSchema: {
        projectPath: z.string().default(".")
      }
    },
    async ({ projectPath }: { projectPath: string }) => {
      const result = await readCurrentDependencies(projectPath);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );
}

// 5) apply_dependencies_to_package_json
if (!disableApplyDeps) {
  server.registerTool(
    "apply_dependencies_to_package_json",
    {
      description: "Create or update package.json to include dependencies/devDependencies. Pass either categories or an explicit plan as a JSON string.",
      inputSchema: {
        projectPath: z.string().default("."),
        createIfMissing: z.boolean().default(true),
        categories: z.array(z.string()).optional(),
        plan: z.string().optional()
      }
    },
    async ({ projectPath, createIfMissing, categories, plan }: { projectPath: string, createIfMissing: boolean, categories?: string[], plan?: string }) => {
      let currentPlan: any = null;
      if (plan) {
        try {
          currentPlan = JSON.parse(plan);
        } catch (e) {
          return { content: [{ type: "text", text: "Invalid plan JSON string." }] };
        }
      }
      if (!currentPlan && categories && categories.length) {
        const chosen = categories.map((k: string) => CATALOG[k]).filter(Boolean);
        currentPlan = mergeFromCategories(chosen as any);
      }
      if (currentPlan && typeof Object.values(currentPlan.dependencies || {})[0] === 'string') {
        // Convert simplified plan (version strings) to full Plan (PkgInfo objects)
        currentPlan = {
          dependencies: Object.fromEntries(Object.entries(currentPlan.dependencies).map(([k, v]) => [k, { version: v as string, mainUse: '', docs: '' }])),
          devDependencies: Object.fromEntries(Object.entries(currentPlan.devDependencies || {}).map(([k, v]) => [k, { version: v as string, mainUse: '', docs: '' }]))
        };
      }
      if (!currentPlan) {
        return { content: [{ type: "text", text: "Provide either categories or plan." }] };
      }
      const outcome = await applyPlanToPackageJson(currentPlan as any, projectPath, createIfMissing);
      return { content: [{ type: "text", text: JSON.stringify(outcome, null, 2) }] };
    }
  );
}
server.registerTool(
  "run_lint_checks",
  {
    description: "Run lint-staged commands for static code analysis on changed files and return error summary.",
    inputSchema: {
      projectPath: z.string().default(".")
    }
  },
  async ({ projectPath }: { projectPath: string }) => {
    try {
      const result = await getLintChecks(projectPath);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    } catch (error: any) {
      return { content: [{ type: "text", text: `Error: ${error.message}` }] };
    }
  }
);

server.registerTool(
  "run_build",
  {
    description: "Execute the project build process to compile TypeScript and validate the repository for errors before runtime. Used by coding agents to test for issues.",
    inputSchema: {
      projectPath: z.string().default(".")
    }
  },
  async ({ projectPath }: { projectPath: string }) => {
    try {
      const installResult = spawnSync("pnpm", ["install"], {
        cwd: projectPath,
        encoding: "utf8"
      });
      if (installResult.status !== 0) {
        const installOutput = `${installResult.stdout || ""}${installResult.stderr || ""}`;
        return { content: [{ type: "text", text: `Install failed:\n${installOutput}` }] };
      }

      const result = spawnSync("pnpm", ["run", "build"], {
        cwd: projectPath,
        encoding: "utf8"
      });
      const output = `${result.stdout || ""}${result.stderr || ""}`;
      return { content: [{ type: "text", text: `Build ${result.status === 0 ? "successful" : "failed"}:\n${output}` }] };
    } catch (error: any) {
      return { content: [{ type: "text", text: `Error running build: ${error.message}` }] };
    }
  }
);


async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Kira MCP Server running on stdio');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
