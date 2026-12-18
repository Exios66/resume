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
  const calm = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");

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

  const sky = new Image();
  const layer = document.createElement("canvas");
  const ink = layer.getContext("2d");
  function loadSky() {
    const aspect = innerWidth < innerHeight ? "tall" : "wide";
    if (sky.dataset.aspect === aspect) return;
    sky.dataset.aspect = aspect;
    sky.src = "assets/emergence/sky-" + aspect + ".webp";
  }
  sky.onload = () => { canvas.style.backgroundImage = "url(" + sky.src + ")"; };
  window.addEventListener("resize", () => { if (sky.src) loadSky(); });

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
    // Leave the projected orbit in a persistent layer. The only moving marks
    // after the reveal are the leading samples and their short fading wakes.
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
    const colours = ["#66edff","#ffae70"];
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
    ctx.globalCompositeOperation = "lighter";
    layer.paths.forEach((path,k) => {
      const colour = colours[k];
      const count = path.length-1;
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.65;
      ctx.lineCap = "round";
      // Trace forward in model time. Never join the last sample to the first.
      const lights = progress < 1 ? 1 : 4;
      for (let j=0;j<lights;j++) {
        const pos = (progress < 1 ? progress : (phase/48+j/lights)%1) * count;
        const end = Math.floor(pos);
        const a = path[end], b = path[Math.min(end+1,count)];
        const px = a[0]+(b[0]-a[0])*(pos-end);
        const py = a[1]+(b[1]-a[1])*(pos-end);
        for (let n=0;n<12;n++) {
          const hi = end-n*5;
          if (hi<=0) break;
          ctx.globalAlpha = (1-n/12)**2 * .8;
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
        ctx.globalAlpha = .9;
        ctx.fillStyle = glow;
        ctx.fillRect(px-13,py-13,26,26);
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  let last = 0, start = 0, duration = 0;
  function tick(now) {
    frame = 0;
    const moving = !field.hidden && !calm.matches && !paused && visible;
    const progress = moving && duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
    if (moving && progress === 1) phase += Math.min(48, now - last) / 1000;
    last = now;
    draw(progress);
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
    duration = entering ? 3700 : 2400;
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

  // The computer and the night outside its window are drawn on a coarse pixel grid.
  // The screen is the camera's destination. No study is mounted during the boot.
  function login() {
    if (copy.hidden || get("dialog")) return;
    loadSky();
    if (calm.matches) return enter();
    const dialog = document.createElement("dialog");
    dialog.className = "departure";
    dialog.setAttribute("aria-label", "Starting Owlcot");
    dialog.innerHTML = '<canvas aria-hidden="true"></canvas><button type="button">Skip intro</button>';
    root.append(dialog);
    dialog.showModal();
    const display = dialog.querySelector("canvas");
    const g = display.getContext("2d");
    const beginning = performance.now();
    let request;
    function finish() {
      cancelAnimationFrame(request);
      calm.removeEventListener("change", finish);
      dialog.close();
      dialog.remove();
      enter();
    }
    dialog.querySelector("button").onclick = finish;
    dialog.oncancel = event => { event.preventDefault(); finish(); };
    calm.addEventListener("change", finish);

    const smooth = v => {
      const u = Math.max(0, Math.min(1, v));
      return u * u * (3 - 2 * u);
    };
    function rect(x,y,w,h,color) {
      g.fillStyle = color;
      g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
    }
    function shade(x,y,w,h,top,bottom) {
      const gradient = g.createLinearGradient(x,y,x,y+h);
      gradient.addColorStop(0,top);
      gradient.addColorStop(1,bottom);
      rect(x,y,w,h,gradient);
    }
    function label(text,x,y,size,color) {
      g.font = "bold " + size + "px monospace";
      g.fillStyle = color;
      g.fillText(text,x,y);
    }

    function scene(now) {
      const t = (now - beginning) / 1000;
      if (t >= 5.3) return finish();
      const width = display.clientWidth, height = display.clientHeight;
      const unit = Math.min(width / 354, height / 405);
      const pixel = 1 + Math.floor(7 * smooth((t-3.3)/.85) * (1-smooth((t-4.2)/.95)));
      display.width = Math.ceil(width / unit / pixel);
      display.height = Math.ceil(height / unit / pixel);
      const w = display.width * pixel, h = display.height * pixel;
      const zoom = 1 + (Math.max(w/233,h/157)-1) * smooth((t-3.6)/1.68);
      g.translate(display.width/2, display.height/2);
      g.scale(zoom/pixel,zoom/pixel);
      g.translate(0,-28 * (1-smooth((t-3.6)/1.6)));
      let seed = 483;
      const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      shade(-w,-h,2*w,h+180,"#040617","#283359");
      for (let n = 0; n < w*h/160; n++) {
        rect(rand()*w-w/2,rand()*h-h/2-30,1,1,n%6 ? "#445284" : "#c6d8fd");
      }
      for (let x = -w; x < w; x+=12) {
        const base = 175-rand()*90;
        for (let k=0;k<60;k++) rect(x-k*.52,base-248+k*4,k+1,5,"#0c1020");
      }
      for (let x=-w;x<w;x+=242) rect(x,-h,10,h+180,"#1c1520");
      for (let x=-w/2; x < -w*.23; x+=24) {
        shade(x,-h,24,h+180,"#281726","#874835");
        rect(x,-h,6,h+180,"#1d111d66");
        rect(x+20,-h,3,h+180,"#ffa86226");
      }
      shade(-w,136,2*w,h,"#bd7440","#281119");
      for (let i=0;i<480;i++) rect(rand()*w-w/2,137+rand()*h,rand()*100,1,"#26101930");
      rect(-172,142,344,49,"#261218b0");
      // Warm plastic case, recessed glass, power lamp, vents and floppy drive.
      rect(-152,-111,304,263,"#2e1d21");
      shade(-150,-115,300,260,"#e2b886","#95633f");
      rect(-148,-115,296,3,"#ffdda2");
      rect(-150,-111,4,252,"#f1c089");
      rect(146,-111,4,254,"#6a4231");
      shade(-139,-101,278,202,"#55382a","#f1bf84");
      rect(-134,-96,268,192,"#1c171c");
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(-129,-91,258,182,22);
      else g.rect(-129,-91,258,182);
      g.clip();
      shade(-130,-92,260,184,"#060c13","#12252b");
      // Fade the log while its progress bar separates into the pixels of the sky.
      g.globalAlpha = 1 - smooth((t-1.95)/.83);
      const lines = ["morningstar@unlimited:~$ login","[ OK ]  Owlcot / Hermes","[ OK ]  mounting local archive","[ OK ]  phosphor display ready"];
      for (let n=0;n<lines.length;n++) {
        if (t < 3.15) label(lines[n].slice(0,Math.max(0,Math.floor((t-.22*n)*110))),-111,-62+n*15,9,n ? "#acd9c8" : "#7bffae");
      }
      if (t > .86) {
        const count = Math.min(24, Math.floor((t-.86)*23));
        for (let n=0;n<24;n++) rect(-111+n*8,-6,7,8,"#2b4350");
        label(Math.floor(count/24*100)+"%",85,2,9,"#d6f675");
        if (t > 1.95 && sky.naturalWidth) {
          // Match the projection of the final frame to the viewport, including portrait screens.
          g.globalAlpha = smooth((t-2.26)/1.48);
          g.imageSmoothingEnabled = false;
          const end = Math.max(w/233,h/157);
          const sw = 260 + (w/end - 260)*smooth((t-3.6)/1.68);
          const sh = 184 + (h/end - 184)*smooth((t-3.6)/1.68);
          g.drawImage(sky,-sw/2,-sh/2,sw,sh);
        }
        let bits = 183;
        const next = () => (bits = bits*16807 % 2147483647) / 2147483647;
        for (let n=0;n<count;n++) {
          for (let j=0;j<16;j++) {
            const u = smooth((t-1.98-n*.014-next()*.19)/1.13);
            const bx = -111+n*8+(j%4)*1.75, by = -6+Math.floor(j/4)*2;
            const dx = next()*256-128, dy = next()*178-89;
            g.globalAlpha = 1 - smooth((u-.64)/.36);
            const lift = Math.sin(u*Math.PI) * (n%2 ? 13 : -13);
            rect(bx+(dx-bx)*u,by+(dy-by)*u+lift,2,2,u<.22 ? "#d6f675" : j%2 ? "#82ffde" : "#d0efff");
          }
        }
      }
      g.globalAlpha = 1-smooth((t-3.3)/1.3);
      for (let j=-92;j<92;j+=3) rect(-130,j,260,1,"#0003");
      g.restore();
      rect(-131,114,8,5,"#b5ff9a");
      for(let i=0;i<14;i++) rect(-114+i*5,110,2,17,"#54342b");
      rect(34,110,98,16,"#e6ad72");
      rect(35,110,96,13,"#44292a");
      rect(40,113,85,4,"#120f1c");
      rect(-161,151,322,37,"#4e2d27");
      for(let j=0;j<4;j++) {
        const step = 18+j*.6;
        for(let i=0;i<16;i++) {
          const x = (i-8)*step, y=150+j*9;
          rect(x,y,step-1,8,"#8e5738");
          rect(x+1,y,step-3,5,i===15 ? "#d57243" : "#efc08b");
          rect(x+4,y+1,3,1,"#643e32");
        }
      }
      rect(-61,177,110,6,"#ffce94");
      g.resetTransform();
      g.globalAlpha = smooth((t-3.24)/.62)*(1-smooth((t-4)/.9));
      rect(0,0,display.width,display.height,"#14cc9970");
      request = requestAnimationFrame(scene);
    }
    scene(beginning);
  }

  function enter() {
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
