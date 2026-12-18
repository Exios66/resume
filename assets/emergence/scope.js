// The prompt is a local study picker, never a shell. The owl and palette nod to Owlcot.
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
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  let index = models.DEFAULT_STUDY;
  let frame, drag;
  const cache = new Map();

  // Center the three state variables independently for this qualitative view.
  // Keep time order and use the same scales across both Lorenz trajectories.
  function portrait(i) {
    if (cache.has(i)) return cache.get(i);
    const model = models.studies[i];
    const paths = model.seeds.map(seed => models.integrate(model, seed));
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

  function draw(progress = 1) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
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
    let seed = 743;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    ctx.fillStyle = "#d2f9ff";
    for (let n = 0; n < w * h / 420; n++) {
      const r = .35 + random() ** 5 * 1.6;
      ctx.globalAlpha = random() * .54;
      ctx.fillRect(random() * w, random() * h, r, r);
    }
    if (field.hidden) {
      // A crescent above the pines, in the same dark forest as the journal.
      const small = matchMedia("(max-width: 800px)").matches;
      const mx = w * (small ? .83 : .74);
      const my = small ? get("h1").offsetTop + get("h1").offsetHeight / 2 : h * .31;
      const radius = Math.min(w * .078, 57);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffd596";
      ctx.shadowColor = "#ffb867";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      const cut = Math.acos(.32), diagonal = -Math.PI / 4;
      ctx.arc(mx, my, radius, diagonal + cut, diagonal - cut + 2 * Math.PI);
      const shift = radius * .64 / Math.SQRT2;
      ctx.arc(mx + shift, my - shift, radius, diagonal - Math.PI + cut, diagonal - Math.PI - cut, true);
      ctx.fill();
      ctx.shadowBlur = 0;
      for (let layer = 0; layer < 4; layer++) {
        ctx.fillStyle = ["#20394a", "#142b39", "#0d1d29", "#050a12"][layer];
        for (let j = 0; j < w + 70; j += 5 + random() * 11) {
          const rise = small ? .19 : .13 + .5 * Math.max(0, (j / w - .3) / .7);
          const height = h * rise * (1 - layer * .19) * (.58 + random() * .42);
          ctx.beginPath();
          ctx.rect(j - 1, h - height, 2, height);
          for (let k = 1; k <= 22; k++) {
            const v = k / 22;
            const breadth = height * (.01 + .135 * v) * (.55 + random() * .45);
            const tip = h - height * (1 - v);
            ctx.moveTo(j, tip - height * .12);
            ctx.lineTo(j - breadth, tip);
            ctx.lineTo(j, tip - height * .035);
            ctx.lineTo(j + breadth, tip);
          }
          ctx.fill();
        }
      }
      return;
    }
    ctx.globalCompositeOperation = "lighter";
    if (progress < 1) {
      for (let n = 0; n < 950; n++) {
        const theta = random() * 2 * Math.PI;
        const distance = (random() ** 2 + .01) * Math.max(w, h) * progress;
        const dx = Math.cos(theta) * distance, dy = Math.sin(theta) * distance;
        ctx.strokeStyle = n % 4 ? "#91edff" : "#ffd498";
        ctx.globalAlpha = Math.sin(progress * Math.PI) * random();
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + dx, y + dy);
        ctx.lineTo(x + dx * 1.25, y + dy * 1.25);
        ctx.stroke();
      }
    }
    const yaw = Number(angle.value) * Math.PI / 180 + (1 - progress) * 1.4;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    portrait(index).forEach((path, k) => {
      const color = k ? "#ffa967" : "#5bdeff";
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.beginPath();
      for (let n = 0; n < path.length; n++) {
        const [a, b, c] = path[n];
        const depth = a * sin + c * cos;
        const scale = size * (1 + depth * .17);
        const px = x + (a * cos - c * sin) * scale;
        const py = y - (b * .88 + depth * .14) * scale;
        ctx.lineTo(px, py);
        if (n % 3 === 0) {
          ctx.globalAlpha = .13 + random() * .34;
          const spread = 1 + random() ** 4 * size * (.055 + (1 - progress) * .48);
          ctx.fillRect(px + (random() - .5) * spread, py + (random() - .5) * spread, 1.25, 1.25);
        }
      }
      for (const [width, opacity] of [[7, .035], [2, .08], [.65, .57]]) {
        ctx.globalAlpha = opacity;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function render() {
    if (!frame) draw();
  }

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
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
    }
    cancelAnimationFrame(frame);
    const start = performance.now();
    const duration = entering ? 1850 : 750;
    function animate(now) {
      const progress = calm.matches ? 1 : Math.min(1, (now - start) / duration);
      draw(progress);
      frame = progress < 1 ? requestAnimationFrame(animate) : 0;
    }
    animate(start);
  }

  function exit() {
    location.replace(location.pathname);
  }

  get(".scope-exit").onclick = exit;
  root.addEventListener("keydown", event => {
    if (event.key === "Escape" && !field.hidden) exit();
  });
  get(".field-nav button").onclick = () => select((index + 2) % 3);
  get(".field-nav button:last-child").onclick = () => select((index + 1) % 3);
  angle.oninput = render;
  canvas.onpointerdown = event => {
    if (field.hidden) return;
    canvas.setPointerCapture(event.pointerId);
    drag = [event.clientX, Number(angle.value)];
  };
  canvas.onpointermove = event => {
    if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
    angle.value = drag[1] + (event.clientX - drag[0]) * 360 / canvas.clientWidth;
    render();
  };
  canvas.onlostpointercapture = () => { drag = null; };
  const terminal = get(".console");
  const output = get("output");
  const commands = get(".commands");
  const hints = get(".hints");
  terminal.hidden = false;

  function hint(button) {
    for (const tip of hints.children) {
      tip.classList.toggle("active", tip.id === button?.getAttribute("aria-describedby"));
    }
  }
  commands.onfocusin = event => hint(event.target);
  commands.onpointerover = event => hint(event.target);
  commands.onpointerleave = () => hint(document.activeElement);
  commands.onfocusout = () => hint(null);

  function login() {
    if (copy.hidden) return;
    root.dispatchEvent(new Event("login"));
    get(".field-controls a").href = "#emergence-heading";
    select(models.DEFAULT_STUDY);
    root.append(terminal);
    command.placeholder = "help";
    output.textContent = "Type ls to list the studies, or help for commands.";
    commands.replaceChildren();
    hints.replaceChildren();
    const shortcuts = [
      ["help", "Show the command guide."],
      ["ls", "List study names and their short commands."],
      ...models.studies.map(study => [study.key, "Open " + study.title + "."]),
      ["rotate 45", "Set the viewing angle to 45 degrees."],
      ["math", "Read the equations for the current study."],
      ["logout", "Return to the Owlcot login prompt."]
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
  }

  function run(text) {
    const name = text.trim().toLowerCase().replace("ö", "o");
    command.value = "";
    if (field.hidden) {
      if (name === "login") return login();
      output.textContent = (name === "help" ? "" : "Locked. ") +
        "Type login and press Enter to step through the terminal. No password needed.";
      return;
    }
    const i = models.studies.findIndex(study => study.key === name.replace(/^open +/, ""));
    if (i >= 0) {
      select(i);
      output.textContent = models.studies[i].title + " · Type math for the equations.";
      canvas.scrollIntoView({ block: "center" });
    } else if (name === "ls") {
      output.textContent = models.studies.map(study => study.key + "  /  " + study.title).join("\n");
    } else if (name === "help") {
      output.textContent = "ls  List studies\nopen <name>  Try open neuron, or just neuron\nrotate <degrees>  Set the angle from −180 to 180\nmath  Open equations and method\nlogout  Return to the terminal";
    } else if (name === "logout") {
      exit();
    } else if (name === "math") {
      const method = document.querySelector(".emergence-method");
      method.open = true;
      method.querySelector("summary").focus();
      method.scrollIntoView({ block: "center" });
    } else if (/^rotate +-?\d+$/.test(name) && Math.abs(Number(name.split(/ +/)[1])) <= 180) {
      angle.value = Number(name.split(/ +/)[1]);
      render();
      output.textContent = "Viewing angle " + angle.value + "°";
      canvas.scrollIntoView({ block: "center" });
    } else {
      output.textContent = "Unknown command or argument. Type help for usage.";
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
});
