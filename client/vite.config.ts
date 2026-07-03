import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  envDir: resolve(currentDir, '..'),
  envPrefix: ['VITE_', 'SUPABASE_', 'APP_BASE_URL', 'GOOGLE_CLIENT_ID'],
  resolve: {
    alias: {
      '@shared': resolve(currentDir, '../shared/types'),
    },
  },
  server: {
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:3000',
      changeOrigin: true,
    },
    '/ws': {
      target: 'http://127.0.0.1:3000',
      ws: true,
    },
  },
}
});