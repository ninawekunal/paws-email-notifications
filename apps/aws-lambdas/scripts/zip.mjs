import { execFileSync } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const dist = resolve(root, "dist");
const outDir = resolve(root, "artifacts");

await mkdir(outDir, { recursive: true });

const artifacts = [
  { name: "scrapePawsCats", files: ["scrapePawsCats.js", "scrapePawsCats.js.map"] },
  { name: "sendNotifications", files: ["sendNotifications.js", "sendNotifications.js.map"] },
];

for (const artifact of artifacts) {
  const zipPath = resolve(outDir, `${artifact.name}.zip`);
  await rm(zipPath, { force: true });

  execFileSync(
    "zip",
    ["-j", zipPath, ...artifact.files.map((f) => resolve(dist, f))],
    { stdio: "inherit" },
  );
}

console.log(`Created artifacts in ${outDir}`);

