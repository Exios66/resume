const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const museum = path.resolve(__dirname, "../../assets/emergence");

test("every room has one address, and it leads back to that room", async () => {
  const [{ addressOf, roomAt }, { spaces }] = await Promise.all(["addresses.js","rooms.js"].map(name => import(path.join(museum,name))));
  const all = spaces.map((_, room) => addressOf(room));
  assert.equal(new Set(all).size,spaces.length);
  all.forEach((address, room) => {
    assert.match(address,/^#museum\/[a-z-]+$/);
    assert.equal(roomAt(address),room);
    assert.equal(roomAt(address.toUpperCase()+"/"),room);
  });
  assert.equal(addressOf(-1),"#museum");
  assert.equal(addressOf(spaces.length),"#museum");
});

test("a room answers to its project's name, and an unknown one leads to the hall", async () => {
  const { roomAt } = await import(path.join(museum,"addresses.js"));
  for (const [name, room] of [["digital-mailroom",8],["neuron-atlas",11],["psychometric-digital-twin",12],["aeroglobe",1],["wave-laboratory",3],["langtons-ant",5]]) {
    assert.equal(roomAt("#museum/"+name),room,name);
    assert.ok(fs.existsSync(path.resolve(museum,"../../projects",name+".qmd")),name);
  }
  for (const hash of ["#museum","#museum/","#museum/nowhere","#museum/constructor","#museum/toString"]) assert.equal(roomAt(hash),-1,hash);
  for (const hash of ["","#","#museums","#emergence-heading","#museum-places"]) assert.equal(roomAt(hash),undefined,hash);
});

test("every room has a wide and a tall picture, and words for whoever cannot see it", async () => {
  const [{ stills }, { spaces }] = await Promise.all(["stills.js","rooms.js"].map(name => import(path.join(museum,name))));
  assert.equal(stills.length,spaces.length);
  // An extended WebP file gives its size, less one, in bytes 24 to 29.
  const size = file => {
    const head = fs.readFileSync(path.join(museum,file)).subarray(0,30);
    assert.equal(head.toString("latin1",8,16),"WEBPVP8X",file);
    return [head.readUIntLE(24,3)+1,head.readUIntLE(27,3)+1];
  };
  const subjects = [/Lorenz/,/runway/,/neuron/,/sailing boat/,/Rössler/,/ant’s trail/,/reef/,/lily pools/,/pigeonholes/,/tiled pool/,/balcony/,/dome/,/mirrors/];
  assert.equal(new Set(stills.map(item => item.shows)).size,spaces.length);
  for (const [room,{ wide, tall, shows }] of stills.entries()) {
    assert.match(shows,subjects[room]);
    assert.deepEqual(size(wide),[1600,1000]);
    assert.deepEqual(size(tall),[900,1350]);
    assert.ok(shows.length > 60 && shows.length < 220 && shows.endsWith("."),shows);
  }
  assert.equal(fs.readdirSync(path.join(museum,"stills")).length,stills.length*2);
});
