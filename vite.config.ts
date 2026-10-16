import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build works from any sub-path or static host.
  base: './',
  server: { host: true, port: 5173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
});
