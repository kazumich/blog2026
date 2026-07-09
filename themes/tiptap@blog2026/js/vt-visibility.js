/**
 * View Transition のスナップショットは overflow によるクリップを無視して
 * 最前面に描画されるため、カルーセルの右側にはみ出しているカードが
 * ページ遷移中だけ余白の上に見えてしまう。
 * カルーセルの可視範囲に完全に収まっているカード画像だけに
 * view-transition-name を残し、それ以外は遷移に参加させない。
 */
(function () {
  function syncViewTransitionNames() {
    document.querySelectorAll('.vt-img').forEach(function (img) {
      var name = img.dataset.vtName || img.style.viewTransitionName;
      if (!name || name === 'none') {
        return;
      }
      img.dataset.vtName = name;

      var rect = img.getBoundingClientRect();
      var left = 0;
      var right = window.innerWidth;
      var scroller = img.closest('.category-carousel');
      if (scroller) {
        var box = scroller.getBoundingClientRect();
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      var visible =
        rect.left >= left - 1 &&
        rect.right <= right + 1 &&
        rect.bottom > 0 &&
        rect.top < window.innerHeight;

      img.style.viewTransitionName = visible ? name : 'none';
    });
  }

  // beforeSwap: 遷移前ページ（old スナップショット）用
  // afterSwap: 差し替え後ページ（new スナップショット）用
  //            startViewTransition のコールバック内で発火するためキャプチャ前に間に合う
  document.addEventListener('htmx:beforeSwap', syncViewTransitionNames);
  document.addEventListener('htmx:afterSwap', syncViewTransitionNames);
})();
