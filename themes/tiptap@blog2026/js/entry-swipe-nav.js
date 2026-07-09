/**
 * 記事詳細ページで左右スワイプしたときに、前後エントリーの矢印
 * （.entry-nav-left / .entry-nav-right）をクリック扱いにして
 * ページを切り替える。矢印が非表示のスマホ幅でも動作する。
 *
 * あわせて、矢印クリック／スワイプでの移動時は <html> に
 * data-nav-dir="left|right"（新コンテンツが入ってくる方向）を付け、
 * custom.css の View Transition 用スライドアニメーションを発動させる。
 *
 * 誤発火対策:
 * - 画面端 40px 以内から始まったタッチは無視
 *   （iOS Safari 等の「戻る/進む」エッジジェスチャーと住み分けるため）
 * - 横スクロールする要素（カルーセル・テーブル・コードブロック等）内は無視
 * - 縦成分が大きいスワイプ（＝通常のスクロール）は無視
 * - 距離 60px 未満、600ms を超えるゆっくりした操作は無視
 */
(function () {
  var EDGE_ZONE = 40;
  var startX = 0;
  var startY = 0;
  var startTime = 0;
  var tracking = false;

  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) {
      tracking = false;
      return;
    }
    var x = e.touches[0].clientX;
    if (x < EDGE_ZONE || x > window.innerWidth - EDGE_ZONE) {
      tracking = false;
      return;
    }
    if (e.target.closest('.category-carousel, .overflow-x-auto, pre, table, input, textarea')) {
      tracking = false;
      return;
    }
    tracking = true;
    startX = x;
    startY = e.touches[0].clientY;
    startTime = Date.now();
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (!tracking) {
      return;
    }
    tracking = false;

    var touch = e.changedTouches[0];
    var dx = touch.clientX - startX;
    var dy = touch.clientY - startY;

    if (Date.now() - startTime > 600) return;
    if (Math.abs(dx) < 60) return;
    if (Math.abs(dy) > Math.abs(dx) / 2) return;

    // 右スワイプ＝左矢印（新コンテンツは左から）、左スワイプ＝右矢印（右から）
    var link = document.querySelector(dx > 0 ? '.entry-nav-left' : '.entry-nav-right');
    if (link) {
      link.click();
    }
  }, { passive: true });

  // 矢印経由の移動（クリック・スワイプ共通）でスライド方向を宣言する
  document.addEventListener('click', function (e) {
    var arrow = e.target.closest('.entry-nav-left, .entry-nav-right');
    if (!arrow) return;
    document.documentElement.dataset.navDir =
      arrow.classList.contains('entry-nav-left') ? 'left' : 'right';
  });

  // 遷移が落ち着いたら方向指定を外す（他の遷移のアニメーションに影響させない）
  document.addEventListener('htmx:afterSettle', function () {
    setTimeout(function () {
      delete document.documentElement.dataset.navDir;
    }, 600);
  });
})();
