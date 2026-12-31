import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The claude.ai page is one self-contained index.html. The website (--mode web) is a normal
// build with relative paths, because GitHub Pages serves it from a subfolder.
export default defineConfig(({ mode }) =>
  mode === 'web' ? { base: './', build: { outDir: 'dist-web' }, plugins: [react()] } : { plugins: [react(), viteSingleFile()] },
);
