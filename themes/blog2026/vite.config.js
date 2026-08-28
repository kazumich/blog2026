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
    // ポートを固定する。
    // 既定では埋まっている番号を避けて 5174, 5175... と繰り上がるため、
    // 他プロジェクトの dev サーバーの起動順で番号が変わり、
    // .env の VITE_DEV_SERVER_URL とズレて CSS/JS が読み込めなくなる。
    // strictPort を付けると、埋まっているときに黙って別ポートへ移らず
    // エラーで止まるので、ズレたまま気づかない状態を防げる。
    port: 5175,
    strictPort: true,
  },
});
