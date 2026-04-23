import { readdir, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

const rootDir = resolve(".");
const distDir = join(rootDir, "dist");
const requiredDistFiles = [
  "manifest.json",
  "background/service-worker.js",
  "content/content.js",
  "content/content.css",
  "icons/web-highlighter.png",
  "popup/popup.html",
  "sidebar/sidebar.html"
];
const secretPatterns = [
  /AIza[0-9A-Za-z_-]{20,}/u,
  /firebaseConfig\s*=\s*\{[^}]*apiKey/u
];
const failures = [];

for (const relativePath of requiredDistFiles) {
  try {
    await readFile(join(distDir, relativePath), "utf8");
  } catch {
    failures.push(`dist/${relativePath} is missing`);
  }
}

const manifest = JSON.parse(await readFile(join(distDir, "manifest.json"), "utf8"));

if (manifest.manifest_version !== 3) {
  failures.push("dist/manifest.json must use Manifest V3");
}

for (const file of await collectFiles(distDir)) {
  const content = await readFile(file, "utf8");

  for (const pattern of secretPatterns) {
    if (pattern.test(content)) {
      failures.push(`${file}: possible Firebase secret was found`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Release check passed");

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
      continue;
    }

    if (entry.isFile() && [".css", ".html", ".js", ".json"].includes(extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}
