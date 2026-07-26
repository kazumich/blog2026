import { resolve } from 'path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  build: {
    manifest: true, // dist/.vite/manifest.json を出力（a-blog cms の @vite が参照）
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/js/main.js'),
        // 編集画面用（preflight 抜きの Tailwind + typography を import）
        admin: resolve(__dirname, 'src/js/admin.js'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('alpinejs') || id.includes('@alpinejs')) {
            return 'alpine';
          }
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },
      },
    },
  },
  server: {
    cors: true,
  },
});
