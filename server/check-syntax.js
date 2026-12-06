// Build check for the server: verifies every JavaScript file parses.
// The server has no compilation step; `npm run build` runs this syntax check.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const IGNORE = new Set(['node_modules', '.git', 'dist', 'build', 'uploads']);

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.name.endsWith('.js')) files.push(full);
  }
  return files;
}

const sources = walk(ROOT);
for (const file of sources) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

console.log(`Syntax check passed for ${sources.length} file(s)`);
