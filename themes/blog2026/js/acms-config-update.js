/**
 * エントリーフォームのレイアウト調整（rowspan更新）
 */
(function() {
  const updateRowspan = () => {
    const container = document.querySelector('.entryFormHead');
    if (!container) return;

    const table = container.querySelector('table');
    if (!table) return;

    const rowCount = table.rows.length;
    const mainImageTd = document.getElementById('main-img-change');
    if (mainImageTd) {
      mainImageTd.rowSpan = rowCount;
    }
  };

  // DOMContentLoaded、または必要に応じて実行
  document.addEventListener('DOMContentLoaded', updateRowspan);
})();