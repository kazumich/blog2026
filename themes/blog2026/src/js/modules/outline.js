/**
 * 目次（アウトライン）の生成と、本文中への移設。
 *
 * 【生成】
 * a-blog cms コアにも document-outliner の dispatch はあるが、実装が
 * グローバルの `DocumentOutliner` を参照する前提になっている。こちらの
 * バンドルは async で読み込まれるため、グローバルを渡すやり方だと
 * コア側の実行に間に合うか読み込み順に左右される。そこで
 * ライブラリを直接 import して自前で生成する（コア側は
 * グローバル未定義のまま何もしない）。
 *
 * 【移設】
 * カスタムフィールド「目次」が ON のとき、目次は本文の前に置かれた
 *   <nav><p class="outline-title">目次</p><div class="js-outline-yield"></div></nav>
 * に生成される。本文中に <hr class="outline"> があれば、生成後にその
 * <nav> ごと hr の位置へ移動して hr を置き換える。
 * ブロックエディターにはユニットが無く、本文中の任意位置に目次を置く
 * 手段が無いため、hr をマーカーとして使う。
 */
import DocumentOutliner from 'document-outliner';

const ROOT_SELECTOR = '.js-outline';
const HR_SELECTOR = 'hr.outline';
const MAX_WAIT_MS = 5000;
const INTERVAL_MS = 100;

// data-* 属性で上書きできる項目（既定値はコアの documentOutlinerConfig に合わせる）
const DEFAULT_OPTIONS = {
  link: true,
  listType: 'ol',
  listClassName: 'acms-ol',
  itemClassName: 'acms-ol-item',
  linkClassName: 'scrollTo',
  anchorName: 'heading-$1',
  exceptClass: 'js-except',
  levelLimit: 5,
};

/** data-* 属性から上書き設定を読む（HTML の属性名は大文字小文字を区別しない） */
function readOverrides(el) {
  const overrides = {};
  Object.keys(DEFAULT_OPTIONS).forEach((key) => {
    let value = el.getAttribute(`data-${key}`);
    if (value === null || value === '') {
      return;
    }
    if (isNaN(value) === false) {
      value = parseInt(value, 10);
    } else if (value === 'true' || value === 'false') {
      value = value === 'true';
    }
    overrides[key] = value;
  });
  return overrides;
}

/**
 * 見出しに保存済みの自動採番IDを一旦剥がす。
 *
 * ブロックエディターで編集すると <h2 id="heading-1"> のように採番済みの ID が
 * 本文に保存される。カスタムフィールドとユニットのように別々に編集された
 * 本文が1ページに並ぶと、それぞれが heading-1 から採番されるため ID が
 * 重複し、目次のリンクが先頭の見出しに飛んでしまう。
 * ここで採番パターンに一致する ID だけ消し、ページ全体で通し番号を振り直す。
 * 手書きの ID（パターンに一致しないもの）は残す。
 *
 * @param {Element} root
 * @param {string} anchorName 例: "heading-$1"
 */
function resetGeneratedIds(root, anchorName) {
  if (!anchorName || !anchorName.includes('$1')) {
    return;
  }
  // "heading-$1" → /^heading-\d+$/
  const pattern = new RegExp(
    `^${anchorName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\$1', '\\d+')}$`
  );
  root.querySelectorAll('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]').forEach((h) => {
    if (pattern.test(h.id)) {
      h.removeAttribute('id');
    }
  });
}

/** 目次を生成する。生成済み・対象なしなら何もしない。 */
function build(root) {
  if (root.dataset.outlineBuilt === 'true') {
    return;
  }
  const targetSelector = root.getAttribute('data-target');
  if (!targetSelector) {
    return;
  }
  const target = document.querySelector(targetSelector);
  if (!target) {
    return;
  }
  root.dataset.outlineBuilt = 'true';

  const options = { ...DEFAULT_OPTIONS, ...readOverrides(root) };
  resetGeneratedIds(root, options.anchorName);

  const outliner = new DocumentOutliner(root);
  outliner.makeList(targetSelector, options);

  // 生成されたアンカーをスムーススクロール対象にする（コアと同じ扱い）
  const scrollToMark = window.ACMS?.Config?.scrollToMark;
  if (scrollToMark && window.ACMS?.Dispatch?.scrollto) {
    target.querySelectorAll(scrollToMark).forEach((anchor) => {
      window.ACMS.Dispatch.scrollto(anchor);
    });
  }
  return target;
}

/**
 * 目次を hr.outline の位置へ移す。
 * @returns {boolean} これ以上待つ必要が無ければ true
 */
function relocate(target) {
  const hr = document.querySelector(HR_SELECTOR);
  if (!hr) {
    return true; // マーカー無し。移設不要
  }
  if (!target) {
    return true; // 目次 OFF
  }
  if (!target.children.length) {
    return false; // まだ目次が生成されていない
  }
  const nav = target.closest('nav') || target;
  if (nav.contains(hr)) {
    return true; // 移設済み
  }

  // ブロックエディターの hr は <div data-type="horizontalRule"> に包まれる。
  // hr だけ置き換えると空のラッパーが残るので、ラッパーごと差し替える。
  const wrapper = hr.closest('[data-type="horizontalRule"]');
  const replaced = wrapper && wrapper.children.length === 1 ? wrapper : hr;
  replaced.replaceWith(nav);
  return true;
}

function run() {
  document.querySelectorAll(ROOT_SELECTOR).forEach((root) => {
    build(root);
    const selector = root.getAttribute('data-target');
    const target = selector ? document.querySelector(selector) : null;
    if (!target) {
      return;
    }
    // makeList の DOM 反映を待ってから移設する（次フレーム1回だけでは間に合わない）
    const started = Date.now();
    const tick = () => {
      if (relocate(target) || Date.now() - started > MAX_WAIT_MS) {
        return;
      }
      setTimeout(tick, INTERVAL_MS);
    };
    tick();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', run);
} else {
  run();
}

// htmx で本文が差し替わった後にも実行する
document.addEventListener('htmx:afterSettle', run);
