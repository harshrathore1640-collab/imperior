import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(rootDir, "dist");
const mediaOutDir = path.join(distDir, "media");

const rawData = fs.readFileSync(path.join(rootDir, "catalog-data.js"), "utf8");
const jsonPrefix = "window.CATALOG_DATA = ";
const idx = rawData.indexOf(jsonPrefix);
if (idx === -1) throw new Error("Could not parse CATALOG_DATA");
const jsonStr = rawData.slice(idx + jsonPrefix.length).trim().replace(/;$/, "");
const data = JSON.parse(jsonStr);

const sourceAssetsRoot = path.resolve(rootDir, data.basePath);
if (!fs.existsSync(sourceAssetsRoot)) {
  throw new Error(`Source assets directory not found: ${sourceAssetsRoot}`);
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(mediaOutDir, { recursive: true });

for (const file of ["index.html", "styles.css", "script.js"]) {
  fs.copyFileSync(path.join(rootDir, file), path.join(distDir, file));
}

const allEntries = [...data.items, ...data.films];
let copied = 0;
let totalBytes = 0;

for (const entry of allEntries) {
  const srcPath = path.join(sourceAssetsRoot, entry.relPath);
  const destPath = path.join(mediaOutDir, entry.relPath);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(srcPath, destPath);
  totalBytes += fs.statSync(destPath).size;
  copied++;
}

const distData = { ...data, basePath: "./media/" };
fs.writeFileSync(
  path.join(distDir, "catalog-data.js"),
  `// Production Cloudflare bundle catalog data\nwindow.CATALOG_DATA = ${JSON.stringify(distData, null, 2)};\n`,
  "utf8"
);

fs.writeFileSync(
  path.join(distDir, "_headers"),
  `/media/*\n  Cache-Control: public, max-age=604800\n  X-Content-Type-Options: nosniff\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`,
  "utf8"
);

console.log(`Built ${distDir} with ${copied} media assets (${(totalBytes / (1024 * 1024)).toFixed(2)} MB).`);
