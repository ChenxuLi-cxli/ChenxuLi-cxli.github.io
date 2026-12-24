(function () {
    var COL_MIN_REM = 17.5;
    var GAP_REM = 1.5;

    var list = document.querySelector('.pub-list');
    if (!list) {
        return;
    }

    var entries = Array.prototype.slice.call(list.querySelectorAll('.pub-entry'));
    if (entries.length < 2) {
        return;
    }

    var frame = 0;
    var observer = null;
    var lastWidth = -1;
    var lastCols = -1;
    var lastHeights = null;

    function remPx() {
        return parseFloat(getComputedStyle(document.documentElement).fontSize);
    }

    function gapPx() {
        var gap = getComputedStyle(list).gap;
        if (!gap) {
            return GAP_REM * remPx();
        }
        return parseFloat(gap) || GAP_REM * remPx();
    }

    function columnCount(listWidth) {
        var colMin = COL_MIN_REM * remPx();
        var gap = GAP_REM * remPx();
        if (entries.length >= 3 && listWidth >= 3 * colMin + 2 * gap - 0.5) {
            return 3;
        }
        if (listWidth >= 2 * colMin + gap - 0.5) {
            return 2;
        }
        return 1;
    }

    function currentHeights() {
        return entries.map(function (entry) {
            return entry.offsetHeight;
        });
    }

    function sameHeights(a, b) {
        if (!a || !b || a.length !== b.length) {
            return false;
        }
        for (var i = 0; i < a.length; i++) {
            if (Math.abs(a[i] - b[i]) > 1) {
                return false;
            }
        }
        return true;
    }

    function restoreFlatOrder() {
        entries.forEach(function (entry) {
            list.appendChild(entry);
        });

        list.querySelectorAll('.pub-col').forEach(function (column) {
            column.remove();
        });
    }

    function clearLayoutState() {
        list.classList.remove(
            'pub-list--cols-2',
            'pub-list--cols-3',
            'pub-list--measure-2',
            'pub-list--measure-3'
        );
        restoreFlatOrder();
    }

    function measureHeights(cols) {
        var measureClass = cols === 3 ? 'pub-list--measure-3' : 'pub-list--measure-2';
        list.classList.add(measureClass);
        var heights = currentHeights();
        list.classList.remove(measureClass);
        return heights;
    }

    function applyMultiColLayout(cols, heights) {
        var gap = gapPx();
        var colNodes = [];
        var colHeights = [];

        for (var i = 0; i < cols; i++) {
            var col = document.createElement('div');
            col.className = 'pub-col pub-col--' + (i + 1);
            colNodes.push(col);
            colHeights.push(0);
        }

        restoreFlatOrder();
        list.classList.add(cols === 3 ? 'pub-list--cols-3' : 'pub-list--cols-2');
        colNodes.forEach(function (col) {
            list.appendChild(col);
        });

        entries.forEach(function (entry, idx) {
            var bestCol = 0;
            for (var c = 1; c < cols; c++) {
                if (colHeights[c] < colHeights[bestCol]) {
                    bestCol = c;
                }
            }
            colNodes[bestCol].appendChild(entry);
            colHeights[bestCol] += (colHeights[bestCol] > 0 ? gap : 0) + heights[idx];
        });
    }

    function layoutPubList() {
        var width = Math.round(list.clientWidth);
        var cols = columnCount(width);
        var liveHeights = currentHeights();

        if (width === lastWidth && cols === lastCols && sameHeights(liveHeights, lastHeights)) {
            return;
        }

        if (observer) {
            observer.disconnect();
        }

        clearLayoutState();
        if (cols > 1) {
            var heights = measureHeights(cols);
            applyMultiColLayout(cols, heights);
        }

        lastWidth = Math.round(list.clientWidth);
        lastCols = cols;
        lastHeights = currentHeights();

        if (observer) {
            observer.observe(list);
            entries.forEach(function (entry) {
                observer.observe(entry);
            });
        }
    }

    function scheduleLayout() {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(layoutPubList);
    }

    window.addEventListener('load', scheduleLayout);
    window.addEventListener('resize', scheduleLayout);

    entries.forEach(function (entry) {
        entry.querySelectorAll('img').forEach(function (img) {
            if (!img.complete) {
                img.addEventListener('load', scheduleLayout, { once: true });
            }
        });
    });

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(scheduleLayout).catch(function () {});
    }

    if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(scheduleLayout);
        observer.observe(list);
        entries.forEach(function (entry) {
            observer.observe(entry);
        });
    } else {
        scheduleLayout();
    }
})();
