const ink="#081528", pearl="#e1ffed", gold="#ffbd59", teal="#447c99";
// Black skin on a dark card: light enough to keep its outline.
const sable="#1c3f66";
const ivory="#ece0c4", horn="#b9a47f";
// The fish that share an outline: how far the tail and the back fin reach, how deep the body is and how that changes
// u of the way along it, and its coat at x along the card and y from the middle line, over the colour of its belly.
const shared={
  whaleShark:{ fin:teal, tail:3, back:6, deep:10, fill:u=>.58+u,
    coat:(x,y,belly)=>y<3 && (x%11===0 || (x+(y+12)%8)%6===0 && y%4===0) ? pearl : belly ?? "#315573" },
  sucker:{ fin:"#9ab9bf", tail:12, back:12, deep:4, fill:()=>1, coat:(x,y,belly)=>belly ?? (Math.abs(y)<2 ? ink : "#a0b9b5") },
  sardine:{ fin:teal, tail:12, back:12, deep:9, fill:()=>1,
    coat:(x,y,belly)=>y===-2 && x%5===0 && x<70 ? ink : belly ?? (y<-3 ? teal : "#97d7e3") },
  fusilier:{ fin:gold, tail:12, back:12, deep:9, fill:()=>1, coat:(x,y,belly)=>belly ?? (y<-3 ? gold : "#408ddd") }
};
function fish({dot,poly},q,{fin,tail,back,deep,fill,coat},marks=()=>{}) {
  const tip=9+5*q;
  poly(fin,[29,24],[tip,tail],[16,24],[tip+1,36],[29,26]);
  poly(fin,[39,20],[38,back],[56,20]);
  for(let x=20;x<91;x++) {
    const u=(x-20)/71, h=deep*Math.pow(Math.sin(u*Math.PI),.5)*fill(u);
    for(let y=-Math.floor(h);y<=h;y++) dot(x,24+y,coat(x,y,y>h*.43 ? pearl : null));
  }
  marks();
  poly(fin,[64,26],[47,37+q*2],[55,26]);
  dot(80,21,gold,4,4); dot(81,22,ink,2,2);
}
// One drawing for each species, in the order of the guide (reef.js).
// q holds the animal's stroke, -1 to 1; line draws a row of small dots along a function of 0 to 1.
const drawings=[
  function whaleShark(tools,q) { fish(tools,q,shared.whaleShark,()=>{ for(let i=0;i<5;i++) tools.dot(68+i*2,23,ink,1,5); }); },
  function sucker(tools,q) { fish(tools,q,shared.sucker,()=>tools.dot(67,19,pearl,16)); },
  function manta({dot,poly},q) {
    for(const side of [-1,1]) {
      const y=d=>24+side*d;
      poly(sable,[8,24],[37,y(2)],[35,y(5)],[43+q*6,y(23)],[71,y(6)],[81,y(5)],[73,24]);
      poly(teal,[39,y(4)],[43+q*6,y(21)],[69,y(5)],[55,y(9)]);
      poly(pearl,[66,y(4)],[52,y(13)],[56,y(6)],[62,y(4)]);
      dot(69,y(5),gold,2,2);
    }
    dot(7,24,ink,33);
  },
  function hawksbill({dot,poly},q) {
    for(const side of [-1,1]) {
      const y=d=>24+side*d;
      poly("#709566",[55,24],[66,y(9)],[46+12*q,y(23)],[42+10*q,y(19)]);
      poly(teal,[42,24],[26,y(16)],[34,y(4)]);
      dot(64,y(4),ink,12,3);
    }
    dot(61,20,"#83a075",17,9);
    dot(74,21,ink,2,2);
    for(let x=-20;x<=20;x++) for(let y=-14;y<=14;y++) {
      if(x*x/400+y*y/196>1) continue;
      const a=Math.abs(y), u=(x+24+(a>5?4:0))%9;
      dot(48+x,24+y,a===5 || u===0 ? "#492a21" : a>11 || u===1 ? gold : (x+y)%4 ? "#b96332" : "#eb9542");
    }
  },
  function sardine(tools,q) { fish(tools,q,shared.sardine); },
  function fusilier(tools,q) { fish(tools,q,shared.fusilier); },
  function hammerhead({dot,poly,line},q) {
    line(70,t=>[12+72*t,24+3*q*Math.sin(3-3*t)*(1-t)],t=>1+8*Math.sin(Math.PI*Math.min(1,t*.62+.2))**2*(t<.9?1:.6),"#6f95a6");
    poly("#557c90",[14,24+2*q],[4,14+3*q],[9,24+2*q],[4,34+3*q]);
    for(const side of [-1,1]) { poly("#557c90",[56,24+4*side],[44,24+19*side],[49,24+4*side]); poly("#557c90",[34,24+3*side],[29,24+9*side],[30,24+2*side]); }
    poly("#7fa6b5",[84,8],[89,11],[87,18],[91,24],[87,30],[89,37],[84,40],[80,30],[78,24],[80,18]);
    dot(85,8,ink,3,2); dot(85,38,ink,3,2); poly("#416577",[52,24],[42,21],[42,27]);
  },
  function eagleRay({dot,poly,line},q) {
    line(46,t=>[2+42*t,24+2*q*Math.sin(5-5*t)*(1-t)],()=>.6,"#bcd3cf");
    for(const side of [-1,1]) {
      poly(sable,[40,24],[46,24+(21+2*q)*side],[62,24+9*side],[74,24+4*side],[74,24]);
      poly("#214a68",[43,24],[48,24+(18+2*q)*side],[61,24+8*side],[71,24+3*side],[71,24]);
    }
    poly("#2c5a78",[70,20],[84,22],[88,24],[84,26],[70,28]);
    for(let i=0;i<46;i++) { const a=i*2.4, r=2.6*Math.sqrt(i), x=57+r*Math.cos(a)*.8, y=24+r*Math.sin(a); if(Math.abs(y-24)<17-Math.abs(x-54)*.9) dot(x,y,pearl,i%3?1:2,i%3?1:2); }
    dot(78,20,gold,2,2); dot(78,27,gold,2,2);
  },
  function angelfish({dot,poly},q) {
    poly(gold,[30,24],[17+2*q,14],[17+2*q,34]);
    for(let x=-27;x<=27;x++) for(let y=-19;y<=19;y++) {
      if(x*x/729+y*y/361>1) continue;
      const band=Math.sin((y-.28*x)*1.15+.6*Math.sin(x*.2)), mask=x>12 && x<18 && y<6;
      dot(54+x,24+y,mask?sable:x>18?(y>2?pearl:"#7fb4ff"):x>8?sable:band>.1?gold:"#2453b8");
    }
    dot(70,20,gold,2,2); poly("#2453b8",[56,33],[45,41+q],[52,33]);
  },
  function tang({dot,poly},q) {
    poly(gold,[28,24],[14+2*q,13],[18+2*q,24],[14+2*q,35]);
    for(let x=-26;x<=26;x++) for(let y=-15;y<=15;y++) {
      if(x*x/676+y*y/225>1) continue;
      const loop=y<-7+.02*x*x || y<0 && x<-6 || Math.hypot((x+2)/15,(y+1)/8)<1 && Math.hypot((x+1)/9,(y-1)/4)>1;
      dot(54+x,24+y,loop&&x<17?"#163a86":y>9?"#5c94ff":"#2f62f2");
    }
    poly(gold,[62,26],[51,31+2*q],[56,24]); dot(73,20,pearl,3,3); dot(74,21,ink);
  },
  function goldie({dot,poly},q) {
    poly("#ff8a3c",[32,24],[10+2*q,9],[24,24],[10+2*q,39]);
    poly("#ff6f45",[66,18],[60,5],[56,12],[40,10],[34,20]); poly("#ff6f45",[50,30],[40,38+q],[42,29]);
    for(let x=30;x<84;x++) { const u=(x-30)/54,h=11*Math.pow(Math.sin(Math.PI*Math.min(1,.10+u*.9)),.7); for(let y=-Math.floor(h);y<=h;y++) dot(x,24+y,y>h*.45?"#ffc79a":(x+2*y)%7?"#ff8a3c":"#ffb05c"); }
    for(let i=0;i<16;i++) dot(74-i,22+i*.5,"#b36bff",2);
    dot(76,20,"#7fd4ff",4,4); dot(77,21,ink,2,2);
  },
  function cuttlefish({dot,poly,line},q) {
    for(let x=14;x<64;x++) { const u=(x-14)/50,h=11*Math.pow(Math.sin(Math.PI*Math.min(1,.08+.8*u)),.6), w=1.6*Math.sin(x*.55+q*3); dot(x,24-h-2+w,"#bfe8e2",1,3); dot(x,24+h+w,"#bfe8e2",1,3);
      for(let y=-Math.floor(h);y<=h;y++) dot(x,24+y,Math.sin(x*.42+Math.sin(y*.6)*1.6+q)>.45?"#5d3626":(x*7+y*13)%11?"#c08a5c":pearl); }
    for(let i=-3;i<=3;i++) line(18,t=>[70+18*t,24+i*(1.6-.9*t)+2*q*t*t*(i%2?1:-1)],()=>.8,i%2?"#a87650":"#c99a6e");
    poly("#b17f56",[60,15],[72,18],[72,30],[60,33]); dot(66,18,gold,4,4); dot(66,20,ink,4,1);
  },
  function seaDragon({dot,poly,line},q) {
    const body=t=>[14+58*t+4*Math.sin(t*3),33-15*t+8*Math.sin(t*5.6)];
    for(const [t,side] of [[.08,1],[.24,-1],[.4,1],[.52,-1],[.66,1],[.78,-1]]) { const [x,y]=body(t); line(8,k=>[x-2*k+q*k,y+side*9*k],()=>.6,"#8a7a2c"); for(const k of [-4,0,4]) poly(k?"#6fa04a":"#a3bf52",[x-2+q,y+side*7],[x-5+k+q*2,y+side*14],[x+1+k+q,y+side*13]); }
    line(80,body,t=>.8+2.6*Math.sin(Math.PI*Math.min(1,t*.9+.05))**2,"#d9a441"); for(let i=1;i<14;i++) { const [x,y]=body(.2+i*.045); dot(x,y-2,"#f3e3a0",1,4); }
    line(22,t=>[72+18*t,17-2*t],t=>t>.9?1.5:.8,"#d9a441"); poly("#d9a441",[68,14],[76,14],[77,20],[69,22]); dot(73,16,ink,2,2);
  },
  function nautilus({dot,line},q) {
    for(let i=0;i<9;i++) line(14,t=>[66+15*t,28+i*1.6-6+2*q*t*Math.sin(i*2)+t*(i-4)],()=>.6,i%2?"#ffd9a8":"#e59b62");
    for(let x=-22;x<=22;x++) for(let y=-20;y<=20;y++) {
      const r=Math.hypot(x,y), a=Math.atan2(y,x); if(r>16+3.6*Math.cos(a-.5)) continue;
      const turn=Math.sin(a*7+r*.32); dot(50+x,24+y,r<3?ink:Math.abs((Math.log(r)/.42-a/6.283*2+20)%2-1)<.10?"#8a4a34":turn>.25&&x<8&&r>6?"#b5482c":pearl);
    }
    dot(65,24,"#e59b62",5,8); dot(66,26,pearl,3,3); dot(67,27,ink);
  },
  function moonJelly({dot,line},q) {
    const w=25-2.5*q, h=15+2*q;
    for(let i=0;i<22;i++) line(9,t=>[50-w+2+i*(2*w-4)/21+1.4*Math.sin(t*4+i),22+t*(9+i%3)],()=>.5,"#6fa9d8");
    for(let i=0;i<4;i++) line(22,t=>[43+i*4.6+2*Math.sin(t*6+i*2+q),20+21*t],t=>1.3-t*.7,"#bfd2ff");
    for(let x=-w;x<=w;x++) for(let y=-h;y<=2;y++) { const e=x*x/(w*w)+y*y/(h*h); if(e<=1 && (e>.80 || (x+2*y+64)%3===0)) dot(50+x,23+y,e>.80?"#b9ecff":"#3f7fb8"); }
    for(const u of [-12,-4,4,12]) for(let a=.4;a<5.9;a+=.5) dot(50+u+3*Math.cos(a+1.6),15+2.6*Math.sin(a+1.6),"#ff8bdc");
  },
  function seaNettle({dot,line},q) {
    const w=17-1.6*q, h=12+1.4*q;
    for(let i=0;i<10;i++) line(30,t=>[50-w+1+i*(2*w-2)/9+3.4*Math.sin(t*5+i*1.3)*t,15+31*t],()=>.5,"#c4452c");
    for(let i=0;i<3;i++) line(34,t=>[45+i*5+2.6*Math.sin(t*8+i*2+q),14+(26-3*i)*t],t=>2.1-1.5*t+.6*Math.sin(t*40),"#ffd7b8");
    for(let x=-w;x<=w;x++) for(let y=-h;y<=2;y++) { const e=x*x/(w*w)+y*y/(h*h); if(e<=1) dot(50+x,16+y,e>.8?"#ffd27a":Math.abs(Math.sin(x*3.6/(.35+(y+h)/h)))>.86?"#a8431a":"#f09331"); }
  },
  // The skeletons that hang in the halls (bones.js) come after every animal. They hold still.
  function whaleBones({dot,poly,line}) {
    const at=t=>[8+56*t,13+13*t*t];
    line(54,at,t=>.8+1.3*Math.sin(Math.PI*Math.min(1,t+.1)),ivory);
    for(let i=0;i<26;i++) { const [x,y]=at(i/26), h=5*Math.sin(Math.PI*Math.min(1,i/26+.12)); line(4,t=>[x-1.5*t,y-1-h*t],()=>.5,horn); }
    for(let i=0;i<10;i++) { const [x,y]=at(.60+i*.040), d=9+6*Math.sin(Math.PI*(i+2)/12); line(14,t=>[x-7*t*t,y+2+d*t],()=>.5,i%2?ivory:horn); }
    poly(ivory,[63,22],[70,21],[74,27],[92,37],[91,39],[72,34],[64,31]);
    line(26,t=>[67+26*t,34+9*Math.sin(Math.PI*t*.78)],()=>1.2,ivory);
    for(let i=0;i<9;i++) line(3,t=>[74+i*1.8,34+i*.5+4*t],()=>.5,"#6d5a45");
    poly(ivory,[57,33],[62,35],[52,43],[47,46],[50,41]);
  },
  function porpoiseBones({dot,poly,line}) {
    for(const [x,y,k] of [[70,15,1],[52,37,.6]]) {
      const at=t=>[x-54*k*t,y-3*k*Math.sin(t*3.2)];
      line(46,at,t=>Math.max(.5,1.3*k*(1-t)),ivory);
      for(let i=0;i<20;i++) { const [u,v]=at(i/22); line(3,t=>[u,v-1-4*k*(1-i/24)*t],()=>.5,horn); }
      for(let i=0;i<8;i++) { const [u,v]=at(.05+i*.045); line(8,t=>[u-3*k*t*t,v+1+(6+3*Math.sin(i*.42))*k*t],()=>.5,i%2?ivory:horn); }
      poly(ivory,[x-1,y-3*k],[x+5*k,y-7*k],[x+11*k,y-3*k],[x+19*k,y+2*k],[x+18*k,y+4*k],[x+4*k,y+4*k]);
      dot(x+8*k,y-k,ink,2,2);
    }
  },
  function oarfishBones({poly,line}) {
    const at=t=>[80-74*t,26+7*Math.sin(t*6.4+.5)];
    for(let i=0;i<48;i++) { const [x,y]=at(i/48); line(6,t=>[x,y-7*t],()=>.5,i%2?"#ff8f78":horn); if(i%2) line(4,t=>[x,y+5*(1-i/60)*t],()=>.5,horn); }
    line(90,at,t=>1.5-.9*t,ivory);
    for(let i=0;i<5;i++) line(16,t=>[82-(4+4*i)*t,23-(20-2*i)*Math.sin(t*1.5)],()=>.5,"#ff8f78");
    poly(ivory,[78,22],[86,23],[93,29],[90,33],[79,31]); line(18,t=>[76-24*t,33+10*t],()=>.5,"#ff8f78");
  }
];
// Low-resolution field drawings use the selected animal's actual stroke phase.
export function portraitCard(dialog) {
  const canvas=document.createElement("canvas");
  canvas.className="field-art";
  canvas.width=100;
  canvas.height=48;
  // Hidden until an animal is named: the card is made before the first frame that could say so.
  canvas.hidden=true;
  canvas.setAttribute("aria-hidden","true");
  dialog.querySelector(".placard").prepend(canvas);
  const ctx=canvas.getContext("2d");
  let previous;
  const card=(kind,beat) => {
    // Without a 2D context the card stays hidden; the species name and the tank carry on.
    canvas.hidden=kind<0 || !ctx;
    if (kind<0 || !ctx) return;
    const frame=Math.round(beat*4), key=kind+"/"+frame;
    if(previous===key) return;
    previous=key;
    const stroke=Math.sin(frame/4);
    ctx.clearRect(0,0,100,48);
    const dot=(x,y,color,w=1,h=1)=>{
      ctx.fillStyle=color;
      ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    for(let i=0;i<38;i++) dot((7*i)%97,(13*i)%47,"#328496");
    const poly=(color,...points)=>{
      ctx.beginPath();
      for(const [x,y] of points) ctx.lineTo(Math.round(x),Math.round(y));
      ctx.closePath();
      ctx.fillStyle=color;
      ctx.fill();
    };
    // A soft line: at gives its points, wide its half-width there.
    const line=(n,at,wide,color)=>{ for(let i=0;i<=n;i++) { const [x,y]=at(i/n), r=wide(i/n); dot(x-r+.5,y-r+.5,color,Math.max(1,Math.round(2*r)),Math.max(1,Math.round(2*r))); } };
    drawings[kind]({dot,poly,line},stroke);
  };
  card.remove=() => canvas.remove();
  return card;
}
