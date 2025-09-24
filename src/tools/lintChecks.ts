import { readFileSync, statSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { spawnSync, execSync } from "child_process";
import micromatch from "micromatch";

const __dirname = dirname(fileURLToPath(import.meta.url));

function commandExists(command: string): boolean {
  try {
    execSync(`${command} --version`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

interface CommandResult {
  command: string;
  status: number | null;
  output: string;
}

interface ErrorSummary {
  command: string;
  errors: Array<{
    file: string | null;
    message: string;
  }>;
}

export async function getLintChecks(projectPath: string = "."): Promise<{ errors: ErrorSummary[] }> {
  // Initialize project root
  let resolvedProjectPath = projectPath;

  if (resolvedProjectPath && !resolvedProjectPath.trim()) {
    throw new Error("Provided project path is empty");
  }

  if (!resolvedProjectPath) {
    resolvedProjectPath = ".";
  }

  resolvedProjectPath = resolve(resolvedProjectPath);

  try {
    const stats = statSync(resolvedProjectPath);
    if (!stats.isDirectory()) {
      throw new Error(`Project path not found or not a directory: ${resolvedProjectPath}`);
    }
  } catch (error) {
    throw new Error(`Project path not found or not a directory: ${resolvedProjectPath}`);
  }

  // Load lint configuration from data file
  const lintConfigPath = resolve(__dirname, "../../data/lint-changed.json");
  const lintConfig = JSON.parse(readFileSync(lintConfigPath, "utf8"));
  const lintStagedConfig = lintConfig["lint-staged"];

  if (!lintStagedConfig) {
    throw new Error('No "lint-staged" configuration found in lint-changed.json.');
  }

  // Get All Changed Files
  let changedFiles: string[];
  try {
    const gitOutput = execSync("git diff --name-only HEAD", { cwd: resolvedProjectPath }).toString().trim();
    changedFiles = gitOutput ? gitOutput.split("\n") : [];

    // Include untracked files
    const untrackedOutput = execSync("git ls-files --others --exclude-standard", { cwd: resolvedProjectPath }).toString().trim();
    const untrackedFiles = untrackedOutput ? untrackedOutput.split("\n") : [];

    // Merge and dedupe
    changedFiles = [...new Set([...changedFiles, ...untrackedFiles].filter(Boolean))];
  } catch (error) {
    // If git commands fail (e.g., git not installed or not a repo), return empty
    changedFiles = [];
  }

  if (changedFiles.length === 0) {
    return { errors: [] };
  }

  // Match Files to Config and Run Commands
  const commandsToRun = new Map<string, { command: string; files: Set<string> }>();

  for (const glob in lintStagedConfig) {
    const commands = lintStagedConfig[glob];
    const matchingFiles = micromatch(changedFiles, [glob]);
    if (matchingFiles.length > 0) {
      const fileList = matchingFiles.join(" ");

      commands.forEach((command: string) => {
        const commandToExecute = `${command} ${fileList}`;
        const existing = commandsToRun.get(commandToExecute);
        if (existing) {
          matchingFiles.forEach((file: string) => existing.files.add(file));
        } else {
          commandsToRun.set(commandToExecute, {
            command: commandToExecute,
            files: new Set(matchingFiles),
          });
        }
      });
    }
  }

  // Execute the collected commands and capture results
  if (commandsToRun.size === 0) {
    return { errors: [] };
  }

  const commandResults: CommandResult[] = [];

  for (const meta of commandsToRun.values()) {
    const { command } = meta;
    const baseCommand = command.split(' ')[0];
    if (!commandExists(baseCommand)) {
      commandResults.push({
        command,
        status: 1,
        output: `Command not found: ${baseCommand}`,
      });
      continue;
    }
    const result = spawnSync(command, {
      shell: true,
      encoding: "utf8",
      cwd: resolvedProjectPath,
    });

    const output = `${result.stdout || ""}${result.stderr || ""}`;
    commandResults.push({
      command,
      status: result.status,
      output,
    });
  }

  const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const extractErrors = (output: string, files: string[]) => {
    const errors: Array<{ file: string | null; message: string }> = [];
    if (!output) {
      return errors;
    }

    const lines = output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const matchers = files.map((file) => ({
      file,
      regex: new RegExp(escapeRegExp(file), "i"),
    }));

    for (const line of lines) {
      for (const { file, regex } of matchers) {
        if (regex.test(line)) {
          errors.push({ file, message: line });
          break;
        }
      }
    }

    if (errors.length === 0 && lines.length > 0) {
      errors.push({ file: null, message: lines.join(" ") });
    }

    return errors;
  };

  const errorSummary: ErrorSummary[] = [];
  for (const meta of commandsToRun.values()) {
    const { command } = meta;
    const result = commandResults.find((item) => item.command === command);
    if (!result) continue;

    if (result.status !== 0) {
      const files = Array.from(meta.files);
      const errors = extractErrors(result.output, files);
      errorSummary.push({
        command,
        errors,
      });
    }
  }

  return { errors: errorSummary };
}