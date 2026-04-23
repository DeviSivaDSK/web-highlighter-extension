import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(rootDir, "dist");

const copyTargets = [
  ["public", "."],
  ["src/background", "background"],
  ["src/content", "content"],
  ["src/popup", "popup"],
  ["src/shared", "shared"],
  ["src/sidebar", "sidebar"]
];

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });

for (const [from, to] of copyTargets) {
  await cp(join(rootDir, from), join(distDir, to), {
    recursive: true,
    force: true
  });
}

console.log(`Built extension into ${distDir}`);
