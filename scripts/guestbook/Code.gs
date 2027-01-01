/**
 * The museum's guest book, kept in a Google Sheet. This script belongs to that sheet (README.md says how to set it
 * up) and can reach no other file. A signature is added as a row; it shows in the museum once its box is ticked.
 * @OnlyCurrentDoc
 */
const SHEET = "Guest book", HEADINGS = ["Signed","Name","Message","Show","Rooms"];
const SHOWN = 200, PER_HOUR = 30, NOTIFY = true;

// Run once from the editor: makes the sheet and asks for the permissions the script needs.
function setUp() {
  const file = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = file.getSheetByName(SHEET) || file.insertSheet(SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADINGS);
    sheet.setFrozenRows(1);
    sheet.getRange("A1:E1").setFontWeight("bold");
    sheet.getRange("A2:A").setNumberFormat("d mmm yyyy, h:mm");
    sheet.setColumnWidth(1,150).setColumnWidth(2,220).setColumnWidth(3,560).setColumnWidth(5,260);
  } else if (!sheet.getRange(1,5).getValues()[0][0]) {
    // A sheet from before visitors had a stamp.
    sheet.getRange(1,5).setValue(HEADINGS[4]);
    sheet.getRange("E1").setFontWeight("bold");
    sheet.setColumnWidth(5,260);
  }
  return sheet;
}
function book() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET) || setUp();
}
function rows(sheet) {
  const last = sheet.getLastRow();
  return last < 2 ? [] : sheet.getRange(2,1,last-1,HEADINGS.length).getValues();
}
function reply(data) {
  return ContentService.createTextOutput(typeof data === "string" ? data : JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// The signatures that have been read and ticked, newest first. Kept for a minute, so a busy day costs little.
function doGet() {
  const cache = CacheService.getScriptCache(), kept = cache.get("pages");
  if (kept) return reply(kept);
  const entries = rows(book()).filter(row => row[3] === true && row[0] instanceof Date).reverse().slice(0,SHOWN)
    .map(([signed,name,message,,rooms]) => ({ name:String(name), message:String(message), signed:signed.toISOString(), rooms:visited(String(rooms).split(" ")) }));
  const pages = JSON.stringify({ entries });
  // A cache entry has a size limit. A book too long for it is read from the sheet each time instead.
  try { cache.put("pages",pages,60); } catch (error) { console.warn(error); }
  return reply(pages);
}

function doPost(event) {
  let entry;
  try { entry = JSON.parse(event.postData.contents); } catch (error) { return reply({ ok:false, problem:"That could not be read." }); }
  // A field no person sees; only a machine fills it in.
  if (entry && entry.website) return reply({ ok:true });
  const { name, message, field, problem } = signature(entry);
  if (problem) return reply({ ok:false, field, problem });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return reply({ ok:false, problem:"Someone else is signing. Try again in a moment." });
  try {
    const sheet = book(), before = rows(sheet), now = new Date();
    // Pressing twice signs once. The same words after ten minutes are someone else with that name.
    const twice = before.findIndex((row,i) => i >= before.length-50 && now-row[0] < 6e5 && String(row[1]) === name && String(row[2]) === message);
    if (twice >= 0) {
      // They may have walked into more rooms in between. The signature they have gets those marks too, unless its owner
      // has already read and ticked it: nothing on show changes unread.
      if (before[twice][3] === true) return reply({ ok:true });
      const had = String(before[twice][4]).split(" "), marks = visited(had.concat(visited(entry.rooms))).join(" ");
      if (marks !== visited(had).join(" ")) sheet.getRange(twice+2,5).setValue(marks);
      return reply({ ok:true });
    }
    const nth = before[before.length-PER_HOUR];
    if (nth && now-nth[0] < 36e5) return reply({ ok:false, problem:"The book is busy. Try again in an hour." });
    // The apostrophe says that this is text. Without it a sheet runs "=1+1" and turns "10/10" into a date.
    sheet.appendRow([now,"'"+name,"'"+message,false,visited(entry.rooms).join(" ")]);
    // The signature is safe by now. Without its box, typing TRUE does the same, so the owner still hears of it.
    try { sheet.getRange(sheet.getLastRow(),4).insertCheckboxes(); } catch (error) { console.warn(error); }
    tell(name);
    return reply({ ok:true });
  } finally { lock.releaseLock(); }
}

// One short email an hour at most, so nobody has to remember to look.
function tell(name) {
  const cache = CacheService.getScriptCache();
  if (!NOTIFY || cache.get("told")) return;
  cache.put("told","yes",3600);
  try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(),"The museum's guest book has a new signature",
      name+" signed the guest book. Tick Show beside a signature to let visitors see it:\n"+SpreadsheetApp.getActiveSpreadsheet().getUrl());
  } catch (error) { console.warn(error); }
}

// rules:start
const NAME_MOST = 40, MESSAGE_MOST = 140;
// The rooms whose marks a signature may carry, in the museum's own order.
const ROOMS = ["orbits","flight","grove","tide","spiral","lattice","aquarium","garden","sorting","waves","gallery","planetarium","mirrors","lower"];
function visited(list) {
  return Array.isArray(list) ? ROOMS.filter(room => list.includes(room)) : [];
}
// Words that have no place in the book, kept as hashes so the list itself is not on show. From the List of Dirty,
// Naughty, Obscene and Otherwise Bad Words (LDNOOBW, CC BY 4.0), less those that are also names or everyday words.
const UNKIND = new Set((
  "101s9tl 108tjl3 10nln7e 10vvp7m 10w411u 10xihbf 10yzs8e 11a37hg 11chyib 11kt6df 11sx6ip 120hcjv 122v6pi 12gd0o3 " +
  "12puiis 12rsac5 12u3rrp 12w2ifh 132vazu 1340agh 135k5d 139yxdt 13plhte 13ukwqt 13v4d9r 13yl14k 13zblul 1457wh4 " +
  "1468dz5 14fkbtf 14h9oi0 14oshhs 150zfe1 1523hgc 155h3b9 15fvo3p 15mz6y3 15ta9au 15wv286 16d82ga 16dnyit 16hao27 " +
  "16ics0w 16jf6u5 16op402 16rq0f6 16tu8qi 178w8xt 17rns84 17vzceh 185li1t 1867rv3 18mdytq 18p1lko 18yxyyv 195ke9j " +
  "19ficb6 19mj789 19o6l49 19o7sz0 19v7bqx 19x3vw8 1a6eaj9 1aa0xqj 1acumks 1apfjp2 1aphvlf 1arec7q 1argqpg 1atws4c " +
  "1aylfe2 1b9ei9x 1binbgb 1bq7o9k 1bra9bu 1brqphb 1c9fh6a 1cien0s 1cnrk16 1d1vnt 1ddoja5 1dldqgc 1eo29j1 1esczzy " +
  "1fe2xht 1fhzz46 1flwjg9 1fm402f 1fo8x9s 1frp2cz 1fyzpzk 1g4wmwe 1gfyawh 1glv68g 1gqyp30 1gz6ab6 1h63u7a 1heorch " +
  "1hpbg78 1htcpx1 1i84m8c 1idb7yb 1im1d8p 1iuunlx 1ixqsat 1j1d1vs 1jchayq 1jeup1q 1jrirfg 1jtls70 1jv0kp9 1k4jz86 " +
  "1keefks 1kep7h1 1ks3thr 1kxmpk6 1ld3dlm 1liyc50 1lq2fwz 1lvadl1 1lzueg3 1m11e8z 1m24kth 1ml5hqp 1mnte35 1mov0o5 " +
  "1mtzxqz 1n0vedo 1n9of3q 1na6h7y 1ne5s7q 1nmn41y 1npkzk5 1o2jgop 1o3wg8m 1o8313f 1ob5fz3 1ogqgnx 1ogwumz 1on0gnc " +
  "1owt4rq 1p1uv49 1p79raa 1pe98ze 1ps55si 1purlku 1q5twaw 1qp8t09 1r0icpr 1r0q734 1r4125a 1r452f2 1r7pfgy 1rd07dn " +
  "1revru5 1ry26ve 1s3f910 1s6uih8 1sm6vk3 1smf5ui 1snrtdf 1sqwo9w 1t2mg9e 1t4vd4d 1t7cbmx 1tu6jz6 1tuoqs8 1ubmu64 " +
  "1ug9k00 1ujn2g7 1uk950k 1ull9h3 1uyoy81 1v7p2w2 1vgj9iw 1vhn6s4 1vicq7i 1vucnvd 1vzxe98 1wf51x4 1wktobu 1wqvgzk " +
  "1wue7xu 1wuhlyc 1x0ftvd 1x2zu5w 1x87dia 1xivx62 1xl2hb9 1xs9i18 1xtf9u1 1xvlao3 1xvmuu4 1y1pk5v 1y8fxld 1ycbij3 " +
  "1yicndw 1yjgybl 1ympw4c 1yo5r0m 22jpws 24pvx1 2ifzen 2iktm6 2led26 2mwjon 2r1dho 38mek9 40fdvk 4cloyi 4vw3ei " +
  "5kl94a 5loitn 5zn972 63iiu2 6e8dxu 6i2x4p 6ilkeh 6jhaxg 6kw50h 6teo6w 7298gm 7387iu 7g420v 7j34ok 7kc7un 7sm2f6 " +
  "94e4qo 9h86za 9p819f aff9i0 aogou2 asl7el b2rlr b85hk5 bnvb0f brtuq5 c5sd68 casj3s cfj2qh cjxs7d cvreka cy3lwm " +
  "dfzkl0 dikqxq dq5m3d dzx596 e7z4mg e8zyog e91xab eb3vxx ebzymj eqyc6t ex5lzd eze0q0 f79hgw f9tk1t fh8483 fi25hm " +
  "fj557c fzels5 gc2aul gcr9mt gdzbqs ghiaqf gngj42 h4g14m hqvqwp huimf6 hwkbox i9gu3u iaifv6 io2faw iq6mrg j2ka7g " +
  "j9kdbg jcg43h jiliye khi14r kqad62 lhal9l llr8e2 lqohx5 m196tg ma7p1v mbg6m9 mbon1f mfjkdy mhxtt3 mqhidl mrmald " +
  "mt40h7 mw5ahn n057al n0lxwu n9843n ngd4e0 novcco o3ppsj o5pdfr o9g9cc of67m2 oiynjz oj366 ok9tw1 oq1ll otjg3v " +
  "otti78 owzkgd p50cfp pbhlmq pehdlk pvfbg7 pypbac q08yfe q7celv qb5o80 qmad7q r0bb7x ra21ld rk65as rkf1sw rod1py " +
  "s2vhx0 sdd8r sj5aik ti6835 tp9kdf twwdgc u74m7v ugx6jf uinu1r uqygrm v5w3dm v7s6it vcx6fn vy81mf w1l9s4 wh9cso " +
  "wpm3td x05zqa x39fkc x68qpc xzlgne ykn8e7 yqe5hm yvi33c yzgqu6 z4446r z75u5u zjc97e zk9ty6 zm7oof zoniap zwanhs " +
  "zxuu12"
).split(" "));
function hashed(word) {
  let h = 0x811c9dc5;
  for (const c of word) h = Math.imul(h^c.codePointAt(0),0x01000193);
  return (h>>>0).toString(36);
}
// Finds a listed word or phrase however it is dressed up: with digits for letters, accents, repeats or spaces.
function unkind(text) {
  const plain = text.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase()
    .replace(/[013457@$!]/g,c => ({ 0:"o",1:"i",3:"e",4:"a",5:"s",7:"t","@":"a","$":"s","!":"i" })[c]);
  const words = plain.split(/[^a-z]+/).filter(Boolean);
  const spelled = (plain.match(/(?:\b[a-z]\b[^a-z]*){3,}/g) || []).map(run => run.replace(/[^a-z]/g,""));
  return [...words,...spelled].some(word => [word,word.replace(/(.)\1{2,}/g,"$1$1"),word.replace(/(.)\1{2,}/g,"$1")]
    .some(w => [w,w.replace(/(?:s|ed|er|ers|ing|y)$/,"")].some(v => v.length > 2 && UNKIND.has(hashed(v))))) ||
    words.some((_,i) => [2,3].some(n => UNKIND.has(hashed(words.slice(i,i+n).join(" ")))));
}
// One line, without the invisible characters that reorder or hide text.
function tidied(text) {
  return (typeof text === "string" ? text : "").normalize("NFC").replace(/[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g,"").replace(/\s+/g," ").trim();
}
// What is wrong with a signature, in words for the person signing, or nothing.
function signature(entry) {
  const name = tidied(entry && entry.name), message = tidied(entry && entry.message);
  const wrong = (field,text) => ({ name, message, field, problem:text });
  if (!name) return wrong("name","Write your name.");
  if ([...name].length > NAME_MOST) return wrong("name","Keep your name to "+NAME_MOST+" characters.");
  if (!/^[\p{L}\p{M}\p{N} .,'’&()-]+$/u.test(name) || !/\p{L}/u.test(name) || /\p{M}{3,}/u.test(name)) {
    return wrong("name","Use letters, spaces and simple punctuation in your name.");
  }
  if ([...message].length > MESSAGE_MOST) return wrong("message","Keep the message to "+MESSAGE_MOST+" characters.");
  if (!/^[\p{L}\p{M}\p{N}\p{P}\p{Sc}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200D +=]*$/u.test(message) || /\p{M}{3,}/u.test(message)) {
    return wrong("message","Use letters, numbers and simple punctuation.");
  }
  for (const [field,text] of [["name",name],["message",message]]) {
    if (/https?:|www\.|\/\/|\S@\S|(?:\d[\s().-]*){9,}/i.test(text) ||
        /[\p{L}\d-]\.(?:com|net|org|io|dev|app|co|me|ru|cn|xyz|info|biz|top|site|online|shop|link|ly|gg|tv|ai)(?![\p{L}\d])/iu.test(text)) {
      return wrong(field,"Leave out links, email addresses and phone numbers.");
    }
    if (unkind(text)) return wrong(field,"Please keep it kind. The book can’t take one of those words.");
  }
  return { name, message };
}
// rules:end
