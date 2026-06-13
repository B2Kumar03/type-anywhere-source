import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { resolve } from 'path';

// Two separate builds:
// 1. Content script — single IIFE, fully self-contained (no dynamic imports)
// 2. Everything else — normal ESM multi-entry build

const isContentBuild = process.env.BUILD_TARGET === 'content';

export default defineConfig(isContentBuild ? {
  // ── Content script build ──────────────────────────────────────────────
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: {
      input: { content: resolve(__dirname, 'src/content/content.tsx') },
      output: {
        entryFileNames: 'content/content.js',
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
} : {
  // ── Main build (popup, options, background) ───────────────────────────
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        { src: 'public/manifest.json', dest: '.' },
        { src: 'public/icons/*', dest: 'icons' },
      ],
    }),
  ],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'src/background/background.ts'),
        popup: resolve(__dirname, 'popup.html'),
        options: resolve(__dirname, 'options.html'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'background') return 'background/background.js';
          return '[name]/[name].js';
        },
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
});
