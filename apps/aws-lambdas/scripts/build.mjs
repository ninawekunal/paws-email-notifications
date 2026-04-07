import { build } from "esbuild";
import { mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const dist = resolve(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const entryPoints = {
  scrapePawsCats: resolve(root, "src/scrapePawsCats.handler.ts"),
  sendNotifications: resolve(root, "src/sendNotifications.handler.ts"),
};

await build({
  entryPoints,
  outdir: dist,
  // Lambda's Node runtime loads handlers as CommonJS by default unless you ship
  // a package.json with `"type":"module"` or use .mjs. Bundle as CJS to avoid:
  // "Cannot use import statement outside a module".
  format: "cjs",
  platform: "node",
  target: "node20",
  bundle: true,
  sourcemap: true,
  sourcesContent: false,
  logLevel: "info",
  // Keep these as runtime deps if you decide to provide them via a Lambda Layer later.
  // For now, bundling them is fine; leaving this list empty is intentional.
  external: [],
  define: {
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "production"),
  },
});
