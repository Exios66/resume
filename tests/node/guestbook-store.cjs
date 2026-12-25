// The guest book's own script (scripts/guestbook/Code.gs) with small stand-ins for the Google services it uses, so
// the tests, and a local museum, run the code the owner deploys. `node tests/node/guestbook-store.cjs 8740` serves it.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname,"../../scripts/guestbook/Code.gs"),"utf8");

function openStore({ now = () => new Date(), rows = [], locked = () => false, boxes = true } = {}) {
  const cells = rows.map(row => [...row]), cache = new Map(), mail = [];
  // Dates come from the script's own realm in Google's sheet, so its Date is the one used here.
  class Clock extends Date { constructor(...given) { super(...(given.length ? given : [now()])); } }
  const range = (top,left,high = 1,wide = 1) => {
    const own = {
      setValue: value => { cells[top-1][left-1] = value; },
      getValues: () => Array.from({ length:high },(_,i) => Array.from({ length:wide },(_,j) => cells[top-1+i]?.[left-1+j] ?? "")),
      insertCheckboxes() { if (!boxes) throw new Error("no box today"); return own; }, setFontWeight: () => own, setNumberFormat: () => own
    };
    return own;
  };
  const sheet = {
    getLastRow: () => cells.length,
    // A sheet takes a leading apostrophe to mean text. Without one it runs formulas and rewrites numbers and dates.
    appendRow(row) {
      cells.push(row.map(value => {
        if (typeof value !== "string") return value;
        if (/^[=+@-]|^[\d\s./:%-]+$/.test(value)) throw new Error("the sheet would not keep this as text: "+value);
        return value.replace(/^'/,"");
      }));
      return sheet;
    },
    getRange: (top,...rest) => typeof top === "string" ? range(1,1) : range(top,...rest),
    setFrozenRows: () => sheet, setColumnWidth: () => sheet
  };
  let made = cells.length > 0;
  const file = { getSheetByName: () => made ? sheet : null, insertSheet: () => { made = true; return sheet; }, getUrl: () => "the sheet" };
  const world = vm.createContext({
    Date: Clock, console,
    SpreadsheetApp: { getActiveSpreadsheet: () => file },
    CacheService: { getScriptCache: () => ({
      get: key => cache.has(key) && cache.get(key).until > now() ? cache.get(key).value : null,
      // Google refuses an entry over 100 KB.
      put: (key,value,seconds) => { if (Buffer.byteLength(value) > 100*1024) throw new Error("Argument too large: value"); cache.set(key,{ value, until:new Date(+now()+seconds*1000) }); }
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => !locked(), releaseLock() {} }) },
    ContentService: { MimeType:{ JSON:"json" }, createTextOutput: text => ({ setMimeType: () => ({ text }) }) },
    MailApp: { sendEmail: (...parts) => { mail.push(parts); } },
    Session: { getEffectiveUser: () => ({ getEmail: () => "owner@example.com" }) }
  });
  vm.runInContext(source,world);
  return {
    cells, mail, world,
    read: () => JSON.parse(world.doGet().text),
    post: contents => JSON.parse(world.doPost({ postData:{ contents:typeof contents === "string" ? contents : JSON.stringify(contents) } }).text),
    // What the owner does in the sheet: tick the box beside a signature.
    tick: (name,on = true) => { cells.find(row => row[1] === name)[3] = on; }
  };
}
module.exports = { openStore };

if (require.main === module) {
  const store = openStore();
  // Made-up visitors, to fill a page and a half.
  const names = [["Noor","The orrery alone was worth the climb."],["Tomás R.","I stayed for the whole tide."],["Zoë O’Brien",""],
    ["小林","水族館がとてもきれいでした。"],["Priya & Sam","We walked the tunnel three times. Our youngest waved at every fish."],
    ["Etta","The spots on the jellies are just right 🪼"],["The Okafor family","Checked the orbits. They hold."]];
  const rooms = ["aquarium","garden","flight","orbits","tide","spiral","lattice","grove","sorting"];
  names.forEach(([name,message],i) => { store.post({ name, message, rooms:rooms.slice(0,i*2%10) }); store.tick(name); });
  require("node:http").createServer((request,response) => {
    let body = "";
    request.on("data",part => { body += part; }).on("end",() => {
      response.writeHead(200,{ "content-type":"application/json", "access-control-allow-origin":"*" });
      response.end(JSON.stringify(request.method === "POST" ? store.post(body) : store.read()));
    });
  }).listen(Number(process.argv[2]) || 8740,"127.0.0.1");
}
