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

  // Low-resolution sky texture. Sample the gas at several scales, then quantize
  // brightness to a small palette. The background never changes the model data.
  const sky = document.createElement("canvas");
  function paintSky(w, h, random) {
    const width = Math.round(w / 3), height = Math.round(h / 3);
    if (sky.width === width && sky.height === height) return;
    sky.width = width;
    sky.height = height;
    const g = sky.getContext("2d");
    const grid = Float32Array.from({ length: 65536 }, random);
    function noise(u, v) {
      const i = Math.floor(u), j = Math.floor(v);
      const a = u - i, b = v - j;
      const at = (x, y) => grid[(x & 255) + 256 * (y & 255)];
      return (1 - b) * ((1 - a) * at(i,j) + a * at(i+1,j)) +
        b * ((1 - a) * at(i,j+1) + a * at(i+1,j+1));
    }
    const violet = ["#030410","#080925","#121139","#251750","#402273","#643394","#ac509f","#ed95be"];
    const blue = ["#030410","#060c28","#101b42","#132e61","#19467a","#216999","#5cabce","#c5f4ff"];
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        const u = i / width, v = j / height;
        const a = i / 50, b = j / 50;
        const gas = .48 * noise(a,b) + .28 * noise(a*2,b*2) +
          .15 * noise(a*5,b*5) + .09 * noise(a*11,b*11);
        const band = Math.abs(v - .76 + .68 * u + .35 * (noise(a*.55,b*.55) - .5));
        const halo = Math.min(1, Math.hypot((u-.5)*3, (v-.4)*2));
        const light = (gas * 12 - 2.9 - 10 * band + random() * 1.3) * (.26 + halo);
        const palette = u + .6 * noise(a*.43,b*.43) > .79 ? violet : blue;
        g.fillStyle = palette[Math.min(7, Math.max(0, Math.floor(light)))];
        g.fillRect(i,j,1,1);
      }
    }
    for (let i = 0; i < width * height / 65; i++) {
      const px = Math.floor(random()*width), py = Math.floor(random()*height);
      g.fillStyle = ["#525487","#8088ba","#435e8f","#f5d8eb"][i%4];
      g.fillRect(px,py,1,1);
      if (i%61 === 0) {
        g.fillRect(px-1,py,3,1);
        g.fillRect(px,py-1,1,3);
        g.fillStyle = "white";
        g.fillRect(px,py,1,1);
      }
    }
    // An oblique ring passes behind the far hemisphere and in front of the near one.
    const r = Math.max(6, Math.floor(Math.min(width,height) * .053));
    const cx = Math.floor(width*.83), cy = Math.floor(height*.19);
    for (let y = -2*r; y <= 2*r; y++) for (let x = -3*r; x <= 3*r; x++) {
      const d = Math.hypot(x,y) / r, row = .4*x + y;
      const ring = Math.hypot(x-.4*y, row*4.8) / r;
      if (ring > 1.62 && ring < 2.45 && (d > 1 || row > 0)) {
        g.fillStyle = ring < 1.85 ? "#f7b581" : ring < 2.12 ? "#683167" : "#bd6690";
      } else if (d <= 1) {
        const light = Math.sqrt(1 - d*d)*.55 - (x+y)*.48/r + .1*Math.cos(row);
        g.fillStyle = ["#140d31","#38194e","#6d2f68","#b55277","#fa936f","#ffe2a3"][Math.max(0,Math.min(5,Math.floor(light*5)))];
      } else continue;
      g.fillRect(cx+x,cy+y,1,1);
    }
  }

  let phase = 0, paused = false, visible = true;
  const motion = get(".motion");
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
    for (let n = 0; field.hidden && n < w * h / 420; n++) {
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
    ctx.globalAlpha = 1;
    paintSky(w, h, random);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sky, 0, 0, w, h);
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
    const yaw = .55 * Math.sin(phase * .32) + Number(angle.value) * Math.PI / 180 + (1 - progress) * 1.4;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    portrait(index).forEach((path, k) => {
      const color = k ? "#ffa967" : "#5bdeff";
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.beginPath();
      const stride = Math.max(1, Math.floor(path.length / 4500));
      for (let n = 0; n < path.length; n += stride) {
        const [a, b, c] = path[n];
        const depth = a * sin + c * cos;
        const scale = size * (1 + depth * .17) * (.04 + .96 * (1 - (1-progress) ** 2));
        const px = x + (a * cos - c * sin) * scale;
        const py = y - (b * .88 + depth * .14) * scale;
        ctx.lineTo(px, py);
        const pulse = (n / path.length * 12 - phase * .6 + 100) % 1;
        if (pulse < .044) {
          ctx.globalAlpha = 1 - pulse / .044;
          ctx.fillRect(px-1,py-1,3,3);
        }
        if (n % 2 === 0) {
          ctx.globalAlpha = .13 + random() * .34;
          const spread = 1 + random() ** 4 * size * (.055 + (1 - progress) * .48);
          ctx.fillRect(px + (random() - .5) * spread, py + (random() - .5) * spread, 1.25, 1.25);
        }
      }
      for (const [width, opacity] of [[6, .035], [1, .48]]) {
        ctx.globalAlpha = opacity;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  let last = 0, start = 0, duration = 0;
  function tick(now) {
    frame = 0;
    const moving = !field.hidden && !calm.matches && !paused && visible;
    if (moving && last && now - last < 1000 / 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    if (moving) phase += Math.min(64, now - last) / 1000;
    last = now;
    draw(moving && duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1);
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
    start = performance.now();
    duration = entering ? 1850 : 750;
    render();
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
  function orient() {
    phase = 0;
    paused = true;
    duration = 0;
    render();
  }
  angle.oninput = orient;
  canvas.onpointerdown = event => {
    if (field.hidden) return;
    canvas.setPointerCapture(event.pointerId);
    drag = [event.clientX, Number(angle.value)];
  };
  canvas.onpointermove = event => {
    if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
    angle.value = drag[1] + (event.clientX - drag[0]) * 360 / canvas.clientWidth;
    orient();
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
  commands.addEventListener("focusin", event => hint(event.target));
  commands.onpointerover = event => hint(commands.querySelector(":focus-visible") || event.target);
  commands.onpointerleave = () => hint(document.activeElement);
  commands.addEventListener("focusout", () => hint(null));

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
      orient();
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
