#!/usr/bin/env node
/**
 * scripts/sync-manifest.mjs
 * Scans src/ and writes src/manifest.json listing all currently existing .js modules.
 * Used by src/core/plugin-loader.js so dynamic import() NEVER triggers 404s for WIP files.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'src');
const OUT_FILE = path.join(SRC_DIR, 'manifest.json');

function walk(dir, base = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...walk(full, rel));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      out.push(rel);
    }
  }
  return out.sort();
}

const files = walk(SRC_DIR);
const payload = {
  generatedAt: new Date().toISOString(),
  count: files.length,
  files,
};

fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(`[sync-manifest] Wrote ${files.length} modules to src/manifest.json`);
