import { defineConfig } from 'vite';
export default defineConfig({ build: { target: 'es2022', rollupOptions: { input: { ru: 'index.html', en: 'en/index.html' } } }, server: { port: 5186, strictPort: true }, preview: { port: 5186, strictPort: true } });
