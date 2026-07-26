/**
 * 管理画面（編集画面）用エントリ。
 *
 * CSS を直接 @vite すると、開発モードで dev サーバが text/javascript を返し
 * <link rel="stylesheet"> が MIME チェックで拒否される。JS から import すれば
 * 開発モードは HMR 経由でスタイルが注入され、本番は manifest の css として
 * <link> が出力されるため、両モードで動作する。
 */
import '../style/editor.css';
