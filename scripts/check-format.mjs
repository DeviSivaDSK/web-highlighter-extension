import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const checkedExtensions = new Set([".css", ".html", ".js", ".json", ".md", ".mjs"]);
const ignoredDirectories = new Set([".git", "dist", "node_modules"]);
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

    if (entry.isFile() && checkedExtensions.has(extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

for (const file of await collectFiles(rootDir)) {
  const content = await readFile(file, "utf8");
  const relativePath = relative(rootDir, file);
  const lines = content.split(/\n/);

  if (!content.endsWith("\n")) {
    failures.push(`${relativePath}: missing final newline`);
  }

  lines.forEach((line, index) => {
    if (/[ \t]\r?$/.test(line)) {
      failures.push(`${relativePath}:${index + 1}: trailing whitespace`);
    }
  });
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Format check passed");
