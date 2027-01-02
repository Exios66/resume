import{cases as s}from"./cases.js?v=845240b6ef";import{kinds as w,tints as O}from"./mailroom.js?v=7fbad52545";const t=(o,x,...u)=>{const m=Object.assign(document.createElement(o),x);return m.append(...u),m},I=["a contract","correspondence","a merger agreement","an insurance claim","a corporate record"],B=`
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
.review-paper { position: relative; margin: 20px 10px 20px 22px; padding: 26px 30px 20px; display: flex; flex-direction: column; overflow: auto; background: #fffaf0; box-shadow: 0 0 0 1px #e2d3b2,0 2px 3px #5b3a1826,0 10px 26px -8px #5b3a1870; }
.review-paper h4 { margin: 0 0 14px; padding-bottom: 11px; border-bottom: 2px solid var(--ink); font: 500 21px/1.25 var(--serif,Georgia,serif); color: var(--ink); text-wrap: balance; }
.review-paper:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.review-paper pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: 400 14.5px/1.62 'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace; color: var(--ink); background: none; border: 0; padding: 0; }
.review-paper .made { margin: 14px 0 0; padding-top: 10px; border-top: 1px solid var(--rule); color: var(--soft); font-size: 14px; line-height: 1.4; }
.review-paper .place { flex: 1; display: grid; place-items: center end; min-height: 92px; padding: 6px 4px 0; }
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
  .review-paper pre { font-size: 14px; line-height: 1.45; }
  .review-side { padding: 4px 14px 14px; overflow: visible; }
  .review-foot { padding: 8px 14px; }
}
/* On the narrowest phones the count goes under the name. */
@media (max-width: 359px) { .review-bar { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 0 10px; & .count { grid-row: 2; } & button { grid-area: 1 / 2 / 3; } } }
@media (min-width: 701px) { .review-body { display: contents; } }
@media print { .review[open] { display: none; } }`;export function createReview(o,{show:x,sound:u,asleep:m}){document.head.append(t("style",{id:"review-styles",textContent:B}));const p=s.map(()=>null);let a=0,b,g=!1;const S=t("span",{className:"count"}),z=t("button",{type:"button",textContent:"Put away"}),A=t("h4",{}),T=t("pre",{}),P=t("p",{className:"made",textContent:"Written for this museum. Not a real record: every name in it is made up."}),v=t("div",{className:"stamp",hidden:!0,ariaHidden:"true"}),l=t("div",{className:"review-paper",tabIndex:0},A,T,t("div",{className:"place"},v),P);l.setAttribute("role","region"),l.setAttribute("aria-label","The paper");const y=t("h3",{}),E=t("p",{className:"doubt"}),d=t("p",{className:"review-said"});d.setAttribute("role","status");const M=w.map(([e],i)=>{const h=t("i",{ariaHidden:"true"}),c=t("button",{type:"button"},h,e);return h.style.setProperty("--hue","rgb("+O[i].map(n=>Math.round(n*225)).join()+")"),c.onclick=()=>V(i),c}),k=t("div",{className:"review-kinds"},...M);k.setAttribute("role","group"),k.setAttribute("aria-label","What is it?");const L=t("div",{className:"review-side"},y,E,k,d),C=t("span",{}),f=t("button",{type:"button",className:"next"}),r=t("dialog",{className:"review"},t("div",{className:"review-bar"},t("h2",{textContent:"The review desk"}),S,z),t("div",{className:"review-body"},l,L),t("div",{className:"review-foot"},C,f));r.setAttribute("aria-label","The review desk"),o.after(r);const W=e=>p[e]===s[e].kind;function j(e){a=e,g=!1;const i=s[e];S.textContent="Paper "+(e+1)+" of "+s.length,y.textContent=i.title,E.textContent="Why it is here: "+i.doubt[0].toLowerCase()+i.doubt.slice(1),A.textContent=i.head,T.textContent=i.text.split(`
`).slice(1).join(`
`).trim(),C.textContent="The mailroom sends a paper here when it is not sure enough of it.",q(),l.scrollTop=L.scrollTop=r.querySelector(".review-body").scrollTop=0,x(e,p[e]===null?"":w[p[e]][0])}function q(){const e=p[a],{kind:i,tell:h}=s[a];M.forEach((n,N)=>{n.setAttribute("aria-pressed",String(e===N)),n.classList.toggle("right",e!==null&&e!==i&&N===i)}),v.hidden=e===null,v.textContent=e===null?"":w[e][0],e===null?d.textContent="What is it? Choose a kind to stamp it.":d.replaceChildren(t("strong",{textContent:W(a)?"Yes, "+I[i]+". ":"The museum files it as "+I[i]+". "}),h);const c=p.every(n=>n!==null);if(f.textContent=c&&a===s.length-1?"Start again":"Next paper",c&&!g){g=!0;const n=s.filter((N,H)=>W(H)).length;C.textContent="All six are stamped, "+(n===s.length?"and all as the museum has them.":n+" of them as the museum has them.")}}function V(e){p[a]=e,q(),x(a,w[e][0]),u("stamp"),matchMedia("(prefers-reduced-motion: reduce)").matches||v.animate([{scale:1.7,opacity:0},{scale:.96,opacity:1,offset:.7},{scale:1,opacity:1}],{duration:240,easing:"ease-in"}),d.scrollIntoView({block:"nearest"})}f.onclick=()=>{f.textContent==="Start again"&&p.fill(null),j((a+1)%s.length),u("sheet"),y.scrollIntoView({block:"nearest"}),l.focus({preventScroll:!0})},z.onclick=()=>r.close();let G;return r.onpointerdown=e=>{G=e.target===r},r.onclick=e=>{e.target===r&&G&&r.close()},r.addEventListener("close",()=>{m(),o.open&&!o.contains(document.activeElement)&&(b?.checkVisibility?.()?b:o.querySelector(".walk"))?.focus({preventScroll:!0})}),o.addEventListener("close",()=>r.close()),()=>{r.open||!o.open||(b=o.contains(document.activeElement)?document.activeElement:o.querySelector(".sail"),j(a),r.showModal(),l.focus({preventScroll:!0}))}}
