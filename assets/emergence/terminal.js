// The museum's two old computers, once someone steps up to one: Morningstar Unlimited, the session the page's own
// terminal unlocks, as the museum's guide. It says what every place is, goes there and opens what is written about it.
// The one in the wave room changes that room's hour, and the one in the Tide hall runs the Wave Laboratory. It loads
// when a computer is first used.
const make = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const span = (className, textContent) => make("span", { className, textContent });
const plain = text => text.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").replace(/\b(the|to|room|of|a)\b/g, " ").replace(/\s+/g, " ").trim();

// The place someone means by a few letters or words: its number on the map, its own name, or the start of any word in it.
// Places are { name, title, about, words }. Several can be meant at once.
export function meant(places, said) {
  const asked = plain(said);
  if (/^\d+$/.test(asked)) return places.filter((_, k) => k+1 === +asked);
  // "The room" and nothing else names no place, unless a place is called that.
  if (!asked) return places.filter(place => said.trim() && place.name.toLowerCase() === said.trim().toLowerCase());
  const names = place => [place.name, place.title, ...place.words ?? []].filter(Boolean).map(plain);
  const exact = places.filter(place => names(place).includes(asked));
  if (exact.length) return exact;
  return places.filter(place => names(place).some(name => asked.split(" ").every(word => name.split(" ").some(part => part.startsWith(word)))));
}

const other = { ls:"map", rooms:"map", places:"map", cat:"about", info:"about", look:"about", where:"about", cd:"go", walk:"go", visit:"go", open:"read", study:"read",
  time:"hour", light:"hour", logout:"exit", quit:"exit", close:"exit", "?":"help", man:"help", cls:"clear",
  run:"lab", start:"lab", demo:"lab", simulator:"lab", wavelab:"lab", "wave-lab":"lab", laboratory:"lab", "wave-laboratory":"lab" };
const commands = [["map","every place in the museum"], ["about","what a place is, by name or number"], ["go","leave the computer and go there"],
  ["read","what is written about an exhibit"], ["lab","the Wave Laboratory: set a sea, and put a ship on it"], ["hour","change the light: noon, dusk, neon or lavender"], ["sound","the water and the music, on or off"],
  ["clear","an empty screen"], ["exit","back to the room"]];

// places(): the museum's places as they are now, each with go(), and read() and seen where it has them.
// sound(): switches it and gives whether it is on. Which computer it is comes with each opening: { name, hours, lab }.
// hours: { names, now(), turn(k) }, where turn() gives what the room says of the hour. lab(): gives, when it is ready, what opens the
// Wave Laboratory.
export function createTerminal(gallery, { places, sound, asleep }) {
  const title = make("div", { className:"terminal-card", ariaHidden:"true" });
  const card = document.querySelector(".scope .star-card");
  if (card) title.append(...[...card.childNodes].map(node => node.cloneNode(true)));
  const host = span("host", "morningstar@unlimited"), at = span("at", "");
  const close = make("button", { type:"button", className:"terminal-close", textContent:"Log out" });
  const log = make("div", { className:"terminal-log" });
  log.setAttribute("role", "log");
  log.setAttribute("aria-label", "Terminal output");
  // It can be reached with Tab, so that the arrow keys scroll what does not fit on it.
  const screen = make("div", { className:"terminal-screen", tabIndex:0 }, title, make("h2", { textContent:"Morningstar Unlimited" }), log);
  screen.setAttribute("role", "region");
  screen.setAttribute("aria-label", "Terminal screen");
  const input = make("input", { id:"museum-command", autocomplete:"off", autocapitalize:"none", spellcheck:false, maxLength:60, placeholder:"map" });
  input.setAttribute("aria-label", "Terminal command");
  input.setAttribute("enterkeyhint", "go");
  const prompt = make("label", { htmlFor:input.id, ariaHidden:"true" }, "museum:", span("path", "~"), "$");
  const form = make("form", {}, prompt, input, make("button", { ariaLabel:"Run command", textContent:"↵" }));
  const chips = make("div", { className:"terminal-chips" });
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Commands");
  const panel = make("dialog", { className:"terminal" }, make("div", { className:"terminal-bar" }, make("i", { ariaHidden:"true" }), host, at, close), screen, form, chips);
  panel.setAttribute("aria-label", "Morningstar Unlimited, the museum's guide");
  (gallery.parentNode.querySelector(".reader") ?? gallery).after(panel);

  const past = [];
  let turned = 0, hours, lab, home = "", opened = 0;
  const line = (...parts) => make("p", {}, ...parts);
  const say = (...lines) => { log.append(...lines); };
  const ok = (text, rest) => line("[ ", span("ok", "OK"), " ] ", text, span("dim", " "+rest));
  const status = () => { at.textContent = home+(hours ? " · "+hours.names[hours.now()].toLowerCase() : ""); };
  // A command as a button, for a finger or for someone who would rather not type.
  function chip(text, command = text, className = "") {
    const button = make("button", { type:"button", className, textContent:text });
    button.onclick = () => run(command);
    return button;
  }
  const usual = () => [...lab ? [chip("Run Wave Lab","lab","first")] : [], chip("Map","map"), ...hours ? [chip("Hour","hour")] : [], chip("Help","help")];
  // What this computer can do: only one of them keeps the hour, and only the other runs the laboratory.
  const able = name => name === "hour" ? !!hours : name !== "lab" || !!lab;
  const offer = (...buttons) => {
    const held = chips.contains(document.activeElement);
    chips.replaceChildren(...buttons);
    if (held) chips.firstChild?.focus({ preventScroll:true });
  };
  const row = (n, place) => {
    const button = chip("", "about "+n, "place"), side = place.title && place.title !== place.name ? place.title : "";
    button.append(span("no", String(n).padStart(2, "0")), span("name", place.name), span("dim", side), span("seen", place.seen ? "✦" : ""));
    button.setAttribute("aria-label", [n+", "+place.name, side, place.seen && "visited"].filter(Boolean).join(", "));
    return button;
  };
  const find = (said, what, then) => {
    const all = places(), found = said ? meant(all, said) : [];
    if (found.length === 1) return then(found[0], all.indexOf(found[0])+1);
    if (found.length) say(line("More than one place answers to that:"), make("div", { className:"places" }, ...found.map(place => row(all.indexOf(place)+1, place))));
    else say(line(said ? "No place here answers to “"+said+"”. " : "Which place? ", "Try ", span("key", what+(what === "read" ? " flight" : " garden")), ", or ", span("key", "map"), " for them all."));
    offer(...usual());
  };
  const does = {
    help() {
      say(...commands.filter(([name]) => able(name)).map(([name, what]) => line(span("key", name.padEnd(7)), span("dim", what))));
      offer(...usual());
    },
    map() {
      const all = places(), seen = all.filter(place => place.seen).length;
      say(make("div", { className:"places" }, ...all.map((place, k) => row(k+1, place))),
        line(span("dim", seen ? "✦ "+seen+" of "+all.length+" seen on this visit" : "Press a place, or type its number.")));
      offer(...usual());
    },
    about(said) {
      find(said, "about", (place, n) => {
        say(line(span("key", place.name), place.title && place.title !== place.name ? span("dim", " · "+place.title) : ""), ...place.about.map(text => line(text)));
        offer(...place.here ? [] : [chip("Go there","go "+n,"first")], ...place.read ? [chip(place.reads,"read "+n)] : [], ...place.here && lab ? [chip("Run Wave Lab","lab","first")] : [], chip("Map","map"));
      });
    },
    go(said) {
      find(said, "go", place => {
        if (place.here) { say(line("You are here. The water is just behind you.")); return offer(...usual()); }
        say(line("Going to ", span("key", place.name), "…"));
        leave(place.go);
      });
    },
    read(said) {
      find(said, "read", place => {
        if (place.read) return leave(place.read);
        say(line(place.name+" is its own story. There is nothing more to read, only to walk through."));
        offer(...usual());
      });
    },
    hour(said) {
      const names = hours.names, asked = said.toLowerCase(), k = asked ? names.findIndex(name => name.toLowerCase().startsWith(asked)) : -1;
      if (k >= 0) { say(line(hours.turn(k))); status(); }
      else say(line(asked ? "The computer keeps four hours. " : "", "It is ", span("key", names[hours.now()].toLowerCase()), " in the wave room."));
      offer(...names.map((name, i) => { const button = chip(name, "hour "+name.toLowerCase()); button.setAttribute("aria-pressed", String(i === hours.now())); return button; }), chip("Map","map"));
    },
    lab() {
      say(line("Filling the tank. ", span("dim", "Exit brings you back to the Tide hall.")));
      // Someone who has gone away meanwhile, even if they came back, is not taken to it.
      const mine = opened;
      lab().then(run => { if (mine === opened) leave(run); },
        () => { say(line("The Wave Laboratory did not start. Check the connection and try again.")); });
    },
    sound() { say(line("Sound "+(sound() ? "on." : "off."))); offer(...usual()); },
    clear() { log.replaceChildren(); offer(...usual()); },
    exit() { leave(); }
  };
  function run(text) {
    const words = text.trim().split(/\s+/), [first, ...rest] = words, entered = words.join(" "), name = first.toLowerCase(), said = rest.join(" ");
    if (!first) return;
    if (past.at(-1) !== text) past.push(text);
    turned = past.length;
    const entry = line(span("prompt", "museum:~$ "), text);
    log.append(entry);
    const known = lab && /^(run |open |start )?(the )?wave lab(oratory)?$/i.test(entered) ? "lab" : Object.hasOwn(other, name) ? other[name] : name;
    if (Object.hasOwn(does, known) && able(known)) does[known](said);
    // A place by itself is a question about it.
    else if (meant(places(), text).length) does.about(text);
    else { say(line(first+": not a command here. ", span("key", "help"), " lists them.")); offer(...usual()); }
    // Long output is read from its top.
    if (panel.open) screen.scrollTop = Math.max(0, entry.offsetTop-10);
  }
  form.onsubmit = event => {
    event.preventDefault();
    const text = input.value;
    input.value = "";
    run(text);
  };
  input.onkeydown = event => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown" || !past.length) return;
    event.preventDefault();
    turned = Math.max(0, Math.min(past.length, turned+(event.key === "ArrowUp" ? -1 : 1)));
    input.value = past[turned] ?? "";
  };

  // The glass grows out of the machine on the desk and sinks back into it. spot: its place in the window, or nothing.
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let spot, opener, after, growing;
  const small = () => {
    const box = panel.getBoundingClientRect();
    if (!spot || !box.width) return { opacity:0, transform:"scale(.96)" };
    return { opacity:.2, transform:"translate("+(spot.x-box.left-box.width/2)+"px,"+(spot.y-box.top-box.height/2)+"px) scale("+Math.max(.06, spot.r/box.height)+")" };
  };
  function leave(then) {
    if (!panel.open || after) return;
    after = then ?? (() => {});
    const done = () => { if (panel.open) panel.close(); };
    if (calm.matches) return done();
    growing?.cancel();
    growing = panel.animate([{ opacity:1, transform:"none" }, small()], { duration:260, easing:"cubic-bezier(.5,0,.8,.5)", fill:"forwards" });
    growing.finished.then(done, done);
  }
  close.onclick = () => leave();
  panel.oncancel = event => { event.preventDefault(); leave(); };
  let pressed;
  panel.onpointerdown = event => { pressed = event.target === panel; };
  panel.onclick = event => { if (event.target === panel && pressed) leave(); };
  panel.addEventListener("close", () => {
    growing?.cancel();
    growing = undefined;
    const next = after;
    after = undefined;
    asleep();
    if (!gallery.open) return;
    // The way in may have gone with the room, if the 3D view was lost meanwhile.
    if (!gallery.contains(document.activeElement)) (opener?.checkVisibility?.() === false ? gallery.querySelector(".walk") : opener)?.focus({ preventScroll:true });
    next?.();
  });
  gallery.addEventListener("close", () => { after = undefined; panel.close(); });

  return (place, computer) => {
    if (panel.open || !gallery.open) return;
    spot = place;
    opened++;
    ({ hours, lab } = computer);
    home = computer.name.toLowerCase();
    opener = gallery.contains(document.activeElement) ? document.activeElement : gallery.querySelector(lab ? ".sail" : ".begin");
    status();
    const count = places().length;
    log.replaceChildren(ok("Morningstar Unlimited", "— museum of emergence"), ok("mounting /museum", "("+count+" places)"), lab ? ok("wave laboratory", "[ready]") : ok(home, "["+hours.names[hours.now()].toLowerCase()+"]"),
      line(...lab ? [span("key", "lab"), " runs the Wave Laboratory: set the sea and put a ship on it. "] : ["The museum’s own guide. "], span("key", "map"), " lists every place, and ", span("key", "help"), " every command."));
    offer(...usual());
    panel.showModal();
    screen.scrollTop = 0;
    // A keyboard may start typing. On a phone that would push the screen away, so the first button waits instead.
    (matchMedia("(pointer: coarse)").matches ? chips.firstChild : input).focus({ preventScroll:true });
    if (!calm.matches) growing = panel.animate([small(), { opacity:1, transform:"none" }], { duration:380, easing:"cubic-bezier(.2,.8,.2,1)" });
  };
}
