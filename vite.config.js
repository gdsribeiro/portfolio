import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  base: './', // o GitHub Pages serve o site em uma subpasta
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});
