$(document).on('htmx:afterSwap', function(event) {
    // --- 初期設定 ---
    const CONFIG = {
        targetInputSelector: '#entry-tag',    // 反映先の入力欄
        // 選択中かどうかは aria-pressed で表す。
        // 見た目も tag-dialog.html 側でこの属性から引いているので、
        // ここを切り替えれば表示と読み上げが同時に変わる。
        minWidth: 300,
        minHeight: 200,
        resizeHandles: "se",
        // 次回に持ち越す設定の保存先。
        // ブラウザごとの記憶なので、同じ端末を複数人で使う場合は共有される。
        filterStorageKey: 'blog2026.tagDialog.minCount',
        // 大きさは覚えるが、位置は覚えない。
        // 本文タブではタグ表示の真下に出す仕組みがあり、
        // 前回の座標を復元するとそれと食い違うため。
        sizeStorageKey: 'blog2026.tagDialog.size'
    };

    // localStorage はプライベートモードや設定で使えないことがある。
    // 失敗しても記憶されないだけで、ダイアログ自体は動くようにする。
    const store = {
        get(key) {
            try { return window.localStorage.getItem(key); }
            catch (e) { return null; }
        },
        set(key, value) {
            try { window.localStorage.setItem(key, value); }
            catch (e) { /* 記憶できないだけなので握りつぶす */ }
        }
    };

    const $dialog = $(event.target).find('dialog');
    if ($dialog.length === 0) return;

    // --- 前回の大きさを復元する ---
    // 画面より大きい値が残っていても収まるように、
    // 最小値と画面サイズの間へ丸めてから当てる
    // （大きいディスプレイで広げたあと小さい画面で開く場合など）。
    const savedSize = (store.get(CONFIG.sizeStorageKey) || '').split(',');
    const savedWidth = parseInt(savedSize[0], 10);
    const savedHeight = parseInt(savedSize[1], 10);
    if (!isNaN(savedWidth) && !isNaN(savedHeight)) {
        const gap = 16;
        $dialog.css({
            width: Math.min(Math.max(savedWidth, CONFIG.minWidth), window.innerWidth - gap) + 'px',
            height: Math.min(Math.max(savedHeight, CONFIG.minHeight), window.innerHeight - gap) + 'px'
        });
    }

    // --- ダイアログの基本動作 ---
    $dialog[0].showModal();

    $dialog.draggable({ handle: ".modal-header" });

    $dialog.resizable({
        minWidth: CONFIG.minWidth,
        minHeight: CONFIG.minHeight,
        handles: CONFIG.resizeHandles,
        // つまみを離した時点の大きさを覚える。
        // ui.size ではなく要素から読むのは、復元時に css() で入れる値と
        // 単位を揃えるため。外寸で保存して内寸に入れると、
        // 開くたびに枠線のぶんだけ大きくなっていく。
        stop: function() {
            const $el = $(this);
            store.set(CONFIG.sizeStorageKey,
                Math.round($el.width()) + ',' + Math.round($el.height()));
        }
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
        $(this).attr('aria-pressed', initialTags.includes(tagName) ? 'true' : 'false');
    });

    // --- 複合フィルター機能 (検索ワード & 件数) ---
    const applyFilters = () => {
        const query = $dialog.find('#tag-search').val().toLowerCase();
        const minCount = parseInt($dialog.find('#tag-count-filter').val() || 0, 10);

        $dialog.find('.tag-item').each(function() {
            const $tag = $(this);
            const tagName = $tag.data('tag').toLowerCase();
            const tagCount = parseInt($tag.data('count') || 0, 10);

            // 「検索文字が含まれる」かつ「件数が指定以上」なら表示。
            // ただし選択中のタグは件数で隠さない。隠すと、少ない件数の
            // タグを選んだあとに外せなくなるため（新しく作ったタグは
            // 件数 0 なので、これが無いと作った直後に消える）。
            const isSelected = $tag.attr('aria-pressed') === 'true';
            const isMatch = tagName.indexOf(query) !== -1 && (isSelected || tagCount >= minCount);
            $tag.toggle(isMatch);
        });
    };
    // 前回選んだ件数フィルターを復元してから絞り込む。
    // 保存値が今の選択肢に無い場合（選択肢を変えた後など）は
    // テンプレート側の selected をそのまま使う。
    const $countFilter = $dialog.find('#tag-count-filter');
    const savedMinCount = store.get(CONFIG.filterStorageKey);
    if (savedMinCount !== null && $countFilter.find('option[value="' + savedMinCount + '"]').length > 0) {
        $countFilter.val(savedMinCount);
    }

    applyFilters();

    // 検索入力、およびセレクトボックス変更時にフィルタを実行
    $dialog.find('#tag-search').on('input', applyFilters);
    $countFilter.on('change', function() {
        store.set(CONFIG.filterStorageKey, this.value);
        applyFilters();
    });

    // --- タグクリック(追加・削除)処理 ---
    // あとから足したタグにも効くよう、一覧側で受けて委譲する
    $dialog.find('.tag-list').on('click', '.tag-item', function() {
        const selectedTag = $(this).data('tag');
        let tags = getTagsFromInput();

        if (!tags.includes(selectedTag)) {
            tags.push(selectedTag);
            $(this).attr('aria-pressed', 'true');
        } else {
            tags = tags.filter(t => t !== selectedTag);
            $(this).attr('aria-pressed', 'false');
        }

        $input.val(tags.join(', ')).trigger('input');
    });

    // --- 新しいタグの追加 ---
    // 一覧は既存のタグしか出さないため、これが無いと記事タブから
    // 新しいタグを作れない。検索欄に打った語が既存に無いときだけ
    // 「追加」を出し、探す操作の延長で作れるようにする。
    const $search = $dialog.find('#tag-search');
    const $addBtn = $dialog.find('#tag-add-btn');

    // 区切り文字に使っているカンマは名前に含められない。
    const normalizeTagName = (value) => String(value).replace(/[,、]/g, '').trim();

    const findTagItem = (name) => $dialog.find('.tag-item').filter(function() {
        return String($(this).data('tag')) === name;
    }).first();

    const refreshAddButton = () => {
        const name = normalizeTagName($search.val());
        // 件数で隠れているだけの既存タグを新規扱いしないよう、
        // 表示・非表示に関わらず一覧全体から探す。
        if (name === '' || findTagItem(name).length > 0) {
            $addBtn.attr('hidden', 'hidden').text('');
        } else {
            $addBtn.removeAttr('hidden').text('「' + name + '」を新しいタグとして追加');
        }
    };

    const addNewTag = () => {
        const name = normalizeTagName($search.val());
        if (name === '' || findTagItem(name).length > 0) return;

        // 件数 0 で作る。選択中は件数で隠れない決まりなので消えない。
        const $tag = $('<button type="button" class="tag-item">')
            .attr('aria-pressed', 'true')
            .attr('data-tag', name)
            .attr('data-count', 0)
            .text('#' + name);
        $dialog.find('.tag-list').prepend($tag);

        const tags = getTagsFromInput();
        tags.push(name);
        $input.val(tags.join(', ')).trigger('input');

        $search.val('');
        applyFilters();
        refreshAddButton();
        $tag.trigger('focus');
    };

    $addBtn.on('click', addNewTag);

    // Enter で追加できるようにする。
    // このダイアログはエントリーのフォームの中にあるため、
    // 何もしないと Enter がフォームの送信（＝保存）になってしまう。
    $search.on('keydown', function(e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        addNewTag();
    });

    $search.on('input', refreshAddButton);
    refreshAddButton();
});
