// The museum's guest book, open on the lectern in the hall: a page of signatures, and one to sign on.
// Signatures are kept by the script in scripts/guestbook, at the address on the museum's own element.
import { NAME_MOST, MESSAGE_MOST, ROOMS, visited, signature } from "./guestbook-rules.js?v=78b4ee57c9";
import { stamp } from "./room-marks.js?v=80ec92de3b";

const make = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const PER_PAGE = 4;
// The museum's own postmark, pressed beside a new signature: its name round the rim and the day in the middle.
function postmark(date, day) {
  const svg = (tag, props, ...children) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [key,value] of Object.entries(props)) node.setAttribute(key,value);
    node.append(...children);
    return node;
  };
  const waves = [0,1,2,3].map(k => svg("path",{ d:"M176 "+(64+k*18)+"q12 -9 24 0t24 0t24 0t24 0" }));
  return svg("svg",{ class:"book-stamp", viewBox:"0 0 280 180", role:"img", "aria-label":"Postmark of the Museum of Emergence, "+day.format(date) },
    svg("circle",{ cx:90, cy:90, r:82 }), svg("circle",{ cx:90, cy:90, r:54 }), ...waves,
    svg("path",{ id:"book-rim", d:"M90 90m-62 0a62 62 0 1 1 124 0a62 62 0 1 1 -124 0", stroke:"none" }),
    svg("text",{},svg("textPath",{ href:"#book-rim", startOffset:"25%", "text-anchor":"middle" },"Museum of Emergence")),
    svg("text",{ x:90, y:86, "text-anchor":"middle", class:"book-day" },date.toLocaleDateString(day.resolvedOptions().locale,{ day:"numeric", month:"short" })),
    svg("text",{ x:90, y:113, "text-anchor":"middle", class:"book-day" },String(date.getFullYear())));
}
// The visitor's own name, written on the leaf by a pen. The words are there from the start for a screen reader; only
// the picture of them is held back and let out along the line. Asked for less motion, the ink is already dry.
function penned(who) {
  const ink = make("bdi", { textContent:who }), pen = make("i", { ariaHidden:"true" }), line = make("p", { className:"book-ink" }, ink, pen);
  pen.innerHTML = '<svg viewBox="0 0 40 60"><path class="nib" d="M4 56 9 34 19 26 26 33 20 44z"/><path d="M4 56 15 39"/><path class="holder" d="M19 26 34 3q4-2 5 2L26 33z"/></svg>';
  return { line, async start() {
    // One line for the pen to follow. A name too wide for that at a size one can read takes more, and is there at once.
    const room = line.clientWidth-8, wide = ink.offsetWidth, size = Math.floor(parseFloat(getComputedStyle(line).fontSize)*Math.min(1,room/wide));
    line.classList.toggle("long",size < 17);
    if (size < 17) return;
    line.style.fontSize = size+"px";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ink.animate) return;
    const length = ink.offsetWidth, back = getComputedStyle(ink).direction === "rtl", duration = Math.min(3200,500+[...who].length*110), easing = "cubic-bezier(.35,.1,.6,.95)";
    // The edge of the ink leans as the hand does.
    const upTo = x => back ? `polygon(120% -40%, ${length-x-8}px -40%, ${length-x+8}px 140%, 120% 140%)` : `polygon(-20% -40%, ${x+8}px -40%, ${x-8}px 140%, -20% 140%)`;
    const from = back ? length : 0, to = back ? 0 : length;
    line.classList.add("wet");
    pen.animate([{ transform:`translateX(${from}px)` },{ transform:`translateX(${to}px)` }],{ duration, easing, fill:"both" });
    // Up and down with the letters, a little less at the end of the word.
    pen.firstChild.animate([{ translate:"0 0" },{ translate:"1px -.42em" },{ translate:"-1px .1em" },{ translate:"0 0" }],{ duration:duration/Math.max(3,Math.round([...who].length*.8)), iterations:Math.max(3,Math.round([...who].length*.8)) });
    try { await ink.animate([{ clipPath:upTo(-12) },{ clipPath:upTo(length+20) }],{ duration, easing, fill:"backwards" }).finished; } catch { /* the leaf was turned */ }
    line.classList.remove("wet");
  } };
}
// What this visitor signed, until the book shows it to everyone. If it never does, the first
// opening of the book after a month drops their own copy: others may use the same browser.
const kept = "museum-guest-book", month = 30*864e5;
const mine = {
  read() {
    try {
      const own = JSON.parse(localStorage.getItem(kept));
      if (!own || Date.now()-new Date(own.signed) < month) return own;
      localStorage.removeItem(kept);
    } catch { /* private window */ }
    return null;
  },
  write(entry) { try { entry ? localStorage.setItem(kept,JSON.stringify(entry)) : localStorage.removeItem(kept); } catch { /* private window */ } }
};
async function ask(store, options) {
  const response = await fetch(store, { ...options, credentials:"omit", signal:AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

export function createBook(gallery, store, hold, seen) {
  const list = make("ol", { className:"book-entries" });
  const note = make("div", { className:"book-note" });
  note.setAttribute("role","status");
  const newer = make("button", { type:"button", textContent:"Newer" }), older = make("button", { type:"button", textContent:"Older" });
  const count = make("span"), leaves = make("div", { className:"book-leaves" }, newer, count, older);
  const heading = make("h2", { id:"book-title", textContent:"Guest book", tabIndex:-1, autofocus:true });

  // One ruled line to write on, with its name above it and room for a word of help below.
  function line(label, input, help) {
    const hint = make("span", { className:"book-hint", id:input.id+"-hint", textContent:help });
    input.setAttribute("aria-describedby",hint.id);
    const field = make("div", { className:"book-field" }, make("label", { htmlFor:input.id, textContent:label }), input, hint);
    return { input, say(problem) {
      field.classList.toggle("wrong",!!problem);
      input.setAttribute("aria-invalid",String(!!problem));
      hint.textContent = problem || help;
    } };
  }
  const name = line("Your name", make("input", { id:"book-name", autocomplete:"name", maxLength:NAME_MOST*2 }), "");
  const message = line("A message, if you like", make("textarea", { id:"book-message", rows:3, maxLength:MESSAGE_MOST*2 }), "Up to "+MESSAGE_MOST+" characters.");
  const fields = { name, message };
  // Left empty by people, who never see it.
  const trap = make("input", { name:"website", tabIndex:-1, autocomplete:"off" });
  const failed = make("p", { className:"book-failed" });
  failed.setAttribute("role","alert");
  const sign = make("button", { className:"book-sign", textContent:"Sign the book" });
  const form = make("form", { noValidate:true },
    make("h3", { textContent:"Leave your name" }), name.input.parentNode, message.input.parentNode,
    make("div", { className:"book-trap", ariaHidden:"true" }, trap), sign, failed,
    make("p", { className:"book-terms", textContent:"Every signature is read before other visitors see it. Your name, message and stamp are then on show to everyone, so leave out anything private." }));
  const rooms = () => visited(seen().map(room => ROOMS[room]));
  const carried = make("div", { className:"book-carried" });
  sign.before(carried);
  // What will go beside the name, shown before it is signed.
  function carry() {
    const marks = rooms();
    carried.replaceChildren(...(marks.length ? [make("span", { textContent:"Your stamp" }),stamp(marks)]
      : [make("span", { textContent:"Each room you walk into adds its mark to your signature." })]));
  }
  const thanks = make("div", { className:"book-thanks", tabIndex:-1, hidden:true });

  const close = make("button", { className:"book-close", textContent:"Close" });
  const spread = make("div", { className:"book-spread" },
    make("section", { className:"book-page" }, heading, note, list, leaves),
    make("section", { className:"book-page" }, form, thanks));
  const book = make("dialog", { className:"book" }, spread, close);
  book.setAttribute("aria-labelledby","book-title");
  gallery.parentNode.append(book);

  let entries, page = 0, asking, unwritten;
  const day = new Intl.DateTimeFormat(document.documentElement.lang || "en", { day:"numeric", month:"long", year:"numeric" });
  function entry({ name:who, message:words, signed, rooms:been, waiting }) {
    const when = new Date(signed);
    const item = make("li", {}, make("bdi", { className:"book-name", textContent:who }));
    if (words) item.append(make("p", { className:"book-words", dir:"auto", textContent:words }));
    item.append(make("div", { className:"book-foot" }, make("small", { textContent:waiting ? "Only you can see this until it has been read." : isNaN(when) ? "" : day.format(when) }), ...(been?.length ? [stamp(been)] : [])));
    return item;
  }
  function show(fresh) {
    const own = mine.read(), same = e => own && e.name === own.name && e.message === own.message;
    // Once everyone can see it, the visitor's own copy has done its work.
    if (own && entries?.some(same)) mine.write(null);
    const all = [...(own && !entries?.some(same) ? [{ ...own, waiting:true }] : []),...(entries ?? [])];
    const pages = Math.max(1,Math.ceil(all.length/PER_PAGE));
    page = Math.min(page,pages-1);
    list.replaceChildren(...all.slice(page*PER_PAGE,(page+1)*PER_PAGE).map(entry));
    list.classList.toggle("just-signed",!!fresh);
    list.hidden = !all.length;
    leaves.hidden = pages < 2;
    newer.disabled = page === 0;
    older.disabled = page === pages-1;
    count.textContent = "Page "+(page+1)+" of "+pages;
    // Long messages can outgrow the leaf. Then the list scrolls, and the keyboard must be able to reach it.
    list.scrollTop = 0;
    if (list.scrollHeight > list.clientHeight+1) list.tabIndex = 0;
    else list.removeAttribute("tabindex");
    if (entries) note.replaceChildren(...(all.length ? [] : ["This page is blank. Yours can be the first name in the book."]));
  }
  function leaf(by) {
    page += by;
    show();
    // A button that has just run out of pages would drop the focus.
    if (document.activeElement === document.body || document.activeElement?.disabled) (by > 0 ? newer : older).focus();
  }
  newer.onclick = () => leaf(-1);
  older.onclick = () => leaf(1);
  async function load() {
    const turn = asking = {};
    if (!entries) note.textContent = "Opening the book…";
    try {
      const answer = await ask(store);
      if (asking !== turn) return;
      const now = answer.entries.map(e => ({ name:String(e.name), message:String(e.message ?? ""), signed:e.signed, rooms:visited(e.rooms) }));
      // Nothing new leaves the page, and where someone is reading on it, as it was.
      if (entries && JSON.stringify(now) === JSON.stringify(entries)) return;
      entries = now;
      const held = document.activeElement;
      show();
      // A button that goes with the last page, or a list that no longer scrolls, would drop the focus.
      if (held === list && !list.hasAttribute("tabindex") || [newer,older].includes(held) && (leaves.hidden || held.disabled))
        (held === list || leaves.hidden ? heading : held === newer ? older : newer).focus({ preventScroll:true });
    } catch {
      if (asking !== turn || entries) return;
      const again = make("button", { type:"button", textContent:"Try again" });
      again.onclick = () => { heading.focus(); load(); };
      note.replaceChildren(make("p", { textContent:"The signatures did not load. Check the connection and try again." }),again);
    }
  }
  form.onsubmit = async event => {
    event.preventDefault();
    if (sign.disabled) return;
    failed.textContent = "";
    const written = { name:name.input.value, message:message.input.value };
    const checked = signature(written);
    for (const [key,field] of Object.entries(fields)) field.say(key === checked.field ? checked.problem : "");
    if (checked.problem) return fields[checked.field].input.focus();
    const marks = rooms();
    sign.disabled = true;
    sign.textContent = "Signing…";
    try {
      // Plain text, so the browser may send it to another site without asking that site first.
      const answer = await ask(store,{ method:"POST", body:JSON.stringify({ name:checked.name, message:checked.message, website:trap.value, rooms:marks }) });
      if (!answer.ok) {
        const field = fields[answer.field];
        if (field) { field.say(answer.problem); field.input.focus(); }
        else failed.textContent = answer.problem || "The book could not take that. Try again in a moment.";
        return;
      }
    } catch {
      failed.textContent = "Your signature did not send. Check the connection, then sign again.";
      return;
    } finally {
      sign.disabled = false;
      sign.textContent = "Sign the book";
    }
    // It is in the book. Nothing from here on may tell the visitor that it was not.
    const today = new Date();
    mine.write({ name:checked.name, message:checked.message, signed:today.toISOString(), rooms:marks });
    page = 0;
    show(true);
    form.reset();
    const more = make("button", { type:"button", textContent:"Sign for someone else" });
    more.onclick = () => { thanks.hidden = true; form.hidden = false; name.input.focus(); };
    const own = penned(checked.name);
    thanks.replaceChildren(make("h3", { textContent:"Thank you for visiting" }),own.line,...(marks.length ? [stamp(marks)] : []),
      make("p", { textContent:"Your name is in the book. Other visitors will see it once it has been read." }),postmark(today,day),more);
    form.hidden = true;
    thanks.hidden = false;
    // A closed book has no size to fit the name to. It is written once the visitor opens the book again.
    unwritten = own.start;
    if (!book.open) return;
    thanks.focus({ preventScroll:true });
    // On a phone the leaf is far down a long page.
    thanks.scrollIntoView?.({ block:"nearest" });
    write();
  };
  function write() {
    unwritten?.();
    unwritten = null;
  }
  for (const field of Object.values(fields)) field.input.oninput = () => field.say("");
  close.onclick = () => book.close();
  let pressed, opener, watch;
  book.onpointerdown = event => { pressed = event.target === book; };
  book.onclick = event => { if (event.target === book && pressed) book.close(); };
  book.addEventListener("close",() => {
    asking = null;
    clearInterval(watch);
    hold(false);
    if (gallery.open && !gallery.contains(document.activeElement)) opener?.focus({ preventScroll:true });
  });
  gallery.addEventListener("close",() => book.close());
  return () => {
    if (book.open || !gallery.open) return;
    opener = document.activeElement;
    hold(true);
    page = 0;
    carry();
    book.showModal();
    write();
    show();
    load();
    // A signature that has been taken out goes from an open book too, not only from the next one opened.
    watch = setInterval(() => { if (entries && !document.hidden) load(); },60000);
  };
}
