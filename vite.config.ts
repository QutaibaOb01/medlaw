import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "preview" mode builds a single self-contained HTML file (demo data, hash routing)
// that can be opened anywhere without a server — used for design reviews.
// BASE_PATH serves the site from a sub-folder, e.g. "/medlaw/" on GitHub Pages.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'preview' ? [viteSingleFile()] : [])],
  base: process.env.BASE_PATH || (mode === 'preview' ? './' : '/'),
  build: {
    outDir: mode === 'preview' ? 'dist-preview' : 'dist',
    sourcemap: mode !== 'preview',
  },
}));
