// Writes public/questions-manifest.json: {topicId: {count, variants, hash}} for every bank in
// public/questions. The app reads this instead of downloading whole banks just to count them, and
// appends ?v=<hash> to bank URLs so the long-lived cache header on /questions/* stays safe.
// Runs automatically from vite.config.mjs; `node scripts/manifest.mjs` runs it by hand.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QDIR = path.join(ROOT, 'public', 'questions');
const OUT = path.join(ROOT, 'public', 'questions-manifest.json');

export function writeManifest() {
  const manifest = {};
  for (const file of fs.readdirSync(QDIR).filter(f => f.endsWith('.json')).sort()) {
    const raw = fs.readFileSync(path.join(QDIR, file), 'utf8');
    const data = JSON.parse(raw); // a broken bank fails the build, same as build.py did
    const qs = Array.isArray(data) ? data : data.questions;
    if (!qs?.length) throw new Error(`public/questions/${file} has no questions`);
    const variants = qs.filter(q => q.variant).length;
    manifest[path.basename(file, '.json')] = {
      count: qs.length - variants,
      variants,
      hash: crypto.createHash('sha1').update(raw).digest('hex').slice(0, 10)
    };
  }
  fs.writeFileSync(OUT, JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const m = writeManifest();
  console.log(`questions-manifest.json: ${Object.keys(m).length} banks`);
}
