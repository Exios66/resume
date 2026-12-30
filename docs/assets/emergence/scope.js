import { clockText, museumZone } from "./clock.js?v=5c6d7fb029";
document.querySelector(".scope").addEventListener("models", ({ detail: models }) => {
  const root = document.querySelector(".scope");
  const get = selector => root.querySelector(selector);
  const canvas = get("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const copy = get(".scope-copy");
  const field = get(".field-controls");
  const angle = get("input[type=range]");
  const command = get("#command");
  const calm = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const smooth = v => {
    const u = Math.max(0, Math.min(1, v));
    return u * u * (3 - 2 * u);
  };
  let index = models.DEFAULT_STUDY;
  let frame, drag;
  const cache = new Map();
  function portrait(i) {
    if (cache.has(i)) return cache.get(i);
    const paths = models.runs(i);
    const axes = [[4, 2, 3], [2, 4, 3], [2, 3, 4]][i];
    const scales = axes.map(axis => {
      let lo = Infinity, hi = -Infinity;
      for (const path of paths) for (const p of path) {
        lo = Math.min(lo, p[axis]);
        hi = Math.max(hi, p[axis]);
      }
      return p => (p[axis] - lo) / (hi - lo) - 0.5;
    });
    const points = paths.map(path => path.map(p => scales.map(scale => scale(p))));
    cache.set(i, points);
    return points;
  }
  const sky = new Image();
  const layer = document.createElement("canvas");
  const ink = layer.getContext("2d");
  function loadSky() {
    const aspect = innerWidth < innerHeight ? "tall" : "wide";
    if (sky.dataset.aspect === aspect) return;
    sky.dataset.aspect = aspect;
    sky.src = "assets/emergence/sky-" + aspect + ".webp";
  }
  sky.onload = () => { if (!field.hidden) canvas.style.backgroundImage = "url(" + sky.src + ")"; };
  window.addEventListener("resize", () => { if (sky.src) loadSky(); });
  let phase = 0, paused = false, visible = true, dawnRise = 1;
  const motion = get(".motion");
  const night = { key: "", sky: document.createElement("canvas"), trees: document.createElement("canvas") };
  function paintNight(w, h, ratio, dawn, small) {
    const key = [canvas.width, canvas.height, ratio, dawn, small].join("/");
    if (night.key === key) return;
    night.key = key;
    for (const layer of [night.sky, night.trees]) {
      layer.width = canvas.width;
      layer.height = canvas.height;
    }
    let seed = 743;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const sky = night.sky.getContext("2d"), trees = night.trees.getContext("2d");
    sky.setTransform(ratio, 0, 0, ratio, 0, 0);
    trees.setTransform(ratio, 0, 0, ratio, 0, 0);
    sky.fillStyle = dawn ? "#ece4ff" : "#d2f9ff";
    for (let n = 0; n < w * h / 420; n++) {
      const r = .35 + random() ** 5 * 1.6;
      sky.globalAlpha = random() * .54;
      sky.fillRect(random() * w, random() * h, r, r);
    }
    for (let layer = 0; layer < 4; layer++) paintPines(trees, layer, random, w, h, dawn, small);
    trees.shadowBlur = 7;
    for (let n = 0; n < Math.round(w / 70); n++) {
      trees.fillStyle = trees.shadowColor = dawn ? (n % 2 ? "#fde68a" : "#f9a8d4") : "#ffb86c";
      trees.globalAlpha = .35 + random() * .55;
      trees.beginPath();
      trees.arc(random() * w, h * (.62 + random() * .34), .9 + random() * .8, 0, 2 * Math.PI);
      trees.fill();
    }
    trees.shadowBlur = 0;
  }
  function paintPines(trees, layer, random, w, h, dawn, small) {
    trees.fillStyle = (dawn ? ["#2c2152", "#221943", "#181032", "#0b0719"] : ["#1a2b22", "#14221a", "#0e1712", "#070b09"])[layer];
    for (let j = 0; j < w + 70; j += 5 + random() * 11) {
      const rise = small ? .19 : .13 + .5 * Math.max(0, (j / w - .3) / .7);
      const height = h * rise * (1 - layer * .19) * (.58 + random() * .42);
      trees.beginPath();
      trees.rect(j - 1, h - height, 2, height);
      for (let k = 1; k <= 22; k++) {
        const v = k / 22;
        const breadth = height * (.01 + .135 * v) * (.55 + random() * .45);
        const tip = h - height * (1 - v);
        trees.moveTo(j, tip - height * .12);
        trees.lineTo(j - breadth, tip);
        trees.lineTo(j, tip - height * .035);
        trees.lineTo(j + breadth, tip);
      }
      trees.fill();
    }
  }
  function drawStar(w, h, mx, base, full) {
    const lift = 1 - (1 - dawnRise) ** 3;
    const glow = ctx.createLinearGradient(0, h * .4, 0, h);
    glow.addColorStop(0, "#f9a8d400");
    glow.addColorStop(.62, "#f9a8d41f");
    glow.addColorStop(1, "#fde68a38");
    ctx.globalAlpha = lift;
    ctx.fillStyle = glow;
    ctx.fillRect(0, h * .4, w, h * .6);
    ctx.globalAlpha = .35 + .65 * lift;
    const my = base + (1 - lift) * Math.min(h * .34, 240), radius = full * (.6 + .4 * lift);
    const halo = ctx.createRadialGradient(mx, my, 0, mx, my, radius * 2.2);
    halo.addColorStop(0, "#fff6d6");
    halo.addColorStop(.08, "#fde68acc");
    halo.addColorStop(.3, "#f9a8d433");
    halo.addColorStop(1, "#f9a8d400");
    ctx.fillStyle = halo;
    ctx.fillRect(mx - radius * 2.2, my - radius * 2.2, radius * 4.4, radius * 4.4);
    for (const [dx, dy, reach] of [[1, 0, 2], [0, 1, 1.35]]) {
      const ray = ctx.createLinearGradient(mx - dx * radius * reach, my - dy * radius * reach, mx + dx * radius * reach, my + dy * radius * reach);
      ray.addColorStop(0, "#fde68a00");
      ray.addColorStop(.5, "#fff8e1");
      ray.addColorStop(1, "#fde68a00");
      ctx.fillStyle = ray;
      ctx.fillRect(mx - (dx ? radius * reach : 1), my - (dy ? radius * reach : 1), dx ? radius * reach * 2 : 2, dy ? radius * reach * 2 : 2);
    }
    ctx.fillStyle = "#fffbeb";
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(2.5, radius * .07), 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function drawMoon(mx, my, radius) {
    ctx.fillStyle = "#ffd596";
    ctx.shadowColor = "#ffb867";
    ctx.shadowBlur = 22;
    ctx.beginPath();
    const cut = Math.acos(.32), diagonal = -Math.PI / 4;
    ctx.arc(mx, my, radius, diagonal + cut, diagonal - cut + 2 * Math.PI);
    const shift = radius * .64 / Math.SQRT2;
    ctx.arc(mx + shift, my - shift, radius, diagonal - Math.PI + cut, diagonal - Math.PI - cut, true);
    ctx.fill();
  }
  function drawNight(w, h, ratio) {
    const dawn = root.dataset.tui === "morningstar", small = matchMedia("(max-width: 800px)").matches;
    paintNight(w, h, ratio, dawn, small);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(night.sky, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const mx = w * (small ? .83 : .74);
    const card = get(dawn ? ".star-card" : ".owl-card");
    const my = small ? card.offsetTop + (dawn ? 30 : card.offsetHeight / 2) : h * .31;
    const radius = Math.min(w * .078, 57);
    ctx.globalAlpha = 1;
    if (dawn) drawStar(w, h, mx, my, radius);
    else drawMoon(mx, my, radius);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(night.trees, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  const colours = ["#66edff","#ffae70"];
  function drawOrbit(progress, w, h, ratio, x, y, size) {
    const projection = [w,h,ratio,index,angle.value,size].join("/");
    if (projection !== layer.key || progress < layer.progress) {
      layer.key = projection;
      layer.width = canvas.width;
      layer.height = canvas.height;
      ink.setTransform(ratio,0,0,ratio,0,0);
      ink.lineJoin = "round";
      ink.globalCompositeOperation = "lighter";
      const yaw = Number(angle.value) * Math.PI / 180;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      layer.paths = portrait(index).map(path => path.map(([a,b,c]) => {
        const depth = a*sin+c*cos;
        const scale = size * (1 + depth*.17);
        return [x+(a*cos-c*sin)*scale, y-(b*.88+depth*.14)*scale];
      }));
      layer.progress = 0;
    }
    layer.paths.forEach((path,k) => {
      const from = Math.floor(layer.progress * (path.length-1));
      const end = Math.floor(progress * (path.length-1));
      if (end <= from) return;
      ink.strokeStyle = colours[k];
      ink.beginPath();
      ink.moveTo(...path[from]);
      for (let n=from+1;n<=end;n++) ink.lineTo(...path[n]);
      ink.globalAlpha = .38;
      ink.lineWidth = .85;
      ink.stroke();
      ink.globalAlpha = .035;
      ink.lineWidth = 4;
      ink.stroke();
    });
    layer.progress = progress;
    ctx.drawImage(layer,0,0,w,h);
  }
  function drawLight(path, colour, at, fade) {
    const count = path.length-1;
    const pos = at * count;
    const end = Math.floor(pos);
    const a = path[end], b = path[Math.min(end+1,count)];
    const px = a[0]+(b[0]-a[0])*(pos-end);
    const py = a[1]+(b[1]-a[1])*(pos-end);
    for (let n=0;n<12;n++) {
      const hi = end-n*5;
      if (hi<=0) break;
      ctx.globalAlpha = (1-n/12)**2 * .8 * fade;
      ctx.beginPath();
      if (!n) ctx.moveTo(px,py);
      for (let z=hi;z>=Math.max(0,hi-5);z--) ctx.lineTo(...path[z]);
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(px,py,0,px,py,13);
    glow.addColorStop(0,"#fff");
    glow.addColorStop(.16,colour);
    glow.addColorStop(.4,colour+"50");
    glow.addColorStop(1,colour+"00");
    ctx.globalAlpha = .9 * fade;
    ctx.fillStyle = glow;
    ctx.fillRect(px-13,py-13,26,26);
  }
  function drawLights(progress, moving) {
    const lights = progress < 1 ? 1 : 4;
    const fadeOf = (at, j) => {
      if (!moving) return 1;
      return progress < 1 ? smooth((1-at)/.012) : smooth(Math.min(at, 1-at)/.012) * (j ? smooth(phase/.9) : 1);
    };
    ctx.globalCompositeOperation = "lighter";
    layer.paths.forEach((path,k) => {
      ctx.strokeStyle = colours[k];
      ctx.lineWidth = 1.65;
      ctx.lineCap = "round";
      for (let j=0;j<lights;j++) {
        const at = progress < 1 ? progress : (phase/48+j/lights)%1, fade = fadeOf(at, j);
        if (fade) drawLight(path, colours[k], at, fade);
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  function draw(progress = 1, moving = false) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const x = w / 2;
    const y = (get(".field-nav").offsetTop + 64) / 2;
    const size = Math.min(w * .78, get(".field-nav").offsetTop - 68);
    if (field.hidden) return drawNight(w, h, ratio);
    ctx.globalAlpha = 1;
    drawOrbit(progress, w, h, ratio, x, y, size);
    drawLights(progress, moving);
  }
  const gallery = document.querySelector(".rotunda");
  let museum;
  gallery.querySelector(".leave").onclick = () => gallery.close();
  let opener;
  const usable = target => target && target !== document.body && target.isConnected &&
    !target.closest("[hidden]") && target.getClientRects().length > 0;
  gallery.addEventListener("close", () => {
    if (gallery.open) return;
    const active = document.activeElement;
    const lost = !active || active === document.body;
    if (lost || gallery.contains(active)) {
      const target = [opener, get(".museum-entry")].find(usable);
      if (target) target.focus({ preventScroll: true });
      else if (!lost) active.blur();
    }
    opener = null;
  });
  let early;
  gallery.addEventListener("click", event => {
    const button = !museum && event.target.closest("button");
    if (!button) return;
    if (button.matches(".leave")) gallery.close();
    else early = button;
  });
  gallery.addEventListener("close", () => { early = undefined; });
  async function visit() {
    if (field.hidden || leaving || gallery.open) return;
    opener = document.activeElement;
    gallery.showModal();
    if (!entry && !returning) remember();
    cancelAnimationFrame(frame);
    try {
      const { createGallery } = await import("./rotunda.js?v=212c1ef946");
      if (field.hidden || !gallery.open) return;
      museum ??= createGallery(gallery, models, portrait, i => {
        gallery.close();
        select(i);
        canvas.scrollIntoView({ block: "center" });
      });
      museum();
      early?.click();
      early = undefined;
    } catch {
      if (field.hidden || !gallery.open) return;
      gallery.close();
      output.textContent = "Museum unavailable. Reload to try again.";
      output.scrollIntoView({ block: "center" });
    }
  }
  get(".museum-entry").onclick = visit;
  gallery.onclose = () => { if (!gallery.open) render(); };
  let entry = false, returning = false;
  const mark = { museum: performance.timeOrigin }, ours = () => history.state?.museum === mark.museum;
  function remember() {
    history.scrollRestoration = "manual";
    if (!ours()) history[history.state?.museum ? "replaceState" : "pushState"](mark, "");
    entry = true;
  }
  addEventListener("popstate", () => {
    if (returning) {
      returning = false;
      if (gallery.open) remember();
      else history.scrollRestoration = "auto";
      return;
    }
    if (!entry) {
      if (ours()) visit();
      return;
    }
    const beside = document.querySelector(".reader[open],.book[open],.terminal[open],.lab[open]");
    if (beside) {
      beside.querySelector(".reader-bar button:not([hidden]),.book-close,.terminal-close,.lab-close").click();
      remember();
      return;
    }
    entry = false;
    history.scrollRestoration = "auto";
    if (gallery.open) gallery.close();
  });
  gallery.addEventListener("close", () => {
    if (!entry || gallery.open) return;
    entry = false;
    returning = true;
    history.back();
  });
  let last = 0, start = 0, duration = 0;
  function tick(now) {
    frame = 0;
    const moving = !gallery.open && !field.hidden && !calm.matches && !paused && visible;
    if (moving && duration && !start) start = now;
    const progress = moving && duration ? smooth((now - start) / duration) : 1;
    if (moving && progress === 1) phase += Math.min(48, now - last) / 1000;
    last = now;
    draw(progress, moving);
    if (motion.hidden !== calm.matches) motion.hidden = calm.matches;
    if (moving) frame = requestAnimationFrame(tick);
  }
  function render() {
    cancelAnimationFrame(frame);
    motion.hidden = calm.matches;
    motion.textContent = paused ? "Play motion" : "Pause motion";
    tick(performance.now());
  }
  motion.onclick = () => { paused = !paused; duration = 0; render(); };
  calm.addEventListener("change", render);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    render();
  }).observe(canvas);
  function select(i) {
    index = i;
    const study = models.studies[i];
    root.dataset.study = String(i);
    get(".field-nav span").textContent = study.series;
    get(".field-nav strong").textContent = study.title;
    canvas.setAttribute("aria-label", study.title + ", 3D projection of " + study.series);
    angle.value = 0;
    const picker = document.querySelector(".emergence-studies");
    if (!picker.hidden) picker.querySelectorAll("button")[i].click();
    const entering = field.hidden;
    copy.hidden = true;
    field.hidden = false;
    if (entering) {
      canvas.removeAttribute("aria-hidden");
      canvas.setAttribute("role", "img");
      get(".scope-exit").focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    phase = 0;
    last = 0;
    start = 0;
    duration = entering ? 3700 : 2400;
    portrait(i);
    render();
  }
  let leaving = false, stamp = "";
  async function exit() {
    if (field.hidden || leaving || get("dialog")) return;
    leaving = true;
    const key = models.studies[index].key;
    if (!calm.matches) {
      output.textContent = "Logging out…";
      if (!await plate(4000)) {
        leave();
        return greet();
      }
      if (!calm.matches) return theatre("Shutting down Morningstar Unlimited", "Skip", 6, shutdown(key), greet, leave);
    }
    leave();
    greet();
  }
  const greet = () => get(".login").focus({ preventScroll: true });
  function leave() {
    leaving = false;
    mark.museum++;
    retire();
    morning(false);
    root.classList.remove("arriving");
    root.dispatchEvent(new Event("logout"));
    delete root.dataset.study;
    field.hidden = true;
    copy.hidden = false;
    canvas.setAttribute("aria-hidden", "true");
    canvas.removeAttribute("role");
    canvas.removeAttribute("aria-label");
    canvas.style.backgroundImage = "";
    get(".scope-copy noscript").before(terminal);
    commands.replaceChildren(...locked[0]);
    hints.replaceChildren(...locked[1]);
    command.placeholder = "login";
    output.textContent = "Connection to unlimited closed.\nLast login: " + stamp + " on ttys000. Type login to return.";
    window.scrollTo({ top: 0, behavior: "instant" });
    render();
  }
  get(".scope-exit").onclick = exit;
  root.addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.repeat && !field.hidden && !get("dialog")) exit();
  });
  get(".field-nav button").onclick = () => select((index + 2) % 3);
  get(".field-nav button:last-child").onclick = () => select((index + 1) % 3);
  function orient() {
    phase = 0;
    paused = true;
    duration = 0;
    render();
  }
  angle.oninput = orient;
  canvas.onpointerdown = event => {
    if (field.hidden || drag) return;
    canvas.setPointerCapture(event.pointerId);
    drag = [event.clientX, Number(angle.value), event.pointerId];
  };
  canvas.onpointermove = event => {
    if (drag?.[2] !== event.pointerId) return;
    angle.value = drag[1] + (event.clientX - drag[0]) * 360 / canvas.clientWidth;
    orient();
  };
  canvas.onlostpointercapture = event => { if (drag?.[2] === event.pointerId) drag = null; };
  const terminal = get(".console");
  const output = get("output");
  const commands = get(".commands");
  const hints = get(".hints");
  const locked = [[...commands.children], [...hints.children]];
  terminal.hidden = false;
  function hint(button) {
    for (const tip of hints.children) {
      tip.classList.toggle("active", tip.id === button?.getAttribute("aria-describedby"));
    }
  }
  commands.addEventListener("focusin", event => hint(event.target));
  commands.onpointerover = event => hint(commands.querySelector(":focus-visible") || event.target);
  commands.onpointerleave = () => hint(document.activeElement);
  commands.addEventListener("focusout", () => hint(null));
  const room = new Image();
  const tall = innerWidth / innerHeight < .84;
  function warmRoom() {
    if (!calm.matches && !room.src) room.src = "assets/emergence/workstation-" + (tall ? "tall" : "wide") + ".webp";
  }
  function plate(ms) {
    warmRoom();
    return new Promise(resolve => {
      const done = ready => {
        clearTimeout(timer);
        calm.removeEventListener("change", still);
        resolve(ready);
      };
      const still = () => { if (calm.matches) done(false); };
      const timer = setTimeout(() => done(false), ms);
      calm.addEventListener("change", still);
      room.decode().then(() => done(true), () => {
        if (!room.complete || !room.naturalWidth) room.removeAttribute("src");
        done(false);
      });
    });
  }
  root.addEventListener("pointerover", warmRoom, { once: true });
  command.addEventListener("focus", warmRoom);
  const swap = {
    h1: get(".scope-copy h1"), tagline: get(".tagline"), boot: get(".scope .boot"), motd: get(".motd"),
    host: get(".scope-bar .host").lastChild, label: get("form label"), theme: get(".scope-bar .theme b")
  };
  const owlcot = Object.fromEntries(Object.entries(swap).map(([k, el]) => [k, k === "host" || k === "h1" || k === "theme" ? el.textContent : el.innerHTML]));
  const ok = (text, rest = "") => '<div><span>[ <b>OK</b> ]</span> ' + text + (rest && ' <span class="dim">' + rest + "</span>") + "</div>";
  const morningstar = {
    h1: "Morningstar Unlimited",
    tagline: "dawn edition · studies in emergence",
    boot: '<div class="bar" aria-hidden="true">[<b>' + "█".repeat(30) + "</b>] 100%</div>" +
      ok("Morningstar Unlimited", "— museum of emergence") +
      ok('mounting <span class="path">/studies</span>', "(3 systems)") +
      ok("raising the morning star", "[dawn]"),
    motd: '<p><b>morningstar unlimited</b> <span class="dim">—</span> unlocked.</p><p>booting the museum…</p>',
    host: "morningstar@unlimited", label: "morningstar@unlimited:<span>~</span>$", theme: "dawn"
  };
  let bootLines = [];
  function morning(on) {
    const set = on ? morningstar : owlcot;
    if (on) root.dataset.tui = "morningstar";
    else delete root.dataset.tui;
    for (const [k, el] of Object.entries(swap)) {
      if (k === "host" || k === "h1" || k === "theme") el.textContent = set[k];
      else el.innerHTML = set[k];
    }
    tui = on ? starTui : owlTui;
    bootLines = [user + "~$ enter museum", ...[...swap.boot.children].filter(line => !line.matches(".bar"))
      .map(line => line.textContent.replace(/\s+/g, " ").trim())];
    render();
  }
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  let attempt = 0;
  function retire() {
    attempt++;
    root.classList.remove("unlocking");
    settle();
    dawnRise = 1;
  }
  async function unlock(id) {
    output.textContent = "[ OK ] welcome back, morningstar\n[ OK ] unlocking Morningstar Unlimited…";
    commands.replaceChildren();
    hints.replaceChildren();
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start", behavior: "smooth" });
    root.classList.add("unlocking");
    await pause(620);
    if (id !== attempt) return;
    dawnRise = 0;
    morning(true);
    await dawnSync(id);
  }
  const sync = document.createElement("div");
  sync.className = "dawn-sync";
  sync.setAttribute("aria-hidden", "true");
  sync.hidden = true;
  swap.boot.after(sync);
  let syncOwner = 0;
  function settle() {
    sync.hidden = true;
    sync.classList.remove("done");
  }
  function dawnSync(id, ms = 2300) {
    const cells = 18, start = performance.now();
    syncOwner = id;
    sync.innerHTML = '<div><span class="mark">✦</span> aligning to the morning star</div>' +
      '<div class="meter">[<b></b><i></i>] <span class="pct"></span></div>' +
      '<div class="dim">lumen <b class="lumen"></b> · venus <b class="venus"></b></div>';
    const [bar, rest, pct, lumen, venus] = ["b", "i", ".pct", ".lumen", ".venus"].map(s => sync.querySelector(s));
    sync.hidden = false;
    return new Promise(resolve => {
      let ended = false;
      const finish = () => {
        if (ended) return;
        ended = true;
        if (syncOwner !== id || id !== attempt) return resolve();
        dawnRise = 1;
        draw();
        root.classList.remove("unlocking");
        sync.classList.add("done");
        setTimeout(resolve, 300);
      };
      setTimeout(finish, ms + 400);
      function step(now) {
        if (ended) return;
        if (calm.matches || id !== attempt) return finish();
        const t = Math.max(0, Math.min(1, (now - start) / ms));
        const p = Math.round(100 * (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) / 2) * 2;
        const filled = Math.round(cells * p / 100);
        bar.textContent = "█".repeat(filled);
        rest.textContent = "░".repeat(cells - filled);
        pct.textContent = p + "%";
        lumen.textContent = p + "%";
        venus.textContent = p < 40 ? "low" : p < 100 ? "rising" : "risen";
        dawnRise = t;
        draw();
        if (t < 1) requestAnimationFrame(step);
        else finish();
      }
      requestAnimationFrame(step);
    });
  }
  let opening = false;
  async function login() {
    if (copy.hidden || opening || get("dialog")) return;
    loadSky();
    if (calm.matches) {
      handover = null;
      morning(true);
      return enter();
    }
    opening = true;
    handover = null;
    const id = ++attempt;
    try {
      const [, ready] = await Promise.all([unlock(id), plate(8000)]);
      if (!ready) throw new Error("no plate");
    } catch {
      retire();
      morning(true);
      return enter();
    } finally {
      opening = false;
    }
    if (id !== attempt) return;
    if (calm.matches) return enter();
    theatre("Starting Morningstar Unlimited", "Skip intro", 5.3, boot, enter, null, true);
    setTimeout(() => portrait(index), 120);
    warmMuseum();
  }
  let warmed = false;
  function warmMuseum() {
    if (warmed || navigator.connection?.saveData) return;
    warmed = true;
    import("./rotunda.js?v=212c1ef946").catch(() => {});
    fetch("assets/emergence/atrium.webp", { priority: "low" }).then(response => response.blob()).catch(() => {});
  }
  let g;
  function rect(x,y,w,h,color) {
    g.fillStyle = color;
    g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
  }
  function label(text,x,y,size,color) {
    g.font = "500 " + size + "px JetBrains Mono, monospace";
    g.textRendering = "geometricPrecision";
    g.fillStyle = color;
    g.fillText(text,x,y);
  }
  const owlTui = { prompt: "#4ade80", ok: "#4ade80", text: "#d8d4ce", dim: "#9ba4b2", accent: "#ffb86c", bright: "#ffd09b",
    path: "#67e8f9", spark: "#67e8f9", faint: "#2a303c", glow: "#ffb86c66", glass: ["#1a140ccc", "#05070966"] };
  const starTui = { prompt: "#c4b5fd", ok: "#fcd34d", text: "#eee8f8", dim: "#a8a0c5", accent: "#f9a8d4", bright: "#fde68a",
    path: "#fde68a", spark: "#c4b5fd", faint: "#2f2852", glow: "#f9a8d466", glass: ["#1b1035cc", "#07051a66"] };
  let tui = owlTui;
  const user = "morningstar@unlimited:";
  const glassRight = 118;
  function logLine(line, shown, x, y) {
    const typed = line.slice(0, Math.max(0, shown));
    if (!typed) return;
    g.textRendering = "geometricPrecision";
    let size = 9;
    for (let n = 0; n < 4; n++) {
      g.font = "500 " + size + "px JetBrains Mono, monospace";
      const fit = (glassRight - x) / g.measureText(line).width;
      if (fit >= 1) break;
      size *= fit;
    }
    const parts = line.startsWith(user + "~$")
      ? [[user, tui.prompt], ["~", tui.path], ["$", tui.prompt], [line.slice(user.length + 2), tui.text]]
      : line.startsWith("[ OK ]")
        ? [["[ ", tui.dim], ["OK", tui.ok], [" ]", tui.dim], [line.slice(6), tui.text]]
        : [[line, tui.text]];
    let at = x, left = typed.length;
    for (const [part, color] of parts) {
      if (left <= 0) break;
      const piece = part.slice(0, left);
      label(piece, at, y, size, color);
      at += g.measureText(piece).width;
      left -= part.length;
    }
    return at;
  }
  const cursor = (x, y, t) => { if (t%.9<.55) rect(x+1,y-7.4,4.6,9,tui.text); };
  function progress(filled, x, y, shown = filled) {
    label("[", x - 6, y + 8, 9, tui.dim);
    for (let n = 0; n < 24; n++) rect(x + n*8, y, 7, 8, n < filled ? tui.accent : tui.faint);
    label("]", x + 192, y + 8, 9, tui.dim);
    label(Math.floor(shown/24*100) + "%", x + 202, y + 8, 9, tui.dim);
  }
  const veil = document.createElement("div");
  veil.className = "dock-veil";
  let berth;
  function dock() {
    const html = document.documentElement;
    html.classList.add("measuring");
    const from = root.getBoundingClientRect();
    html.classList.remove("measuring");
    root.style.width = from.width + "px";
    root.classList.add("docked");
    root.before(veil);
    const now = root.getBoundingClientRect();
    berth = { x: from.left - now.left, y: from.top - now.top, left: now.left, top: now.top };
  }
  function place(k, dy, width, height, dark) {
    if (!berth) return;
    root.style.transformOrigin = (width/2 - berth.left) + "px " + (height/2 - berth.top) + "px";
    root.style.transform = "translateY(" + dy + "px) scale(" + k + ") translate(" + berth.x + "px," + berth.y + "px)";
    veil.style.opacity = dark;
  }
  function undock() {
    if (!berth) return;
    berth = null;
    veil.remove();
    root.classList.remove("docked");
    root.style.transform = root.style.transformOrigin = root.style.width = "";
  }
  function theatre(name, skip, length, paint, done, commit, docked) {
    const dialog = document.createElement("dialog");
    dialog.className = "departure";
    dialog.setAttribute("aria-label", name);
    dialog.innerHTML = '<canvas aria-hidden="true"></canvas><button type="button"></button>';
    const button = dialog.querySelector("button");
    button.textContent = skip;
    root.append(dialog);
    if (docked) dock();
    else dialog.classList.add("over");
    dialog.showModal();
    if (docked) dock();
    const display = dialog.querySelector("canvas");
    g = display.getContext("2d");
    const beginning = performance.now();
    let request;
    const change = () => {
      commit?.();
      commit = null;
    };
    function finish(event) {
      cancelAnimationFrame(request);
      calm.removeEventListener("change", finish);
      undock();
      change();
      dialog.close();
      dialog.remove();
      done();
      if (event && !calm.matches) get(".scope-screen").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
    }
    button.onclick = finish;
    dialog.oncancel = event => { event.preventDefault(); finish(event); };
    calm.addEventListener("change", finish);
    function scene(now) {
      const t = (now - beginning) / 1000;
      if (t >= length) return finish();
      const width = display.clientWidth, height = display.clientHeight;
      const ratio = Math.min(2, devicePixelRatio);
      const dw = Math.round(width*ratio), dh = Math.round(height*ratio);
      if (display.width !== dw || display.height !== dh) {
        display.width = dw;
        display.height = dh;
      }
      if (paint(t, width, height, ratio, change)) return finish();
      button.style.opacity = button.matches(":focus-visible") ? 1 : smooth(t/.6) * (1 - smooth((t-length+1.2)/.5));
      request = requestAnimationFrame(scene);
    }
    scene(beginning);
  }
  const iw = tall ? 405 : 1000, ih = tall ? 900 : 563;
  const cx = tall ? 202 : 503, cy = tall ? 451 : 192;
  const sx = tall ? 1.16 : 1.34, sy = tall ? 1.29 : 1.32;
  let filled = false;
  const unit = tall ? 405/841 : 1000/1672;
  const props = tall
    ? { led: [726,1327], lamp: [40,425,190], stars: [[338,167],[197,206],[479,138],[365,66],[565,57],[340,316]],
        rows: [[133,1488,49.6],[150,1513,49.2],[165,1531,46.5]], space: [298,1549,300], key: [44,24] }
    : { led: [1125,647], lamp: [80,262,250], stars: [[1271,46],[1289,193],[1386,30],[1447,121],[418,87],[1216,84]],
        rows: [[428,768,46.3],[441,789,45.9],[453,804,45.7]], space: [685,824,318], key: [40,19] };
  const letters = ["qwertyuiop","asdfghjkl","zxcvbnm"];
  const spot = ([x,y]) => [x*unit-cx, y*unit-cy];
  function bloom(x,y,r,color,alpha) {
    if (alpha <= 0) return;
    const light = g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);
    light.addColorStop(1,color.slice(0,7)+"00");
    g.globalAlpha = Math.min(1,alpha);
    g.fillStyle = light;
    g.fillRect(x-r,y-r,2*r,2*r);
  }
  function press(text, since, speed, t) {
    for (let n=0;n<text.length;n++) {
      const age = t-since-n/speed;
      if (age < 0 || age > .17) continue;
      const row = letters.findIndex(keys => keys.includes(text[n]));
      const wide = row < 0 ? props.space[2] : props.key[0], tallness = props.key[1];
      const x = row < 0 ? props.space[0] : props.rows[row][0]+letters[row].indexOf(text[n])*props.rows[row][2];
      const y = row < 0 ? props.space[1] : props.rows[row][1];
      const down = Math.sin(Math.PI*Math.min(1,age/.17));
      const [u,v] = spot([x-wide/2,y-tallness/2]), w = wide*unit, h = tallness*unit;
      g.globalAlpha = 1;
      g.drawImage(room,x-wide/2,y-tallness/2,wide,tallness,u,v+2.1*down,w,h);
      g.globalAlpha = .34*down;
      g.fillStyle = "#1a0d05";
      g.fillRect(u,v,w,h+2.1*down);
    }
    g.globalAlpha = 1;
  }
  function camera(width, height, ratio, push, drift, scene = {}) {
    const { spill, typing, busy = 0, t = 0, inside = 0, open = 0, band = 92 } = scene;
    const cover = Math.max(width/iw,height/ih);
    const end = Math.max(width/(sx*218),height/(sy*148));
    const base = cover * (1 + .1*drift), dockZoom = Math.max(width/(sx*200),height/(sy*134));
    const zoom = inside ? base * Math.pow(dockZoom/base,inside) : base * Math.pow(end/(cover*1.1),push);
    const rest = Math.max(-height*.16,(cy-ih/2)*cover);
    const centerY = height/2 + rest*(inside ? (dockZoom-zoom)/(dockZoom-base) : 1-push);
    filled = zoom*sx*118 >= width/2 && centerY - zoom*sy*78 <= 0 && centerY + zoom*sy*80 >= height;
    if (berth) place(zoom/dockZoom, centerY-height/2, width, height, inside < 1 ? smooth((1-inside)/.16) : 0);
    g.setTransform(ratio*zoom,0,0,ratio*zoom,Math.round(width*ratio)/2,centerY*ratio);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.shadowBlur = 0;
    g.globalAlpha = 1;
    g.drawImage(room,-cx,-cy,iw,ih);
    if (zoom < cover*2.2) {
      if (typing) press(typing.text, typing.since, typing.speed, t);
      g.globalCompositeOperation = "screen";
      const [lx,ly] = spot(props.lamp);
      bloom(lx,ly,props.lamp[2]*unit,"#ffb35c",.13+.035*Math.sin(t*2.3)+.02*Math.sin(t*7.1));
      props.stars.forEach((star,n) => bloom(...spot(star),3.4,"#dcebff",.55*Math.max(0,Math.sin(t*(1.3+n*.37)+n*2.1))));
      const [px,py] = spot(props.led);
      bloom(px,py,13,"#8dff5a",busy ? .35+.6*(Math.sin(t*41)*Math.sin(t*23+1)>.1) : .22);
      g.globalCompositeOperation = "source-over";
    }
    if (spill) {
      g.globalCompositeOperation = "screen";
      g.save();
      g.scale(1,.86);
      bloom(0,0,265,spill[0],spill[1]*.5);
      bloom(0,250,190,spill[0],spill[1]*.22);
      g.restore();
      g.globalCompositeOperation = "source-over";
    }
    g.globalAlpha = 1;
    g.scale(sx,sy);
    g.save();
    g.beginPath();
    g.moveTo(-108,-84);
    g.bezierCurveTo(-75,-93,75,-93,108,-84);
    g.quadraticCurveTo(124,-81,126,-62);
    g.bezierCurveTo(131,-24,131,32,126,65);
    g.quadraticCurveTo(124,84,106,87);
    g.bezierCurveTo(55,92,-55,92,-106,87);
    g.quadraticCurveTo(-124,84,-126,65);
    g.bezierCurveTo(-131,25,-131,-24,-126,-62);
    g.quadraticCurveTo(-124,-81,-108,-84);
    g.clip();
    if (open > 0) {
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = open;
      g.fillStyle = "#000";
      g.fillRect(-132,-band,264,band*2);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1-smooth((inside-.55)/.45);
      g.strokeStyle = "#04030a59";
      for (const line of [16,9,4]) {
        g.lineWidth = line;
        g.stroke();
      }
    }
    g.globalAlpha = 1-open;
    const glass = g.createRadialGradient(0,0,0,0,0,125);
    glass.addColorStop(0,tui.glass[0]);
    glass.addColorStop(1,tui.glass[1]);
    rect(-130,-92,260,184,glass);
    g.globalAlpha = 1;
    return zoom;
  }
  function raster(t, alpha) {
    if (alpha <= 0) return;
    g.globalAlpha = alpha;
    for (let j=-92;j<92;j+=3) rect(-130,j,260,1,"#0003");
    const y = (t*74)%250-125, roll = g.createLinearGradient(0,y-26,0,y+26);
    roll.addColorStop(0,"#fff0");
    roll.addColorStop(.5,"#ffffff0b");
    roll.addColorStop(1,"#fff0");
    g.fillStyle = roll;
    g.fillRect(-130,y-26,260,52);
  }
  function beam(reach, alpha, color) {
    g.globalAlpha = alpha;
    g.shadowColor = color;
    g.shadowBlur = 14;
    rect(-reach-1,-.8,reach*2+2,1.6,"#fffdf6");
    rect(-reach-1,-.8,reach*2+2,1.6,"#fffdf6");
    g.shadowBlur = 0;
  }
  function bootLog(t) {
    const lines = bootLines, prompt = user.length + 2;
    for (let n=0;n<lines.length;n++) {
      const shown = n ? Math.floor((t-1.02-.1*n)*190) : prompt+1+Math.floor((t-.5)*22);
      const at = logLine(lines[n],shown,-111,-62+n*15);
      if (!n && shown < lines[0].length) cursor(at,-62,t < .5 ? t : 0);
    }
  }
  function fill(t, plate, push, across, down) {
    const count = Math.min(24, Math.floor(26*smooth((t-1.3)/.66)));
    progress(0, -111, -6, count);
    g.shadowBlur = 0;
    if (t > 1.95 && plate) picture(t, plate, push, across, down);
    scatter(t, count);
  }
  function picture(t, plate, push, across, down) {
    g.globalAlpha = smooth((t-2.26)/1.48);
    g.imageSmoothingEnabled = false;
    const sw = Math.max(260*(1-push),across), sh = Math.max(184*(1-push),down);
    g.drawImage(plate,-sw/2,-sh/2,sw,sh);
  }
  function scatter(t, count) {
    let bits = 183;
    const next = () => (bits = bits*16807 % 2147483647) / 2147483647;
    for (let n=0;n<count;n++) {
      for (let j=0;j<16;j++) {
        const u = smooth((t-1.98-n*.014-next()*.19)/1.13);
        const bx = -111+n*8+(j%4)*1.75, by = -6+Math.floor(j/4)*2;
        const dx = next()*256-128, dy = next()*178-89;
        g.globalAlpha = 1 - smooth((u-.64)/.36);
        const lift = Math.sin(u*Math.PI) * (n%2 ? 13 : -13);
        rect(bx+(dx-bx)*u,by+(dy-by)*u+lift,2,2,u<.22 ? tui.accent : j%2 ? tui.bright : tui.spark);
      }
    }
  }
  const landed = 1.1;
  let handover;
  function boot(t, width, height, ratio, view) {
    const reversing = view instanceof HTMLCanvasElement, push = smooth((t-2.85)/2.44);
    const [inside, open] = reversing ? [0,0] : [1-smooth(t/landed), 1-smooth((t-.62)/(landed-.62))];
    const lit = smooth((t-2.3)/1.2);
    const zoom = camera(width, height, ratio, push, smooth(t/3.1), {
      spill: [lit>.5 ? "#7d74ff" : "#a884ff", .5+.35*lit+.05*Math.sin(t*19)], inside, open, t,
      typing: { text: "enter museum", since: .5, speed: 22 }, busy: t>1.15 && t<2
    });
    if (!reversing && berth && open <= 0) {
      undock();
      settle();
    }
    g.shadowColor = tui.glow;
    g.shadowBlur = 4;
    g.globalAlpha = (1 - smooth((t-1.95)/.83)) * (1-open);
    if (!reversing && t < 3.15) bootLog(t);
    if (t > 1.3) fill(t, reversing ? view : sky.naturalWidth && sky, push, width/(zoom*sx), height/(zoom*sy));
    raster(t, (1-smooth((t-3.2)/1.1)) * (1-inside));
    g.restore();
    g.globalAlpha = 1;
    const done = t >= 4.3 && filled;
    if (!reversing) handover = done ? {t,width,height} : null;
    return done;
  }
  const off = 3.62, dark = 4.3, wake = 4.42, dive = 4.72;
  const black = "#04050b";
  function logoutLog(t, lines) {
    g.shadowColor = tui.glow;
    g.shadowBlur = 4;
    for (let n=0;n<lines.length;n++) {
      const shown = n ? Math.floor((t-2.42-.17*n)*150) : user.length+3+Math.floor((t-2.08)*18);
      const at = logLine(lines[n],shown,-111,-62+n*15);
      if (!n && shown < lines[0].length) cursor(at,-62,0);
    }
    progress(Math.max(0, 24 - Math.floor(26*smooth((t-2.5)/.8))), -111, -6);
    logLine("[ OK ] returning to Owlcot",Math.floor((t-3.18)*150),-111,30);
    if (t > 2.3) {
      const eyes = t > 3.4 ? "(-,-)" : "(O,O)";
      [" ,_,", eyes, "(   )", '-"---"-'].forEach((row,n) => label(row,66 + (n === 3 ? -5 : 0),44+n*10,9,n === 1 ? owlTui.accent : owlTui.text));
    }
    g.shadowBlur = 0;
    raster(t, smooth((t-.9)/1.2));
  }
  function powerOff(t, squeeze) {
    g.globalAlpha = 1;
    const half = Math.max(.8, 92*(1-squeeze));
    rect(-130,-half,260,half*2,"rgba(236,228,255," + .8*squeeze**3 + ")");
    rect(-130,-92,260,92-half,black);
    rect(-130,half,260,92-half,black);
    if (squeeze >= 1) {
      rect(-130,-92,260,184,black);
      const line = smooth((t-off-.3)/.22);
      beam(128*(1-line), 1-smooth((t-off-.46)/.2), "#c4b5fd");
      bloom(0,0,20*(1-line)+7,"#d9ccff",.5*(1-smooth((t-off-.4)/.3)));
    }
  }
  function powerOn(t, waking) {
    const line = smooth((t-wake)/.16), half = 1+91*waking;
    g.globalAlpha = 1;
    rect(-130,-92,260,92-half,black);
    rect(-130,half,260,92-half,black);
    g.globalAlpha = (1-waking)**2;
    rect(-128*line,-half,256*line,half*2,"#ffe3b8");
    beam(128*line, (1-waking)**2, "#ffb86c");
  }
  function shutdown(key) {
    const shot = document.createElement("canvas");
    let end;
    const start = (width, height) => handover?.width === width && handover.height === height ? handover.t : 5.29;
    if (canvas.width && canvas.height) {
      shot.width = canvas.width;
      shot.height = canvas.height;
      const s = shot.getContext("2d");
      if (sky.naturalWidth) s.drawImage(sky,0,0,shot.width,shot.height);
      s.drawImage(canvas,0,0);
    }
    const lines = ["morningstar@unlimited:~$ logout","[ OK ] saved place: " + key,"[ OK ] unmounting /studies","[ OK ] Morningstar Unlimited locked"];
    return (t, width, height, ratio, commit) => {
      end ??= start(width, height);
      if (t < 2) return void boot(end+(1.96-end)*t/2,width,height,ratio,shot);
      if (t >= dark && commit) {
        commit();
        if (!berth) dock();
      }
      const squeeze = smooth((t-off)/.3), waking = smooth((t-wake-.14)/.36);
      const inside = smooth((t-dive)/1.2), awake = t >= wake;
      const tubeLight = awake ? [ "#ffb86c", .55*waking ] : ["#a884ff", .5*(1-squeeze)+.35*squeeze*(1-smooth((t-off-.3)/.4))];
      camera(width,height,ratio,0,smooth(Math.max(0,1.96-(t-2))/3.1), {
        spill: tubeLight, t, busy: t<3, typing: { text: "logout", since: 2.08, speed: 18 },
        inside, open: awake ? waking*(.93+.07*inside) : 0, band: 1+91*waking
      });
      if (t < off+.32) logoutLog(t, lines);
      if (squeeze > 0 && !awake) powerOff(t, squeeze);
      if (awake && waking < 1) powerOn(t, waking);
      if (awake) raster(t, .8*(1-inside)*waking);
      g.restore();
      g.globalAlpha = 1;
      return inside >= 1;
    };
  }
  const clock = root.querySelector(".scope-bar .clock");
  if (clock) {
    const tick = () => {
      const now = new Date();
      clock.dateTime = now.toISOString();
      clock.textContent = clockText(now) + " CT";
    };
    tick();
    setInterval(tick, 1000);
  }
  let bound = location.hash === "#museum";
  let arrival;
  function enter() {
    if (copy.hidden) return;
    settle();
    warmMuseum();
    root.dispatchEvent(new Event("login"));
    if (sky.naturalWidth) canvas.style.backgroundImage = "url(" + sky.src + ")";
    if (!calm.matches) {
      root.classList.add("arriving");
      clearTimeout(arrival);
      arrival = setTimeout(() => root.classList.remove("arriving"), 2200);
    }
    get(".field-controls a").href = "#emergence-heading";
    select(index);
    const now = new Date();
    const date = new Intl.DateTimeFormat("en-US", {
      timeZone: museumZone, weekday:"short", month:"short", day:"numeric"
    });
    stamp = date.format(now) + " " + clockText(now) + " CT";
    root.append(terminal);
    command.placeholder = "help";
    output.textContent = "Type ls for the studies or help for commands.";
    commands.replaceChildren();
    hints.replaceChildren();
    const shortcuts = [
      ["help", "List the commands."],
      ["museum", "Enter the museum."],
      ["ls", "List the studies."],
      ...models.studies.map(study => [study.key, "Open " + study.title + "."]),
      ["rotate 45", "Turn the view to 45°."],
      ["math", "Show this study’s equations."],
      ["logout", "Log out and return to Owlcot."]
    ];
    for (const [name, description] of shortcuts) {
      const button = document.createElement("button");
      const tip = document.createElement("span");
      tip.id = "tip-" + name.split(" ")[0];
      tip.setAttribute("role", "tooltip");
      tip.textContent = description;
      button.type = "button";
      button.dataset.run = button.textContent = name;
      button.setAttribute("aria-describedby", tip.id);
      commands.append(button);
      hints.append(tip);
    }
    document.querySelectorAll(".emergence-studies button").forEach((button, i) => {
      button.addEventListener("click", () => { if (i !== index) select(i); });
    });
    if (bound) visit();
    bound = false;
  }
  function run(text) {
    const name = text.trim().toLowerCase().replace("ö", "o");
    command.value = "";
    if (field.hidden) {
      if (name === "login") return login();
      output.textContent = (name === "help" ? "" : "Locked. ") +
        "Type login to begin. No password needed.";
      return;
    }
    if (name === "museum") return visit();
    const i = models.studies.findIndex(study => study.key === name.replace(/^open +/, ""));
    if (i >= 0) {
      select(i);
      output.textContent = models.studies[i].title + " · Type math for the equations.";
      canvas.scrollIntoView({ block: "center" });
    } else if (name === "ls") {
      output.textContent = models.studies.map(study => study.key + "  /  " + study.title).join("\n");
    } else if (name === "help") {
      output.textContent = "museum  enter the museum\nls  list the studies\nopen <name>  open a study, e.g. open neuron\nrotate <degrees>  set the angle, −180 to 180\nmath  show the equations\nlogout  return to Owlcot";
    } else if (name === "logout") {
      exit();
    } else if (name === "math") {
      const method = document.querySelector(".emergence-method");
      method.open = true;
      method.querySelector("summary").focus();
      method.scrollIntoView({ block: "center" });
      output.textContent = "The equations are open below.";
    } else if (/^rotate +-?\d+$/.test(name) && Math.abs(Number(name.split(/ +/)[1])) <= 180) {
      angle.value = Number(name.split(/ +/)[1]);
      orient();
      output.textContent = "Viewing angle " + angle.value + "°";
      canvas.scrollIntoView({ block: "center" });
    } else {
      output.textContent = "Unknown command. Type help for commands.";
    }
  }
  commands.onclick = event => {
    if (event.target.dataset.run) run(event.target.dataset.run);
  };
  get("form").onsubmit = event => {
    event.preventDefault();
    run(command.value);
  };
  new ResizeObserver(render).observe(canvas);
  render();
  if (bound) login();
});
