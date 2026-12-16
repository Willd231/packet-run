import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {writeManifest} from './scripts/manifest.mjs';

// Rebuild public/questions-manifest.json whenever the dev server starts or a build runs, so library
// cards always show current question counts and each bank URL carries a fresh content hash.
const questionManifest = () => ({
  name: 'question-manifest',
  buildStart() { writeManifest(); }
});

export default defineConfig({
  plugins: [react(), questionManifest()],
  server: {port: 5173}
});
