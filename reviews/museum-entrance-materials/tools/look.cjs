// usage: node look.cjs room out-prefix "x,y,angleDeg,look[,eye]" ... ; env W,H,ACT(seconds after perform), CLICK
const { chromium } = require("playwright"), http=require("http"), fs=require("fs"), path=require("path");
const root=process.env.ROOT||".";
const [,,room,prefix,...views]=process.argv, W=+(process.env.W||1280), H=+(process.env.H||800);
const types={".js":"text/javascript",".html":"text/html",".css":"text/css",".webp":"image/webp",".svg":"image/svg+xml",".json":"application/json",".woff2":"font/woff2"};
const server=http.createServer((q,r)=>{
  let p=decodeURIComponent(q.url.split("?")[0]); if(p.startsWith("/resume")) p=p.slice(7);
  let f=p.startsWith("/assets/emergence/")||p.startsWith("/assets/js/") ? root+p : root+"/docs"+p;
  if(!fs.existsSync(f)) f=root+"/docs"+p;
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  let b=fs.readFileSync(f);
  if(p.endsWith("/walk.js")) b=b.toString().replace("  const life = new AbortController(), own",'  window.__go=(u,v,a,l=0,e)=>{ goal=null; ahead=aside=turning=spin=0; aim=null; x=u;y=v;angle=a; tilt(l); if(e) eyes=e; paint(); }; window.__act=()=>play.click(); window.__hold=(g,doors,a,l=0)=>{ goal=null; aim=null; x=.045;y=-.13; angle=a; tilt(l); ground=g; draw.hoist.splice(0,4,g-5.7,0,0,doors); dialog.querySelector(".quality").value="uhd"; paint(); }; window.__at=()=>[x,y,angle,room,eyes,ground,time]; window.__time=t=>{time=t;paint()}; window.__paint=()=>paint();\n  const life = new AbortController(), own');
  if(p==="/emergence.html"){ let t=b.toString(); if(!t.includes('class="below"')) t=t.replace(/(<button class="upstairs">Upstairs<\/button>)/,'$1<button class="below">Downstairs</button>').replace(/(<button class="enter-room">Enter room<\/button>)/,'$1<button class="descend" hidden>Go down</button>'); b=t; }
  if(process.env.PATCH) for(const one of process.env.PATCH.split("@@")){ const [n,x,y]=one.split("=>"); if(p.endsWith("/"+n)){ b=b.toString(); if(!b.includes(x)) console.log("no patch",x); b=b.replace(x,y); } }
  r.writeHead(200,{"content-type":types[path.extname(f)]||"application/octet-stream"}); r.end(b);
}).listen(0,async()=>{
  const port=server.address().port;
  process.on("unhandledRejection",e=>{ console.log(String(e.message).slice(0,300)); process.exit(1); });
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  const page=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:+(process.env.DPR||1), hasTouch:!!process.env.TOUCH, colorScheme:process.env.SCHEME||null});
  page.on("console",m=>{ if(["error","warning"].includes(m.type())&&!/GPU stall|swiftshader|GL Driver/i.test(m.text())) console.log(m.type(),m.text().slice(0,1500)); });
  page.on("pageerror",e=>console.log("ERR",e.stack));
  await page.goto(`http://localhost:${port}/emergence.html#museum`);
  await page.waitForSelector("dialog.rotunda[open]",{timeout:20000});
  await page.waitForTimeout(500);
  await page.evaluate(()=>{ const q=document.querySelector(".rotunda .quality"); });
  const enter = async sel => page.evaluate(s=>document.querySelector(s).click(),sel);
  const r=+room, named={6:".aquarium",7:".garden",9:".waves",10:".upstairs",13:".below"};
  if (r===14) {} else if (r===-1) await enter(".walk");
  else if (named[r]) await enter(named[r]);
  else if (r<=5||r===8) { await enter(".walk"); await page.waitForFunction(()=>document.querySelector("#museum").dataset.space==="-1",null,{timeout:20000});
    const i=r===8?6:r; const t=r===8?1.5*Math.PI:i*Math.PI/3, s=r===8?4.25:2.9; await page.evaluate(([t,s])=>__go(s*Math.sin(t),s*Math.cos(t),t),[t,s]); await page.waitForTimeout(400); await enter(".enter-room"); }
  else { await enter(".walk"); await page.waitForFunction(()=>document.querySelector("#museum").dataset.space==="-1",null,{timeout:20000}); await page.evaluate(d=>document.querySelector("#museum").dispatchEvent(new CustomEvent("through",{detail:d})),r); }
  await page.waitForFunction(r=>document.querySelector("#museum").dataset.space===String(r),r,{timeout:+(process.env.T||12000)});
  await page.waitForTimeout(1500);
  if(r===13&&!process.env.RIDE) { await page.waitForFunction(()=>__at()[5]===0&&!document.querySelector(".enter-room").matches(".x"),null,{timeout:60000}); await page.waitForFunction(()=>!document.querySelector('#museum').classList.contains('seated')&&!document.querySelector('.compass').checkVisibility()===false,null,{timeout:30000}).catch(()=>console.log('still seated/compass')); await page.waitForTimeout(500); }
  if(process.env.CLICK) for (const s of process.env.CLICK.split("|")) { await enter(s); await page.waitForTimeout(+(process.env.WAIT||1500)); }
  let k=0;
  if(process.env.TYPE){ for(const c of process.env.TYPE.split("|")){ await page.fill(".terminal input",c); await page.press(".terminal input","Enter"); await page.waitForTimeout(500); const over=await page.evaluate(()=>{ const s=document.querySelector(".terminal-screen"); return [s.scrollWidth>s.clientWidth, [...document.querySelectorAll(".terminal-log .wide")].some(w=>w.scrollWidth>w.clientWidth)]; }).catch(()=>[]); console.log(c,over.join()); await page.locator(".terminal").screenshot({path:prefix+"-"+(k++)+".png"}).catch(async()=>page.screenshot({path:prefix+"-"+(k-1)+".png"})); } await b.close(); server.close(); return; }
  if(!process.env.HUD) await page.addStyleTag({content:".gallery-top,.gallery-base,.compass,.hud,.pin,.footing{visibility:hidden!important}"});
  if(process.env.ACT){ await page.evaluate(()=>__act()); await page.waitForTimeout(1000*+process.env.ACT); }
  if(process.env.STILL!=="0" && !process.env.ACT) await enter(".pause-reef").catch(()=>{});
  for(const v of views){ const [x,y,a,l,e]=v.split(",").map(Number); if(v[0]==="h"){ const [g,d,an,lk]=v.slice(1).split(",").map(Number); await page.evaluate(([g,d,a,l])=>__hold(g,d,a*Math.PI/180,l||0),[g,d,an,lk]); } else if(v!=="-") await page.evaluate(([x,y,a,l,e])=>__go(x,y,a*Math.PI/180,l||0,e||undefined),[x,y,a,l,e]); await page.waitForTimeout(700); if(process.env.HUD) { await page.mouse.move(W/2+k,H/2); await page.waitForTimeout(600); } await page.screenshot({path:`${prefix}-${k++}.png`}); }
  if(process.env.TIME) console.log(await page.evaluate(()=>{ const t=performance.now(); for(let i=0;i<3;i++) __paint(); const c=document.querySelector(".walk-view"),g=c.getContext("webgl2"); g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4)); return [(performance.now()-t)/3,c.width,c.height]; }));
  await b.close(); server.close();
});
