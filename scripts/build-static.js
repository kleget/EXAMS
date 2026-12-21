"use strict";

/**
 * Скрипт сборки статики для продакшен-деплоя (npm run build):
 * 1. Очищает и формирует папку dist/public (фронтенд с cache-busting хешами ассетов).
 * 2. Копирует в dist/база_знаний только учебные материалы (без ведомостей с ФИО, .DS_Store и сырого экспорта ТГ).
 */

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.resolve(__dirname, "..");
const SRC_SITE = path.join(ROOT, "site");
const SRC_KB = path.join(ROOT, "база_знаний");
const DIST = path.join(ROOT, "dist");
const DIST_PUBLIC = path.join(DIST, "public");
const DIST_KB = path.join(DIST, "база_знаний");

const EXCLUDED_BASENAMES = new Set([
  ".DS_Store",
  "Thumbs.db",
  "Ведомость_посещаемости_и_баллов_Скляренко.pdf"
]);

function shortHashFile(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 10);
}

function copyDirFiltered(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || EXCLUDED_BASENAMES.has(entry.name)) continue;
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirFiltered(srcPath, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
      count += 1;
    }
  }
  return count;
}

if (fs.existsSync(DIST)) {
  fs.rmSync(DIST, { recursive: true, force: true });
}

const publicFiles = copyDirFiltered(SRC_SITE, DIST_PUBLIC);
const kbFiles = copyDirFiltered(SRC_KB, DIST_KB);

// Add cache-busting hashes to static bundle references in dist/public
const cssHash = shortHashFile(path.join(DIST_PUBLIC, "styles.css"));
const appHash = shortHashFile(path.join(DIST_PUBLIC, "app.js"));
const kbHash = shortHashFile(path.join(DIST_PUBLIC, "data", "kb_data.js"));
const vizHash = shortHashFile(path.join(DIST_PUBLIC, "visualizations.js"));

const indexPath = path.join(DIST_PUBLIC, "index.html");
let indexHtml = fs.readFileSync(indexPath, "utf8");
indexHtml = indexHtml
  .replace('href="styles.css"', `href="styles.css?v=${cssHash}"`)
  .replace('src="app.js"', `src="app.js?v=${appHash}"`);
fs.writeFileSync(indexPath, indexHtml, "utf8");

const appPath = path.join(DIST_PUBLIC, "app.js");
let appJs = fs.readFileSync(appPath, "utf8");
appJs = appJs
  .replace('"data/kb_data.js"', `"data/kb_data.js?v=${kbHash}"`)
  .replace('"visualizations.js"', `"visualizations.js?v=${vizHash}"`);
fs.writeFileSync(appPath, appJs, "utf8");

console.log(`[build] Сборка успешно завершена -> ${DIST}`);
console.log(`[build] Файлов фронтенда: ${publicFiles} | Файлов базы знаний: ${kbFiles}`);
console.log(`[build] Хеши ассетов: css=${cssHash}, app=${appHash}, kb=${kbHash}, viz=${vizHash}`);
