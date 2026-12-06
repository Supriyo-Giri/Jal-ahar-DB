import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const PROXY_CONFIG = {
  '/api': {
    target: 'https://jal-ahar-db.onrender.com',
    changeOrigin: true,
  },
  '/health': {
    target: 'https://jal-ahar-db.onrender.com',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: PROXY_CONFIG,
  },
  preview: {
    proxy: PROXY_CONFIG,
  },
});
