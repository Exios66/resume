/* Site enhancements: header hairline, reading progress on technical reports and a
   fade-in for project cards. Everything here is optional; the pages are complete
   without it. Decorative motion respects the reduced-motion preference. */
// theme-controls:start (tests/node/theme.test.cjs runs this block on its own)
// Theme toggle: shown only once this script runs; switches to the opposite of what is currently shown and remembers the choice.
// Print button: opens the browser print dialog.
(function () {
  var root = document.documentElement;
  /** Return a nonempty data-theme value, or the system's dark/light preference. */
  function current() {
    var set = root.getAttribute("data-theme");
    if (set) return set;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  /** Set the button's accessible label and icon to offer the opposite theme. */
  function label(btn) {
    var dark = current() === "dark";
    btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    btn.setAttribute("data-mode", dark ? "dark" : "light");
    // The hidden attribute, not CSS, picks the icon, so only one shows even without styles.css.
    var sun = btn.querySelector && btn.querySelector(".i-sun");
    var moon = btn.querySelector && btn.querySelector(".i-moon");
    if (sun && moon) { sun.hidden = !dark; moon.hidden = dark; }
  }
  var toggle = document.querySelector(".theme-toggle");
  var themeCleanup = null;
  var reveals = 0;
  var wanted = null;
  if (toggle) {
    // Its list item is rendered hidden so there is no dead control (or stray bullet) without JavaScript; shown once it can work.
    if (toggle.parentNode) toggle.parentNode.hidden = false;
    toggle.hidden = false;
    label(toggle);
    toggle.addEventListener("click", function () {
      // Decide and save the choice now, from the last one asked for, so a reveal still waiting cannot lose it to an
      // immediate navigation, and two quick clicks switch twice. The reveal only applies it.
      var next = (wanted || current()) === "dark" ? "light" : "dark";
      wanted = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
      function flip() {
        root.setAttribute("data-theme", next);
        label(toggle);
      }
      var reduce = false;
      try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
      if (reduce) return flip();
      // Where same-document view transitions exist, the new theme grows as a circle from the toggle
      // (styles.css, "Theme reveal"); elsewhere surfaces cross-fade. Neither runs under forced colours.
      var forced = false;
      if (document.startViewTransition) {
        try { forced = window.matchMedia("(forced-colors: active)").matches; } catch (e) {}
        if (!forced) {
          var box = toggle.getBoundingClientRect();
          var x = box.left + box.width / 2, y = box.top + box.height / 2;
          var far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
          root.style.setProperty("--reveal-x", Math.round(x) + "px");
          root.style.setProperty("--reveal-y", Math.round(y) + "px");
          root.style.setProperty("--reveal-r", Math.ceil(far) + "px");
          root.classList.add("theme-reveal");
          reveals += 1;
          // A second click skips the first reveal; the class stays until the last one ends.
          var ended = function () { reveals -= 1; if (!reveals) root.classList.remove("theme-reveal"); };
          document.startViewTransition(flip).finished.then(ended, ended);
          return;
        }
      }
      if (!forced) {
        root.classList.add("theme-switching");
        // Cancel any prior cleanup so a rapid second click keeps the full cross-fade.
        if (themeCleanup !== null) window.clearTimeout(themeCleanup);
        themeCleanup = window.setTimeout(function () {
          themeCleanup = null;
          root.classList.remove("theme-switching");
        }, 320);
      }
      flip();
    });
  }
  var print = document.querySelector(".print-btn");
  if (print) {
    print.addEventListener("click", function (e) { e.preventDefault(); window.print(); });
  }
})();
// theme-controls:end
(function () {
  "use strict";
  var doc = document;
  var root = doc.documentElement;
  doc.querySelectorAll('.chart-scroll').forEach(function (chart) {
    chart.addEventListener('keydown', function (event) {
      if (chart.scrollWidth <= chart.clientWidth || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      chart.scrollLeft += event.key === 'ArrowRight' ? 40 : -40;
    });
  });
  // Cards: a soft light follows the pointer. Decorative, fine pointers only.
  try {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      doc.addEventListener("pointermove", function (event) {
        var card = event.target.closest && event.target.closest(".card");
        if (!card) return;
        var box = card.getBoundingClientRect();
        card.style.setProperty("--mx", Math.round(event.clientX - box.left) + "px");
        card.style.setProperty("--my", Math.round(event.clientY - box.top) + "px");
      }, { passive: true });
    }
  } catch (e) {}

  // Charts wider than a phone ship a second, narrow drawing in a <template>. Below
  // the breakpoint it replaces the wide drawing, so the plot fits without sideways
  // scrolling. Both drawings are wired up once; only one is in the document at a time.
  var chartLayouts = [];
  function chartMarks(figure) {
    var found = Array.from(figure.querySelectorAll('.mark'));
    chartLayouts.forEach(function (layout) {
      if (layout.figure !== figure) return;
      [layout.wide, layout.narrow].forEach(function (svg) {
        if (!svg.isConnected) found = found.concat(Array.from(svg.querySelectorAll('.mark')));
      });
    });
    return found;
  }
  (function () {
    var phone;
    try { phone = window.matchMedia('(max-width: 600px)'); } catch (e) { return; }
    doc.querySelectorAll('figure.chart').forEach(function (figure) {
      var holder = figure.querySelector('template.chart-narrow');
      var body = figure.querySelector('.chart-body');
      var wide = body && body.querySelector('svg');
      var narrow = holder && holder.content && holder.content.querySelector('svg');
      if (!wide || !narrow) return;
      chartLayouts.push({ figure: figure, body: body, wide: wide, narrow: doc.importNode(narrow, true) });
    });
    function apply() {
      chartLayouts.forEach(function (layout) {
        var next = phone.matches ? layout.narrow : layout.wide;
        if (!next.isConnected) {
          var focusedRow = null;
          var active = doc.activeElement;
          if (active && layout.body.contains(active)) {
            var mark = active.closest && active.closest('.mark');
            if (mark) focusedRow = mark.getAttribute('data-source-row');
          }
          layout.body.replaceChildren(next);
          if (focusedRow) {
            var match = next.querySelector('.mark[data-source-row="' + focusedRow + '"]');
            if (match && match.focus) match.focus({ preventScroll: true });
          }
        }
        layout.figure.classList.toggle('is-narrow', phone.matches);
        layout.body.setAttribute('aria-label', layout.body.getAttribute('aria-label').replace(/, scrollable$/, '') + (phone.matches ? '' : ', scrollable'));
      });
    }
    apply();
    if (phone.addEventListener) phone.addEventListener('change', apply);
    else if (phone.addListener) phone.addListener(apply);
  })();

  // Coordinated views share a row index emitted by the chart's table renderer.
  // Readout text comes from the authored table, including unplotted context.
  (function () {
    doc.querySelectorAll('figure.chart').forEach(function (figure) {
      var link = figure.querySelector('.chart-tools a');
      var table = link && doc.getElementById(link.hash.slice(1));
      if (!table) return;
      var rows = Array.from(table.querySelectorAll('tbody tr'));
      var marks = chartMarks(figure);
      if (!rows.length || !marks.length || marks.some(function (mark) {
        var index = Number(mark.getAttribute('data-source-row'));
        return !Number.isInteger(index) || index < 1 || index > rows.length;
      })) return;
      var headers = Array.from(table.querySelectorAll('thead tr:last-child th')).map(function (cell) { return cell.textContent.trim(); });
      var readout = doc.createElement('div');
      // Closed until a reader selects a mark or row: only the hint shows, so a chart does not
      // open on an arbitrary first row the reader never asked about.
      readout.className = 'chart-readout is-idle';
      readout.setAttribute('role', 'group');
      readout.setAttribute('aria-label', 'Selected source row');
      var position = doc.createElement('span');
      position.className = 'chart-readout-position';
      var name = doc.createElement('strong');
      name.className = 'chart-readout-name';
      var values = doc.createElement('dl');
      var hint = doc.createElement('p');
      hint.className = 'chart-readout-hint';
      hint.textContent = 'Select a mark or data row to see its source row here.';
      readout.append(position, name, values, hint);
      figure.querySelector('.chart-tools').before(readout);
      function select(index) {
        if (readout.classList.contains('is-idle')) {
          readout.classList.remove('is-idle');
          hint.textContent = 'Focus or point to another mark or data row to compare.';
        }
        rows.forEach(function (row, at) { row.classList.toggle('is-linked', at === index); });
        marks.forEach(function (mark) { mark.classList.toggle('is-linked', Number(mark.getAttribute('data-source-row')) === index + 1); });
        position.textContent = 'Source row ' + (index + 1) + ' of ' + rows.length;
        name.textContent = rows[index].cells[0].textContent.trim();
        values.replaceChildren();
        Array.from(rows[index].cells).slice(1).forEach(function (cell, at) {
          var pair = doc.createElement('div');
          var key = doc.createElement('dt');
          var value = doc.createElement('dd');
          key.textContent = headers[at + 1] || 'Value';
          value.textContent = cell.textContent.trim();
          pair.append(key, value);
          values.appendChild(pair);
        });
      }
      marks.forEach(function (mark) {
        var index = Number(mark.getAttribute('data-source-row')) - 1;
        mark.addEventListener('focus', function () { select(index); });
        mark.addEventListener('pointerenter', function () { select(index); });
        mark.addEventListener('click', function () { mark.focus({preventScroll: true}); select(index); });
      });
      rows.forEach(function (row, index) {
        row.tabIndex = 0;
        row.addEventListener('focus', function () { select(index); });
        row.addEventListener('pointerenter', function () { select(index); });
        row.addEventListener('click', function (event) {
          if (!event.target.closest('a, button, input, select, textarea')) row.focus({preventScroll: true});
        });
      });
    });
  })();

  // Charts: one shared tooltip for hover and keyboard focus. Every value it shows is
  // also in the table under the chart, so it only ever adds convenience.
  (function () {
    var marks = [];
    doc.querySelectorAll("figure.chart").forEach(function (figure) { marks = marks.concat(chartMarks(figure)); });
    if (!marks.length) return;
    var tip = doc.createElement("div");
    var value = doc.createElement("strong");
    var label = doc.createElement("span");
    tip.className = "chart-tooltip";
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    tip.appendChild(value);
    tip.appendChild(label);
    doc.body.appendChild(tip);
    var current = null;

    /** Show the tooltip for a mark, above its shape and inside the viewport. */
    function show(mark) {
      current = mark;
      value.textContent = mark.getAttribute("data-tip-value") || "";
      label.textContent = mark.getAttribute("data-tip-label") || "";
      tip.hidden = false;
      place();
    }
    /** Re-anchor the tooltip to its mark; hide it once the mark is out of view. */
    function place() {
      if (!current) return;
      var box = (current.querySelector(".bar, .dot") || current).getBoundingClientRect();
      // A mark that carries its row label (above the marks on phones, beside them on wider
      // screens) is placed clear of its row band and that label, so the tooltip never covers it.
      var rows = { top: box.top, bottom: box.bottom };
      Array.prototype.forEach.call(current.querySelectorAll("text.cat"), function (cat, i) {
        var parts = i ? [cat] : [cat, current.querySelector(".hit") || cat];
        parts.forEach(function (part) {
          var r = part.getBoundingClientRect();
          rows = { top: Math.min(rows.top, r.top), bottom: Math.max(rows.bottom, r.bottom) };
        });
      });
      var body = current.closest(".chart-body");
      var view = body ? body.getBoundingClientRect() : { left: 0, right: window.innerWidth };
      // Anchor to the part of the shape that is visible inside its chart.
      var left = Math.max(box.left, view.left), right = Math.min(box.right, view.right);
      var cx = (left + right) / 2;
      if (right <= left || box.bottom < 0 || box.top > window.innerHeight) {
        tip.hidden = true;
        return;
      }
      tip.hidden = false;
      var x = cx - tip.offsetWidth / 2;
      x = Math.max(8, Math.min(x, window.innerWidth - tip.offsetWidth - 8));
      var y = rows.top - tip.offsetHeight - 10;
      if (y < 8) y = rows.bottom + 10;
      // Never below the viewport; if it is taller than the space, pin it to the top.
      y = Math.max(8, Math.min(y, window.innerHeight - tip.offsetHeight - 8));
      tip.style.left = Math.round(x) + "px";
      tip.style.top = Math.round(y) + "px";
    }
    /** Hide the tooltip, or only if it belongs to the given mark. */
    function hide(mark) {
      if (mark && mark !== current) return;
      tip.hidden = true;
      current = null;
    }
    Array.prototype.forEach.call(marks, function (mark) {
      mark.addEventListener("pointerenter", function () { show(mark); });
      mark.addEventListener("pointerleave", function () { hide(mark); });
      mark.addEventListener("focus", function () { show(mark); });
      mark.addEventListener("blur", function () { hide(mark); });
    });
    doc.addEventListener("keydown", function (event) { if (event.key === "Escape") hide(); });
    // Page or chart scrolling (including the scroll that brings a focused mark into
    // view) moves the mark, so the tooltip follows it, or hides once it is out of view.
    window.addEventListener("scroll", place, { passive: true });
    Array.prototype.forEach.call(doc.querySelectorAll(".chart-body"), function (body) {
      body.addEventListener("scroll", place, { passive: true });
    });
  })();

  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  // Screen recordings follow visibility and live motion preferences. A reader's
  // pause remains in effect until they explicitly play the recording again. The
  // light and dark takes in one figure share that pause, so switching the theme
  // does not restart a recording the reader stopped.
  (function () {
    if (!("IntersectionObserver" in window)) return;
    var motion;
    try { motion = window.matchMedia("(prefers-reduced-motion: reduce)"); } catch (e) {}
    var groups = [];
    function groupFor(video) {
      var key = video.closest("figure") || video;
      for (var i = 0; i < groups.length; i++) if (groups[i].key === key) return groups[i];
      var group = { key: key, manuallyPaused: false };
      groups.push(group);
      return group;
    }
    Array.prototype.forEach.call(doc.querySelectorAll("video[data-autoplay]"), function (video) {
      var visible = false, automaticPauses = 0, group = groupFor(video);
      function update() {
        if (!visible || (motion && motion.matches)) {
          if (!video.paused) { automaticPauses++; video.pause(); }
          return;
        }
        if (group.manuallyPaused) return;
        var started = video.play();
        if (started && started.catch) started.catch(function () {});
      }
      video.addEventListener("pause", function () {
        if (automaticPauses) automaticPauses--;
        else group.manuallyPaused = true;
      });
      video.addEventListener("play", function () { group.manuallyPaused = false; });
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
          update();
        });
      }, { threshold: 0.5 });
      observer.observe(video);
      if (motion) {
        if (motion.addEventListener) motion.addEventListener("change", update);
        else if (motion.addListener) motion.addListener(update);
      }
    });
  })();

  // Themed recordings: a take hidden by the theme would still download its poster and video metadata, so the
  // dark take carries its poster as data-poster with preload="none", and gets both here only once it is the
  // take on show. The light take keeps its poster and preload in the markup, so a page without this script
  // still shows one.
  (function () {
    var videos = doc.querySelectorAll("video[data-poster]");
    if (!videos.length) return;
    function show() {
      Array.prototype.forEach.call(videos, function (video) {
        if (video.getAttribute("poster") || getComputedStyle(video).display === "none") return;
        video.setAttribute("poster", video.getAttribute("data-poster"));
        if (video.preload === "none") video.preload = "metadata";
      });
    }
    show();
    if ("MutationObserver" in window) {
      new MutationObserver(show).observe(doc.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }
    try {
      var scheme = window.matchMedia("(prefers-color-scheme: dark)");
      if (scheme.addEventListener) scheme.addEventListener("change", show);
      else if (scheme.addListener) scheme.addListener(show);
    } catch (e) {}
  })();

  var frame = 0;
  var tasks = [];
  /** Run all registered scroll tasks once per animation frame. */
  function flush() {
    frame = 0;
    for (var i = 0; i < tasks.length; i++) tasks[i]();
  }
  /** Passive, rAF-throttled scroll listener shared by every task. */
  function onScroll(task) {
    if (!tasks.length) {
      window.addEventListener("scroll", function () {
        if (!frame) frame = window.requestAnimationFrame(flush);
      }, { passive: true });
    }
    tasks.push(task);
    task();
  }
  function scrollTop() { return window.pageYOffset || root.scrollTop || 0; }

  // Header: a hairline under the sticky header once the page has scrolled (not motion).
  var header = doc.querySelector(".site-header");
  if (header) {
    onScroll(function () { header.classList.toggle("is-scrolled", scrollTop() > 8); });
  }

  // On this page: mark the section being read with aria-current="location". It is the last section whose
  // heading has passed a line a third of the way down the window, or the last one once the page ends. The
  // wide-screen rail keeps the list in view; elsewhere the mark is still right when the reader scrolls back.
  (function () {
    var marks = [];
    Array.prototype.forEach.call(doc.querySelectorAll('.page-toc a[href^="#"]'), function (link) {
      var target = doc.getElementById(decodeURIComponent(link.getAttribute("href").slice(1)));
      if (target) marks.push({ link: link, target: target });
    });
    if (!marks.length) return;
    var current = null;
    onScroll(function () {
      var line = window.innerHeight / 3, next = null;
      var end = scrollTop() + window.innerHeight >= root.scrollHeight - 2;
      for (var i = 0; i < marks.length; i++) {
        if (end || marks[i].target.getBoundingClientRect().top <= line) next = marks[i].link;
        else break;
      }
      if (next === current) return;
      if (current) current.removeAttribute("aria-current");
      if (next) next.setAttribute("aria-current", "location");
      current = next;
    });
  })();

  // Wide tables and long code blocks scroll on small screens. Make each one that
  // actually overflows reachable by keyboard (arrow keys then scroll it), and drop the
  // extra tab stop again when it fits. Tables keep their table role and caption name.
  (function () {
    var boxes = doc.querySelectorAll(".page table, .page div.sourceCode, .page pre:not(.sourceCode)");
    if (!boxes.length) return;
    var codes = [].filter.call(boxes, function (box) { return box.tagName !== "TABLE"; });
    function update() {
      boxes.forEach(function (box) {
        var wide = box.scrollWidth > box.clientWidth || box.scrollHeight > box.clientHeight;
        if (wide === box.hasAttribute("data-scrolls")) return;
        if (wide) {
          box.setAttribute("data-scrolls", "");
          box.setAttribute("tabindex", "0");
          if (box.tagName !== "TABLE") {
            box.setAttribute("role", "region");
            box.setAttribute("aria-label", "Code example " + (codes.indexOf(box) + 1) + " of " + codes.length + ", scrollable");
          }
        } else {
          box.removeAttribute("data-scrolls");
          box.removeAttribute("tabindex");
          if (box.tagName !== "TABLE") { box.removeAttribute("role"); box.removeAttribute("aria-label"); }
        }
      });
      // Tells the stylesheet the fit of each table is known, so it can release the
      // sticky label column of a table that fits. Without scripts the column stays put.
      doc.documentElement.setAttribute("data-measured", "");
    }
    update();
    window.addEventListener("load", update); // web fonts can change widths
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(update);
    var timer;
    window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(update, 150); });
  })();

  // Stacked phone tables label each cell from its column header (data-label, drawn by
  // styles.css). A browser translator rewrites the header's text but never attributes,
  // so the labels follow the header whenever its text changes.
  (function () {
    if (!window.MutationObserver) return;
    doc.querySelectorAll("table.stack").forEach(function (table) {
      var head = table.tHead;
      if (!head || !head.rows.length) return;
      function sync() {
        var labels = Array.from(head.rows[head.rows.length - 1].cells).map(function (cell) { return cell.textContent.trim(); });
        Array.from(table.tBodies).forEach(function (body) {
          Array.from(body.rows).forEach(function (row) {
            Array.from(row.cells).forEach(function (cell, at) {
              if (labels[at] && cell.hasAttribute("data-label") && cell.getAttribute("data-label") !== labels[at]) cell.setAttribute("data-label", labels[at]);
            });
          });
        });
      }
      new MutationObserver(sync).observe(head, { subtree: true, childList: true, characterData: true });
    });
  })();

  // Site search: filter the generated page index and render results in place.
  (function () {
    var input = doc.getElementById("site-search-input");
    var list = doc.getElementById("search-results");
    var status = doc.getElementById("search-status");
    if (!input || !list || !status) return;
    var typeControl = doc.getElementById("search-type");
    if (!typeControl) return;
    var pages = null;

    function node(tag, text) {
      var el = doc.createElement(tag);
      if (text) el.textContent = text;
      return el;
    }

    // Derive artifact types from local routes, not claims in project prose.
    function pageType(url) {
      var route = new URL(url, location.href).pathname;
      if (/\/report\.html$/.test(route)) return { key: "report", label: "Technical report" };
      if (/\/appendix\.html$/.test(route)) return { key: "appendix", label: "Appendix" };
      if (/\/projects\/(?!index\.html$)[^/]+\.html$/.test(route)) return { key: "case-study", label: "Case study" };
      return { key: "other", label: "Page" };
    }

    function snippet(page, tokens) {
      var body = page.b || "";
      var at = -1;
      for (var i = 0; i < tokens.length && at < 0; i++) at = body.toLowerCase().indexOf(tokens[i]);
      if (at < 0) return body.slice(0, 150);
      var start = Math.max(0, at - 60);
      return (start ? "…" : "") + body.slice(start, start + 170).trim() + "…";
    }

    function render(query) {
      if (!pages) return;
      var tokens = query.toLowerCase().split(/\s+/).filter(function (t) { return t.length > 1; });
      list.textContent = "";
      if (!tokens.length) { status.textContent = ""; return; }
      var hits = [];
      pages.forEach(function (page) {
        var title = (page.t || "").toLowerCase();
        var headings = (page.h || "").toLowerCase();
        var description = (page.d || "").toLowerCase();
        var body = (page.b || "").toLowerCase();
        var score = 0;
        for (var i = 0; i < tokens.length; i++) {
          var token = tokens[i];
          var found = 0;
          if (title.indexOf(token) >= 0) found += 8;
          if (headings.indexOf(token) >= 0) found += 3;
          if (description.indexOf(token) >= 0) found += 2;
          if (body.indexOf(token) >= 0) found += 1;
          if (!found) return;
          score += found;
        }
        hits.push({ page: page, score: score });
      });
      hits.sort(function (a, b) { return b.score - a.score || a.page.t.localeCompare(b.page.t); });
      var total = hits.length;
      var activeType = typeControl.value;
      if (activeType !== "all") hits = hits.filter(function (hit) { return pageType(hit.page.u).key === activeType; });
      var scope = activeType === "all" ? "" : " in " + typeControl.options[typeControl.selectedIndex].textContent.toLowerCase();
      var across = activeType === "all" ? "" : " (" + total + " across all types)";
      status.textContent = hits.length
        ? hits.length + (hits.length === 1 ? " page matches “" : " pages match “") + query + "”" + scope + across
        : "No pages match “" + query + "”" + scope + "." + across;
      hits.forEach(function (hit) {
        var item = node("li");
        var type = pageType(hit.page.u);
        item.dataset.pageType = type.key;
        var badge = node("span", type.label);
        badge.className = "result-type";
        item.appendChild(badge);
        var link = node("a");
        link.href = hit.page.u;
        link.appendChild(node("span", hit.page.t));
        link.className = "result-title";
        item.appendChild(link);
        item.appendChild(node("span", hit.page.u.replace(/^.*\/docs\//, "").replace(/\.html$/, "").replace(/\//g, " / ")));
        item.appendChild(node("p", snippet(hit.page, tokens)));
        list.appendChild(item);
      });
    }

    function readLocation() {
      var params = new URLSearchParams(location.search);
      input.value = params.get("q") || "";
      var type = params.get("type") || "all";
      typeControl.value = ["all", "case-study", "report", "appendix", "other"].indexOf(type) >= 0 ? type : "all";
    }

    function writeLocation() {
      try {
        var url = new URL(location.href);
        if (input.value) url.searchParams.set("q", input.value); else url.searchParams.delete("q");
        if (typeControl.value !== "all") url.searchParams.set("type", typeControl.value); else url.searchParams.delete("type");
        history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (e) { /* Search still works when URL updates are unavailable. */ }
    }

    // The index is most of this page's weight, so it loads once a visitor means to search:
    // a query in the address, focus in the form, or a pointer or touch on it. The type
    // filter works from the start (it applies once the index arrives); without JavaScript,
    // or when the index fails, it stays disabled.
    var loading = null;
    function load() {
      if (!loading) loading = fetch("search-index.json").then(function (response) {
        if (!response.ok) throw new Error("no index");
        return response.json();
      }).then(function (data) {
        pages = data;
        render(input.value);
      }).catch(function () {
        typeControl.disabled = true;
        status.textContent = "Search is unavailable right now.";
      });
    }

    readLocation();
    typeControl.disabled = false;
    if (input.value || doc.activeElement === input) load();
    ["focusin", "pointerover", "touchstart"].forEach(function (type) {
      input.form.addEventListener(type, load, { passive: true });
    });

    input.addEventListener("input", function () { load(); writeLocation(); render(input.value); });
    typeControl.addEventListener("change", function () { load(); writeLocation(); render(input.value); });
    window.addEventListener("popstate", function () { readLocation(); if (input.value) load(); render(input.value); });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Escape") { input.value = ""; writeLocation(); render(""); }
    });
    input.form.addEventListener("submit", function (event) {
      event.preventDefault();
      writeLocation();
      render(input.value);
    });

    // A "/" shortcut lands here from another page; focus the field so the visitor can type.
    try {
      if (new URLSearchParams(location.search).get("focus") === "search") input.focus();
    } catch (e) {}
  })();

  // Press "/" anywhere outside a text field to open search. On the search page itself
  // the existing field is focused instead of reloading the page.
  (function () {
    var link = doc.querySelector('.nav-link[data-search-shortcut="/"]');
    if (!link) return;
    // The key cap is rendered hidden so it never advertises a shortcut that cannot work.
    var hint = link.querySelector(".key-hint");
    doc.addEventListener("keydown", function (event) {
      var altGraph = event.getModifierState && event.getModifierState("AltGraph");
      if (event.defaultPrevented || event.key !== "/" || event.metaKey ||
          (!altGraph && (event.ctrlKey || event.altKey))) return;
      var target = event.target;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      event.preventDefault();
      var input = doc.getElementById("site-search-input");
      if (input) { input.focus(); return; }
      var url = new URL(link.href, location.href);
      url.searchParams.set("focus", "search");
      location.href = url.pathname + url.search;
    });
    link.setAttribute("aria-keyshortcuts", "/");
    if (hint) hint.hidden = false;
  })();

  if (reduce) return;

  // Soft page enter once per navigation. Head sets page-pending with js-motion so
  // the paper never flashes opaque; reload, back/forward and restored scroll skip it.
  (function () {
    if (!root.classList.contains("page-pending")) return;
    var page = doc.querySelector(".page");
    var skip = !page || scrollTop() > 0;
    try {
      var nav = performance.getEntriesByType("navigation")[0];
      if (nav && (nav.type === "reload" || nav.type === "back_forward")) skip = true;
    } catch (e) {}
    if (skip) {
      root.classList.remove("page-pending");
      return;
    }
    page.classList.add("is-entered");
    root.classList.remove("page-pending");
    setTimeout(function () { page.classList.remove("is-entered"); }, 800);
    window.addEventListener("beforeprint", function () {
      root.classList.remove("page-pending");
      page.classList.remove("is-entered");
    });
  })();

  // Reading progress on technical reports. Scroll-driven CSS animation where supported.
  (function () {
    var active = doc.querySelector('.project-nav a[aria-current="page"]');
    var report = /\/report(\.html)?\/?$/.test(location.pathname) ||
      (active && /technical report/i.test(active.textContent));
    if (!report) return;
    var bar = doc.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    doc.body.appendChild(bar);
    var native = false;
    try { native = window.CSS && CSS.supports("animation-timeline: scroll()"); } catch (e) {}
    if (native) return;
    onScroll(function () {
      var max = root.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, scrollTop() / max)) : 0;
      bar.style.setProperty("--read", ratio.toFixed(4));
    });
  })();

  // Stat values count up once as they come into view. The HTML holds the final
  // value, so it is right without scripts, in print and under reduced motion
  // (returned above). Only a single whole number of 10 or more, or a percentage,
  // counts. Screen readers and find-in-page keep the real value in a clipped span;
  // the moving digits are aria-hidden and the original text returns at the end.
  // Skipped on a deep link, reload or back/forward, where the value was in view.
  // The count starts as soon as any of the value shows, so a 0 never stays on screen.
  (function () {
    if (!("IntersectionObserver" in window) || !window.requestAnimationFrame || location.hash) return;
    try {
      if (window.matchMedia("(forced-colors: active)").matches) return;
      var nav = performance.getEntriesByType("navigation")[0];
      if (nav && (nav.type === "reload" || nav.type === "back_forward")) return;
    } catch (e) {}
    var duration = parseFloat(getComputedStyle(root).getPropertyValue("--motion-count")) || 900;
    var items = [];
    Array.prototype.forEach.call(doc.querySelectorAll(".stat-value"), function (el) {
      if (el.children.length) return;
      var text = el.textContent;
      var m = /^([^\d]*?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?([^\d]*)$/.exec(text);
      if (!m) return;
      var end = parseFloat(m[2].replace(/,/g, "") + (m[3] || ""));
      if (!(end >= 10 || m[4].indexOf("%") !== -1)) return;
      var places = m[3] ? m[3].length - 1 : 0;
      var group = m[2].indexOf(",") !== -1;
      var format = function (n) {
        var s = n.toFixed(places);
        if (group) s = s.replace(/^\d+/, function (w) { return w.replace(/\B(?=(\d{3})+$)/g, ","); });
        return m[1] + s + m[4];
      };
      var real = doc.createElement("span");
      real.className = "sv-real";
      real.textContent = text;
      var shown = doc.createElement("span");
      shown.setAttribute("aria-hidden", "true");
      shown.textContent = format(0);
      el.textContent = "";
      el.appendChild(real);
      el.appendChild(shown);
      el.classList.add("is-counting");
      items.push({ el: el, text: text, shown: shown, end: end, format: format });
    });
    if (!items.length) return;
    var finish = function (item) {
      if (item.done) return;
      item.done = true;
      item.el.textContent = item.text;
      item.el.classList.remove("is-counting");
    };
    // A reader who turns on reduced motion or forced colours later gets every value at once.
    var still = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    var stop = function () { if (still.matches) items.forEach(finish); };
    if (still.addEventListener) still.addEventListener("change", stop);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        items.forEach(function (item) {
          if (item.el !== entry.target) return;
          if (still.matches) return finish(item);
          var start = null;
          var step = function (now) {
            if (item.done) return;
            if (start === null) start = now;
            var t = Math.min(1, (now - start) / duration);
            if (t >= 1) return finish(item);
            item.shown.textContent = item.format(item.end * (1 - Math.pow(1 - t, 3)));
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      });
    }, { threshold: 0 });
    items.forEach(function (item) { observer.observe(item.el); });
    window.addEventListener("beforeprint", function () { items.forEach(finish); });
  })();

  // Page transitions: every page title carries the shared name (styles.css). Before
  // leaving, this page drops its own; if a card here links to the next page, the
  // card's heading takes the name and moves into that page's title. Going back to a
  // page with cards (home, Projects, Writing), the title keeps it: that page's
  // back-morph.html gives it to the card this page came from. No view transition
  // (unsupported, reduced motion or forced colours) means no work.
  window.addEventListener("pageswap", function (e) {
    var vt = e.viewTransition, to, card = null;
    if (!vt || !e.activation || !e.activation.entry) return;
    Array.prototype.forEach.call(doc.querySelectorAll(".card h3, h1.page-title"), function (el) { el.style.viewTransitionName = ""; });
    try { to = new URL(e.activation.entry.url).pathname; } catch (x) { return; }
    var title = doc.querySelector("h1.page-title");
    var back = e.activation.navigationType === "traverse" && /\/((projects|writing)\/)?(index\.html)?$/.test(to);
    if (title && !back) title.style.viewTransitionName = "none";
    Array.prototype.some.call(doc.querySelectorAll(".card h3 a[href]"), function (a) {
      return new URL(a.href).pathname === to && (card = a.closest("h3"));
    });
    if (card) card.style.viewTransitionName = "page-title";
  });

  // Charts: draw marks in once when the figure enters the viewport. Without
  // IntersectionObserver (or with reduced motion, already returned above) the
  // marks stay fully visible — the CSS only hides them under html.js-motion.
  if ("IntersectionObserver" in window) {
    (function () {
      var charts = doc.querySelectorAll("figure.chart, figure.gate");
      if (!charts.length) return;
      var chartObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var figure = entry.target;
          chartObserver.unobserve(figure);
          var marks = figure.querySelectorAll(".mark");
          Array.prototype.forEach.call(marks, function (mark, index) {
            mark.style.setProperty("--mark-i", String(Math.min(index, 8)));
          });
          figure.classList.add("is-drawn");
        });
      }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
      Array.prototype.forEach.call(charts, function (figure) { chartObserver.observe(figure); });
      window.addEventListener("beforeprint", function () {
        Array.prototype.forEach.call(charts, function (figure) { figure.classList.add("is-drawn"); });
      });
    })();
  }

  // Project cards below the fold fade in as they arrive. Skipped on a deep link,
  // a reload or back/forward navigation, where the browser restores a scroll
  // position and revealing would make visible content flash.
  if (!("IntersectionObserver" in window) || location.hash || scrollTop() > 0) return;
  try {
    var nav = performance.getEntriesByType("navigation")[0];
    if (nav && (nav.type === "reload" || nav.type === "back_forward")) return;
  } catch (e) {}

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      observer.unobserve(el);
      el.classList.add("is-in");
      setTimeout(function () { el.classList.remove("rv", "is-in"); el.style.removeProperty("--rv-i"); }, 1000);
    });
  }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });

  var fold = window.innerHeight * 0.92;
  var grids = doc.querySelectorAll(".page .cards");
  Array.prototype.forEach.call(grids, function (grid) {
    var n = 0;
    Array.prototype.forEach.call(grid.children, function (card) {
      if (!card.classList.contains("card") || card.getBoundingClientRect().top < fold) return;
      card.style.setProperty("--rv-i", String(Math.min(n++, 3)));
      card.classList.add("rv");
      observer.observe(card);
    });
  });

  // Explore tiles: the same below-fold fade, staggered so the section arrives as a
  // sequence rather than four tiles popping together. Reduced motion already returned.
  Array.prototype.forEach.call(doc.querySelectorAll(".page .explore"), function (grid) {
    var n = 0;
    Array.prototype.forEach.call(grid.querySelectorAll("a.explore-card"), function (tile) {
      if (tile.getBoundingClientRect().top < fold) return;
      tile.style.setProperty("--rv-i", String(Math.min(n++, 3)));
      tile.classList.add("rv");
      observer.observe(tile);
    });
  });

  // Never print a card mid-fade.
  window.addEventListener("beforeprint", function () {
    Array.prototype.forEach.call(doc.querySelectorAll(".rv"), function (el) { el.classList.remove("rv", "is-in"); });
  });
})();
