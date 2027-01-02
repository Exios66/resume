import{cases as x}from"./cases.js?v=0219754a6a";import{kinds as h,tints as _}from"./mailroom.js?v=629ab3db56";const e=(t,o,...n)=>{const s=Object.assign(document.createElement(t),o);return s.append(...n),s},W=["a contract","correspondence","a merger agreement","an insurance claim","a corporate record"],B=`
.review {
  --ink: #2a2433; --soft: #5b5160; --rule: #cdb78f; --teal: #0f5c64; --red: #a8261c;
  box-sizing: border-box; width: min(980px,calc(100vw - 40px)); max-width: none; max-height: calc(100dvh - 40px); margin: auto; padding: 0;
  border: 1px solid #7d5a32; border-radius: 10px; overflow: hidden; color: var(--ink); background: #f3e7cf; font: 16px/1.5 var(--sans,system-ui,sans-serif);
  box-shadow: 0 0 0 8px #3b2114,0 0 0 9px #c98d45,0 26px 90px #000c;
}
.review[open] { display: grid; grid-template: auto minmax(0,1fr) auto / minmax(0,1.08fr) minmax(0,1fr); }
.review::backdrop { background: #04081559; }
.review-bar { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; padding: 8px 10px 8px 22px; border-bottom: 1px solid var(--rule); }
.review-bar h2 { margin: 0; font: 500 23px/1.2 var(--serif,Georgia,serif); letter-spacing: -.01em; }
.review-bar .count { color: var(--soft); white-space: nowrap; }
.review-bar button { white-space: nowrap; }
.review button { box-sizing: border-box; min-height: 44px; padding: 8px 14px; border: 1px solid #a98a5a; border-radius: 8px; background: #fffaf0; color: inherit; font: inherit; cursor: pointer; }
.review button:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.review-bar button { margin-left: auto; }
.review-paper { position: relative; margin: 20px 10px 20px 22px; padding: 20px 30px 14px; display: flex; flex-direction: column; overflow: auto; background: #fffaf0; box-shadow: 0 0 0 1px #e2d3b2,0 2px 3px #5b3a1826,0 10px 26px -8px #5b3a1870; }
.review-paper .from { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 16px; margin: 0 0 16px; padding-bottom: 8px; border-bottom: 2px solid var(--teal); font-size: 14px; line-height: 1.5; color: var(--soft); }
.review-paper .from b { color: var(--teal); font-size: 15px; font-weight: 650; }
.review-paper .from.filed { border: 0; padding: 0; margin-bottom: 4px; justify-content: flex-end; font-weight: 600; }
.review-paper h4 { margin: 0 0 12px; font: 500 27px/1.16 var(--serif,Georgia,serif); letter-spacing: -.012em; color: var(--ink); text-wrap: balance; }
.review-paper .under { margin: -8px 0 4px; color: var(--soft); }
.review-paper:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.review-text { font-size: 15px; line-height: 1.5; }
.review-text > * { margin: 0 0 11px; }
.review-text p { text-wrap: pretty; }
.review-text h5 { margin: 12px 0 6px; font: 500 18px/1.25 var(--serif,Georgia,serif); color: var(--ink); }
.review-text .clause { display: grid; grid-template-columns: 2.1em minmax(0,1fr); font-variant-numeric: tabular-nums; }
.review-text dl { display: grid; grid-template-columns: max-content minmax(0,1fr); gap: 3px 16px; }
.review-text:has(table) dt { min-width: 7.6em; }
.review-text :is(dt,dd) { margin: 0; padding: 0; }
.review-text dt { color: var(--soft); font-weight: 400; }
.review-text dd { font-weight: 600; overflow-wrap: anywhere; }
.review-text table { display: table; width: 100%; margin-block: 12px; border-collapse: collapse; font-size: inherit; color: inherit; background: none; font-variant-numeric: tabular-nums; }
.review-text :is(th,td) { padding: 5px 8px; border: 0; border-bottom: 1px solid var(--rule); background: none; color: inherit; font-weight: 400; text-align: right; }
.review-text :is(th,td):first-child { text-align: left; }
.review-text thead th { background: #e3ece6; color: var(--teal); font-weight: 600; }
.review-text tfoot :is(th,td) { border-top: 2px solid var(--ink); border-bottom: 0; font-weight: 650; }
.review-text blockquote { margin-inline: 0; padding: 2px 0 2px 14px; border: 0; border-left: 3px solid #b98a45; background: none; color: var(--soft); font: 400 17px/1.4 var(--serif,Georgia,serif); }
.review-text .signed { display: flex; flex-wrap: wrap; gap: 10px 22px; margin-top: 18px; }
.review-text .signed p { flex: 1 1 130px; max-width: 240px; margin: 0; color: var(--soft); font-size: 14px; line-height: 1.4; }
.review-text .signed b { display: block; margin-bottom: 4px; padding: 0 4px 2px; border-bottom: 1px solid var(--ink); color: #27407a; font: italic 500 21px/1.3 var(--serif,Georgia,serif); }
.review-paper .made { margin: 8px 0 0; padding-top: 10px; border-top: 1px solid var(--rule); color: var(--soft); font-size: 14px; line-height: 1.4; }
.review-paper .place { flex: 1; display: grid; place-items: center end; min-height: 62px; padding: 4px 4px 0; }
.review-paper .stamp { padding: 7px 18px 6px; border: 3px solid currentColor; outline: 1.5px solid currentColor; outline-offset: -8px; border-radius: 3px; color: #a8261c; opacity: .86; font: 700 20px/1.25 var(--sans,system-ui,sans-serif); text-align: center; text-transform: uppercase; letter-spacing: .09em; rotate: -5deg; pointer-events: none; mix-blend-mode: multiply; }
.review-side { display: flex; flex-direction: column; gap: 12px; padding: 20px 22px 20px 12px; overflow: auto; }
.review-side h3 { margin: 0; font: 500 28px/1.15 var(--serif,Georgia,serif); letter-spacing: -.012em; color: var(--ink); text-wrap: balance; }
.review-side p { margin: 0; }
.review-side .doubt { color: var(--soft); }
.review-kinds { display: grid; gap: 7px; }
.review-kinds button { display: flex; align-items: center; gap: 10px; text-align: left; }
.review-kinds i { flex: none; width: 14px; height: 20px; border-radius: 2px; border: 1px solid #0005; background: var(--hue); }
.review-kinds [aria-pressed="true"] { border-color: var(--red); box-shadow: inset 0 0 0 2px var(--red); font-weight: 600; }
.review-kinds .right::after { content: "the museum’s answer"; margin-left: auto; color: var(--teal); font-size: 14px; font-weight: 600; }
.review-said { min-height: 5.2em; }
.review-said strong { color: var(--teal); }
.review-foot { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; padding: 10px 22px; border-top: 1px solid var(--rule); }
.review-foot span { flex: 1; color: var(--soft); font-size: 14px; line-height: 1.35; }
.review .next { background: var(--teal); border-color: var(--teal); color: #fff; font-weight: 600; }
@media (hover: hover) { .review button:not(.next):hover { background: #f8ecd2; border-color: var(--teal); } .review .next:hover { background: #0b474e; } }
@media (max-width: 700px), (max-height: 480px) {
  .review { width: calc(100vw - 20px); max-height: calc(100dvh - 20px); box-shadow: 0 0 0 5px #3b2114,0 0 0 6px #c98d45,0 26px 90px #000c; }
}
@media (max-width: 700px) {
  .review[open] { grid-template: auto minmax(0,1fr) auto / minmax(0,1fr); }
  .review-body { overflow-y: auto; }
  .review-bar { padding: 6px 8px 6px 14px; gap: 10px; }
  .review-bar h2 { font-size: 20px; white-space: nowrap; }
  .review-bar .count { font-size: 14px; }
  .review-paper { margin: 12px 14px; padding: 18px 18px 14px; overflow: visible; }
  .review-paper h4 { font-size: 25px; }
  .review-side { padding: 4px 14px 14px; overflow: visible; }
  .review-foot { padding: 8px 14px; }
}
/* On the narrowest phones the count goes under the name. */
@media (max-width: 359px) { .review-bar { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 0 10px; & .count { grid-row: 2; } & button { grid-area: 1 / 2 / 3; } } }
/* A paper that is longer than the desk scrolls, and what it says at its foot stays in sight. */
@media (min-width: 701px) { .review-body { display: contents; } .review-paper .made { position: sticky; bottom: -14px; padding-bottom: 14px; margin-bottom: -14px; background: #fffaf0; } }
@media print { .review[open] { display: none; } }`,S=(t,[o,...n],s)=>e("tr",{},e("th",{scope:s},o),...n.map(p=>e(t,t==="th"?{scope:s}:{},p))),D={fields:t=>e("dl",{},...t.flatMap(([o,n])=>[e("dt",{},o),e("dd",{},n)])),table:({columns:t,rows:o,total:n})=>e("table",{},e("thead",{},S("th",t,"col")),e("tbody",{},...o.map(s=>S("td",s,"row"))),e("tfoot",{},S("td",n,"row"))),heading:t=>e("h5",{},t),quote:t=>e("blockquote",{},t),text:t=>e("p",{},t),signed:t=>e("div",{className:"signed"},...t.map(([o,n])=>e("p",{},e("b",{},o),n)))};function F(t){if(t.clause)return e("p",{className:"clause"},e("span",{},t.clause),e("span",{},e("b",{},t.name)," "+t.text));const[o]=Object.keys(t);return D[o](t[o])}export function createReview(t,{show:o,sound:n,asleep:s}){document.head.append(e("style",{id:"review-styles",textContent:B}));const p=x.map(()=>null);let d=0,w,b=!1;const E=e("span",{className:"count"}),T=e("button",{type:"button",textContent:"Put away"}),y=e("p",{}),q=e("h4",{}),k=e("p",{className:"under"}),G=e("div",{className:"review-text"}),H=e("p",{className:"made",textContent:"Not a real record. Every name in it is made up."}),u=e("div",{className:"stamp",hidden:!0,ariaHidden:"true"}),c=e("div",{className:"review-paper",tabIndex:0},y,q,k,G,e("div",{className:"place"},u),H);c.setAttribute("role","region"),c.setAttribute("aria-label","The paper");const C=e("h3",{}),j=e("p",{className:"doubt"}),m=e("p",{className:"review-said"});m.setAttribute("role","status");const L=h.map(([r],i)=>{const g=e("i",{ariaHidden:"true"}),f=e("button",{type:"button"},g,r);return g.style.setProperty("--hue","rgb("+_[i].map(l=>Math.round(l*225)).join()+")"),f.onclick=()=>R(i),f}),N=e("div",{className:"review-kinds"},...L);N.setAttribute("role","group"),N.setAttribute("aria-label","What is it?");const M=e("div",{className:"review-side"},C,j,N,m),z=e("span",{}),v=e("button",{type:"button",className:"next"}),a=e("dialog",{className:"review"},e("div",{className:"review-bar"},e("h2",{textContent:"The review desk"}),E,T),e("div",{className:"review-body"},c,M),e("div",{className:"review-foot"},z,v));a.setAttribute("aria-label","The review desk"),t.after(a);const I=r=>p[r]===x[r].kind;function O(r){d=r,b=!1;const i=x[r];E.textContent="Paper "+(r+1)+" of "+x.length,C.textContent=i.title,j.textContent="Why it is here: "+i.doubt[0].toLowerCase()+i.doubt.slice(1),q.textContent=i.head,y.className=i.from?"from":"from filed",y.replaceChildren(...i.from?[e("b",{},i.from[0]),i.from[1]]:[i.filed]),k.hidden=!i.under,k.textContent=i.under??"",G.replaceChildren(...i.body.map(F)),z.textContent="The mailroom sends a paper here when it is not sure enough of it.",P(),c.scrollTop=M.scrollTop=a.querySelector(".review-body").scrollTop=0,o(r,p[r]===null?"":h[p[r]][0])}function P(){const r=p[d],{kind:i,tell:g}=x[d];L.forEach((l,A)=>{l.setAttribute("aria-pressed",String(r===A)),l.classList.toggle("right",r!==null&&r!==i&&A===i)}),u.hidden=r===null,u.textContent=r===null?"":h[r][0],r===null?m.textContent="What is it? Choose a kind to stamp it.":m.replaceChildren(e("strong",{textContent:I(d)?"Yes, "+W[i]+". ":"The museum files it as "+W[i]+". "}),g);const f=p.every(l=>l!==null);if(v.textContent=f&&d===x.length-1?"Start again":"Next paper",f&&!b){b=!0;const l=x.filter((A,Y)=>I(Y)).length;z.textContent="All six are stamped, "+(l===x.length?"and all as the museum has them.":l+" of them as the museum has them.")}}function R(r){p[d]=r,P(),o(d,h[r][0]),n("stamp"),matchMedia("(prefers-reduced-motion: reduce)").matches||u.animate([{scale:1.7,opacity:0},{scale:.96,opacity:1,offset:.7},{scale:1,opacity:1}],{duration:240,easing:"ease-in"}),m.scrollIntoView({block:"nearest"})}v.onclick=()=>{v.textContent==="Start again"&&p.fill(null),O((d+1)%x.length),n("sheet"),C.scrollIntoView({block:"nearest"}),c.focus({preventScroll:!0})},T.onclick=()=>a.close();let V;return a.onpointerdown=r=>{V=r.target===a},a.onclick=r=>{r.target===a&&V&&a.close()},a.addEventListener("close",()=>{s(),t.open&&!t.contains(document.activeElement)&&(w?.checkVisibility?.()?w:t.querySelector(".walk"))?.focus({preventScroll:!0})}),t.addEventListener("close",()=>a.close()),()=>{a.open||!t.open||(w=t.contains(document.activeElement)?document.activeElement:t.querySelector(".sail"),O(d),a.showModal(),c.focus({preventScroll:!0}))}}
