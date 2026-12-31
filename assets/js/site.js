/* Site enhancements: header hairline, reading progress on technical reports and a
   fade-in for project cards. Everything here is optional; the pages are complete
   without it. Decorative motion respects the reduced-motion preference. */
(function () {
  "use strict";
  var doc = document;
  var root = doc.documentElement;
  // Analytics: Microsoft Clarity, on the published site only, never when the visitor
  // sends Global Privacy Control or Do Not Track. The ID is the clarity-project meta.
  (function () {
    var meta = doc.querySelector('meta[name="clarity-project"]');
    var id = meta ? meta.getAttribute('content') : '';
    var nav = window.navigator;
    // Each browser reports Do Not Track in its own place; an unset one must not hide another.
    var dnt = [nav.doNotTrack, window.doNotTrack, nav.msDoNotTrack].some(function (v) {
      return v === '1' || v === 'yes';
    });
    if (!/^[a-z0-9]{6,20}$/.test(id) || location.hostname !== 'exios66.github.io' ||
        nav.globalPrivacyControl === true || dnt) return;
    var clarity = window.clarity = window.clarity || function () {
      (clarity.q = clarity.q || []).push(arguments);
    };
    // The footer note is shown once the tag has loaded, so a blocked or failed
    // download leaves no claim that Clarity runs on this page.
    var tag = doc.createElement('script');
    tag.async = true;
    tag.onload = function () {
      var note = doc.querySelector('.privacy-note');
      if (note) note.hidden = false;
    };
    tag.src = 'https://www.clarity.ms/tag/' + id;
    doc.head.appendChild(tag);
    // Named events for the résumé download and the ways to get in touch. Cited papers
    // are PDFs too, so only the résumé counts as a download. A middle-click opens the
    // link in a new tab and fires auxclick instead of click.
    function track(event) {
      if (event.type === 'auxclick' && event.button !== 1) return;
      var link = event.target.closest && event.target.closest('a[href]');
      if (!link) return;
      var host = link.hostname;
      var name = /^mailto:/i.test(link.getAttribute('href')) ? 'outbound_email'
        : link.hasAttribute('download') || /\/Jack_Burleson_Resume\.pdf$/.test(link.pathname || '') ? 'resume_pdf_download'
        : host === 'github.com' ? 'outbound_github'
        : /(^|\.)linkedin\.com$/.test(host) ? 'outbound_linkedin' : '';
      if (name) window.clarity('event', name);
    }
    doc.addEventListener('click', track);
    doc.addEventListener('auxclick', track);
  })();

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

  // Recordings arrive with preload="none" and their poster in data-poster, so a
  // page does not fetch them on load. A recording gets its poster and metadata
  // once it nears the viewport. The take hidden by the other theme has no box,
  // so it never intersects and fetches nothing until the theme shows it.
  (function () {
    var videos = doc.querySelectorAll("video[data-poster]");
    function arm(video) {
      video.setAttribute("poster", video.getAttribute("data-poster"));
      if (video.preload === "none") video.preload = "metadata";
    }
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(videos, arm);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        arm(entry.target);
      });
    }, { rootMargin: "600px 0px" });
    Array.prototype.forEach.call(videos, function (video) { observer.observe(video); });
  })();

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

    // The index (about 100 KB) loads when a visitor starts a search, not with the page:
    // on focusing or typing in the field, or at once when the address already holds a query.
    var loading = null;
    function load() {
      if (loading) return;
      loading = fetch("search-index.json").then(function (response) {
        if (!response.ok) throw new Error("no index");
        return response.json();
      }).then(function (data) {
        pages = data;
        typeControl.disabled = false;
        render(input.value);
      }).catch(function () { status.textContent = "Search is unavailable right now."; });
    }

    readLocation();
    if (input.value) load();
    input.addEventListener("focus", load);
    input.addEventListener("input", function () { load(); writeLocation(); render(input.value); });
    typeControl.addEventListener("change", function () { writeLocation(); render(input.value); });
    window.addEventListener("popstate", function () { readLocation(); render(input.value); });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Escape") { input.value = ""; writeLocation(); render(""); }
    });
    input.form.addEventListener("submit", function (event) {
      event.preventDefault();
      load();
      writeLocation();
      render(input.value);
    });
  })();

  // Search in the header: the link stretches into a field that sends the query to the search page.
  // It is built here, so without scripts the link still opens that page. "/" opens it from anywhere
  // outside a text field. On the search page itself both go to the page's own field instead.
  (function () {
    var link = doc.querySelector('.nav-link[data-search-shortcut="/"]');
    if (!link) return;
    var nav = link.closest("nav");
    var own = doc.getElementById("site-search-input");
    var bar = doc.createElement("form");
    bar.className = "nav-search";
    bar.setAttribute("role", "search");
    bar.action = link.href;
    // One drawing, two icons: the ring and the short handle are the glass; closed up, the strokes cross.
    bar.innerHTML = '<input name="q" type="search" aria-label="Search this site" placeholder="Search projects and reports"' +
      ' autocomplete="off" spellcheck="false" enterkeyhint="search"><button type="button" aria-label="Close search">' +
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"' +
      ' aria-hidden="true"><circle cx="11" cy="11" r="8" pathLength="1"/><path d="M6 6 21 21" pathLength="15"/>' +
      '<path d="M18 6 6 18" pathLength="1"/></svg></button>';
    var input = bar.firstChild;
    var button = bar.lastChild;
    var under = [];
    if (!own) link.after(bar);
    function open() {
      if (own) { own.focus(); return; }
      if (bar.classList.contains("is-open")) { input.focus(); return; }
      // On phones the header scrolls away with the top of the page. Go back up to it at once and before the field
      // takes focus: WebKit moves to the text cursor by itself, which would cut a smooth scroll short.
      if (link.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: "instant" });
      var frame = nav.getBoundingClientRect();
      var from = link.getBoundingClientRect();
      var items = [].filter.call(nav.querySelectorAll(".site-title, .nav-list li"), function (item) {
        return !item.contains(link) && getComputedStyle(item).visibility === "visible" && item.offsetWidth;
      });
      // The field covers its own row: the links beside it, and on phones the site title.
      var phone = window.matchMedia("(max-width: 720px)").matches;
      var left = phone ? frame.left : Math.min.apply(null, items.slice(1).map(function (item) { return item.getBoundingClientRect().left; }));
      var to = Math.max(from.right - left, 236);
      under = items.filter(function (item) {
        var box = item.getBoundingClientRect();
        return box.left < from.right - 1 && box.right > from.right - to && box.bottom > from.top + 1 && box.top < from.bottom - 1;
      });
      under.forEach(function (item, at) {
        item.style.setProperty("--i", under.length - 1 - at);
        item.classList.add("is-under");
      });
      bar.style.cssText = "top:" + (from.top - frame.top) + "px;right:" + (frame.right - from.right) + "px;height:" + from.height +
        "px;--from:" + from.width + "px;--to:" + to + "px";
      // Lay the closed bar out first, so it stretches from the link even the first time.
      button.style.transition = "none";
      void button.offsetWidth;
      button.style.transition = "";
      bar.classList.add("is-open");
      input.focus({ preventScroll: true });
    }
    function close(back) {
      if (!bar.classList.contains("is-open")) return;
      bar.classList.remove("is-open");
      under.forEach(function (item) { item.classList.remove("is-under"); });
      if (back) link.focus({ preventScroll: true });
    }
    link.addEventListener("click", function (event) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open();
    });
    button.addEventListener("click", function () { close(true); });
    bar.addEventListener("keydown", function (event) { if (event.key === "Escape") { event.preventDefault(); close(true); } });
    bar.addEventListener("focusout", function (event) {
      if (event.relatedTarget && !bar.contains(event.relatedTarget)) close();
    });
    doc.addEventListener("pointerdown", function (event) { if (!bar.contains(event.target)) close(); });
    var wide = window.innerWidth;
    window.addEventListener("resize", function () {
      if (wide !== window.innerWidth) close();
      wide = window.innerWidth;
    });
    window.addEventListener("pagehide", function () { close(); });
    // The key cap is rendered hidden so it never advertises a shortcut that cannot work.
    var hint = link.querySelector(".key-hint");
    doc.addEventListener("keydown", function (event) {
      var altGraph = event.getModifierState && event.getModifierState("AltGraph");
      if (event.defaultPrevented || event.key !== "/" || event.metaKey ||
          (!altGraph && (event.ctrlKey || event.altKey))) return;
      var target = event.target;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      // The terminal and the museum put the header away. A field opened there would wait, open, for the way out.
      if (!link.getClientRects().length || getComputedStyle(link).visibility === "hidden" || doc.querySelector("dialog[open]")) return;
      event.preventDefault();
      open();
    });
    link.setAttribute("aria-keyshortcuts", "/");
    if (hint) hint.hidden = false;
  })();

  // Theme button: the inline script swaps the icons; this class lets the old one set while the new
  // one rises (styles.css, which ignores it for a visitor who asked for less motion).
  (function () {
    var toggle = doc.querySelector(".theme-toggle");
    var timer;
    if (toggle) toggle.addEventListener("click", function () {
      toggle.classList.remove("is-swapping");
      void toggle.offsetWidth;
      toggle.classList.add("is-swapping");
      clearTimeout(timer);
      timer = setTimeout(function () { toggle.classList.remove("is-swapping"); }, 400);
    });
  })();

  // Photo viewer: a photograph grows out of its place on the page and fills the window, uncropped, then
  // returns to it. Without this script, or with a modified click, the link opens the original file.
  (function () {
    var links = Array.from(doc.querySelectorAll("a.photo"));
    if (!links.length || !window.HTMLDialogElement || !links[0].animate) return;
    // About keeps the rest of the set in a template, so nothing in it loads until a reader asks.
    var set = doc.querySelector("template.photo-set");
    var photos = links.concat(set ? Array.from(set.content.querySelectorAll("a.photo")) : []);
    var still = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    var ease = "cubic-bezier(.2, .7, .2, 1)";
    var viewer, count, full, note, picture, at = 0, hidden = null, down = null, closing = false;

    function button(name, label, path, act) {
      var el = doc.createElement("button");
      el.type = "button";
      el.className = name;
      el.setAttribute("aria-label", label);
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
      el.addEventListener("click", act);
      return el;
    }
    function build() {
      viewer = doc.createElement("dialog");
      viewer.className = "viewer";
      viewer.setAttribute("aria-label", "Photo viewer");
      var bar = doc.createElement("div");
      bar.className = "viewer-bar";
      count = doc.createElement("span");
      count.setAttribute("aria-live", "polite");
      full = doc.createElement("a");
      full.textContent = "Original file";
      note = doc.createElement("p");
      bar.append(count, full, button("viewer-close", "Close", "M6 6l12 12M18 6L6 18", shut));
      viewer.append(bar, note);
      if (photos.length > 1) viewer.append(
        button("viewer-turn is-back", "Previous photo", "M15 5l-7 7 7 7", function () { turn(-1); }),
        button("viewer-turn is-on", "Next photo", "M9 5l7 7-7 7", function () { turn(1); }));
      viewer.addEventListener("cancel", function (e) { e.preventDefault(); shut(); });
      viewer.addEventListener("close", settle);
      // Paper gets the page, with the photograph back in its place, not the viewer.
      window.addEventListener("beforeprint", function () { if (viewer.open) { viewer.close(); settle(); } });
      viewer.addEventListener("keydown", function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); turn(e.key === "ArrowLeft" ? -1 : 1); }
      });
      viewer.addEventListener("click", function (e) { if (e.target === viewer && !down) shut(); });
      // A sideways swipe turns the page of the set, unless the reader has zoomed in to look closer.
      viewer.addEventListener("pointerdown", function (e) {
        down = e.pointerType === "touch" && e.isPrimary && !(window.visualViewport && window.visualViewport.scale > 1.01) ? [e.clientX, e.clientY] : null;
      });
      // A flick would otherwise count as a scroll that is still gliding, and Chrome ignores taps until it stops.
      viewer.addEventListener("touchmove", function (e) { if (down && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { passive: false });
      viewer.addEventListener("pointercancel", function () { down = null; });
      viewer.addEventListener("pointerup", function (e) {
        var x = down ? e.clientX - down[0] : 0, y = down ? e.clientY - down[1] : 0;
        down = null;
        if (Math.abs(x) > 48 && Math.abs(x) > 2 * Math.abs(y)) turn(x < 0 ? 1 : -1);
      });
      doc.body.append(viewer);
      (window.visualViewport || window).addEventListener("resize", function () { if (viewer.open) fit(); });
    }
    function settle() { cover(null); hold(false); closing = false; viewer.classList.remove("is-closing"); }
    // Ask for as many pixels as the photograph covers, and for more when a phone is turned or the reader pinches in.
    function fit() {
      var eye = window.visualViewport, need = Math.ceil(picture.offsetWidth * (eye ? eye.scale : 1));
      if (need > (parseInt(picture.sizes, 10) || 0)) picture.sizes = need + "px";
    }
    // While a photograph is in the viewer, its place on the page stays empty.
    function cover(thumb) {
      if (hidden) hidden.style.visibility = "";
      hidden = thumb;
      if (hidden) hidden.style.visibility = "hidden";
    }
    function thumbOf(link) { return link.isConnected ? link.querySelector("img") : null; }
    // The transform and clip that lay the whole photograph exactly over its crop on the page.
    function place(thumb) {
      var a = thumb && thumb.getBoundingClientRect(), b = picture.getBoundingClientRect();
      if (!a || !a.width || !b.width || a.bottom < 0 || a.top > window.innerHeight) return null;
      var size = Math.max(a.width / b.width, a.height / b.height);
      var spot = getComputedStyle(thumb).objectPosition.split(" ").map(function (n) { return parseFloat(n) / 100; });
      var x = (b.width * size - a.width) * spot[0], y = (b.height * size - a.height) * spot[1];
      var edges = [y, b.width * size - a.width - x, b.height * size - a.height - y, x].map(function (n) { return Math.max(0, n / size) + "px"; });
      return { transformOrigin: "0 0", transform: "translate(" + (a.left - x - b.left) + "px, " + (a.top - y - b.top) + "px) scale(" + size + ")",
        clipPath: "inset(" + edges.join(" ") + " round " + 8 / size + "px)" };
    }
    var whole = { transformOrigin: "0 0", transform: "none", clipPath: "inset(0px 0px 0px 0px round 0px)" };

    function show(index) {
      at = (index + photos.length) % photos.length;
      var link = photos[at], small = link.querySelector("img"), source = link.querySelector("source"), thumb = thumbOf(link);
      var wide = +small.getAttribute("width"), high = +small.getAttribute("height");
      var caption = link.isConnected && link.parentNode.querySelector("figcaption");
      var img = new Image();
      img.alt = small.alt;
      img.draggable = false;
      img.style.setProperty("--ratio", wide / high);
      img.style.setProperty("--most", wide + "px");
      // The copy already on the page stands in until the sharp one arrives.
      if (thumb && thumb.complete && thumb.currentSrc) img.style.backgroundImage = 'url("' + thumb.currentSrc + '")';
      if (picture) picture.replaceWith(img); else viewer.prepend(img);
      picture = img;
      if (source && /\.avif$/.test(links[0].querySelector("img").currentSrc)) {
        fit();
        img.srcset = source.getAttribute("srcset");
      }
      img.src = small.getAttribute("src");
      full.href = link.href;
      count.textContent = photos.length > 1 ? at + 1 + " of " + photos.length : "";
      note.textContent = caption ? caption.firstChild.textContent : "";
      return thumb;
    }
    // The page behind holds still, and keeps its width where a scroll bar goes away.
    function hold(on) {
      var bar = on ? window.innerWidth - root.clientWidth : 0;
      root.style.overflow = on ? "hidden" : "";
      root.style.paddingRight = bar ? bar + "px" : "";
    }
    function open(index) {
      if (!viewer) build();
      hold(true);
      viewer.showModal();
      var thumb = show(index), from = still.matches ? null : place(thumb);
      if (from) picture.animate([from, whole], { duration: 380, easing: ease });
      cover(thumb);
    }
    function turn(step) {
      if (closing || photos.length < 2) return;
      cover(show(at + step));
      if (!still.matches) picture.animate([{ opacity: 0, transform: "translateX(" + step * 32 + "px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: ease });
    }
    function shut() {
      if (closing) return;
      if (still.matches) { viewer.close(); return; }
      closing = true;
      viewer.classList.add("is-closing");
      var to = place(thumbOf(photos[at]));
      picture.animate(to ? [whole, to] : [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: ease, fill: "forwards" })
        .finished.then(function () { viewer.close(); }, function () { viewer.close(); });
    }

    links.forEach(function (link, index) {
      link.setAttribute("aria-haspopup", "dialog");
      link.title = "View photo";
      link.addEventListener("click", function (e) {
        if (e.button || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        open(index);
      });
    });
    var caption = set && links[0].parentNode.querySelector("figcaption");
    if (caption) {
      var more = doc.createElement("button");
      more.type = "button";
      more.className = "photo-more";
      more.textContent = "See all " + photos.length + " photos";
      more.setAttribute("aria-haspopup", "dialog");
      more.addEventListener("click", function () { open(0); });
      caption.append(more);
    }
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
  // card's heading takes the name and moves into that page's title, and its drawing
  // into that page's cover. The exception is a project's own live site on this origin, which
  // repeats the title and drawing: they keep their names unless scrolled out of sight. No view
  // transition (unsupported, reduced motion or forced colours) means no work.
  window.addEventListener("pageswap", function (e) {
    var vt = e.viewTransition, to, card = null;
    if (!vt || !e.activation || !e.activation.entry) return;
    Array.prototype.forEach.call(doc.querySelectorAll(".card h3, .card-cover, h1.page-title"), function (el) { el.style.viewTransitionName = ""; });
    Array.prototype.forEach.call(doc.querySelectorAll("h1.page-title, .page-cover, #site-search-input"), function (el) { el.style.viewTransitionName = "none"; });
    var field = doc.querySelector(".nav-search.is-open");
    try { to = new URL(e.activation.entry.url).pathname; } catch (x) { return; }
    if (field && to === new URL(field.action).pathname) field.style.viewTransitionName = "search-field";
    Array.prototype.some.call(doc.querySelectorAll(".card h3 a[href]"), function (a) {
      return new URL(a.href).pathname === to && (card = a.closest("h3"));
    });
    if (!card) {
      var home = doc.querySelector(".site-title");
      var live = home && to.indexOf(new URL(".", home.href).pathname) !== 0 &&
        Array.prototype.some.call(doc.querySelectorAll(".project-nav a[href]"), function (a) { return new URL(a.href).pathname === to; });
      if (live) Array.prototype.forEach.call(doc.querySelectorAll("h1.page-title, .page-cover"), function (el) {
        var box = el.getBoundingClientRect();
        if (box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth) el.style.viewTransitionName = "";
      });
      return;
    }
    card.style.viewTransitionName = "page-title";
    var cover = card.closest(".card").querySelector(".card-cover");
    if (cover) cover.style.viewTransitionName = "page-cover";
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
})();
