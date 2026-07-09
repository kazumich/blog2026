# blog2026 テーマ（フロントエンドビルド）

Tailwind CSS v4 + Alpine.js を Vite でビルドする。htmx・jQuery は
a-blog cms コア（`acms.js` / `js/dest/index.js`）から供給されるため、
このビルドには含めない。

## セットアップ

```bash
cd web/themes/blog2026   # 実体は git/themes/blog2026（web からは相対シンボリックリンク）
pnpm install
```

## 開発（HMR）

```bash
pnpm dev        # http://localhost:5173 で dev サーバ起動
```

- `.env` の `VITE_ENVIRONMENT=development` のとき、テンプレートの
  `@vite('src/js/main.js')` が dev サーバ（localhost:5173）を参照する。
- ブラウザは `blog2026.ddev.site` を表示しつつ、CSS/JS は localhost:5173
  から読み込む（`vite.config.js` の `server.cors: true` で許可）。
- dev サーバを起動していないと、開発モードでは CSS/JS が読み込まれない。

## 本番／単体表示（ビルド済み dist を使用）

```bash
pnpm build      # dist/ に manifest 付きで出力
```

- `.env` の `VITE_ENVIRONMENT=production` のとき、`@vite` は
  `dist/.vite/manifest.json` を読み、ハッシュ付きアセットを出力する。
- dev サーバ不要。デプロイ時は本番側で `pnpm build` を実行する。
- `dist/` と `node_modules/` は git 管理外（`.gitignore`）。

## 構成

- `src/style/main.css` … Tailwind 本体 + typography + カスタム
  （旧 base.css / custom.css / no-newline / View Transition 定義を統合）。
  クラス抽出対象は `@source` で親・子テーマの `*.html` を指定。
- `src/js/main.js` … Alpine(+focus) と フロント用モジュールを集約。
- `src/js/modules/` … `vt-visibility.js`（カルーセルのはみ出し対策）、
  `entry-swipe-nav.js`（記事の前後スワイプ遷移）。

## 注意

- 管理画面用 JS（`js/tag-select.js` / `js/no-newline.js` /
  `js/main-img-change.js`）と `css/no-newline.css` はこのビルドに含めず、
  管理テンプレートから直接読み込んでいる（従来どおり）。
- テンプレート変更が反映されないときは、テンプレートキャッシュ
  （`web/cache/template-*`）と DB のページキャッシュ（`acms_cache_*`）を
  クリアする。
