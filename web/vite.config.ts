import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      inplens: resolve(__dirname, '../src/index.ts'),
    },
  },
  server: {
    port: 5180,
    open: false,
  },
});
