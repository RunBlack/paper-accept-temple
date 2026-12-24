import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || '0.0.0.0',
    hmr: host
      ? {
          protocol: 'ws',
          host,
          port: 1421,
        }
      : undefined,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
    watch: {
      ignored: [
        '**/temple-state.json',
        '**/*.sqlite*',
        '**/data/**',
        '**/server/**',
        '**/workers-api/**',
        '**/src-tauri/**',
        '**/*.tsbuildinfo',
      ],
    },
  },
  build: {
    modulePreload: {
      // Prevent Vite from injecting `<link rel="modulepreload">` for lazy Three.js chunks into index.html!
      resolveDependencies: (_filename, deps) => deps.filter((dep) => !dep.includes('three')),
    },
  },
});
