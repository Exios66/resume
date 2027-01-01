import{hallPath as f,hallWay as h,hallSeat as x,onHallSeat as u,onTwin as y,view as k,seesMirrors as S,told as o,gathered as b}from"./mirrors.js?v=a2429c10bc";import{glassPass as T}from"./glasshouse.js?v=97912c7aa3";const L=`
.rotunda.walking[data-space="12"] .gallery-nav {
  row-gap: 4px;
  &::before { content: ""; order: -1; flex: 0 0 100%; }
  & :is(.begin,.sail) { order: -4; } & a { order: -3; } & .rest { order: -2; }
}
@media (max-width: 600px) {
  .rotunda.walking[data-space="12"] .gallery-nav { display: flex; flex-wrap: wrap; row-gap: 3px; }
  .rotunda.walking[data-space="12"] .steering { flex: 1 0 100%; }
  .rotunda.walking[data-space="12"] .gallery-nav > :is(button,a) { flex: 1 1 0; min-width: 0; padding: 4px 6px; font-size: 14px; line-height: 1.15; white-space: normal; }
}
@media (max-height: 510px) {
  .rotunda.walking[data-space="12"] .caption { -webkit-line-clamp: 4; }
}
@media (max-height: 510px) and (min-width: 601px) {
  .rotunda.walking[data-space="12"] .gallery-nav { flex: none; flex-wrap: wrap; gap: 3px 6px; width: min(50%,400px); }
  .rotunda.walking[data-space="12"] .steering { flex: 1 0 100%; & > * { flex: 1 1 0; } }
  .rotunda.walking[data-space="12"] .gallery-nav > :is(button,a) { flex: 1 1 0; min-width: 0; padding: 4px 6px; line-height: 1.15; white-space: normal; }
}`;export async function mirrorroom(i,e){const n=i.furnish(12,T);let t=-1,l=!1;function p({name:a,note:g},s){e.rename("play",r.play[0]=t<0?"Look closer":t<o.length-1?"Tell it more":"Start again"),e.rename("sail",r.sail[0]=l?"See the pairs":"See the crowd"),e.say(a,g),e.sing(s),S(i.view.x,i.view.y,i.view.angle)||e.go(k,h),e.still()&&n.finish(),e.paint()}function d(a){t=a,l=!1,n.tell(a),p(o[a],"told"+a)}const c=()=>d((t+1)%o.length);function m(){if(l)return d(t);t=o.length-1,l=!0,n.gather(t),p(b,"crowd")}const r={play:["Look closer",c],sail:["See the crowd",m]};return document.querySelector("#mirror-styles")||document.querySelector("#museum").append(Object.assign(document.createElement("style"),{id:"mirror-styles",textContent:L})),{title:"The Psychometric Digital Twin",stop:-2.7,buttons:r,path:f,seats:{by:x,on:u,way:h,tops:[.46]},enter(a){t=-1,l=!1,e.rename("play",r.play[0]="Look closer"),e.rename("sail",r.sail[0]="See the crowd"),n.enter(a)},halt(){n.finish(),e.paint()},reshaped:()=>!1,tap(a,g,s,w){return y(s,w)?(c(),!0):!1}}}
