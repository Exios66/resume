import{hallPath as u,hallWay as g,hallSeat as w,onHallSeat as y,onTwin as x,view as S,seesMirrors as b,told as s,gathered as k}from"./mirrors.js?v=a2429c10bc";import{glassPass as T}from"./glasshouse.js?v=e6eaedf03f";const L=`
.rotunda.walking[data-space="12"] .gallery-nav {
  row-gap: 4px;
  &::before { content: ""; order: -1; flex: 0 0 100%; }
  & :is(.begin,.sail) { order: -4; } & a { order: -3; } & .rest { order: -2; }
}
@media (max-height: 510px) {
  .rotunda.walking[data-space="12"] .caption { -webkit-line-clamp: 4; }
}
@media (max-height: 510px) and (min-width: 601px) {
  .rotunda.walking[data-space="12"] .gallery-nav { flex: none; flex-wrap: wrap; gap: 3px 6px; width: min(50%,400px); }
  .rotunda.walking[data-space="12"] .steering { flex: 1 0 100%; & > * { flex: 1 1 0; } }
  .rotunda.walking[data-space="12"] .gallery-nav > :is(button,a) { flex: 1 1 0; min-width: 0; padding: 4px 6px; line-height: 1.15; white-space: normal; }
}`;export async function mirrorroom(o,e){const n=o.furnish(12,T);let t=-1,l=!1;function p({name:a,note:h},i){e.rename("play",r.play[0]=t<0?"Look closer":t<s.length-1?"Tell it more":"Start again"),e.rename("sail",r.sail[0]=l?"See the pairs":"See the crowd"),e.say(a,h),e.sing(i),b(o.view.x,o.view.y,o.view.angle)||e.go(S,g),e.still()&&n.finish(),e.paint()}function c(a){t=a,l=!1,n.tell(a),p(s[a],"told"+a)}const d=()=>c((t+1)%s.length);function m(){if(l)return c(t);t=s.length-1,l=!0,n.gather(t),p(k,"crowd")}const r={play:["Look closer",d],sail:["See the crowd",m]};return document.querySelector("#mirror-styles")||document.querySelector("#museum").append(Object.assign(document.createElement("style"),{id:"mirror-styles",textContent:L})),{title:"The Psychometric Digital Twin",stop:-2.7,buttons:r,path:u,seats:{by:w,on:y,way:g,tops:[.46]},enter(a){t=-1,l=!1,e.rename("play",r.play[0]="Look closer"),e.rename("sail",r.sail[0]="See the crowd"),n.enter(a)},halt(){n.finish(),e.paint()},reshaped:()=>!1,tap(a,h,i,f){return x(i,f)?(d(),!0):!1}}}
