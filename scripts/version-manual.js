#!/usr/bin/env node

import { execSync } from 'child_process';

// Check if there are staged changes
try {
  execSync('git diff --cached --quiet', { stdio: 'pipe' });
} catch (error) {
  // If git diff --cached --quiet exits with non-zero, there are staged changes
  console.error('❌ Error: Staged changes detected. Please commit or stash them before running manual versioning to prevent ref lock issues.');
  console.error('💡 You can run: git commit -m "chore: commit staged changes" or git stash');
  process.exit(1);
}

// No staged changes, proceed with versioning
console.log('✅ No staged changes detected, proceeding with versioning...');

try {
  execSync('npx standard-version --skip-commit', { stdio: 'inherit' });
  execSync('node scripts/sync-version.js', { stdio: 'inherit' });
  execSync('git add package.json CHANGELOG.md mcp.json', { stdio: 'inherit' });
  execSync('git commit -m "chore: release $(node -p "require(\'./package.json\').version")"', { stdio: 'inherit' });
  console.log('✅ Manual versioning completed successfully');
} catch (error) {
  console.error('❌ Versioning failed:', error.message);
  process.exit(1);
}