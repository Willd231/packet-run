import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {writeManifest} from './scripts/manifest.mjs';

// Rebuild public/questions-manifest.json whenever the dev server starts or a build runs, so library
// cards always show current question counts and each bank URL carries a fresh content hash.
const questionManifest = () => ({
  name: 'question-manifest',
  buildStart() { writeManifest(); }
});

// `vite preview` serves the production build with the same security headers Vercel sends, read
// straight from vercel.json, so a CSP mistake shows up locally before it ships.
const vercelHeaders = Object.fromEntries(
  JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
    .headers.find(h => h.source === '/(.*)').headers.map(h => [h.key, h.value])
);

export default defineConfig({
  plugins: [react(), questionManifest()],
  server: {port: 5173},
  preview: {port: 4173, headers: vercelHeaders}
});
