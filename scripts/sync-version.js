#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const packageJsonPath = path.join(__dirname, '..', 'package.json');
const mcpJsonPath = path.join(__dirname, '..', 'mcp.json');

try {
  // Read package.json to get the current version
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const version = packageJson.version;

  if (!version) {
    console.error('No version found in package.json');
    process.exit(1);
  }

  // Read mcp.json
  const mcpJson = JSON.parse(fs.readFileSync(mcpJsonPath, 'utf8'));

  // Update version in mcp.json
  mcpJson.version = version;

  // Write back to mcp.json
  fs.writeFileSync(mcpJsonPath, JSON.stringify(mcpJson, null, 2) + '\n');

  console.log(`✓ Synchronized version to ${version} in mcp.json`);
} catch (error) {
  console.error('Error synchronizing version:', error.message);
  process.exit(1);
}