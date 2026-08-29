/**
 * 記事本文のコードブロックにコピーボタンを付ける。
 *
 * 対象を pre.code-highlight にしないのは、シンタックスハイライトの
 * クラスが後から付くため。読み込み直後にはまだ付いておらず、
 * その時点では1つも見つからない。素の <pre> を見ておけば
 * ハイライトの前後どちらでも拾える。
 *
 * ボタンは <pre> の中ではなく外側のラッパーに置く。中に入れると
 * pre.textContent にボタンの中身が混ざり、コピーされる内容が汚れるうえ、
 * 範囲選択したときにも一緒に選ばれてしまう。
 */

const TARGET_SELECTOR = '.acms-entry pre';
const WRAPPER_CLASS = 'code-block';
const DONE_ATTR = 'data-copy-ready';
const FEEDBACK_MS = 2000;

const LABEL = 'コードをコピー';
const LABEL_DONE = 'コピーしました';
const LABEL_FAILED = 'コピーできません';

// Material Symbols Outlined の content_copy / check（24px, wght 400）の輪郭。
// アイコンフォントは読み込んでいるが icon_names で3つに絞られており
// content_copy は含まれないため、図形を直接置く。
const SVG_NS = 'http://www.w3.org/2000/svg';
const PATH_COPY =
  'M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Zm160-240v-480 480Z';
const PATH_DONE = 'M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z';

function createIcon(pathData) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 -960 960 960');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('fill', 'currentColor');
  // 意味はボタンの aria-label が持つので、図形は読み上げから外す
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', pathData);
  svg.appendChild(path);

  return svg;
}

/**
 * 画面に出さずに選択してコピーする、古いやり方。
 */
function writeByExecCommand(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '-1000px';
  document.body.appendChild(area);
  area.select();

  try {
    if (!document.execCommand('copy')) {
      throw new Error('execCommand("copy") が失敗しました');
    }
  } finally {
    area.remove();
  }
}

/**
 * クリップボードへ書き込む。
 * navigator.clipboard は https か localhost でしか使えず、
 * さらに拒否されることもある（権限、ユーザー操作を伴わない呼び出しなど）。
 * どちらの場合も古い execCommand へ落とす。
 */
async function writeToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch (error) {
      // 落ちる先があるので、ここでは投げずに続ける
    }
  }

  writeByExecCommand(text);
}

function createButton(wrapper) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'code-copy-btn';
  // 画面に文字を出さないので、ボタンの名前は aria-label で与える
  button.setAttribute('aria-label', LABEL);

  const icon = document.createElement('span');
  icon.className = 'code-copy-btn-icon';
  icon.appendChild(createIcon(PATH_COPY));

  // 結果はアイコンと色で示すが、それだけでは読み上げに伝わらない。
  // 見えない領域に文字で入れて、変化を読み上げさせる。
  const status = document.createElement('span');
  status.className = 'code-copy-btn-status';
  status.setAttribute('aria-live', 'polite');

  button.append(icon, status);

  let timer = null;

  const showResult = (label, ok) => {
    icon.replaceChildren(createIcon(ok ? PATH_DONE : PATH_COPY));
    status.textContent = label;
    button.classList.toggle('is-done', ok);
    button.classList.toggle('is-failed', !ok);

    clearTimeout(timer);
    timer = setTimeout(() => {
      icon.replaceChildren(createIcon(PATH_COPY));
      status.textContent = '';
      button.classList.remove('is-done', 'is-failed');
    }, FEEDBACK_MS);
  };

  button.addEventListener('click', async () => {
    // ハイライト処理が <pre> を作り直す場合に備えて、
    // 押された時点でラッパーから引き直す。
    const pre = wrapper.querySelector('pre');
    if (!pre) {
      showResult(LABEL_FAILED, false);
      return;
    }

    try {
      await writeToClipboard(pre.textContent);
      showResult(LABEL_DONE, true);
    } catch (error) {
      showResult(LABEL_FAILED, false);
    }
  });

  return button;
}

function setup(pre) {
  if (pre.hasAttribute(DONE_ATTR) || pre.closest('.' + WRAPPER_CLASS)) {
    return;
  }
  pre.setAttribute(DONE_ATTR, 'true');

  const wrapper = document.createElement('div');
  wrapper.className = WRAPPER_CLASS;
  pre.parentNode.insertBefore(wrapper, pre);
  wrapper.appendChild(pre);
  wrapper.appendChild(createButton(wrapper));
}

function run() {
  document.querySelectorAll(TARGET_SELECTOR).forEach(setup);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', run);
} else {
  run();
}

// 本文が後から差し替わる経路にも備える。
// htmx のページ遷移と、a-blog cms 側の初期化完了の両方を見ておく。
document.addEventListener('htmx:afterSettle', run);
window.addEventListener('load', run);
