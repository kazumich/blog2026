# デプロイ設定（GitHub Actions → XServer）

`main` への push で `themes/` と `extension/` を XServer へ rsync する。
`dist/` は Git 管理外なので、CI が `pnpm build` してから転送する。

## 1. XServer 側の準備

1. **SSH を有効化**
   サーバーパネル →「SSH設定」→ ON。ポートは **10022**。
2. **公開鍵を登録**
   サーバーパネルで鍵を生成するか、手元で作った鍵の公開鍵を登録する。

   ```bash
   ssh-keygen -t ed25519 -C "github-actions-blog2026" -f ~/.ssh/blog2026_deploy
   ```

   `~/.ssh/blog2026_deploy.pub` を XServer に登録し、
   秘密鍵 `~/.ssh/blog2026_deploy` は次の手順で GitHub Secrets に入れる。
3. **接続確認**（手元から）

   ```bash
   ssh -i ~/.ssh/blog2026_deploy -p 10022 サーバーID@svXXXX.xserver.jp
   ```

## 2. GitHub 側の設定

リポジトリの **Settings → Secrets and variables → Actions** で登録する。

### Secrets（値が隠れる）

| 名前 | 内容 |
| --- | --- |
| `SSH_PRIVATE_KEY` | 秘密鍵の**全文**（`-----BEGIN ...` から `-----END ...` まで、末尾の改行も含める） |

### Variables（値が見える。機密ではない）

| 名前 | 例 | 備考 |
| --- | --- | --- |
| `DEPLOY_HOST` | `svXXXX.xserver.jp` | サーバーパネルで確認 |
| `DEPLOY_USER` | `xsxxxxxx` | XServer のサーバーID |
| `DEPLOY_PORT` | `10022` | XServer の SSH ポート |
| `DEPLOY_PATH` | `/home/xsxxxxxx/blog2026.a-blog.jp/public_html` | a-blog cms の設置ディレクトリ |

`DEPLOY_PATH` は **`themes/` や `extension/` が置かれている親ディレクトリ**を指定する。
末尾のスラッシュは不要（ワークフロー側で付与する）。

## 3. サーバー側の一度だけの設定

`.env` を **本番モード**にしておく。開発モードのままだと `@vite` が
`localhost:5173` を参照してしまい、CSS と JS が読み込まれない。

```
VITE_ENVIRONMENT=production
```

## 4. 動作確認

初回は手動実行で試すのが安全。
**Actions → Deploy to XServer → Run workflow**。

ログの `Show planned changes (dry-run)` に転送・削除の予定が出るので、
意図しない削除がないか確認できる。記号の意味は次のとおり。

| 記号 | 意味 |
| --- | --- |
| `<f+++++++++` | 新規ファイルを転送 |
| `<fc.......` | 内容が変わったので転送 |
| `*deleting` | サーバー側から削除 |

## 転送されるもの / されないもの

| | 対象 |
| --- | --- |
| 転送する | `themes/blog2026`、`themes/tiptap@blog2026`、`themes/.htaccess`、`extension/` |
| 転送しない | `themes/system`（コア）、`node_modules`、`src/`（ビルド元）、`.DS_Store` |
| 触らない | `config.server.php`、`.env`、`archives/`、`media/`、`private/` など |

同期は `themes/` と `extension/` に限定してあるので、`--delete` を付けていても
サーバー側で管理しているファイルは消えない。

## 注意点

- **サーバー上で直接編集した内容は上書き・削除される**。
  手動変更を守る仕組み（チェックサム照合）は入れていない。必要になったら追加する。
- **DB のページキャッシュは自動で消えない**。
  ワークフローは `cache/template-*` を削除するが、`acms_cache_*` テーブルには触らない。
  反映されない場合は管理画面でキャッシュ削除を実行する。
- 秘密鍵は**この会話やリポジトリに貼らない**。GitHub Secrets にのみ登録する。
