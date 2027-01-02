// What the sorting hall shows of its project besides the letters themselves, and only what nothing else in it says: how a
// letter is sorted, which ones a person still had to see, what is written down from one, and the two safeguards behind the
// figures. Every number is from the case study (projects/digital-mailroom.qmd). The documents are written for the museum and
// say so: none of the dataset's own are shown.
import { origin } from "./origins.js";
import { kinds, tints, wall, desk, standing, middleOf } from "./mailroom.js";
import { arrow, enamel, heading, inks, line, lines, mono, mounted, rule, serif, sheet, slab } from "./lettering.js";
import { framed, joiner, plateFoot, readingCase } from "./casework.js";
import { cases } from "./cases.js";
const { sin, cos, PI } = Math;
const tau = PI*2, sides = [-1,1];
const hue = (k, dim = 1) => "rgb("+tints[k].map(v => Math.round(235*Math.min(1,v)*dim)).join()+")";

// --- By the door: which letters still need a person ---
// Four sorters read the same 1,000 labelled documents: name, dollars, sent to a person, wrong and not noticed.
export const sorters = [["Haiku 5.5",5.02,593,0],["Luna",1.25,65,1],["jev-1.14",.52,26,2],["qwen3.7-flash",.83,7,2]];
function asked(ctx, w, h) {
  mounted(ctx,w,h);
  heading(ctx,"Digital Mailroom    /    1,000 labelled documents","Fewer reviews, two errors missed",64,73,43);
  const end = { align:"right" };
  const column = (text,x,align="right") => line(ctx,text,x,165,17,{ weight:600, color:inks.soft, align });
  column("Sorter",64,"left");
  column("Sent for review",319,"left");
  column("Cost",758);
  column("Missed errors",934);
  rule(ctx,64,178,870,inks.gilt,2);
  sorters.forEach(([name,dollars,sent,wrong],i) => {
    const y = 208+i*48, used = name==="qwen3.7-flash";
    if (used) {
      slab(ctx,54,y-32,892,46,2,"#d9e7dc");
      slab(ctx,54,y-32,5,46,0,inks.teal);
    }
    line(ctx,name,66,y,22,{ weight:used ? 600 : 500 });
    // All four bars use the same zero and scale. Keep the exact count beside even the shortest bar.
    rule(ctx,319,y-7,242*sent/600,used ? inks.teal : "#596379",13);
    line(ctx,String(sent),627,y+2,26,{ ...end, weight:600 });
    line(ctx,"$"+dollars.toFixed(2)+(name==="jev-1.14" ? "*" : ""),758,y,22,end);
    line(ctx,String(wrong),934,y+2,26,{ ...end, weight:600, color:wrong ? inks.red : inks.ink });
    if (!used) rule(ctx,64,y+16,870);
  });
  line(ctx,"The review thresholds were tuned for qwen3.7-flash, the model in use.",64,405,19,{ weight:600, color:inks.teal });
  line(ctx,"* List price. One document exceeded this model’s limit. Other costs are billed amounts.",64,438,16.5,{ color:inks.soft, wide:872 });
}

// --- By the door: how a letter is sorted ---
const drawnAs = {
  envelope(ctx) { ctx.strokeRect(-27,-18,54,36); ctx.beginPath(); ctx.moveTo(-27,-18); ctx.lineTo(0,5); ctx.lineTo(27,-18); ctx.stroke(); },
  lens(ctx) {
    ctx.beginPath(); for (const [y,a,b] of [[-14,-26,-14],[-4,-26,-20],[6,-26,-20],[16,-26,-8]]) { ctx.moveTo(a,y); ctx.lineTo(b,y); } ctx.stroke();
    ctx.beginPath(); ctx.arc(4,-3,18,0,tau); ctx.stroke(); ctx.lineWidth *= 2; ctx.beginPath(); ctx.moveTo(18,11); ctx.lineTo(28,22); ctx.stroke(); ctx.lineWidth /= 2;
    ctx.beginPath(); for (const y of [-9,-1,6]) { ctx.moveTo(-7,y); ctx.lineTo(y===6 ? 8 : 14,y); } ctx.stroke();
  },
  again(ctx) {
    for (const s of [0,PI]) {
      ctx.beginPath(); ctx.arc(0,0,20,s+.35,s+PI-.35); ctx.stroke();
      const a = s+PI-.35, [x,y] = [20*cos(a),20*sin(a)], t = a+PI/2;
      ctx.beginPath(); ctx.moveTo(x-10*cos(t+.6),y-10*sin(t+.6)); ctx.lineTo(x,y); ctx.lineTo(x-10*cos(t-.6),y-10*sin(t-.6)); ctx.stroke();
    }
  },
  person(ctx) {
    ctx.beginPath(); ctx.arc(0,-13,9,0,tau); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18,14); ctx.bezierCurveTo(-18,-4,18,-4,18,14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-30,14); ctx.lineTo(30,14); ctx.moveTo(-24,14); ctx.lineTo(-24,25); ctx.moveTo(24,14); ctx.lineTo(24,25); ctx.stroke();
  },
  holes(ctx) {
    for (let k=0;k<15;k++) {
      const x = -27.5+(k%5)*11.2, y = -17+Math.floor(k/5)*11.6;
      ctx.fillStyle = hue(k%5,.82); if (k===7 || k===3 || k===11) ctx.fillRect(x,y,10,10);
      ctx.strokeRect(x,y,10,10);
    }
  },
  facts(ctx) {
    ctx.strokeRect(-20,-25,40,50);
    ctx.beginPath(); for (const y of [-13,-1,11]) { ctx.moveTo(-13,y); ctx.lineTo(-9,y+4); ctx.lineTo(-3,y-4); ctx.moveTo(3,y); ctx.lineTo(14,y); } ctx.stroke();
  }
};
function route(ctx, w, h) {
  mounted(ctx,w,h);
  heading(ctx,"Digital Mailroom    /    Routing","Who decides where a document goes?",64,72,41);
  const station = (x,y,icon,name,note,how = {}) => {
    const { color = inks.ink, beside, r = 47 } = how;
    ctx.beginPath(); ctx.arc(x,y,r,0,tau); ctx.fillStyle = "#fffaf0"; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = color; ctx.stroke();
    ctx.beginPath(); ctx.arc(x,y,r-5,0,tau); ctx.lineWidth = .8; ctx.stroke();
    ctx.save(); ctx.translate(x,y); ctx.scale(r/47,r/47); ctx.lineWidth = 2.1; ctx.lineCap = ctx.lineJoin = "round"; drawnAs[icon](ctx); ctx.restore();
    if (beside==="left") { line(ctx,name,x-r-16,y-1,20,{ font:serif, weight:500, color, align:"right" }); line(ctx,note,x-r-16,y+20,14.5,{ color:inks.soft, align:"right" }); }
    else if (beside) { line(ctx,name,x+r+16,y-1,20,{ font:serif, weight:500, color }); line(ctx,note,x+r+16,y+20,14.5,{ color:inks.soft }); }
    else { line(ctx,name,x,y-r-36,21,{ font:serif, weight:500, align:"center", color }); line(ctx,note,x,y-r-14,14.5,{ align:"center", color:inks.soft }); }
  };
  const top = 262, low = 406, at = [140,378,620,846];
  const said = (text, x, y, color, align = "center") => line(ctx,text,x,y,14.5,{ weight:600, color, align });
  arrow(ctx,[[at[0]+53,top],[at[1]-53,top]]);
  arrow(ctx,[[at[1]+53,top],[at[2]-53,top]],{ color:inks.teal }); said("confident",(at[1]+at[2])/2,top-12,inks.teal);
  arrow(ctx,[[at[2]+53,top],[at[3]-53,top]]);
  arrow(ctx,[[at[1],top+53],[at[1],low-47]],{ color:inks.red }); said("uncertain",at[1]+13,top+76,inks.red,"left");
  // A letter read again goes on to its place, or, still in doubt, to the desk.
  arrow(ctx,[[at[1]+42,low-22],[at[2]-49,top+22]],{ color:inks.teal }); said("resolved",504,300,inks.teal,"right");
  station(at[0],top,"envelope","Intake","Read the text");
  station(at[1],top,"lens","Classification","Choose one of five types");
  station(at[2],top,"holes","Routing","Select a specialist",{ color:inks.teal });
  station(at[3],top,"facts","Extraction","Find names, dates, amounts");
  station(at[1],low,"again","Second reading","Recheck the classification",{ r:41, beside:"left" });
  const person = 620;
  arrow(ctx,[[at[1]+47,low],[person-47,low]],{ color:inks.red }); said("still uncertain",(at[1]+person)/2,low-12,inks.red);
  arrow(ctx,[[person,low-47],[person,top+53]]);
  station(person,low,"person","Human review","Try it at the desk",{ beside:true, r:41, color:inks.red });
}

// --- The reading case: what is written down from a letter ---
// The claim as the mailroom's reader gets it: the plain text of the first paper on the desk.
export const claim = ["EXPLANATION OF BENEFITS - OUTPATIENT","Claim ID: 0000-EXAMPLE","Beneficiary: SYN-00417 (synthetic)","Service dates: 03/02/2009 - 03/02/2009","Provider type: Outpatient facility",
  "Diagnosis codes: 4019, 25000","Billed amount: 312.00","Medicare payment: 214.40","Beneficiary responsibility: 44.00","Remark: Deductible applied."];
function record(ctx, w, h) {
  ctx.fillStyle = inks.paper; ctx.fillRect(0,0,w,h);
  heading(ctx,"Digital Mailroom    /    Worked example","Five facts from one claim",56,62,44);
  const x = 56, y = 152, W = 440, rows = claim, step = (h-y-104)/rows.length;
  sheet(ctx,x,y,W,h-y-62);
  // Where each fact stands on the page, and what is written down for it.
  const facts = [["Kind",/^EXPLANATION/,"Insurance claim"],["Claim number",/^Claim ID/,"0000-EXAMPLE"],["Date of service",/^Service/,"2 March 2009"],["Amount billed",/^Billed/,"$312.00"],["Medicare paid",/^Medicare/,"$214.40"]];
  const from = 566, apart = (h-y-104)/facts.length;
  facts.forEach(([,where],i) => {
    const row = rows.findIndex(r => where.test(r)), v = y+38+row*step, u = y+36+i*apart;
    slab(ctx,x+16,v-17,W-32,25,3,"#0f5f6822");
    ctx.strokeStyle = inks.teal; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x+W-16,v-5); ctx.bezierCurveTo(x+W+34,v-5,from-54,u-3,from-14,u-3); ctx.stroke();
    ctx.beginPath(); ctx.arc(from-14,u-3,4,0,tau); ctx.fillStyle = inks.teal; ctx.fill();
  });
  rows.forEach((row,i) => line(ctx,row,x+24,y+38+i*step,15.4,{ font:mono, wide:W-48 }));
  facts.forEach(([name,,said],i) => {
    const u = y+36+i*apart;
    line(ctx,name,from,u-14,15,{ color:inks.soft }); line(ctx,said,from,u+17,30,{ font:serif, weight:500, wide:380 });
    if (i<facts.length-1) rule(ctx,from,u+apart*.5+4,378);
  });
  line(ctx,"Illustrative claim. The lines connect each entry to its source on this fictional statement.",56,h-26,15,{ color:inks.soft });
}

// --- The names of the wall's five blocks, and the captions of two pieces ---
const nameplate = k => (ctx, w, h) => {
  enamel(ctx,w,h);
  const [name,n] = kinds[k], b = h*.30;
  slab(ctx,52,h/2-b,20,2*b,4,hue(k));
  const long = line(ctx,n.toLocaleString("en-US"),w-56,h*.63,h*.30,{ weight:600, color:inks.cream, align:"right" });
  line(ctx,name,98,h*.645,h*.40,{ font:serif, weight:500, color:inks.cream, wide:w-98-56-long-34 });
};
const caption = (name, said) => (ctx, w, h) => {
  enamel(ctx,w,h);
  line(ctx,name,58,h*.31,60,{ font:serif, weight:500, color:"#ffd894", wide:884 });
  lines(ctx,said,58,h*.31+56,33,{ color:"#e9e4f2", wide:884, lead:1.36 });
};

// One of the desk's documents, lying on it, set as the page that opens over the room is (review.js). It is set again as the
// visitor goes through them (walk.js).
const left = 84, across = 832;
const parts = {
  fields(ctx, y, rows) {
    for (const [name,said] of rows) { line(ctx,name,left,y,26,{ color:inks.soft, wide:280 }); line(ctx,said,left+300,y,26,{ weight:600, wide:across-300 }); y += 42; }
    return y+14;
  },
  table(ctx, y, { columns, rows, total }) {
    const ends = [left+across*.72,left+across-14];
    const row = ([name,...sums],how) => { line(ctx,name,left+14,y,26,{ ...how, wide:380 }); sums.forEach((sum,i) => line(ctx,sum,ends[i],y,26,{ ...how, align:"right", wide:200 })); };
    slab(ctx,left,y-34,across,50,3,"#e3ece6");
    row(columns,{ weight:600, color:inks.teal });
    for (const entry of rows) { y += 50; row(entry); rule(ctx,left,y+17,across); }
    y += 50; row(total,{ weight:600 }); rule(ctx,left,y-33,across,inks.ink,2.4);
    return y+58;
  },
  heading:(ctx, y, said) => { line(ctx,said,left,y+10,31,{ font:serif, weight:500, wide:across }); return y+56; },
  quote(ctx, y, said) {
    const end = lines(ctx,said,left+34,y,26,{ font:serif, weight:500, color:inks.soft, wide:across-50, lead:1.36 });
    slab(ctx,left,y-27,5,end-y+4,2,inks.gilt);
    return end+16;
  },
  text:(ctx, y, said) => lines(ctx,said,left,y,26,{ wide:across, lead:1.36 })+16,
  signed(ctx, y, names) {
    names.forEach(([name,role],i) => {
      const x = left+i*(across/2+10);
      line(ctx,name,x+6,y+44,42,{ font:serif, weight:500, color:"#27407a", wide:across/2-40 });
      rule(ctx,x,y+60,across/2-20,inks.ink,1.6); line(ctx,role,x,y+92,23,{ color:inks.soft, wide:across/2-20 });
    });
    return y+120;
  }
};
export const lying = ({ head, from, filed, under, body }, stamp) => (ctx, w, h) => {
  sheet(ctx,0,0,w,h);
  let y = 92;
  if (from) { line(ctx,from[0],left,y,29,{ weight:600, color:inks.teal, wide:500 }); line(ctx,from[1],left+across,y,24,{ color:inks.soft, align:"right", wide:320 }); rule(ctx,left,y+22,across,inks.teal,2.4); }
  else line(ctx,filed,left+across,y,26,{ weight:600, color:inks.soft, align:"right" });
  y += 86;
  line(ctx,head,left,y,52,{ font:serif, weight:500, wide:across });
  if (under) line(ctx,under,left,y += 40,26,{ color:inks.soft });
  y += 62;
  for (const part of body) {
    if (part.clause) y = parts.text(ctx,y,part.clause+" "+part.name+" "+part.text);
    else { const [what] = Object.keys(part); y = parts[what](ctx,y,part[what]); }
  }
  line(ctx,"Written for the museum. Not a real record.",84,h-66,30,{ color:inks.red, weight:600 });
  if (!stamp) return;
  // A rubber stamp: a double border and heavy letters, worn a little where the pad was dry.
  ctx.save();
  ctx.translate(w*.60,h*.72); ctx.rotate(-.13);
  ctx.globalAlpha = .84; ctx.strokeStyle = inks.red;
  ctx.lineWidth = 11; ctx.strokeRect(-326,-80,652,160); ctx.lineWidth = 3; ctx.strokeRect(-310,-64,620,128);
  line(ctx,stamp.toUpperCase(),0,24,64,{ align:"center", weight:600, color:inks.red, wide:570, apart:3 });
  ctx.restore();
};

const plate = { w:2.86, h:1.43, z:2.09 };
const plates = [[-4.60,route],[4.60,asked]].map(([x,draw]) => ({ at:[x,-6.965,plate.z], w:plate.w, h:plate.h, face:0, light:1, fall:.42, draw, plate:true }));
const page = { at:[standing.record[0],standing.record[1],1.10], w:1.50, h:.99, face:PI, lean:.86, light:1, fall:.26, draw:record };
const names = kinds.map((_,k) => { const a = middleOf(k), r = 6.80; return { at:[r*sin(a),wall.y+r*cos(a),1.005], w:.98, h:.205, face:a+PI, lean:.62, fall:.1, light:1.05, draw:nameplate(k) }; });
const arch = [-1,1].map((s,i) => ({ at:[s*6.76,-2.8,1.035], w:.86, h:.29, face:-s*PI/2, lean:.66, fall:.1, light:1.05, draw:[
  caption("The 323 test documents","Kept out of training, these records still shaped two decisions. The team tested routing thresholds and decoding settings on them."),
  caption("A clue in the filename","Cover the word under the lens. Can you still guess the document type? An audit caught filenames that gave away the answer.")][i] }));
// The door of the strongbox, and what the lens shows.
const vault = { at:[-6.80,-2.8,1.60], w:.30, h:.105, face:PI/2, fall:.1, draw(ctx, w, h) {
  enamel(ctx,w,h,"#2a1a0c");
  line(ctx,"323",w*.42,h*.70,h*.56,{ font:serif, weight:500, color:"#ffd894", align:"right" }); line(ctx,"test papers",w*.46,h*.66,h*.25,{ color:inks.cream, wide:w*.42 });
} };
const clue = { at:[7.02,-2.8,1.50], w:.92, h:.56, face:-PI/2, fall:.2, draw(ctx, w, h) {
  mounted(ctx,w,h,26);
  line(ctx,"File name",80,132,44,{ color:inks.soft });
  line(ctx,"claim_00417.txt",80,h/2+38,96,{ font:mono, wide:840 });
  line(ctx,"An example, not a real file.",80,h-80,38,{ color:inks.soft });
} };
const round = { at:[6.80,-2.685,1.492], w:.40, h:.40, face:-PI/2, fall:.1, draw(ctx, w) {
  // Under the glass: the same letters, larger, and the part of the name that tells.
  ctx.save(); ctx.beginPath(); ctx.arc(w/2,w/2,w/2-6,0,tau); ctx.clip();
  const glass = ctx.createRadialGradient(w*.42,w*.36,60,w/2,w/2,w/2);
  glass.addColorStop(0,"#fffdf6"); glass.addColorStop(.8,"#f4ead3"); glass.addColorStop(1,"#cdbb93");
  ctx.fillStyle = glass; ctx.fillRect(0,0,w,w);
  slab(ctx,70,350,860,290,30,"#b23a2624");
  line(ctx,"claim",w/2,570,290,{ font:mono, color:inks.red, align:"center", wide:820 });
  ctx.restore();
} };
const review = { name:"review", at:[desk[0]+.03,desk[1]-.195,.8035], w:.31, h:.405, face:PI, lean:PI/2, fall:.12, fine:1.9, draw:lying(cases[0]) };
const introduction = origin("digital-mailroom",{ at:[-4.60,-6.962,.78], w:1.4, face:0 });
export const mailPrints = { prints:[...plates,page,...names,...arch,vault,clue,round,review,introduction.print], tint:[1,.955,.89] };

// --- What stands in two of the arches ---
// The test set, under lock: a small safe on a plinth.
function strongbox(own) {
  const { block, bar, ring } = own, x = -7.03, y = -2.8, z = 1.0, front = x+.20;
  block(x,y,z-.03,.46,.80,.10,12,.012); block(x,y,z+.03,.42,.74,.024,0,.006);
  block(x,y,z+.41,.38,.68,.74,2,.022);
  // The door stands proud of the body, with a gilt line let into it.
  block(front,y,z+.41,.036,.60,.66,2,.012);
  const face = front+.0185, put = (a,b) => [0,a,b];
  for (const [a,b,c,d] of [[-.27,.09,.27,.09],[-.27,.73,.27,.73],[-.27,.09,-.27,.73],[.27,.09,.27,.73]]) own.rod([face,y+a,z+b],[face,y+c,z+d],.004,0);
  for (const b of [.17,.65]) bar([front+.006,y-.318,z+b-.05],[front+.006,y-.318,z+b+.05],.017,0,16);
  // A wheel of five spokes on a boss, and the dial beside it.
  const wheel = [face+.050,y+.115,z+.33], dial = [face+.012,y-.135,z+.33];
  ring(wheel,put,[1,0,0],.105,.0105,0,56,12);
  for (let k=0;k<5;k++) { const a = k*tau/5+.3; bar(wheel,[wheel[0],wheel[1]+.128*cos(a),wheel[2]+.128*sin(a)],.0075,0,10); }
  own.limb([[face,wheel[1],wheel[2]],[wheel[0]+.004,wheel[1],wheel[2]],[wheel[0]+.022,wheel[1],wheel[2]],[wheel[0]+.026,wheel[1],wheel[2]]],[.034,.028,.026,.012],0,24);
  own.limb([[face,dial[1],dial[2]],[dial[0],dial[1],dial[2]],[dial[0]+.004,dial[1],dial[2]]],[.062,.060,.052],0,36);
  own.limb([[dial[0],dial[1],dial[2]],[dial[0]+.030,dial[1],dial[2]],[dial[0]+.034,dial[1],dial[2]]],[.030,.026,.016],2,24);
  for (let k=0;k<24;k++) { const a = k*tau/24, on = r => [dial[0]+.005,dial[1]+r*cos(a),dial[2]+r*sin(a)]; own.rod(on(k%6 ? .046 : .040),on(.051),.0016,2); }
  for (const s of sides) for (const t of [.06,.76]) own.limb([[x+.188,y+s*.312,z+t],[x+.197,y+s*.312,z+t],[x+.200,y+s*.312,z+t]],[.014,.011,.004],0,14);
}
// The check on file names: a lens on a turned stand, before the name it found out.
function lens(own) {
  const { turned, block, bar, ring } = own, y = -2.685, h = 1.492, x = 6.815, R = .207, foot = -3.20;
  block(7.045,-2.8,1.50,.03,.98,.62,12,.010); block(7.03,-2.8,.955,.12,1.02,.07,12,.012);
  for (const s of sides) bar([7.045,-2.8+s*.40,.97],[7.045,-2.8+s*.40,1.22],.012,0,12);
  const put = (a,b) => [0,a,b];
  ring([x,y,h],put,[1,0,0],R,.017,0,72,14); ring([x-.012,y,h],put,[1,0,0],R-.013,.005,12,72,8);
  turned(6.90,foot,[[0,.925],[.105,.925],[.105,.940],[.090,.952],[.050,.962],[.026,.985],[.017,1.02],[.017,1.10],[.028,1.115],[.017,1.13],[.013,1.17],[.013,h-.03],[.026,h-.022],[.026,h+.022],[.013,h+.03],[.020,h+.05],[0,h+.075]],0,30);
  // The arm that holds it, with a walnut grip.
  bar([6.90,foot,h],[x+.004,y-R-.012,h],.011,0,12); bar([6.888,foot+.07,h],[6.832,foot+.255,h],.018,12,16);
}
export function pieces(kit) {
  const own = joiner(kit);
  framed(kit,introduction.print,{ lamp:false });
  for (const print of plates) framed(kit,print);
  readingCase(kit,page);
  for (const print of [...names,...arch]) plateFoot(kit,print);
  strongbox(own);
  lens(own);
}

// What the visitor can take away from each object, in the same order as the prints at the door and in the arches.
export const mailLabels = [
  introduction,
  { print:plates[0], title:"Who decides?", notes:["The sorter chooses a document type. An uncertain decision gets a second reading. At the review desk, you can decide what to do with a document that still resists classification.","Each type has a specialist that extracts the relevant facts."] },
  { print:plates[1], title:"The cost of fewer reviews", notes:[
    "All four models received the same 1,000 documents. The thresholds were tuned for qwen3.7-flash. Of these documents, 483 had already been used in prompt development.",
    ...sorters.map(([name,cost,sent,wrong]) => name+" · $"+cost.toFixed(2)+(name==="jev-1.14" ? " list price, one contract refused" : " billed")+" · "+sent+" sent for review · "+wrong+" misclassified without review."),
    "Source: Digital Mailroom, four-sorter comparison, revision b878486."
  ] },
  { print:page, title:"Read the claim", notes:["This fictional outpatient claim, 0000-EXAMPLE, covers 2 March 2009. The provider billed $312.00. Medicare paid $214.40. The statement lists $44.00 as the patient’s responsibility.","The remaining difference cannot be assigned from this excerpt alone."] },
  { print:arch[0], title:"What the safe protects", notes:["The 323 test records stayed out of training. The team also used them to compare routing thresholds and decoding settings, so they cannot serve as a fully independent final test."] },
  { print:clue, title:"A clue under the lens", notes:["In the invented filename claim_00417.txt, the word “claim” reveals the answer before a model reads the document. The project checks filenames and titles for clues like this."] }
];
