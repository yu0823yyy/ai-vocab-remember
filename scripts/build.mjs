import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const isWatch = process.argv.includes('--watch');

async function runBuild() {
  // 1. Build Popup (React + Tailwind) and copy public/ (manifest.json, icons)
  await build({
    root: rootDir,
    configFile: false,
    base: './',
    plugins: [react(), tailwindcss()],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      watch: isWatch ? {} : null,
      rollupOptions: {
        input: {
          popup: resolve(rootDir, 'popup.html'),
        },
      },
    },
  });

  // 2. Build Background Service Worker as a single self-contained script
  await build({
    root: rootDir,
    configFile: false,
    publicDir: false,
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      watch: isWatch ? {} : null,
      lib: {
        entry: resolve(rootDir, 'src/background/index.ts'),
        name: 'AiVocabRememberBackground',
        formats: ['iife'],
        fileName: () => 'background.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  // 3. Build Content Script as a single self-contained IIFE script (no ESM import errors in MV3)
  await build({
    root: rootDir,
    configFile: false,
    publicDir: false,
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      watch: isWatch ? {} : null,
      lib: {
        entry: resolve(rootDir, 'src/content/index.ts'),
        name: 'AiVocabRememberContent',
        formats: ['iife'],
        fileName: () => 'content.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  console.log('\n[ai-vocab-remember] Build completed successfully -> dist/');
}

runBuild().catch((err) => {
  console.error('[ai-vocab-remember] Build failed:', err);
  process.exit(1);
});
