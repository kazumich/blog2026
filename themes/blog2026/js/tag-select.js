$(document).on('htmx:afterSwap', function(event) {
    // --- 初期設定 ---
    const CONFIG = {
        targetInputSelector: '#entry-tag',    // 反映先の入力欄
        selectedColor: '#aeaeaeff',             // 選択時の背景色
        defaultColor: '#e9ecef',              // 未選択時の背景色
        minWidth: 300,
        minHeight: 200,
        resizeHandles: "se"
    };

    const $dialog = $(event.target).find('dialog');
    if ($dialog.length === 0) return;

    // --- ダイアログの基本動作 ---
    $dialog[0].showModal();

    $dialog.draggable({ handle: ".modal-header" });

    $dialog.resizable({
        minWidth: CONFIG.minWidth,
        minHeight: CONFIG.minHeight,
        handles: CONFIG.resizeHandles
    });

    $dialog.on('cancel', function(e) {
        e.preventDefault();
        $(this).remove();
    });

    // --- 外側をクリックしたら閉じる ---
    // モーダルの backdrop へのクリックは <dialog> 自身が受け取るため、
    // target が dialog そのものなら中身の外を押したことになる。
    // ただし draggable でヘッダーを掴んだまま外で離した場合も
    // ここへ来てしまうので、座標でも外側かどうかを確かめる。
    $dialog.on('click', function(e) {
        if (e.target !== this) return;

        const rect = this.getBoundingClientRect();
        const isInside = e.clientX >= rect.left && e.clientX <= rect.right &&
                         e.clientY >= rect.top && e.clientY <= rect.bottom;

        if (!isInside) {
            $(this).remove();
        }
    });

    // --- 入力状態の同期 ---
    const $input = $(CONFIG.targetInputSelector);
    const getTagsFromInput = () => {
        const val = $input.val().trim();
        return val ? val.split(',').map(t => t.trim()) : [];
    };

    const initialTags = getTagsFromInput();
    $dialog.find('.tag-item').each(function() {
        const tagName = $(this).data('tag');
        if (initialTags.includes(tagName)) {
            $(this).css('background-color', CONFIG.selectedColor);
        }
    });

    // --- 複合フィルター機能 (検索ワード & 件数) ---
    const applyFilters = () => {
        const query = $dialog.find('#tag-search').val().toLowerCase();
        const minCount = parseInt($dialog.find('#tag-count-filter').val() || 0, 10);

        $dialog.find('.tag-item').each(function() {
            const $tag = $(this);
            const tagName = $tag.data('tag').toLowerCase();
            const tagCount = parseInt($tag.data('count') || 0, 10);

            // 「検索文字が含まれる」かつ「件数が指定以上」なら表示
            const isMatch = tagName.indexOf(query) !== -1 && tagCount >= minCount;
            $tag.toggle(isMatch);
        });
    };
    applyFilters();

    // 検索入力、およびセレクトボックス変更時にフィルタを実行
    $dialog.find('#tag-search').on('input', applyFilters);
    $dialog.find('#tag-count-filter').on('change', applyFilters);

    // --- タグクリック(追加・削除)処理 ---
    $dialog.find('.tag-item').on('click', function() {
        const selectedTag = $(this).data('tag');
        let tags = getTagsFromInput();

        if (!tags.includes(selectedTag)) {
            tags.push(selectedTag);
            $(this).css('background-color', CONFIG.selectedColor);
        } else {
            tags = tags.filter(t => t !== selectedTag);
            $(this).css('background-color', CONFIG.defaultColor);
        }

        $input.val(tags.join(', ')).trigger('input');
    });
});
