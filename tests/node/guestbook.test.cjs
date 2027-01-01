const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), test = require("node:test");
const { openStore } = require("./guestbook-store.cjs");
const root = path.join(__dirname,"../.."), HEAD = ["Signed","Name","Message","Show","Rooms"];
const rules = () => import("../../assets/emergence/guestbook-rules.js");

test("the page and the store of the guest book go by the same rules",() => {
  const part = file => {
    const text = fs.readFileSync(path.join(root,file),"utf8"), found = text.match(/\/\/ rules:start\n([\s\S]*?)\/\/ rules:end/);
    assert.ok(found,file);
    return found[1];
  };
  assert.equal(part("scripts/guestbook/Code.gs"),part("assets/emergence/guestbook-rules.js"));
});

test("the guest book takes names and messages from anywhere in the world",async () => {
  const { signature } = await rules();
  for (const [name,message] of [["Ada Lovelace","A lovely place to spend a rainy afternoon."],["Dick Van Dyke","Splendid!"],["Nguyễn Văn Dong","Rất đẹp 🌸"],
    ["O’Brien-Smith, J.",""],["李小龍","很漂亮"],["Scunthorpe United","A class assessment: 10/10"],["مریم","خیلی زیبا"],["Zoë","Visited 22 December 2026 with 3 friends"],
    ["Essex Cocktail Club","Shiitake, Penistone, analysis"],["The Nakamura family","👨‍👩‍👧 loved the koi & the whale shark."]]) {
    assert.equal(signature({ name, message }).problem,undefined,name+": "+message);
  }
  assert.deepEqual(signature({ name:"  Ada \u202E\u200B Lovelace\n", message:"one\n\n two" }),{ name:"Ada Lovelace", message:"one two" });
});

test("the guest book refuses links, contact details, markup and unkind words, and says why",async () => {
  const { signature } = await rules();
  const refused = (name,message,field,why) => {
    const found = signature({ name, message });
    assert.equal(found.field,field,name+": "+message);
    assert.match(found.problem,why,name+": "+message);
  };
  refused("","hello","name",/Write your name/);
  refused("  \u200B ","hello","name",/Write your name/);
  refused("a".repeat(41),"","name",/40/);
  refused("Bob","a".repeat(141),"message",/140/);
  for (const name of ["<b>Bob</b>","12345","Bob; DROP","=SUM(A1)","H̸̢̛̛͓i"]) refused(name,"","name",/letters/);
  for (const message of ["<script>alert(1)</script>","{{x}} `y`<","Ḧ̵̛̛͓"]) refused("Bob",message,"message",/simple punctuation/);
  for (const message of ["see https://example.org","www.example","buy at spam.xyz now","write to me@example.com","call 608 555 0123 99"]) refused("Bob",message,"message",/links/);
  refused("spam.com","","name",/links/);
  for (const message of ["f u c k this","fuuuuck","sh1t","blow job"]) refused("Bob",message,"message",/kind/);
  refused("Fück","","name",/kind/);
});

test("a signature waits in the sheet until its box is ticked, then every visitor sees it",() => {
  let now = +new Date("2026-12-22T12:00:00Z");
  const store = openStore({ now:() => new Date(now) });
  assert.deepEqual(store.read(),{ entries:[] });
  assert.deepEqual(store.post({ name:" Ada  Lovelace ", message:"A lovely afternoon.", rooms:["garden","aquarium","garden","<b>",7] }),{ ok:true });
  assert.deepEqual([...store.cells[0]],HEAD);
  assert.deepEqual([...store.cells[1]].slice(1),["Ada Lovelace","A lovely afternoon.",false,"aquarium garden"]);
  now += 61e3;
  assert.deepEqual(store.read(),{ entries:[] });
  store.tick("Ada Lovelace");
  now += 61e3;
  assert.deepEqual(store.read(),{ entries:[{ name:"Ada Lovelace", message:"A lovely afternoon.", signed:"2026-12-22T12:00:00.000Z", rooms:["aquarium","garden"] }] });
  now += 61e3;
  store.post({ name:"Grace Hopper", message:"" });
  store.tick("Grace Hopper");
  now += 61e3;
  assert.deepEqual(store.read().entries.map(e => e.name),["Grace Hopper","Ada Lovelace"],"newest first");
  assert.deepEqual(store.read().entries[0].rooms,[],"someone who saw only the hall has no stamp");
  store.tick("Ada Lovelace",false);
  now += 61e3;
  assert.deepEqual(store.read().entries.map(e => e.name),["Grace Hopper"],"unticking takes a signature out again");
});

test("a book too long for the cache is still read",() => {
  const rows = [["Signed","Name","Message","Show","Rooms"],...Array.from({ length:200 },(_,i) => [new Date(1.76e12+i*1e6),"小林",("水族館がとてもきれいでした。").repeat(14).slice(0,180),true])];
  const store = openStore({ rows });
  // The rows' dates belong to the script's own realm in a real sheet.
  for (const row of store.cells.slice(1)) row[0] = new store.world.Date(+row[0]);
  assert.equal(store.read().entries.length,200);
});

test("the store checks what it is sent, whatever the page did",() => {
  const store = openStore();
  for (const bad of ["not json","null","[]","5",{ name:"" },{ name:"<b>", message:"" },{ name:"Bob", message:"https://example.org" },{ name:{ toString:1 } }]) {
    const answer = store.post(bad);
    assert.equal(answer.ok,false,JSON.stringify(bad));
    assert.ok(answer.problem);
  }
  assert.deepEqual(store.post({ name:"Machine", message:"hello", website:"x" }),{ ok:true });
  assert.equal(store.cells.length,0,"nothing reached the sheet");
  // What a sheet would take for a formula or a date stays text.
  assert.deepEqual(store.post({ name:"Bob", message:"=1+1" }),{ ok:true });
  assert.deepEqual(store.post({ name:"-Bob", message:"+1 from me" }),{ ok:true });
  assert.deepEqual(store.post({ name:"Judge", message:"10/10" }),{ ok:true });
  assert.deepEqual(store.cells.slice(1).map(row => row[2]),["=1+1","+1 from me","10/10"]);
});

test("a signature whose box could not be made is still kept, told of and shown once it says TRUE",() => {
  let now = +new Date("2026-12-22T12:00:00Z");
  const store = openStore({ now:() => new Date(now), boxes:false });
  assert.deepEqual(store.post({ name:"Ada", message:"Hello" }),{ ok:true });
  assert.equal(store.mail.length,1);
  assert.deepEqual(store.read().entries,[]);
  store.tick("Ada");
  now += 61e3;
  assert.deepEqual(store.read().entries.map(e => e.name),["Ada"]);
});

test("two visitors who share a name each get a row",() => {
  let now = +new Date("2026-12-22T12:00:00Z");
  const store = openStore({ now:() => new Date(now) });
  store.post({ name:"John", message:"" });
  now += 9*60e3;
  assert.deepEqual(store.post({ name:"John", message:"" }),{ ok:true });
  assert.equal(store.cells.length,2,"a press again soon after is the same signature");
  now += 2*60e3;
  assert.deepEqual(store.post({ name:"John", message:"" }),{ ok:true });
  assert.equal(store.cells.length,3,"later it is someone else, whose row must reach the owner");
});

test("the store signs a repeated press once, slows a flood, and writes to its owner once an hour",() => {
  let now = +new Date("2026-12-22T12:00:00Z"), locked = false;
  const store = openStore({ now:() => new Date(now), locked:() => locked });
  for (let i=0;i<3;i++) assert.equal(store.post({ name:"Ada", message:"Hello" }).ok,true);
  assert.equal(store.cells.length,2);
  const letters = "abcdefghijklmnopqrstuvwxyzäöüé";
  for (const c of letters.slice(0,29)) assert.equal(store.post({ name:"Guest "+c, message:"" }).ok,true);
  assert.match(store.post({ name:"One too many", message:"" }).problem,/busy/);
  assert.equal(store.mail.length,1);
  assert.equal(store.mail[0][0],"owner@example.com");
  now += 3601e3;
  assert.equal(store.post({ name:"An hour later", message:"" }).ok,true);
  assert.equal(store.mail.length,2);
  locked = true;
  assert.match(store.post({ name:"At the same moment", message:"" }).problem,/moment/);
});

test("a signature that is already on show keeps the marks its owner read",() => {
  const store = openStore();
  store.post({ name:"Ada", message:"Hello", rooms:["garden"] });
  store.tick("Ada");
  assert.deepEqual(store.post({ name:"Ada", message:"Hello", rooms:["orbits"] }),{ ok:true });
  assert.deepEqual(store.cells.slice(1).map(row => [row[1],row[4]]),[["Ada","garden"]]);
});
test("every room of the museum has a mark that the sheet keeps and the book gives back",async () => {
  const { spaces } = await import("../../assets/emergence/rooms.js"), { entrance } = await import("../../assets/emergence/bays.js"), { ROOMS } = await rules();
  // Everybody comes in by the entrance, so it is the one space that leaves no mark.
  const rooms = spaces.filter((_,room) => room !== entrance);
  assert.ok(spaces[entrance] && !ROOMS.includes("forecourt"));
  assert.equal(ROOMS.length,rooms.length,"a room without a mark, or a mark without a room");
  let now = +new Date("2026-12-22T12:00:00Z");
  const store = openStore({ now:() => new Date(now) });
  assert.deepEqual(store.post({ name:"Ada", message:"", rooms:["waves"] }),{ ok:true });
  assert.equal(store.cells[1][4],"waves");
  store.post({ name:"Grace", message:"", rooms:[...ROOMS].reverse() });
  store.tick("Ada"); store.tick("Grace");
  now += 61e3;
  assert.deepEqual(Object.fromEntries(store.read().entries.map(e => [e.name,[...e.rooms]])),{ Ada:["waves"], Grace:ROOMS });
});

test("signing again after seeing more rooms adds their marks to the signature that is there",() => {
  let now = +new Date("2026-12-22T12:00:00Z");
  const store = openStore({ now:() => new Date(now) });
  store.post({ name:"Grace", message:"" });
  store.post({ name:"Ada", message:"Hello", rooms:["garden"] });
  now += 5*60e3;
  assert.deepEqual(store.post({ name:"Ada", message:"Hello", rooms:["garden","orbits","cellar"] }),{ ok:true });
  assert.deepEqual(store.post({ name:"Ada", message:"Hello" }),{ ok:true });
  assert.equal(store.cells.length,3);
  assert.deepEqual(store.cells.slice(1).map(row => [row[1],row[4]]),[["Grace",""],["Ada","orbits garden"]]);
});

test("a sheet from before the stamp gets its Rooms heading, and nothing else in it changes",() => {
  const old = [["Signed","Name","Message","Show"],[new Date("2026-12-20T12:00:00Z"),"Ada","Hello",true]];
  const store = openStore({ rows:old });
  store.world.setUp();
  store.world.setUp();
  assert.deepEqual([...store.cells[0]],HEAD);
  assert.deepEqual(store.cells.slice(1).map(row => [...row]),[old[1]]);
});
