/**
 * PhotoCollage（グループユニット）の初期化。
 *
 * 管理画面でグループユニットのCSSクラスに photocollage を入力すると
 * <div class="column-group photocollage"> として出力されるので、それを
 * Facebook 風のコラージュに組み替える。
 *
 * 注意点:
 * - ライブラリはコンテナの子要素を破棄して作り直すため、二重実行を避ける
 *   （data-photocollage-done で管理）。
 * - このサイトは htmx で #main-contents を差し替えるので、初回だけでは
 *   遷移後のコラージュが初期化されない。htmx:afterSettle でも実行する。
 * - SmartPhoto（拡大表示）と併用できるよう、生成する <a> に data 属性を渡す。
 */
import PhotoCollage from '@appleple/photocollage';

const SELECTOR = '.column-group.photocollage';

function init() {
  document.querySelectorAll(SELECTOR).forEach((el, index) => {
    if (el.dataset.photocollageDone === 'true') {
      return;
    }
    // ライブラリはセレクタ文字列を受け取るので、個別に狙える印を付ける
    const mark = `js-photocollage-${Date.now().toString(36)}-${index}`;
    el.classList.add(mark);
    el.dataset.photocollageDone = 'true';

    new PhotoCollage(`.${mark}`, {
      srcAttribute: 'src',
      gap: '5px',
      // ライブラリはコンテナに inline style で margin を書き込む。
      // 空にして CSS（group-unit.css）側で余白を管理する。
      margin: '',
      aAttribute: {
        'data-group': mark,
        'data-rel': 'SmartPhoto',
      },
      overflowLabel: (remaining) => `+${remaining}`,
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// htmx で本文が差し替わった後にも初期化する
document.addEventListener('htmx:afterSettle', init);
