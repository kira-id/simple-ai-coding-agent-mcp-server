//!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { promisify } from "node:util";
import { exec as _exec } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve, isAbsolute } from "node:path";

const exec = promisify(_exec);

// Minimal structured logging to stderr only
type Level = "info" | "warning" | "error" | "debug";
const log = (level: Level, message: string): void => {
  process.stderr.write(`[${new Date().toISOString()}] [${level.toUpperCase()}] ${message}\n`);
};

// Resolve and chdir into project root from env
function resolveProjectRoot(): string {
  const envRoot = process.env.PROJECT_ROOT || process.env.CODEX_WORKSPACE || process.env.WORKSPACE_ROOT;
  if (!envRoot) {
    log("warning", "PROJECT_ROOT not set; using current working directory");
    return process.cwd();
  }
  const abs = isAbsolute(envRoot) ? envRoot : resolve(process.cwd(), envRoot);
  if (!existsSync(abs)) {
    log("error", `PROJECT_ROOT does not exist: ${abs}. Falling back to cwd.`);
    return process.cwd();
  }
  return abs;
}

const projectRoot = resolveProjectRoot();
try {
  process.chdir(projectRoot);
  log("info", `Changed cwd to PROJECT_ROOT: ${process.cwd()}`);
} catch (e: any) {
  log("error", `Failed to chdir to PROJECT_ROOT: ${e?.message ?? String(e)}`);
}

// Create MCP server
const server = new McpServer({
  name: "static-analysis-server",
  version: "1.0.0",
});

// Register tool
server.registerTool(
  "run_static_analysis",
  {
    title: "Static Code Analysis",
    description:
      "Runs 'pnpm exec lint-staged --diff HEAD --no-hide-partially-staged' in PROJECT_ROOT. No parameters.",
    inputSchema: z.object({}).strict(),
    annotations: {
      safety: "May modify files if fixers are applied. Executes within PROJECT_ROOT only.",
    },
  },
  async () => {
    const currentDir = process.cwd();
    const cmd = process.env.LINT_STAGED_CMD || "pnpm exec lint-staged --diff HEAD --no-hide-partially-staged";
    log("info", `Executing command in directory: ${currentDir}`);
    log("info", `Command: ${cmd}`);
    const start = Date.now();
    try {
      const { stdout, stderr } = await exec(cmd, {
        cwd: currentDir,
        timeout: 300_000, // 5 minutes
        maxBuffer: 10 * 1024 * 1024, // 10 MB
        env: process.env,
      });
      const duration = Date.now() - start;
      log("info", `Command completed successfully in ${duration}ms`);
      const payload = JSON.stringify({
        stdout: stdout?.trim() ?? "",
        stderr: stderr?.trim() ?? "",
        exit_code: 0,
      });
      return { content: [{ type: "text", text: payload }] };
    } catch (error: any) {
      const duration = Date.now() - start;
      log("error", `Command failed in ${duration}ms: ${error?.message ?? String(error)}`);
      const payload = JSON.stringify({
        stdout: (error?.stdout ?? "").toString().trim(),
        stderr: (error?.stderr ?? error?.message ?? "").toString().trim(),
        exit_code: typeof error?.code === "number" ? error.code : 1,
      });
      return { content: [{ type: "text", text: payload }] };
    }
  }
);

// Connect over stdio
const transport = new StdioServerTransport();
server.connect(transport).catch((err) => {
  log("error", `Server connection error: ${err?.message ?? String(err)}`);
  process.exit(1);
});

// Graceful shutdown & error hooks
process.on("uncaughtException", (err) => {
  log("error", `Uncaught exception: ${err?.message ?? String(err)}`);
  process.exit(1);
});
process.on("unhandledRejection", (reason) => {
  log("error", `Unhandled rejection: ${String(reason)}`);
});
process.on("SIGINT", () => log("warning", "Received SIGINT"));
process.on("SIGTERM", () => log("warning", "Received SIGTERM"));
