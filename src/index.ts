#!/usr/bin/env node
/**
 * MCP Static Analysis Server for Claude Desktop
 * - Exposes a single tool: run_static_analysis
 * - Executes in PROJECT_ROOT (or CODEX_WORKSPACE/WORKSPACE_ROOT fallback) without changing process CWD
 * - Returns { stdout, stderr, exit_code } as a JSON string in MCP text content
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { promisify } from "node:util";
import { exec as _exec } from "node:child_process";
import {
  existsSync,
  openSync,
  closeSync,
  unlinkSync,
} from "node:fs";
import { resolve, isAbsolute, join } from "node:path";

const exec = promisify(_exec);

// ---------- Logging (stderr only; stdout reserved for MCP JSON-RPC) ----------
type Level = "info" | "warning" | "error" | "debug";
const log = (level: Level, message: string): void => {
  process.stderr.write(
    `[${new Date().toISOString()}] [${level.toUpperCase()}] ${message}\n`
  );
};

// ---------- Startup logging ----------
log("info", "MCP Kira Extension Server starting up...");
log("debug", `Process arguments: ${JSON.stringify(process.argv)}`);
log("debug", `Environment variables: PROJECT_ROOT=${process.env.PROJECT_ROOT}, CODEX_WORKSPACE=${process.env.CODEX_WORKSPACE}, WORKSPACE_ROOT=${process.env.WORKSPACE_ROOT}`);
log("debug", `Current working directory: ${process.cwd()}`);

// ---------- Project root resolution ----------
function resolveProjectRoot(): string {
  log("debug", "Starting PROJECT_ROOT resolution...");

  const envRootRaw =
    process.env.PROJECT_ROOT ||
    process.env.CODEX_WORKSPACE ||
    process.env.WORKSPACE_ROOT;

  const base = process.cwd();
  log("debug", `Base directory (CWD): ${base}`);
  log("debug", `Environment variables: PROJECT_ROOT=${process.env.PROJECT_ROOT}, CODEX_WORKSPACE=${process.env.CODEX_WORKSPACE}, WORKSPACE_ROOT=${process.env.WORKSPACE_ROOT}`);

  // Determine desired root (absolute). Trim to avoid accidental spaces.
  let rootPath = base;
  const envRoot = envRootRaw?.trim();
  if (envRoot) {
    rootPath = isAbsolute(envRoot) ? envRoot : resolve(base, envRoot);
    log("debug", `Resolved rootPath from environment: ${rootPath}`);
  } else {
    log("warning", "No PROJECT_ROOT environment variable set, using CWD as fallback");
  }

  // Normalize the result (removes '.'/'..' segments, keeps symlinks intact).
  const abs = resolve(rootPath);
  log("debug", `Normalized absolute path: ${abs}`);

  if (!existsSync(abs)) {
    log("error", `PROJECT_ROOT path does not exist: ${abs}`);
    throw new Error(
      `PROJECT_ROOT path does not exist: ${abs}. Set PROJECT_ROOT (or CODEX_WORKSPACE/WORKSPACE_ROOT).`
    );
  }

  // Ensure package.json exists in the resolved project root
  const pkgPath = join(abs, "package.json");
  log("debug", `Checking for package.json at: ${pkgPath}`);
  if (!existsSync(pkgPath)) {
    log("error", `PROJECT_ROOT is missing package.json: ${pkgPath}`);
    throw new Error(
      `PROJECT_ROOT is missing package.json: ${pkgPath}. Ensure you set PROJECT_ROOT to the repository root containing package.json.`
    );
  }

  log("info", `PROJECT_ROOT successfully resolved to: ${abs}`);
  return abs;
}

const PROJECT_ROOT = (() => {
  try {
    const p = resolveProjectRoot();
    log("info", `Using PROJECT_ROOT (no chdir): ${p}`);
    return p;
  } catch (e: any) {
    log("error", e?.message ?? String(e));
    // Do NOT fall back to CWD; exit to avoid unsafe operations
    process.stderr.write(`[${new Date().toISOString()}] [ERROR] PROJECT_ROOT is not resolvable. Exiting server.\n`);
    process.exit(1);
  }
})();

// ---------- Optional concurrency guard (cross-process) ----------
async function withRepoLock<T>(repoRoot: string, fn: () => Promise<T>): Promise<T> {
  const lockPath = join(repoRoot, ".mcp-kira.lock");
  let fd: number | null = null;
  try {
    // 'wx' => fail if file exists (exclusive create)
    fd = openSync(lockPath, "wx");
    return await fn();
  } catch (e: any) {
    if (e?.code === "EEXIST") {
      throw new Error(
        "Another static analysis run is already in progress for this repository."
      );
    }
    throw e;
  } finally {
    // Only the owner should clean up the lock
    try {
      if (fd !== null) closeSync(fd);
    } catch {}
    try {
      if (fd !== null) unlinkSync(lockPath);
    } catch {}
  }
}

// ---------- MCP server setup ----------
log("info", "Creating MCP server instance...");
const server = new McpServer({
  name: "kira-extension-server",
  version: "1.0.0",
});
log("info", "MCP server instance created successfully");

// Register tool
log("info", "Registering run_static_analysis tool...");
server.registerTool(
  "run_static_analysis",
  {
    title: "Static Code Analysis",
    description:
      "Runs 'pnpm lint:changed' in PROJECT_ROOT. No parameters.",
    inputSchema: {},
    // Shown in tool metadata for clients that surface it
    annotations: {
      safety:
        "May modify files if fixers apply. Runs only inside PROJECT_ROOT; no chdir.",
    },
  },
  async () => {
    const cmd =
      process.env.LINT_STAGED_CMD ||
      "pnpm lint:changed";

    log("info", `Executing command (cwd=${ PROJECT_ROOT }): ${cmd}`);
    const start = Date.now();

    try {
      const result = await withRepoLock(PROJECT_ROOT, async () => {
        return await exec(cmd, {
          cwd: PROJECT_ROOT,
          timeout: 300_000, // 5 minutes
          maxBuffer: 10 * 1024 * 1024, // 10 MB
          env: process.env,
        });
      });

      const duration = Date.now() - start;
      log("info", `Command completed successfully in ${duration}ms`);

      const payload = JSON.stringify({
        stdout: (result.stdout ?? "").toString().trim(),
        stderr: (result.stderr ?? "").toString().trim(),
        exit_code: 0,
      });

      return { content: [{ type: "text", text: payload }] };
    } catch (error: any) {
      const duration = Date.now() - start;
      log(
        "error",
        `Command failed in ${duration}ms: ${error?.message ?? String(error)}`
      );
      const payload = JSON.stringify({
        stdout: (error?.stdout ?? "").toString().trim(),
        stderr: (error?.stderr ?? error?.message ?? "").toString().trim(),
        exit_code: typeof error?.code === "number" ? error.code : 1,
      });
      return { content: [{ type: "text", text: payload }] };
    }
  }
);
log("info", "Tool registration completed successfully");

// ---------- Transport (stdio) ----------
log("info", "Initializing StdioServerTransport...");
const transport = new StdioServerTransport();

log("info", "Attempting to connect MCP server to transport...");
server.connect(transport).then(() => {
  log("info", "MCP server successfully connected to transport");
}).catch((err) => {
  log("error", `Server connection error: ${err?.message ?? String(err)}`);
  process.exit(1);
});

// ---------- Process hooks ----------
process.on("uncaughtException", (err) => {
  log("error", `Uncaught exception: ${err?.message ?? String(err)}`);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  log("error", `Unhandled rejection: ${String(reason)}`);
});

process.on("SIGINT", () => log("warning", "Received SIGINT"));
process.on("SIGTERM", () => log("warning", "Received SIGTERM"));
