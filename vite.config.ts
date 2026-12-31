import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained index.html, which is what gets published.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
