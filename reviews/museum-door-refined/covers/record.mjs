// Runs the museum's own renderer and writes down every drawing command it gives.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL, fileURLToPath } from "node:url";
const jobs=JSON.parse(fs.readFileSync(process.argv[2])), out=process.argv[3];
const C=JSON.parse(fs.readFileSync("consts.json")); const here=process.cwd();
const root="/home/claude/resume/assets/emergence/";
const blob=fs.openSync(out+".bin","w"); let at=0; const lines=[];
const put=b=>{ const u=Buffer.from(b.buffer??b,b.byteOffset??0,b.byteLength); fs.writeSync(blob,u); const r={b:at,n:u.length}; at+=u.length; return r; };
let next=1; const state={};
const enc=a=>{
  if (a===null||a===undefined) return null;
  if (typeof a==="number"||typeof a==="boolean"||typeof a==="string") return a;
  if (a.__id) return {o:a.__id};
  if (a.__loc) return {l:a.__loc};
  if (a.__rgba) return {...put(a.__rgba()),w:a.width,h:a.height};
  if (ArrayBuffer.isView(a)||a instanceof ArrayBuffer) return put(a);
  if (Array.isArray(a)) return {f:a.map(Number)};
  if (typeof a==="object" && "width" in a) return {...put(new Uint8Array(4*(a.width||1)*(a.height||1))),w:a.width||1,h:a.height||1};
  throw Error("arg "+a);
};
const known={MAX_TEXTURE_SIZE:8192,MAX_RENDERBUFFER_SIZE:8192};
const gl=new Proxy({},{ get(t,k){
  if (k in t) return t[k];
  if (typeof k!=="string") return undefined;
  if (/^[A-Z]/.test(k)) { if (!(k in C)) throw Error("const "+k); return C[k]; }
  if (k==="then") return undefined;
  return t[k]=(...a)=>{
    if (k==="getParameter") {
      for (const n in known) if (C[n]===a[0]) return known[n];
      if (a[0]===C.ARRAY_BUFFER_BINDING) return state.ab??null;
      if (a[0]===C.CURRENT_PROGRAM) return state.prog??null;
      if (a[0]===C.RENDERBUFFER_BINDING) return state.rb??null;
      if (a[0]===C.VERTEX_ARRAY_BINDING) return state.va??null;
      if (a[0]===C.FRAMEBUFFER_BINDING) return state.fb??null;
      throw Error("getParameter "+a[0].toString(16)); }
    if (k==="getInternalformatParameter") return new Int32Array([4]);
    if (k==="getProgramParameter"||k==="getShaderParameter") return true;
    if (k==="checkFramebufferStatus") return C.FRAMEBUFFER_COMPLETE;
    if (k==="getExtension") return {};
    if (/InfoLog$/.test(k)) return "";
    if (k==="getUniformLocation") return {__loc:[a[0].__id,a[1]]};
    if (k==="invalidateFramebuffer") return;
    if (k==="bindBuffer"&&a[0]===C.ARRAY_BUFFER) state.ab=a[1];
    if (k==="useProgram") state.prog=a[0];
    if (k==="bindRenderbuffer") state.rb=a[1];
    if (k==="bindVertexArray") state.va=a[0];
    if (k==="bindFramebuffer") state.fb=a[1];
    let r;
    if (/^create/.test(k)) r={__id:next++};
    lines.push([k,r?r.__id:0,a.map(enc)]);
    return r;
  };
}});
const pic=(w,h,data)=>({width:w,height:h,data,__rgba(){return this.data;}});
const noop=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==="width"?10:noop,apply:()=>noop,set:()=>true});
const canvas=()=>{ const c={width:300,height:150,style:{},data:null,
  getContext(){ return new Proxy({},{ get:(t,k)=>k==="drawImage"?(m,x,y)=>{
      c.data??=new Uint8Array(4*c.width*c.height); if(!m.data) return;
      for(let j=0;j<m.height;j++) for(let i=0;i<m.width;i++){ const s=4*(j*m.width+i),d=4*((y+j)*c.width+x+i),A=m.data[s+3]/255;
        for(let q=0;q<3;q++) c.data[d+q]=m.data[s+q]*A+c.data[d+q]*(1-A); c.data[d+3]=Math.min(255,m.data[s+3]+c.data[d+3]*(1-A)); }
    }: t[k]??noop, set:(t,k,v)=>(t[k]=v,true) }); },
  __rgba(){ return c.data??new Uint8Array(4*c.width*c.height); } }; return c; };
globalThis.Image=class { set src(u){ const n=path.basename(fileURLToPath(u),".webp"); [this.width,this.height]=fs.readFileSync(here+"/"+n+".size","utf8").split(" ").map(Number); this.data=fs.readFileSync(here+"/"+n+".rgba"); } decode(){return Promise.resolve();} removeAttribute(){} __rgba(){return this.data;} };
globalThis.devicePixelRatio=2; globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
globalThis.document={ createElement:()=>canvas(), querySelector:()=>({value:"uhd"}), fonts:{ready:Promise.resolve(),load:()=>Promise.resolve()}, addEventListener(){}, documentElement:{} };
globalThis.window=globalThis;
globalThis.fetch=async u=>{ const b=fs.readFileSync(fileURLToPath(u)); return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length),json:async()=>JSON.parse(b)}; };
import { createRequire } from "node:module";
const emergence=createRequire("/home/claude/resume/")("/home/claude/resume/assets/js/emergence.js"), cache={};
const portrait=i=>cache[i]??=(()=>{ const paths=emergence.runs(i); const sc=[[4,2,3],[2,4,3],[2,3,4]][i].map(ax=>{let lo=Infinity,hi=-Infinity; for(const p of paths) for(const q of p){lo=Math.min(lo,q[ax]);hi=Math.max(hi,q[ax]);} return p=>(p[ax]-lo)/(hi-lo)-.5;}); return paths.map(p=>p.map(q=>sc.map(f=>f(q)))); })();
const view={width:1,height:1,clientWidth:jobs[0].cw,clientHeight:jobs[0].ch,getContext:()=>gl,addEventListener(){}};
known.MAX_TEXTURE_SIZE=known.MAX_RENDERBUFFER_SIZE=8192;
const {renderer}=await import(pathToFileURL(root+"walk.js"));
const clear=pic(1,1,new Uint8Array(4));
const draw=await renderer(view,Array(7).fill(clear),portrait,new AbortController().signal);
if (jobs.some(j=>j.room===11)) {
  const [{domePass},{charted}]=await Promise.all([import(pathToFileURL(root+"dome.js")),import(pathToFileURL(root+"planetarium.js"))]);
  globalThis.sky=draw.furnish(11,domePass); sky.fill(charted(new Uint8Array(fs.readFileSync(root+"atlas/sky.bin")))); 
}
for (const j of jobs) {
  view.clientWidth=j.cw; view.clientHeight=j.ch;
  known.MAX_TEXTURE_SIZE=j.max||4096;
  if (j.room===11) { sky.clear(); sky.enter(true); sky.finish(j.time); sky.state.chosen=j.star??-1; if (j.push!==undefined) sky.push(j.time-j.push,j.to,1,1); }
  if (j.began!==undefined) draw.begin(j.began);
  draw(j.x,j.y,j.angle,j.room,j.time??0,false,0,false,j.look??0,j.height??1.62);
  lines.push(["__save",0,[j.name,view.width,view.height]]);
}
fs.writeFileSync(out+".jsonl",lines.map(l=>JSON.stringify(l)).join("\n")); console.log(lines.length,at,view.width,view.height);
