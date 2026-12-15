/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Rutas relativas: funciona igual en GitHub Pages que abierto en un iframe.
  base: './',
  plugins: [react(), tailwindcss()],
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
