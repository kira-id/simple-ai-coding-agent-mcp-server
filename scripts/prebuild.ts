import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import * as yaml from "js-yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const DIST_DATA_DIR = path.join(ROOT_DIR, "dist", "data");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function convertYamlToJson(inputDir: string, outputDir: string) {
  ensureDir(outputDir);

  if (!fs.existsSync(inputDir)) {
    console.log(`Directory ${inputDir} does not exist, skipping.`);
    return;
  }

  const files = fs.readdirSync(inputDir);

  for (const file of files) {
    if (file.endsWith(".yaml") || file.endsWith(".yml")) {
      const inputPath = path.join(inputDir, file);
      const outputPath = path.join(outputDir, file.replace(/\.ya?ml$/, ".json"));

      try {
        const content = fs.readFileSync(inputPath, "utf8");
        const data = yaml.load(content);
        const jsonContent = JSON.stringify(data, null, 2);
        fs.writeFileSync(outputPath, jsonContent, "utf8");
        console.log(`Converted ${inputPath} -> ${outputPath}`);
      } catch (error) {
        console.error(`Error converting ${inputPath}:`, error);
        process.exit(1);
      }
    }
  }
}

console.log("Prebuilding data files...");

convertYamlToJson(path.join(DATA_DIR, "categories"), path.join(DIST_DATA_DIR, "categories"));
convertYamlToJson(path.join(DATA_DIR, "conventions"), path.join(DIST_DATA_DIR, "conventions"));

console.log("Prebuild complete.");