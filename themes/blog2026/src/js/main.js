import 'vite/modulepreload-polyfill';
import Alpine from 'alpinejs';
import focus from '@alpinejs/focus';

// スタイル（Tailwind + カスタム）
import '../style/main.css';

// フロント用バニラモジュール（副作用インポート）
// htmx・jQuery は a-blog cms コア（acms.js / index.js）から供給されるため
// ここでは読み込まない。
import './modules/vt-visibility.js';
import './modules/entry-swipe-nav.js';
import './modules/photo-collage.js';
import './modules/outline.js';
import './modules/code-copy.js';

window.Alpine = Alpine;
Alpine.plugin(focus);
Alpine.start();
