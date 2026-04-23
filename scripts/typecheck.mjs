import { readFile } from "node:fs/promises";
import { readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { extname, join, relative, resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirectories = new Set([".git", "dist", "node_modules"]);
const failures = [];

async function collectExtensionJavaScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        files.push(...(await collectExtensionJavaScriptFiles(fullPath)));
      }
      continue;
    }

    if (entry.isFile() && extname(entry.name) === ".js") {
      files.push(fullPath);
    }
  }

  return files;
}

async function checkJavaScriptSyntax(file) {
  const result = await new Promise((resolveProcess) => {
    const child = spawn(process.execPath, ["--check", file], {
      cwd: rootDir,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stderr = "";

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => {
      resolveProcess({ code, stderr });
    });
  });

  if (result.code !== 0) {
    failures.push(`${relative(rootDir, file)}: ${result.stderr.trim()}`);
  }
}

function assert(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

const manifestPath = join(rootDir, "public", "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

assert(manifest.manifest_version === 3, "manifest.json: manifest_version must be 3");
assert(Boolean(manifest.action), "manifest.json: action is required");
assert(Boolean(manifest.background?.service_worker), "manifest.json: background.service_worker is required");
assert(Array.isArray(manifest.content_scripts), "manifest.json: content_scripts must be an array");
assert(manifest.content_scripts.length > 0, "manifest.json: at least one content script is required");
assert(Boolean(manifest.side_panel?.default_path), "manifest.json: side_panel.default_path is required");
assert(Array.isArray(manifest.permissions), "manifest.json: permissions must be an array");
assert(Array.isArray(manifest.host_permissions), "manifest.json: host_permissions must be an array");

for (const file of await collectExtensionJavaScriptFiles(join(rootDir, "src"))) {
  await checkJavaScriptSyntax(file);
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Type check passed");
