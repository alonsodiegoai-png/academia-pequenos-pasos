/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Incrusta el JS, el CSS y las fuentes en index.html. Así la web funciona en un iframe con
 * sandbox="allow-scripts" (origen opaco), donde el navegador bloquea por CORS los archivos aparte.
 */
function unSoloArchivo(): Plugin {
  return {
    name: 'un-solo-archivo',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opciones, bundle) {
      const html = Object.values(bundle).find((a) => a.fileName === 'index.html');
      if (!html || html.type !== 'asset') return;
      let texto = String(html.source);
      for (const [nombre, salida] of Object.entries(bundle)) {
        if (salida.type === 'chunk' && salida.isEntry) {
          const codigo = salida.code.replace(/<\/script/gi, '<\\/script');
          texto = texto.replace(new RegExp(`<script[^>]*src="[^"]*${salida.fileName}"[^>]*></script>`), () => `<script type="module">${codigo}</script>`);
          delete bundle[nombre];
        } else if (salida.type === 'asset' && salida.fileName.endsWith('.css')) {
          texto = texto.replace(new RegExp(`<link[^>]*href="[^"]*${salida.fileName}"[^>]*>`), () => `<style>${String(salida.source)}</style>`);
          delete bundle[nombre];
        }
      }
      html.source = texto;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), unSoloArchivo()],
  // Las fuentes van en base64 dentro del CSS: ninguna petición aparte.
  build: { assetsInlineLimit: 1_000_000, cssCodeSplit: false },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
