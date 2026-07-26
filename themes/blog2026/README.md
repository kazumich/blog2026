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

## 本文（ブロックエディター）用CSS

Vite バンドルに含めず、素の CSS として読み込む2ファイル構成。
`.clearHidden` などが `@layer utilities` 内では `hr` に効かないことがあるため、
レイヤー外で確実に優先させる意図。

- `css/entry-style.css` … 閲覧画面用。`include/head/link.html` から読み込み。
  回り込み解除マーカーは非表示、スマホは回り込み解除。
- `css/editor-style.css` … 編集画面（ブロックエディター）用。
  `themes/tiptap@blog2026/admin.html` の `@section("editor-css")` で
  `@parent`（既定の `acms-editor.min.css`）に追記して読み込み。
  `.acms-entry` 配下にネストし、回り込み解除・目次の位置がラベル付きで見える。

回り込みの見え方は揃えるが、編集用ラベルなど一部は意図的に異なる。
片方だけ直すとズレるので、float の幅・余白を変えるときは両方を更新する。

### 編集プレビューに prose を効かせる仕組み

Tiptap カスタムフィールドのプレビューを閲覧画面と揃えるため、
`src/style/editor.css`（preflight 抜きの Tailwind + typography）を
`src/js/admin.js` から import し、`admin.html` で `@vite` している。

ハマりどころが3つあるので変更時は注意する。

1. **preflight は絶対に入れない**。`main.css` 側のバンドルには
   `button,input{font:inherit}` などのリセットが含まれており、
   管理画面に読ませると管理UIが崩れる。
2. **CSS を直接 `@vite` しない**。開発モードでは dev サーバが
   `text/javascript` を返すため `<link rel=stylesheet>` が MIME 拒否される。
   JS から import する現在の形にしておく。
3. **`data-editor-props` の波括弧は `@verbatim` で囲む**
   （`admin/entry/field-tiptap.html`）。囲まないとテンプレートエンジンが
   JSON を変数記法として食べ、`data-editor-props="}"` になる。
   壊れた値は既定の editorProps を上書きするため `acms-entry` が消え、
   画像が実寸表示になる。`{contents}` は展開させたいので外に出す。

prose を当てるのは Tiptap カスタムフィールドのみ。ユニット側の
ブロックエディターは既定（`acms-entry` のみ）で、多少のズレは許容する。
全ブロックエディターに広げたい場合は `admin.html` で
`ACMS.Config.blockEditorConfig.editorProps.editorProps.attributes.class` を
上書きする（`data-editor-props` は不要になる）。

### 余白の出どころ（ズレを調べるとき）

- 本文の段落: `acms-editor.min.css` の
  `.acms-entry p { margin-block: var(--unit-margin-top) ... }`（= 1rem）
- 見出し: 同 `.acms-entry h2 { margin-block: calc(var(--unit-margin-top) + .923em) ... }`
  （22px 見出しで約 36px）。レイヤー外なので prose の `2em` より優先される。
  変更するなら閲覧・編集の両方に効くのでこの1箇所を上書きすればよい。
- 画像: 閲覧側は prose の `img { margin-block: 2em }` が付くため、
  回り込み時は `margin-block: 0` で打ち消している。
- 編集側のみ: float が `.react-renderer`（ProseMirror のノードラッパー）の
  内側に入るため、直後の段落・見出しの上余白を打ち消して天を揃えている。

## 注意

- 管理画面用 JS（`js/tag-select.js` / `js/no-newline.js` /
  `js/main-img-change.js`）と `css/no-newline.css` はこのビルドに含めず、
  管理テンプレートから直接読み込んでいる（従来どおり）。
- テンプレート変更が反映されないときは、テンプレートキャッシュ
  （`web/cache/template-*`）と DB のページキャッシュ（`acms_cache_*`）を
  クリアする。
