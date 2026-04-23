import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirectories = new Set([".git", "dist", "node_modules"]);
const lintedExtensions = new Set([".js", ".mjs"]);
const blockedBreakpointStatement = new RegExp("\\b" + "debug" + "ger" + "\\b");
const failures = [];

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        files.push(...(await collectFiles(fullPath)));
      }
      continue;
    }

    if (entry.isFile() && lintedExtensions.has(extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

for (const file of await collectFiles(rootDir)) {
  const content = await readFile(file, "utf8");
  const relativePath = relative(rootDir, file);

  if (blockedBreakpointStatement.test(content)) {
    failures.push(`${relativePath}: remove breakpoint statements`);
  }

  if (/\beval\s*\(/.test(content)) {
    failures.push(`${relativePath}: avoid eval`);
  }

  if (/\bvar\s+/.test(content)) {
    failures.push(`${relativePath}: use let or const instead of var`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Lint check passed");
