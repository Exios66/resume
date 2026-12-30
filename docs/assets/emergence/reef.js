import{compile as Ge,waterLight as He,castShadow as Je,casterCount as Ke}from"./render-passes.js?v=fa2a073c27";import{tank as ye,tunnel as Qe,dome as H,columns as we}from"./aquarium.js?v=0eebe71f5e";import{sea as Xe}from"./water.js?v=4099e10017";import{moonJelly as ge,seaNettle as ze,jellyPass as Ze}from"./jellies.js?v=02430b80f8";import{add as v,sub as et,mul as B,unit as ce,builder as P,stations as $,spine as C,weld as tt,flat as ke,sheet as Ae}from"./mesh.js?v=a93bda2098";const{sin:p,cos:d,PI:R,hypot:te,atan2:se,sqrt:U,min:J,max:I,abs:G}=Math,S=2*R;function Me(){const e=P(),a=$([[-2.66,.012,.03,.03],[-2.6,.055,.085,.02],[-2.45,.085,.12,.015],[-2.2,.12,.16,.01],[-1.9,.17,.21,0],[-1.5,.24,.28,0],[-1,.33,.36,0],[-.4,.43,.44,0],[.2,.5,.49,-.005],[.8,.535,.5,-.015],[1.3,.545,.45,-.03],[1.7,.53,.37,-.05],[1.95,.5,.29,-.07],[2.1,.45,.2,-.085],[2.18,.36,.13,-.095],[2.22,.22,.07,-.1],[2.235,.02,.02,-.1]],62);e.loft(C(a),52,16,(s,t)=>{const o=a[t][0],n=d(s),r=p(s),i=2+.5*Math.min(1,Math.max(0,(o-.6)/1.4));let c=Math.sign(n)*G(n)**(2/i),l=Math.sign(r)*G(r)**(2/i);r<0&&(l*=.8);const f=Math.max(0,Math.min(1,(1.2-o)/.5))*Math.max(0,Math.min(1,(o+2.3)/.4));let h=0;for(const y of[R/2,R/2-.62,R/2+.62,R/2-1.06,R/2+1.06])h+=Math.exp(-(fe(s-y)**2)/.005);const m=Math.max(0,(-1.9-o)/.5)*(Math.exp(-(fe(s)**2)/.01)+Math.exp(-(fe(s-R)**2)/.01)),x=1+.05*h*f+.28*m;return[c*x,l*x]});for(const s of[-1,1])e.fin([[.74,s*.4,-.2],[.32,s*1.02,-.36],[-.8,s*1.38,-.62]],[[.04,s*.42,-.27],[-.36,s*.78,-.4],[-.8,s*1.38,-.62]],.075,16,12,10),e.fin([[-1,s*.17,-.26],[-1.24,s*.27,-.34],[-1.52,s*.35,-.44]],[[-1.32,s*.12,-.22],[-1.42,s*.22,-.3],[-1.52,s*.35,-.44]],.03,16,6,8),e.ellipsoid([1.9,s*.465,-.03],[.086,.045,.067],16),e.ellipsoid([2.118,s*.414,-.065],[.044,.019,.019],18,5,8),e.ellipsoid([1.9,s*.499,-.03],[.055,.032,.045],18,6,10);return e.fin([[-.04,0,.44],[-.44,0,.86],[-.98,0,.99]],[[-.86,0,.35],[-.82,0,.56],[-.98,0,.99]],.065,16,11,10),e.fin([[-1.5,0,.2],[-1.68,0,.38],[-1.93,0,.45]],[[-1.83,0,.15],[-1.84,0,.26],[-1.93,0,.45]],.032,16,6,8),e.fin([[-1.74,0,-.12],[-1.86,0,-.24],[-2.06,0,-.31]],[[-1.98,0,-.09],[-2,0,-.17],[-2.06,0,-.31]],.026,16,6,8),e.fin([[-2.48,0,.07],[-2.94,0,.76],[-3.3,0,1.12]],[[-2.66,0,.01],[-3.02,0,.46],[-3.3,0,1.12]],.05,16,12,8),e.fin([[-2.47,0,-.04],[-2.76,0,-.42],[-3.02,0,-.63]],[[-2.65,0,-.01],[-2.86,0,-.22],[-3.02,0,-.63]],.04,16,9,8),e.mesh()}export function mantaSpan(e){return e<-.8||e>.62?0:e<=-.3?.25+1.65*((e+.8)/.5)**1.6:e<=.55?.45+1.45*((.55-e)/.85)**.75:.45*(1-((e-.55)/.07)**2)**.5}function Re(){const e=P(),a=[];for(let t=0;t<=56;t++){const o=-.8+1.42*t/56,n=.19*Math.max(.12,p(R*Math.min(1,(o+.8)/1.35))**.6)*(o>.55?.6:1);a.push({c:[o,0,.02],u:[0,Math.max(.008,mantaSpan(o)),0],v:[0,0,n]})}e.loft(a,44,17,t=>{const o=d(t),n=p(t);return[o,n*(.26+.74*Math.exp(-o*o*14))*(n<0?.72:1)]});for(const t of[-1,1]){e.ellipsoid([.497,t*.398,.016],[.079,.052,.049],17),e.ellipsoid([.522,t*.431,.021],[.037,.025,.028],18);const o=[];for(let n=0;n<=8;n++){const r=n/8;o.push({c:[.5+.36*r,t*(.3+.05*p(R*r)),-.02-.12*r*r],u:[0,.055*(1-.6*r),0],v:[0,0,.022*(1-.5*r)]})}e.loft(o,8,17)}e.fin([[-.47,0,.09],[-.61,0,.27],[-.76,0,.26]],[[-.78,0,.025],[-.72,0,.12],[-.76,0,.26]],.028,17);const s=[];for(let t=0;t<=8;t++){const o=t/8;s.push({c:[-.76-1.14*o,0,.02-.02*o],u:[0,.028*(1-o)+.003,0],v:[0,0,.024*(1-o)+.003]})}return e.loft(s,6,17),e.mesh()}function Ee(){const e=P(),a=$([[-.62,.02,.02,0],[-.56,.24,.1,0],[-.38,.41,.2,0],[-.08,.48,.26,0],[.22,.45,.25,0],[.42,.36,.19,0],[.54,.22,.11,0],[.58,.03,.03,0]],24);e.loft(C(a),28,22,t=>{const o=d(t),n=p(t);return[o*(1+.04*d(9*t)),n>0?n**.8:n*.3]});const s=$([[.44,.09,.07,-.01],[.6,.11,.095,0],[.74,.1,.09,0],[.86,.075,.065,-.01],[.93,.02,.02,-.03]],10);e.loft(C(s),22,23),e.ellipsoid([.897,0,-.027],[.053,.052,.044],23),e.ellipsoid([-.62,0,-.028],[.1,.038,.033],23);for(const t of[-1,1])e.fin([[.42,t*.3,-.02],[.42,t*.76,-.02],[-.06,t*1.06,-.06]],[[.22,t*.33,-.04],[.06,t*.6,-.05],[-.06,t*1.06,-.06]],.045,23,9,8),e.fin([[-.44,t*.24,-.03],[-.52,t*.36,-.04],[-.8,t*.43,-.05]],[[-.6,t*.18,-.03],[-.68,t*.27,-.04],[-.8,t*.43,-.05]],.03,23,6,8),e.ellipsoid([.806,t*.077,.032],[.042,.024,.033],23),e.ellipsoid([.82,t*.095,.033],[.022,.012,.017],18,4,8);return e.mesh()}function Te(){const e=P(),a=60;e.loft(C($([[-1.24,.008,.018,.02],[-1.14,.026,.036,.015],[-.92,.05,.07,.01],[-.5,.105,.135,0],[-.05,.155,.185,0],[.32,.165,.185,-.005],[.62,.135,.14,-.01],[.84,.1,.082,-.015],[.97,.07,.045,-.018],[1,.012,.012,-.018]],34)),22,a);const s=[];for(let t=0;t<=26;t++){const o=-1+2*t/26,n=G(o),r=U(I(0,1-n**8)),i=1.1-.17*n*n-.028*Math.exp(-((n/.09)**2))-.022*Math.exp(-(((n-.5)/.1)**2))-.02*Math.exp(-(((n-.82)/.06)**2)),c=.84+.045*n;s.push({c:[(i+c)/2,o*.47,-.016],u:[-(i-c)/2*(.1+.9*r),0,0],v:[0,0,(.046-.014*n)*(.12+.88*r)]})}e.loft(s,14,a);for(const t of[-1,1])e.ellipsoid([.945,t*.468,-.014],[.036,.02,.032],18,6,10),e.fin([[.46,t*.13,-.075],[.26,t*.36,-.15],[0,t*.47,-.2]],[[.2,t*.13,-.09],[.1,t*.26,-.14],[0,t*.47,-.2]],.02,a,9,8),e.fin([[-.44,t*.06,-.1],[-.53,t*.12,-.15],[-.62,t*.14,-.17]],[[-.56,t*.05,-.08],[-.58,t*.09,-.12],[-.62,t*.14,-.17]],.01,a,5,6);return e.fin([[.28,0,.17],[.1,0,.5],[-.14,0,.6]],[[-.06,0,.16],[-.05,0,.32],[-.14,0,.6]],.02,a,11,8),e.fin([[-.72,0,.08],[-.8,0,.15],[-.95,0,.15]],[[-.84,0,.07],[-.88,0,.1],[-.95,0,.15]],.008,a,5,6),e.fin([[-.68,0,-.09],[-.77,0,-.18],[-.92,0,-.19]],[[-.84,0,-.06],[-.86,0,-.11],[-.92,0,-.19]],.008,a,5,6),e.fin([[-1.12,0,.04],[-1.3,0,.36],[-1.54,0,.52]],[[-1.2,0,0],[-1.34,0,.2],[-1.54,0,.52]],.018,a,10,8),e.fin([[-1.12,0,-.02],[-1.22,0,-.17],[-1.33,0,-.25]],[[-1.2,0,-0],[-1.26,0,-.09],[-1.33,0,-.25]],.014,a,7,8),e.mesh()}export function raySpan(e){return e>.5?.115*U(I(0,1-((e-.5)/.24)**2)):e>.3?.115+.075*((.5-e)/.2)**1.4:e>-.12?.19+.96*((.3-e)/.42)**1.12:e<-.46?0:.07+1.08*((e+.46)/.34)**1.9}function qe(){const e=P(),a=[];for(let t=0;t<=54;t++){const o=-.46+1.2*t/54;a.push({c:[o,0,.01+.035*Math.exp(-(((o-.3)/.16)**2))],u:[0,I(.006,raySpan(o)),0],v:[0,0,.135*I(.1,p(R*J(1,(o+.46)/1.16))**.7)*(o>.5?.5:1)]})}e.loft(a,40,61,t=>{const o=d(t),n=p(t);return[o,n*(.1+.9*Math.exp(-o*o*16))*(n<0?.72:1)]});for(const t of[-1,1])e.ellipsoid([.42,t*.15,.03],[.03,.02,.026],18,5,9),e.fin([[-.36,t*.05,-.01],[-.46,t*.13,-.015],[-.58,t*.15,-.02]],[[-.46,t*.03,-.01],[-.52,t*.07,-.015],[-.58,t*.15,-.02]],.008,61,4,6);e.fin([[-.4,0,.03],[-.46,0,.09],[-.53,0,.1]],[[-.48,0,.02],[-.5,0,.05],[-.53,0,.1]],.007,61,4,6);const s=[];for(let t=0;t<=16;t++){const o=t/16;s.push({c:[-.44-1.75*o,0,.01-.03*o],u:[0,-.017*(1-o)-.0025,0],v:[0,0,.015*(1-o)+.0025]})}return e.loft(s,6,61),e.mesh()}function j(e,a=!1){const s=P(),t=a?2:4,o=a?4:8,n={sardine:[[-.5,.005,.012,0],[-.43,.02,.035,0],[-.3,.04,.075,.005],[-.1,.06,.105,.01],[.1,.064,.11,.005],[.28,.058,.094,0],[.4,.044,.07,-.005],[.47,.024,.04,-.01],[.5,.004,.008,-.012]],fusilier:[[-.5,.005,.014,0],[-.43,.022,.04,0],[-.3,.045,.095,.01],[-.1,.065,.14,.015],[.1,.068,.14,.01],[.28,.06,.11,0],[.4,.045,.08,-.01],[.47,.025,.045,-.015],[.5,.004,.01,-.018]],remora:[[-.5,.006,.01,0],[-.42,.025,.03,0],[-.25,.05,.05,0],[0,.065,.06,0],[.2,.07,.055,.005],[.36,.065,.045,.01],[.46,.04,.028,0],[.5,.006,.006,-.005]],anthias:[[-.5,.005,.014,0],[-.43,.022,.045,0],[-.3,.045,.1,.005],[-.1,.066,.15,.01],[.1,.07,.155,.01],[.28,.062,.125,0],[.4,.045,.085,-.01],[.47,.025,.045,-.015],[.5,.004,.01,-.018]]},r={sardine:19,fusilier:20,remora:21,anthias:64}[e],i=$(n[e],a?7:11);s.loft(C(i),a?6:9,r);for(const h of[-1,1])s.fin([[.24,h*.054,0],[.13,h*.12,-.018],[-.012,h*.14,-.065]],[[.18,h*.054,-.024],[.065,h*.094,-.065],[-.012,h*.14,-.065]],.004,r,t,o);e==="remora"&&s.ellipsoid([.29,0,.055],[.163,.046,.016],21,8,10);const c={remora:.07,anthias:.2}[e]??.14,l=e==="anthias"?.82:.63;s.fin([[-.45,0,.01],[-.53,0,c*.5],[-l,0,c]],[[-.5,0,0],[-.55,0,c*.3],[-l,0,c]],.006,r,t,o),s.fin([[-.45,0,-.01],[-.53,0,-c*.5],[-l,0,-c]],[[-.5,0,0],[-.55,0,-c*.3],[-l,0,-c]],.006,r,t,o),s.fin([[-.14,0,-.05],[-.21,0,-.118],[-.35,0,-.111]],[[-.32,0,-.035],[-.31,0,-.08],[-.35,0,-.111]],.004,r,t,o);const f={fusilier:.14,remora:.05,anthias:.155}[e]??.105;return s.fin([[.1,0,f-.01],[.02,0,f+.07],[-.06,0,f+.06]],[[-.12,0,f-.02],[-.1,0,f+.02],[-.06,0,f+.06]],.006,r,t,o),e==="anthias"&&s.fin([[.17,0,.14],[.13,0,.24],[.05,0,.31]],[[.13,0,.14],[.1,0,.2],[.05,0,.31]],.004,r,t,4),s.mesh()}function X(e,a=!1){const s=a?.5:1,t=a?4:8,o=a?Ae:ke,n=P(),r=e==="angelfish",i=r?62:63;n.loft(C($(r?[[-.44,.006,.06,0],[-.4,.022,.08,0],[-.28,.05,.19,0],[-.06,.075,.275,.005],[.14,.08,.265,.005],[.3,.068,.19,-.005],[.4,.048,.11,-.02],[.47,.028,.05,-.035],[.5,.006,.014,-.04]]:[[-.44,.006,.036,0],[-.4,.018,.045,0],[-.26,.045,.13,0],[-.04,.068,.205,.01],[.16,.072,.2,.01],[.32,.06,.14,0],[.42,.042,.08,-.015],[.48,.024,.038,-.025],[.5,.005,.01,-.028]],a?12:22)),a?9:16,i);const c=r?.265:.195;n.fin([[.2,0,c-.05],[-.1,0,c+.17],[-.5,0,c+(r?.1:-.03)]],[[-.37,0,.07],[-.4,0,.12],[-.5,0,c+(r?.1:-.03)]],.006,i,Math.ceil(s*9),t,o),n.fin([[.02,0,-c+.03],[-.16,0,-c-.13],[-.49,0,-c-(r?.05:-.05)]],[[-.37,0,-.07],[-.4,0,-.12],[-.49,0,-c-(r?.05:-.05)]],.006,i,Math.ceil(s*8),t,o);for(const l of[-1,1])n.fin([[-.42,0,0],[-.5,0,l*.09],[-.64,0,l*(r?.115:.15)]],[[-.43,0,-l*.03],[-.55,0,0],[-.64,0,l*(r?.115:.15)]],.005,i,Math.ceil(s*5),t,o),n.fin([[.2,l*.07,-.03],[.12,l*.17,0],[-.02,l*.2,-.02]],[[.16,l*.07,-.08],[.06,l*.13,-.09],[-.02,l*.2,-.02]],.004,i,Math.ceil(s*5),t,o),n.fin([[.12,l*.03,-c+.03],[.05,l*.05,-c-.08],[-.08,l*.05,-c-.13]],[[.04,l*.03,-c+.02],[0,l*.04,-c-.05],[-.08,l*.05,-c-.13]],.004,i,Math.ceil(s*4),4);return n.mesh()}function st(e,a,s,t,o=10,n=1){e.loft(a.map(([r,i],c)=>{const l=a[I(0,c-1)],f=a[J(a.length-1,c+1)],h=te(f[0]-l[0],f[1]-l[1])||1;return{c:[r,0,i],u:[0,s[c]*n,0],v:[-(f[1]-l[1])/h*s[c],0,(f[0]-l[0])/h*s[c]]}}),o,t)}function Fe(){const e=P();e.loft(C($([[-.5,.02,.012,0],[-.46,.075,.035,0],[-.34,.14,.07,.005],[-.14,.175,.09,.01],[.08,.17,.09,.012],[.22,.13,.078,.012],[.27,.105,.07,.01],[.35,.12,.075,.012],[.43,.1,.06,.004],[.48,.05,.03,-.004]],30)),22,65);for(const a of[-1,1]){const s=[];for(let t=0;t<=30;t++){const o=t/30,n=-.51+.76*o,r=.175*p(R*J(1,(n+.56)/.98))**.55;s.push({c:[n,a*(r+.012),0],u:[0,.052*p(R*(.08+.86*o))**.4,0],v:[0,0,.0035]})}e.loft(s,4,66,Ae),e.ellipsoid([.355,a*.102,.032],[.042,.026,.036],67,7,12);for(let t=0;t<4;t++){const o=a*(.018+.024*t),n=[];for(let r=0;r<=8;r++){const i=r/8;n.push({c:[.44+.29*i-.02*t*i,o*(1+.7*p(R*i))-a*.012*i,-.004-.05*i*i+.022*(t%2)*(1-i)],u:[0,.017*(1-i)**.7+.0015,0],v:[0,0,.017*(1-i)**.7+.0015]})}e.loft(n,6,65)}}return e.mesh()}function Se(){const e=P();st(e,[[.52,.18],[.42,.185],[.32,.19],[.24,.205],[.17,.215],[.1,.19],[.06,.13],[.03,.05],[-.02,-.02],[-.1,-.06],[-.19,-.07],[-.28,-.06],[-.36,-.07],[-.44,-.11],[-.52,-.17],[-.6,-.25],[-.66,-.34],[-.7,-.44],[-.71,-.54]],[.014,.012,.013,.022,.04,.042,.032,.034,.055,.072,.07,.055,.034,.027,.022,.018,.014,.01,.004],68,12,.72);for(const t of[-1,1])e.ellipsoid([.17,t*.028,.228],[.013,.008,.013],18,5,8);const s=(t,o,n,r,i)=>{const c=d(n),l=p(n),f=(h,m)=>[t+c*r*h-l*m,i*h*h*r,o+l*r*h+c*m];e.fin([f(0,.004),f(.4,.012),f(.55,.004)],[f(0,-.004),f(.4,-.006),f(.55,.004)],.002,69,3,4);for(const h of[-1,1])e.fin([f(.42,.01),f(.72,.05*h+.035),f(1,.055*h)],[f(.42,-.01),f(.72,.05*h-.03),f(1,.055*h)],.002,69,4,4)};for(const[t,o,n,r,i]of[[.12,.25,1.9,.2,.3],[.2,.25,1.2,.13,-.2],[.27,.17,-1.3,.15,.2],[.03,.1,2.7,.2,-.3],[-.06,.01,1.75,.32,.25],[-.18,0,1.6,.3,-.25],[-.3,-.01,1.75,.27,.3],[-.08,-.12,-1.4,.24,-.2],[-.2,-.13,-1.7,.27,.25],[-.42,-.08,1.9,.26,-.3],[-.5,-.18,-2,.2,.2],[-.58,-.21,2.3,.25,.25],[-.66,-.36,2.9,.2,-.2],[-.67,-.38,-.6,.17,.25],[-.71,-.52,-1.9,.2,.1]])s(t,o,n,r,i);for(let t=0;t<9;t++)e.fin([[0-t*.055,0,.03-(t>5?.02:0)],[-.01-t*.055,0,.05],[-.03-t*.055,0,.065]],[[-.02-t*.055,0,.02],[-.025-t*.055,0,.04],[-.03-t*.055,0,.065]],.003,68,2,4);return e.mesh()}const ae=.158;function Be(){const e=P(),a=[],s=2.5*S,t=78;for(let c=0;c<=t;c++){const l=s*c/t,f=.43*Math.exp(ae*(l-s)),h=-2.45+l-s,m=d(h),x=p(h),y=f*(1-Math.exp(-ae*S)*.86)/2,T=f-y;a.push({c:[-T*m,0,T*x],u:[0,y*(1+.12*c/t),0],v:[-y*m,0,y*x]})}e.loft(a,18,70);const o=s,n=.43*(1-(1-Math.exp(-ae*S)*.86)/2),r=-2.45,i=[-n*d(r),n*p(r)];e.ellipsoid([i[0]-.02,0,i[1]-.02],[.1,.115,.11],71,8,14);for(const c of[-1,1])e.ellipsoid([i[0]-.02,c*.105,i[1]-.02],[.034,.014,.034],18,5,10);for(let c=0;c<22;c++){const l=c*2.4,f=.075*U((c+.5)/22),h=f*d(l),m=i[1]-.05+f*p(l),x=[],y=.17+.11*u(c,31);for(let T=0;T<=5;T++){const b=T/5;x.push({c:[i[0]-.07-y*b,h*(1+1.5*b),m+(m-i[1]+.05)*1.3*b-.05*b*b],u:[0,-.01*(1-b*.7),0],v:[0,0,.01*(1-b*.7)]})}e.loft(x,5,71)}return e.mesh()}function le(e,a=4096){const s=[],t=[0];for(let n=0;n<=a;n++)s.push(e(n/a*S));for(let n=1;n<=a;n++)t.push(t[n-1]+te(s[n][0]-s[n-1][0],s[n][1]-s[n-1][1]));const o=t[a];return{total:o,at(n){n=(n%o+o)%o;let r=0,i=a;for(;i-r>1;){const l=r+i>>1;t[l]<=n?r=l:i=l}const c=(n-t[r])/(t[i]-t[r]||1);return[s[r][0]+(s[i][0]-s[r][0])*c,s[r][1]+(s[i][1]-s[r][1])*c]}}}const _e=(e,a,s,t,o=1)=>le(n=>{const r=o*n;return[e+s*Math.sign(d(r))*U(G(d(r))),a+t*Math.sign(p(r))*U(G(p(r)))]}),Y=(e,a,s,t,o=1)=>le(n=>[e+s*d(o*n),a+t*p(o*n)]),fe=e=>((e+R)%S+S)%S-R,u=(e,a)=>{const s=p(e*127.1+a*311.7)*43758.5453;return s-Math.floor(s)},Ne=.16,Ie=.07;export const kelpBlades=Array.from({length:12},(e,a)=>({at:Ne+Ie*a,turn:a*2.4,length:.36+.18*u(a,21),rise:.8+.35*u(a,22)}));function oe(e=!1,a=!1){const s=P(),t=e?4:a?5:10;return s.loft(Array.from({length:t},(o,n)=>{const r=n/(t-1),i=.015-.007*r;return{c:[0,0,r],u:[i,0,0],v:[0,i,0]}}),e?5:a?4:6,24),kelpBlades.forEach(({at:o,turn:n,length:r,rise:i},c)=>{if(e&&c%2===0)return;const l=[d(n),p(n),0],f=[-p(n),d(n),0],h=v(B(l,d(i)),[0,0,p(i)]),m=v([0,0,o],B(l,e?0:.04)),x=v(m,B(h,r)),y=v(v(m,B(h,r*.5)),[0,0,-.03]);s.fin([v(m,B(f,.012)),v(y,B(f,.12)),x],[v(m,B(f,-.012)),v(y,B(f,-.12)),x],.004,32+2*c,a?4:6,a?4:6,a?void 0:ke),!e&&!a&&s.ellipsoid(v([0,0,o],B(l,.024)),[.022,.017,.017],33+2*c,3,5)}),s.mesh()}export function kelpShadow(e){const a=[],s=o=>a.push(o[0]*1e3,o[1]*1e3,o[2]*1e3,16),t=(o,n,r,i)=>{s(o),s(n),s(r),s(o),s(r),s(i)};for(const[o,n,r,i,c]of e){const l=f=>[o+f[0]*d(c)-f[1]*p(c),n+f[0]*p(c)+f[1]*d(c),r+f[2]];for(let f=0;f<6;f++){const h=[0,0,i*f/6],m=[0,0,i*(f+1)/6];t(l(v(h,[-.012,0,0])),l(v(m,[-.012,0,0])),l(v(m,[.012,0,0])),l(v(h,[.012,0,0]))),t(l(v(h,[0,-.012,0])),l(v(m,[0,-.012,0])),l(v(m,[0,.012,0])),l(v(h,[0,.012,0])))}for(const{at:f,turn:h,length:m,rise:x}of kelpBlades){const y=[d(h),p(h),0],T=B([-p(h),d(h),0],.065),b=v([0,0,f*i],B(y,.04)),ne=v(b,v(B(y,d(x)*m*.5),[0,0,p(x)*m*.5-.03])),K=v(b,v(B(y,d(x)*m),[0,0,p(x)*m]));t(l(b),l(v(ne,T)),l(K),l(et(ne,T)))}}return new Float32Array(a)}export function kelpBed(e){return e.map(([a,s,t,o])=>[a,s,-.8,.8+(t-.8)*.55,S*u(a*13+o,23),-.42*a-.25*s+1.3*u(s*7+o,24)])}const _=H.y,at=e=>1.45*Math.exp(-((e/4.6)**2)),N={sharks:[{path:_e(0,_,8.3,4.4),speed:.62,z:2.55,rise:at,lift:.08,size:1.14},{path:_e(0,_,10.3,5.3),speed:.55,z:6.36,lift:.08,size:.97}],mantas:[{path:Y(-5.3,_,3.3,2.6),speed:.5,z:7.76,size:.8},{path:Y(5.4,_-.1,3.1,2.5,-1),speed:.46,z:7.76,size:.76}],turtles:[{path:Y(-6.75,_,1.7,2.6),speed:.32,z:4.92,size:.9},{path:Y(6.75,_+.1,1.7,2.4,-1),speed:.29,z:4.9,size:.82}],hammers:{path:Y(0,_,2.7,2.7),speed:.66,z:5},rays:{path:Y(0,_,11.3,6.5,-1),speed:.72,z:4.85},stream:le(e=>[6.8*d(e),_+3.8*p(e)*(1+.12*d(2*e))]),tangs:Y(6.6,_-4.65,3.15,1.6),angels:[[2.85,2.7,.5,1.25],[-2.85,3,.5,1.2],[2.95,13.3,.5,1.2],[-2.9,13.1,.55,1.15],[12.35,5.4,.5,1.7],[12.4,10.9,.5,1.6]].map(([e,a,s,t],o)=>Y(e,a,s,t,o%2?-1:1))};export const species=[["Whale shark","Rhincodon typus",2,"The largest fish alive. It filters plankton through gill pads and cruises at walking pace.",2.6],["Shark sucker","Echeneis naucrates",4,"Remoras ride under the sharks on a suction disc that evolved from a dorsal fin.",.55],["Reef manta","Mobula alfredi",2,"Mantas fly with a wave that runs out along each wing. The spots on the belly are unique to each animal.",1.7],["Hawksbill turtle","Eretmochelys imbricata",2,"Overlapping amber scutes and a narrow beak for reaching into the reef.",.9],["Japanese sardine","Sardinops melanostictus",180,"The shoal mills round the dome in one direction and opens for anything larger. No fish leads it.",.55],["Yellowtail fusilier","Caesio cuning",44,"A plankton-feeding stream that rides the upper current of the tank.",.55],["Scalloped hammerhead","Sphyrna lewini",5,"The wide head spreads its senses: it reads the faint electric fields of prey hidden in sand.",1.2],["Spotted eagle ray","Aetobatus ocellatus",3,"It digs for shellfish with its bill and crushes them between plates of teeth.",1.1],["Emperor angelfish","Pomacanthus imperator",6,"Its stripes move and split as it grows, as Alan Turing’s model predicts. These were grown by a rule of the same kind when you came in.",.5],["Blue tang","Paracanthurus hepatus",14,"A blade as sharp as a scalpel folds into each side of its tail.",.4],["Sea goldie","Pseudanthias squamipinnis",36,"Every one is born female. When the male of a harem dies, the largest female takes his place.",.4],["Broadclub cuttlefish","Sepia latimanus",3,"Dark bands run over its skin like passing clouds. Each cell of colour is opened by its own muscles.",.55],["Leafy sea dragon","Phycodurus eques",3,"The leaves are only for show. It moves on two small fins that beat too fast to see.",.5],["Chambered nautilus","Nautilus pompilius",3,"It adds rooms to its shell as it grows, each a little larger, always in the same proportion.",.5],["Moon jelly","Aurelia aurita",9,"No heart, no brain and no blood, only a net of nerves that keeps the bell in time.",.4],["Pacific sea nettle","Chrysaora fuscescens",4,"It trails its tentacles and lets the current bring dinner to them.",.7]],counts=species.map(e=>e[2]),total=counts.reduce((e,a)=>e+a),reach=species.map(e=>e[4]);const ot=[3.6,.8,2.2,1.25,.8,.8,1.75,2.5,.8,.75,.95,.75,.95,.75,1.3,2.6];export const firsts=counts.map((e,a)=>counts.slice(0,a).reduce((s,t)=>s+t,0));const[,,Le,pe,he,,Ue,Oe,,,nt]=firsts;export const swimmers=nt;function rt(e,a,s,t=0){const o=e.path.at(e.speed*a+t),n=e.path.at(e.speed*a+t+.2);return{at:[o[0],o[1],s],dir:ce([n[0]-o[0],n[1]-o[1],0])}}function me(e,a,s=0){const t=N.sharks[e],o=rt(t,a,0,s);let n=0;if(t.rise)for(const r of[-1.6,-.8,0,.8,1.6])n+=t.rise(t.path.at(t.speed*a+s+r)[0])/5;return o.at[2]=t.z+n+t.lift*p(S*2*t.speed*a/t.path.total+e*1.7),o}function it([e,a,s]){const t=1-De(I(0,J(1,(G(e)-1.55)/1.9))),o=Qe.crown+.42;s<o&&(s+=(o-s)*t);const n=I(0,s-H.spring),r=a-_,i=H.r+.3,c=.7,l=U(e*e+r*r+n*n);if(l<i+c){const f=i+c*(l/(i+c))**((i+c)/c),h=U(I(0,f*f-n*n))/(te(e,r)||1e-6);h>1&&(e*=h,a=_+r*h)}return[e,a,s]}function ct(e){const a=[];N.sharks.forEach((s,t)=>{const{at:o,dir:n}=me(t,e);for(const[r,i]of[[1.4,.8],[.3,.95],[-1,.75],[-2.2,.55]])a.push([v(o,B(n,r*s.size)),(i+.25)*s.size])});for(const s of N.mantas)a.push([[...s.path.at(s.speed*e),s.z],1.1*s.size]);for(const s of N.turtles)a.push([[...s.path.at(s.speed*e),s.z],.95*s.size]);for(let s=0;s<counts[7];s++)a.push([Ve(s,e),.8]);return a}const De=e=>e*e*(3-2*e);function Pe([e,a,s],t){for(const[n,r]of t){const i=e-n[0],c=a-n[1],l=s-n[2],f=i*i+c*c+l*l;if(f>=(r+.7)*(r+.7)||f<1e-12)continue;const h=U(f),m=(r+.7*(h/(r+.7))**((r+.7)/.7))/h;e=n[0]+i*m,a=n[1]+c*m,s=n[2]+l*m}return[e,a,s]}function Ve(e,a){const s=N.rays;return[...s.path.at(s.speed*a-e*4.6),s.z+.13*p(a*.19+e*1.9)]}function lt(e,a){const s=[];N.sharks.forEach((t,o)=>s.push(me(o,e).at)),[[0,.35,.2,-.5],[0,-.6,-.22,-.45],[0,-1.4,.16,-.32],[1,.1,-.18,-.5]].forEach(([t,o,n,r],i)=>{const c=N.sharks[t],{at:l,dir:f}=me(t,e,o*c.size),h=[-f[1],f[0],0],m=.03*p(e*.9+i*2);s.push(v(l,v(B(h,(n+m)*c.size),[0,0,r*c.size])))}),N.mantas.forEach((t,o)=>s.push([...t.path.at(t.speed*e),t.z+.1*p(e*.21+o*2)])),N.turtles.forEach((t,o)=>s.push([...t.path.at(t.speed*e),t.z+.15*p(e*.13+o*2.4)]));for(let t=0;t<counts[4];t++){const o=1.9+2.4*u(t,4)+.12*p(e*.41+t*1.3),r=U(I(.4,(H.r+.3)**2-I(0,o-H.spring)**2))+.32+1.15*u(t,1)**1.7+.14*p(e*.37+t*2.1),i=.62+.14*u(t,2),c=u(t,3)*S+i/(H.r+.9)*e+.16*p(e*.11+t);s.push(it(Pe([r*d(c),_+r*p(c),o],a)))}for(let t=0;t<counts[5];t++){const o=e*.95+u(t,5)*7,n=N.stream.at(o),r=N.stream.at(o+.05),i=ce([r[0]-n[0],r[1]-n[1],0]),c=(u(t,6)*2-1)*.7+.12*p(e*.8+t);s.push(Pe([n[0]-i[1]*c,n[1]+i[0]*c,5.7+(u(t,7)*2-1)*.32+.1*p(e*.6+t*2)],a))}for(let t=0;t<counts[6];t++){const o=N.hammers,n=o.path.at(o.speed*e+t*o.path.total/counts[6]),r=1+.1*p(t*2.4+e*.05);s.push([n[0]*r,_+(n[1]-_)*r,o.z+.5*(t%3)/2+.12*p(e*.23+t*1.7)])}for(let t=0;t<counts[7];t++)s.push(Ve(t,e));for(let t=0;t<counts[8];t++)s.push([...N.angels[t].at(.19*e+t),[1.3,1.2,1.35,1.2,1.8,2.1][t]+.18*p(e*.17+t*2.1)]);for(let t=0;t<counts[9];t++){const o=e*.48+u(t,12)*4.4,n=N.tangs.at(o),r=N.tangs.at(o+.05),i=ce([r[0]-n[0],r[1]-n[1],0]),c=(u(t,13)*2-1)*.42+.08*p(e*.6+t*1.9);s.push([n[0]-i[1]*c,n[1]+i[0]*c,1.78+(u(t,14)*2-1)*.35+.08*p(e*.5+t)])}return s}const ft=[[-3.05,4,.65],[3.1,12.1,.88],[12.2,8.2,1.78],[-3.3,12.5,.68]],pt=[(e,a)=>{const[s,t,o]=ft[e%4],n=.3+.62*U(u(e,15)),r=u(e,16)*S,i=.5*p(a*.09+e%4)+e%4*1.7;return[s+n*d(r)+.1*p(a*.7+e*2.3),t+n*p(r)+.1*p(a*.53+e*1.1),o+.75*u(e,17)+.08*p(a*.9+e),i+.28*p(a*.6+e*1.7),.12*p(a*.8+e),.1*p(a*.7+e*3)]},(e,a)=>{const[s,t,o,n]=[[3.5,1.15,.62,-2.2],[-2.75,14.55,.75,.7],[12.75,13.4,1.3,-.6]][e],r=a*.11+e*2;return[s+.42*p(r),t+.22*p(r*1.7+1),o+.12*p(r*2.3),n+.5*p(r*.8+e),.1*p(r*1.9),.08*p(r*1.3)]},(e,a)=>{const s=a*.09+e*2.2;return[8.75+1.55*e+.32*p(s),-2.42+.16*p(s*1.6),1.72+.16*p(s*1.25+e),(e===1?0:R)+.45*p(s*.7+e),.1*p(s*1.4),0]},(e,a)=>{const s=a*.13+e*2.4,t=(a*.42+e*.37)%1;return[8.9+1.5*e+.36*p(s),18.4+.13*d(s*1.3),1.62+.2*p(s*.9+e)+.03*De(1-t),(e===1?R:0)+.4*p(s*.6),.16*p(t*S)*Math.exp(-t*2.4),.06*p(s*2)]},...[0,1].map(e=>(a,s)=>{const t=e?4:9,o=a*2.4+s*.05*(a%2?1:-1),n=(e?.34:.5)*U((a+.5)/t),r=s*(.052+.02*u(a,24+e))+u(a,26+e)*S;return[we[e][0]+n*d(o),we[e][1]+n*p(o),(e?2.95:2.35)+(e?.82:1.42)*p(r),o*1.7,.16*p(r*2.1+a),.14*d(r*1.7+a)]})],w=(e,a)=>Array.from({length:e},(s,t)=>a(t)),je=[1.14,.97,.55,.55,.55,.5,.86,.8,.9,.82,...w(counts[4],e=>.2+.06*u(e,8)),...w(counts[5],e=>.29+.06*u(e,9)),...w(counts[6],e=>.92+.2*u(e,18)),...w(counts[7],e=>1.04-.09*e),...w(counts[8],e=>.42+.05*u(e,19)),...w(counts[9],e=>.27+.05*u(e,20)),...w(counts[10],e=>.145+.05*u(e,21)),...w(counts[11],e=>.62-.05*e),...w(counts[12],e=>.62-.05*e),...w(counts[13],e=>.52-.05*e),...w(counts[14],e=>.38+.16*u(e,22)),...w(counts[15],e=>.56+.12*u(e,23))],Ye=[e=>e*1.25,e=>e*1.25+2,...[0,1,2,3].map(e=>a=>a*3.1+e*1.7),e=>e*1.05,e=>e*1.05+1.7,e=>e*1.1+4.6*p(e*.13),e=>e*1.1+1+4.6*p(e*.13+2.4),...w(counts[4],e=>a=>a*(12+3*u(e,10))+e*.7),...w(counts[5],e=>a=>a*(10+2*u(e,11))+e),...w(counts[6],e=>a=>a*3+e*1.3),...w(counts[7],e=>a=>a*1.75+e*1.1),...w(counts[8],e=>a=>a*3.6+e),...w(counts[9],e=>a=>a*6.5+e*1.3),...w(counts[10],e=>a=>a*8+e*2),...w(counts[11],e=>a=>a*2.2+e*2),...w(counts[12],e=>a=>a*1.3+e*2),...w(counts[13],e=>a=>a*1.7+e*2),...w(counts[14],e=>a=>a*(2.1+.5*u(e,28))+e*1.9),...w(counts[15],e=>a=>a*(1.9+.4*u(e,29))+e*1.7)],ht=e=>e<Le?.8:e<pe?1.5:e<he?.9:e<Ue?.45:e<Oe?.9:e<firsts[8]?1.6:.5;export function aquarium(e){const a=e+46,s=.12,[t,o,n]=[a-s,a,a+s].map(i=>lt(i,ct(i))),r=new Float32Array(total*8);for(let i=0;i<swimmers;i++){const c=t[i],l=o[i],f=n[i],h=f[0]-c[0],m=f[1]-c[1],x=se(f[2]-c[2],te(h,m));let y=se(f[1]-l[1],f[0]-l[0])-se(l[1]-c[1],l[0]-c[0]);y=((y+R)%S+S)%S-R;const T=-ht(i)*y/(2*s)*(i<he||i>=Ue&&i<firsts[8]?1:.25),b=i*8;r[b]=l[0],r[b+1]=l[1],r[b+2]=l[2],r[b+3]=je[i],r[b+4]=se(m,h),r[b+5]=Ye[i](e),r[b+6]=I(-.8,J(.8,x)),r[b+7]=I(-.6,J(.6,T))}return pt.forEach((i,c)=>{for(let l=0;l<counts[10+c];l++){const f=(firsts[10+c]+l)*8,[h,m,x,y,T,b]=i(l,a);r.set([h,m,x,je[f/8],y,Ye[f/8](e),T,b],f)}}),r}const We=`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec4 motion;
layout(location=3) in vec3 surface;
layout(location=4) in float who;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform int chosen;
uniform float clockTime, lift;
out vec3 world, local, turn, rest;
flat out int material, picked, which;
// Bank about the body axis, pitch the nose, then turn to the heading.
vec3 attitude(vec3 v, vec4 m) {
  float cb=cos(m.w), sb=sin(m.w), cp=cos(m.z), sp=sin(m.z), cy=cos(m.x), sy=sin(m.x);
  v = vec3(v.x, v.y*cb-v.z*sb, v.y*sb+v.z*cb);
  v = vec3(v.x*cp-v.z*sp, v.y, v.x*sp+v.z*cp);
  return vec3(v.x*cy-v.y*sy, v.x*sy+v.y*cy, v.z);
}
void main() {
  local = point.xyz;
  rest = surface;
  material = int(point.w);
  vec3 p = local, n = surface;
  float beat = motion.y;
  which = int(who);
  picked = which == chosen ? 1 : 0;
  if (material >= 24 && material < 60) {
    // Kelp. pose: holdfast and height; motion: heading and the swell's phase.
    float height = pose.w, anchor = material >= 32 ? ${Ne}+${Ie}*float((material-32)/2) : 0.;
    p.z += (height-1.)*(material >= 32 ? anchor : p.z);
    vec4 yaw = vec4(motion.x,0.,0.,0.);
    vec3 at = attitude(p,yaw);
    // Two slow swells bend each plant from its holdfast, more toward the crown.
    float u = clamp(at.z/height,0.,1.2), g = pow(u,1.6);
    float a = clockTime*.55+motion.y-1.8*u, b = clockTime*.31+1.7*motion.y+.9-1.1*u;
    vec2 c = vec2(.11,.05)*sin(a)+vec2(-.03,.07)*sin(b);
    vec2 dc = -1.8*vec2(.11,.05)*cos(a)-1.1*vec2(-.03,.07)*cos(b);
    vec2 shift = height*g*c, slope = 1.6*pow(u,.6)*c+g*dc;
    // Blades also flutter about their bladders.
    if (material >= 32) {
      float reach = length(at.xy), f = float(material);
      shift += .05*reach*vec2(sin(clockTime*1.1+motion.y*2.+f), cos(clockTime*.83+motion.y+f*1.3));
    }
    world = pose.xyz+at+vec3(shift,0.);
    vec3 m = attitude(n,yaw);
    // The bend shears x and y with height; its inverse transpose tilts the normal.
    turn = vec3(m.xy, m.z-dot(slope,m.xy));
  } else {
  if (material == 17 || material == 61) {
    // A wave runs out along each wing and back toward the tail. An eagle ray's wings are shorter and beat harder.
    float wide = material == 17 ? 1.9 : 1.15;
    float q = abs(p.y)/wide, side = sign(p.y);
    float ph = beat-2.6*q+1.1*p.x;
    // A delayed trailing edge follows the power stroke.
    p.z += .087*q*q*sin(ph-1.35)*smoothstep(.1,.65,-p.x);
    p.y += .042*sin(beat*.62+3.*p.x)*smoothstep(wide*.41,wide*.97,-p.x);
    float height = material == 17 ? .34 : .30, raised = height*pow(q,1.6);
    float slope = side*(height*1.6*pow(q,.6)*sin(ph)-raised*2.6*cos(ph))/wide;
    p.z += raised*sin(ph);
    float c = inversesqrt(1.+slope*slope), s = slope*c;
    n = vec3(n.x, n.y*c-n.z*s, n.y*s+n.z*c);
  } else if (material == 23) {
    // Turtle flippers hinge at the shell and feather on the return stroke.
    bool front = p.x > -.15, rear = p.x < -.38;
    float hinge = front ? .27 : .17;
    if ((front || rear) && abs(p.y) > hinge) {
      float side = sign(p.y);
      float a = side*(front ? .55*sin(beat) : .28*sin(beat+1.6));
      float c = cos(a), s = sin(a);
      vec2 yz = vec2(p.y-side*hinge, p.z);
      if (front) p.x -= .18*abs(yz.x)*cos(beat);
      p.yz = vec2(side*hinge+yz.x*c-yz.y*s, yz.x*s+yz.y*c);
      n.yz = vec2(n.y*c-n.z*s, n.y*s+n.z*c);
    }
  } else if (material == 66) {
    // The hem of a cuttlefish ripples from head to tail, more toward its edge.
    float edge = smoothstep(.0,.05,abs(p.y)-.175*pow(max(0.,sin(3.14159*min(1.,(p.x+.56)/.98))),.55)+.04);
    p.z += .034*edge*sin(beat*2.4+p.x*17.);
    n.x -= .5*edge*cos(beat*2.4+p.x*17.)*n.z;
  } else if (material == 65) {
    // Its arms sway together below the eyes.
    float t = max(0.,p.x-.44);
    p.z += .16*t*sin(beat*.7+t*5.); p.y += .10*t*sin(beat*.53+2.);
  } else if (material == 69) {
    // Leaves follow the water; the body under them hardly moves.
    float loose = length(p.xz-vec2(-.1,.02));
    p.y += .05*loose*sin(beat+p.x*7.+p.z*5.); p.z += .02*loose*sin(beat*.8+p.x*9.);
  } else if (material == 71) {
    float t = max(0.,-.32-p.x);
    p.y += t*.22*sin(beat*1.3+p.z*40.); p.z += t*.18*sin(beat*1.1+p.y*50.);
  } else if (material != 18 && material != 22 && material != 67 && material != 68 && material != 70) {
    // Fish bend behind a stiff head. x: head, y: body length, z: amplitude, w: wavenumber.
    vec4 k = material == 16 ? vec4(1.,3.7,.21,1.15) : material == 60 ? vec4(.45,1.7,.17,2.7) : material == 21 ? vec4(.2,.8,.05,6.) : material == 62 || material == 63 ? vec4(.12,.75,.05,5.) : vec4(.22,.82,.085,6.3);
    // Fin tips feather without opening seams at the shoulder.
    float gain = material==16 ? 1. : material==60 ? .4 : 3.;
    float span = gain*max(0.,abs(p.y)-(material==16 ? .54 : material==60 ? .5 : material>=62 ? .085 : .071));
    float frequency = material==16 ? 1. : 5.;
    float phase = beat*(material==16 ? .76 : .61)+p.x*frequency;
    float amplitude = material==16 ? .114 : .09;
    float feather = amplitude*sin(phase);
    p.z += span*feather;
    // Inverse transpose of the feather displacement in both surface axes.
    n.x -= span*frequency*amplitude*cos(phase)*n.z;
    if(span>0.) n.y -= sign(p.y)*gain*feather*n.z;
    float d = max(0.,k.x-p.x)/k.y;
    float sway = k.z*d*d, ph = beat+k.w*p.x;
    float slope = -2.*k.z*d/k.y*sin(ph)+sway*k.w*cos(ph);
    p.y += sway*sin(ph);
    float c = inversesqrt(1.+slope*slope), s = slope*c;
    n.xy = vec2(n.x*c-n.y*s, n.x*s+n.y*c);
  }
  world = pose.xyz+pose.w*attitude(p,motion);
  turn = attitude(n,motion);
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`,$e=`#version 300 es
precision highp float;
in vec3 world, local, turn, rest;
flat in int material, picked, which;
uniform float clockTime;
uniform vec4 eye;
uniform float stature;
out vec4 color;
${He}
${Je}
${Xe}
// Whale shark: pale stripes and rows of spots behind the gills, dense spots on
// the head, a white belly, five gill slits and a wide terminal mouth.
vec3 sharkSkin(vec3 p, vec3 b) {
  float ang = atan(p.z+.04, abs(p.y));
  float back = smoothstep(-.42,-.05,b.z);
  vec3 dark = vec3(.1,.17,.23)+.04*noise(p.xy*3.1+p.z);
  vec3 pale = vec3(.8,.84,.82);
  float mark = 0.;
  if (p.x < 1.02) {
    vec2 g = vec2(p.x*4.6, ang*2.6), f = fract(g), cell = floor(g);
    // Hand-drawn irregularity: stripes wander a little and fade toward the belly.
    float wobble = .07*(noise(vec2(cell.x*1.7, g.y*.9))-.5);
    float stripe = .63*smoothstep(.448,.484,abs(fract(g.x+wobble)-.5));
    float band = step(.475,abs(f.y-.5))*.45;
    vec2 spot = vec2(.5,.5)+(vec2(hash(cell),hash(cell+7.))-.5)*.28;
    float radius=.15+.076*hash(cell+3.);
    float dotMark = 1.-smoothstep(radius-.025,radius+.025,length((f-spot)*vec2(1.,.8)));
    mark = max(max(stripe,band*.85),dotMark);
    if (p.x < -2.5) mark *= .4;
  } else {
    vec2 g = vec2(p.x*12., ang*7.), f = fract(g), cell = floor(g);
    vec2 spot = .5+(vec2(hash(cell),hash(cell+3.))-.5)*.5;
    mark = step(.25,hash(cell+11.))*step(length(f-spot),.21);
  }
  vec3 c = mix(pale, mix(dark,vec3(.86,.93,.9),mark), back);
  if(abs(p.y)>.56) {
    vec2 uv=p.xy*7.5;
    float speck=1.-smoothstep(.1,.2,length(fract(uv)-.5));
    c=mix(c,vec3(.73,.87,.9),speck*.8);
  }
  float slit = fract((p.x-.72)/.105);
  if (p.x>.72 && p.x<1.2 && slit<.16 && ang>-.55 && ang<.45) c *= .36;
  if (p.x>2. && abs(p.y)<.42 && abs(p.z+.1+.08*p.y*p.y)<.016) c = vec3(.035,.04,.05);
  return c;
}
vec3 mantaSkin(vec3 p, vec3 b) {
  float top = smoothstep(-.15,.15,b.z);
  float q = abs(p.y);
  vec3 dorsal = vec3(.02,.024,.031);
  float shoulder = p.x+.5*q;
  float marks = step(.38,shoulder)*step(shoulder,.68)*step(.3,q)*step(q,1.18)*step(p.x,.38);
  marks *= step(.45,noise(p.xy*8.)+.32);
  dorsal = mix(dorsal, vec3(.6,.64,.64), marks*.9);
  dorsal += vec3(.04,.05,.06)*smoothstep(.4,1.,noise(p.xy*20.));
  vec3 belly = vec3(.86,.88,.87);
  if (p.x>.02 && p.x<.35 && q>.2 && q<.34 && abs(fract((p.x-.02)/.066)-.5)>.38) belly = vec3(.18,.18,.2);
  vec2 g = floor(p.xy*16.);
  if (p.x>-.45 && p.x<0. && q<.45 && hash(g)>.8 && length(fract(p.xy*16.)-.5)<.32) belly = vec3(.1,.1,.12);
  float edge = -.8+.5*pow(max(0.,(q-.25)/1.65),1./1.6);
  if (p.x < -.3 && p.x < edge+.07) belly *= .4;
  if (p.x > .5) belly = q < .3 ? vec3(.05) : vec3(.03);
  if (p.x > .55 || p.x < -.76) dorsal = vec3(.025,.028,.034);
  dorsal+=vec3(.055,.12,.15)*smoothstep(.62,1.9,q);
  return mix(belly, dorsal, top);
}
uniform sampler2D grown;
// Emperor angelfish: gold stripes on blue, a black mask edged in pale blue, a dark shoulder and a gold tail.
vec3 emperorSkin(vec3 p) {
  // Each fish wears its own part of the pattern.
  vec2 at = vec2(p.x*.62+float(which)*.37, p.z*.86+float(which)*.23);
  float stripe = smoothstep(.36,.62,texture(grown,at).r);
  vec3 c = mix(vec3(.05,.13,.62), vec3(1.,.80,.16), stripe);
  c = mix(c, vec3(.02,.03,.10), (1.-smoothstep(.0,.03,abs(p.x-.16+.25*p.z*p.z)-.035))*.92);
  if (p.x > .2) c = mix(vec3(.20,.42,.86), vec3(.90,.93,.96), smoothstep(.36,.43,p.x));
  float mask = abs(p.x-.315-.35*(p.z-.05));
  c = mix(c, vec3(.35,.72,1.), (1.-smoothstep(.05,.062,mask))); c = mix(c, vec3(.02,.02,.07), (1.-smoothstep(.036,.045,mask)));
  if (p.x < -.44) c = vec3(1.,.74,.10);
  if (p.z < -.29) c = mix(c, vec3(.10,.30,.95), .8);
  return c;
}
vec3 tangSkin(vec3 p) {
  vec3 blue = vec3(.03,.16,.98), c = blue;
  // A painter's palette in black, with a thumb hole of blue behind the head.
  float d = length((p.xz-vec2(-.08,.055))*vec2(1.,1.75)), hole = length((p.xz-vec2(-.10,.02))*vec2(1.,1.5));
  c = mix(c, vec3(.012,.014,.05), (1.-smoothstep(.28,.30,d))*smoothstep(.115,.135,hole)*step(p.x,.40));
  if (abs(p.z-.05-.1*(p.x-.2)) < .024 && p.x > .1 && p.x < .37) c = vec3(.012,.014,.05);
  float tail = (-p.x-.41)-abs(p.z)*.9;
  if (tail > -.03) c = mix(vec3(.012,.014,.05), vec3(1.,.84,.08), smoothstep(-.01,.0,tail));
  return c;
}
// Cuttlefish: bars and marbling that travel over the skin, and a pale ring along the hem.
vec3 cuttleSkin(vec3 p, float up, out float shine) {
  float t = clockTime+float(which)*9.;
  float maze = texture(grown,p.xy*1.5+float(which)*.31).b, blot = texture(grown,p.xy*.62+.2).a;
  float cloud = smoothstep(.25,.95,sin(p.x*13.-t*2.6+2.*blot)*.5+.5)*(.5+.5*sin(t*.23+float(which)*2.));
  vec3 rest = mix(vec3(.80,.66,.46), vec3(.42,.20,.10), smoothstep(.30,.70,maze*.6+blot*.4));
  vec3 c = mix(rest, vec3(.16,.05,.045), cloud*.85);
  float mood = smoothstep(.55,.95,sin(t*.11+float(which)*2.1));
  c = mix(c, mix(vec3(.95,.90,.80), vec3(.55,.16,.30), maze), mood*.55);
  shine = .5;
  return mix(vec3(.86,.80,.72), c, smoothstep(-.5,.1,up));
}
vec3 eyeOf(vec3 p, vec3 c, float x, float z, float r) {
  float d = length(vec2(p.x-x, p.z-z));
  if (d < r) return d < r*.55 ? vec3(.01) : vec3(.78,.72,.55);
  return c;
}
vec3 skin(vec3 p, vec3 b, out float gloss, out float silver) {
  gloss = .35;
  silver = 0.;
  if (material >= 24 && material < 60) {
    // Giant kelp: an olive stipe, glossy bladders and golden, corrugated blades.
    gloss = .3;
    if (material == 24) return vec3(.3,.21,.07)*(.8+.4*noise(vec2(p.z*40.,p.x*90.)));
    if (material % 2 == 1) { gloss = .9; return vec3(.62,.46,.14); }
    float ridge = .5+.5*sin(dot(p,vec3(1.,1.,1.4))*150.+3.*noise(p.xy*30.));
    vec3 c = mix(vec3(.5,.34,.08), vec3(.78,.6,.2), noise(p.xy*21.+p.z*13.));
    return c*(.84+.2*ridge);
  }
  if (material == 16) return sharkSkin(p,b);
  if (material == 17) { gloss = .3; return mantaSkin(p,b); }
  if (material == 60) {
    // Bronze above, white below, with dusky tips.
    vec3 c = mix(vec3(.86,.87,.84), mix(vec3(.30,.31,.29),vec3(.40,.38,.32),noise(p.xy*4.)), smoothstep(-.35,.25,b.z+.25*step(.9,p.x)));
    float slit = fract((p.x-.36)/.055);
    if (p.x > .36 && p.x < .62 && slit < .18 && abs(p.z+.01) < .075 && abs(p.y) > .1) c *= .4;
    if (abs(p.y) > .38 && p.x < .3) c *= .55;
    return c;
  }
  if (material == 61) {
    // White rings and spots, grown by the same rule as the angelfish's stripes with the balance tipped.
    gloss = .45;
    float spot = smoothstep(.45,.75,texture(grown,p.xy*.92+float(which)*.29).g), near = (1.-smoothstep(.2,.5,abs(p.y)));
    vec3 top = mix(vec3(.035,.055,.10), vec3(.90,.95,.94), spot*(1.-smoothstep(.42,.66,p.x)));
    if (p.x < -.5) top = vec3(.03,.035,.05);
    return mix(vec3(.90,.92,.90)*(p.x > .1 && p.x < .3 && abs(p.y) < .16 && fract(p.x*22.) < .2 ? .5 : 1.), top, smoothstep(-.12,.2,b.z));
  }
  if (material == 62) { gloss = .5; return eyeOf(p,emperorSkin(p),.335,.045,.020); }
  if (material == 63) { gloss = .5; return eyeOf(p,tangSkin(p),.38,.055,.020); }
  if (material == 64) {
    gloss = .5; silver = .12;
    vec3 c = mix(vec3(1.,.72,.42), vec3(1.,.34,.10), smoothstep(-.6,.3,b.z));
    c = mix(c, vec3(.78,.30,.86), (1.-smoothstep(.0,.02,abs(p.z-.02-.28*(p.x-.36))-.010))*step(.18,p.x));
    if (p.x < -.5 || p.z > .17) c = mix(c, vec3(.95,.38,.62), .7);
    return eyeOf(p,c,.385,.02,.028);
  }
  if (material == 65) return cuttleSkin(p,b.z,gloss);
  if (material == 66) {
    // The hem is clear skin with a blue-green line where it joins.
    float t = noise(p.xy*60.);
    gloss = .7;
    return mix(vec3(.72,.62,.52), vec3(.10,.75,.80), step(.6,t))*1.05;
  }
  if (material == 67) {
    // A W-shaped pupil in a gold eye.
    vec2 q = vec2(p.x-.355,p.z-.034)*46.;
    float w = abs(q.y+.35-.55*abs(abs(q.x)-.55));
    gloss = 1.;
    return w < .19 && abs(q.x) < 1.15 ? vec3(.01) : mix(vec3(.62,.44,.16),vec3(.90,.76,.42),noise(q*3.));
  }
  if (material == 68 || material == 69) {
    // Gold and olive, barred with pale blue across the belly; the leaves thin to amber.
    vec3 c = mix(vec3(.62,.46,.12), vec3(.36,.38,.10), noise(p.xz*18.));
    if (material == 69) return mix(vec3(.72,.56,.12), vec3(.34,.48,.14), noise(p.xz*9.+3.))*1.1;
    float bar = smoothstep(.40,.46,abs(fract(p.x*17.)-.5));
    c = mix(c, vec3(.55,.66,.86), bar*step(p.x,.06)*step(-.4,p.x)*.9);
    if (p.x > .24) c = mix(c, vec3(.74,.60,.30), .6);
    return c;
  }
  if (material == 70) {
    // Rust stripes follow the whorls and stop before the mouth, where new shell is still plain.
    float r = length(p.xz)+1e-4, a = atan(p.z,-p.x), s = log(r/.43)/${ae.toFixed(3)};
    float band = sin((a-s*.0)*9.+2.2*noise(vec2(a*2.,abs(p.y)*9.))+abs(p.y)*16.);
    float old = smoothstep(-.35,.55,p.z+.55*p.x+.16)*(1.-smoothstep(.18,.46,abs(p.y)*2.2));
    gloss = .85;
    vec3 c = mix(vec3(.95,.90,.80), vec3(.66,.22,.10), smoothstep(-.05,.35,band)*old);
    return r < .06 ? vec3(.10,.07,.06) : c;
  }
  if (material == 71) return mix(vec3(.90,.78,.66), vec3(.62,.26,.16), smoothstep(.35,.65,noise(vec2(p.x*30.,p.y*40.))));
  if (material == 18) { gloss = 1.; return vec3(.008,.01,.014); }
  float ang = atan(p.z, abs(p.y));
  float back = smoothstep(.3,.72,b.z);
  if (material == 19) {
    vec3 c = mix(vec3(.64,.69,.72), vec3(.05,.24,.32), back);
    if (p.x>-.22 && p.x<.28 && abs(ang-.42)<.1 && length(vec2(fract((p.x+.22)/.072)-.5,(ang-.42)*4.))<.3) c = vec3(.03,.04,.05);
    c+=vec3(.19,.26,.24)*(1.-smoothstep(.002,.01,abs(p.z+.009)))*step(p.x,.28);
    c = eyeOf(p,c,.385,.012,.022);
    if (p.x < -.5) c = mix(c, vec3(.32,.42,.48), .6);
    silver = (1.-back)*.85;
    gloss = .65;
    return c;
  }
  if (material == 20) {
    vec3 c = mix(vec3(.88,.82,.86), vec3(.22,.45,.9), smoothstep(-.45,-.05,b.z));
    if ((ang > .62 && p.x < .3) || p.x < -.47) c = vec3(.98,.78,.12);
    c=mix(c,vec3(.06,.71,.88),.68*(1.-smoothstep(.004,.014,abs(p.z-.031+.044*p.x))));
    c = eyeOf(p,c,.385,.02,.026);
    silver = .3;
    gloss = .5;
    return c;
  }
  if (material == 21) {
    vec3 c = vec3(.15,.16,.18);
    if (abs(ang) < .31) c = vec3(.053,.062,.072);
    if (abs(abs(ang)-.36)<.081) c = vec3(.85,.84,.76);
    if (p.x > .12 && b.z > .6 && fract(p.x*58.) < .4) c *= .55;
    if (p.x < -.5 || p.z > .06) c = mix(c, vec3(.85), .35);
    return eyeOf(p,c,.43,.015,.016);
  }
  if (material == 22) {
    gloss = .55;
    if (b.z < -.2) return mix(vec3(.8,.7,.44), vec3(.48,.38,.22), step(.45,abs(fract(p.x*4.)-.5))+step(abs(p.y),.008));
    // Overlapping scutes, each with tortoiseshell flames radiating from its centre.
    vec2 g = p.xy*vec2(4.,4.6), cell = floor(g);
    float near = 9., second = 9.;
    vec2 centre;
    for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
      vec2 k = cell+vec2(i,j), at = k+.5+(vec2(hash(k),hash(k+5.))-.5)*.5;
      float d = length(g-at);
      if (d < near) { second = near; near = d; centre = at; }
      else if (d < second) second = d;
    }
    vec2 rel = g-centre;
    float flame = noise(vec2(atan(rel.y,rel.x)*2.3+hash(centre)*20., length(rel)*5.));
    vec3 c = mix(vec3(.5,.28,.08), vec3(.12,.06,.03), smoothstep(.42,.62,flame));
    c = mix(c, vec3(.78,.5,.17), (1.-smoothstep(.12,.3,flame))*.8);
    c*=.88+.12*cos(length(rel)*29.+flame*4.);
    if (second-near < .07) c = vec3(.07,.045,.025);
    return c;
  }
  // Turtle skin: dark scales outlined in pale cream, a horn-coloured beak.
  vec2 g = vec2(p.x, p.y+p.z)*17., cell = floor(g);
  float near = 9., second = 9.;
  for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
    vec2 k = cell+vec2(i,j);
    float d = length(g-k-.5-(vec2(hash(k),hash(k+2.))-.5)*.6);
    if (d < near) { second = near; near = d; } else if (d < second) second = d;
  }
  vec3 c = mix(vec3(.2,.16,.1), vec3(.5,.45,.34), (1.-smoothstep(-.5,-.1,b.z)));
  if (second-near < .12) c = vec3(.68,.62,.47);
  if (p.x > .86) c = vec3(.38,.32,.22);
  gloss = .25;
  return c;
}
vec3 creature() {
  vec3 viewer = vec3(eye.xy,stature);
  vec3 V = normalize(viewer-world);
  vec3 N = normalize(turn);
  float gloss, silver;
  vec3 albedo = skin(local, normalize(rest), gloss, silver);
  vec3 L = normalize(vec3(.12,.3,1.));
  float depth = max(0.,${ye.top.toFixed(2)}-world.z);
  // The small tanks in the passages have a lamp of their own.
  bool sea1 = submerged(world);
  if (!sea1) depth = 2.;
  float sun = sea1 ? occlusion(world+N*.06) : .85;
  float wrap = clamp((dot(N,L)+.45)/1.45,0.,1.);
  // The net of light slides over a back as the animal swims through it.
  float ca = caustic(world.xy-vec2(.0994,.2982)*(world.z-${ye.top.toFixed(2)}),clockTime)*smoothstep(-.1,.75,N.z);
  // Open water lights a body from every side; the sun adds shape and caustics.
  vec3 tint = sea1 ? vec3(1.05,1.05,.98)*daylight(world.z) : vec3(.85,.95,1.);
  vec3 ambient = mix(vec3(.055,.15,.21), vec3(.16,.40,.50), smoothstep(-.7,.9,N.z));
  vec3 rgb = albedo*(ambient+tint*sun*(wrap*.95+ca*2.1));
  rgb += tint*sun*gloss*pow(max(dot(N,normalize(L+V)),0.),gloss>.9?90.:36.)*.9;
  if (silver > 0.) {
    vec3 R = reflect(-V,N);
    vec3 sky = mix(vec3(.02,.1,.18), vec3(.45,.88,1.), smoothstep(-.25,.85,R.z));
    // Mirror-like scales flash as a fish turns its flank toward the light.
    rgb = mix(rgb, sky*(.75+.35*sun+ca), silver*(.5+.5*pow(1.-clamp(dot(N,V),0.,1.),2.)));
  }
  // Leaves, hems and arms let light through.
  if (material == 66 || material == 69) rgb += albedo*tint*.35;
  // A thin blade glows gold where the sun shines through it from behind.
  if (material >= 32 && material < 60 && material % 2 == 0) rgb += albedo*tint*sun*vec3(1.,.82,.36)*max(0.,-dot(N,L))*1.2;
  float rim = pow(1.-clamp(dot(N,V),0.,1.),3.);
  rgb += rim*vec3(.02,.14,.2)*.7;
  // The guide's chosen animal: a warm rim and a slow, gentle glow.
  if (picked == 1) rgb += (rim*1.4+.06+.04*sin(clockTime*2.))*vec3(1.,.8,.45);
  return through(rgb,viewer,world);
}
void main() {
  color = vec4(pixelate(creature()),1.);
}`;export const reefSources=[We,$e];export function shoal(e,a){const s=Ge(e,We,$e),t=Ze(e,a),o=14;e.useProgram(s),e.uniform1i(e.getUniformLocation(s,"grown"),12);const[n,r,i,c,l,f,h]=["eye","scale","chosen","clockTime","lift","casters","stature"].map(z=>e.getUniformLocation(s,z)),m=9,x=(z,g,A)=>{const{vertices:q,index:M}=tt(z),k=e.createVertexArray();e.bindVertexArray(k),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,q,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,28,0),e.enableVertexAttribArray(3),e.vertexAttribPointer(3,3,e.FLOAT,!1,28,16),e.bindBuffer(e.ARRAY_BUFFER,g);for(const[F,O,E]of[[1,4,0],[2,4,4],[4,1,8]])e.enableVertexAttribArray(F),e.vertexAttribPointer(F,O,e.FLOAT,!1,m*4,(A*m+E)*4),e.vertexAttribDivisor(F,1);return e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,M,e.STATIC_DRAW),e.bindVertexArray(null),{vao:k,count:M.length,type:M instanceof Uint16Array?e.UNSIGNED_SHORT:e.UNSIGNED_INT,first:A,n:0}},y=e.createBuffer(),T={4:()=>j("sardine",!0),5:()=>j("fusilier",!0),8:()=>X("angelfish",!0),9:()=>X("tang",!0),10:()=>j("anthias",!0)};let b=total;const K=[Me(),j("remora"),Re(),Ee(),j("sardine"),j("fusilier"),Te(),qe(),X("angelfish"),X("tang"),j("anthias"),Fe(),Se(),Be(),ge(),ze()].map((z,g)=>{const A=x(z,y,firsts[g]),q=T[g]&&x(T[g](),y,b);return q&&(b+=counts[g]),{near:A,far:q}}),re=new Float32Array(b*m),Z=e.createBuffer(),ee=220,ie=[x(oe(),Z,0),x(oe(!1,!0),Z,ee),x(oe(!0),Z,2*ee)],ue=new Float32Array(3*ee*m);let de=[];e.bindBuffer(e.ARRAY_BUFFER,null);let W,ve;const xe=z=>(z!==ve&&(W=aquarium(z),ve=z),W);function be([z,g,A,q],M,k,F,O){const E=(k-z)*A+(F-g)*q,D=G((k-z)*q-(F-g)*A);return E>-O&&D*M<E+O*U(1+M*M)?I(0,E):-1}function Ce(z,g){K.forEach(({near:A,far:q},M)=>{A.n=0,q&&(q.n=0);for(let k=0;k<counts[M];k++){const F=(firsts[M]+k)*8,O=W[F+3],E=be(z,g,W[F],W[F+1],O*ot[M]);if(E<0)continue;const D=q&&E>17*O*g?q:A,L=(D.first+D.n++)*m;for(let V=0;V<8;V++)re[L+V]=W[F+V];re[L+8]=k}}),e.bindBuffer(e.ARRAY_BUFFER,y),e.bufferData(e.ARRAY_BUFFER,re,e.STREAM_DRAW)}const Q=(z,g,A,q,M,k,F=!1)=>{xe(z),Ce(g,A[0]);for(const E of ie)E.n=0;de.forEach((E,D)=>{if(F&&D%2)return;const L=be(g,A[0],E[0],E[1],.8);if(L<0)return;const V=ie[F?2:L>6.5*A[0]?1:0];ue.set(E,(V.first+V.n++)*m)}),e.bindBuffer(e.ARRAY_BUFFER,Z),e.bufferData(e.ARRAY_BUFFER,ue,e.STREAM_DRAW),e.bindBuffer(e.ARRAY_BUFFER,null),e.useProgram(s),e.uniform4f(n,...g.slice(0,4)),e.uniform1f(h,g[4]),e.uniform2f(r,...A),e.uniform1f(c,z),e.uniform1f(l,q),e.uniform4fv(f,k);const O=({vao:E,count:D,type:L,n:V})=>{V&&(e.bindVertexArray(E),e.drawElementsInstanced(e.TRIANGLES,D,L,0,V))};e.uniform1i(i,-1),ie.forEach(O),K.slice(0,o).forEach(({near:E,far:D},L)=>{e.uniform1i(i,M>=firsts[L]&&M<firsts[L]+counts[L]?M-firsts[L]:-1),O(E),D&&O(D)}),e.bindVertexArray(null),e.useProgram(a.program)};return Q.film=(z,g,A,q,M)=>t(z,g,A,q,K.slice(o).filter(({near:k})=>k.n).map(({near:k})=>{const F=firsts.indexOf(k.first);return{...k,picked:M>=k.first&&M<k.first+counts[F]?M-k.first:-1}})),Q.plant=z=>{const g=kelpBed(z);return de=g.slice(0,ee).map(A=>[...A,0,0,0]),kelpShadow(g)},Q.at=xe,Q.poses=()=>W||aquarium(0),Q}export function casters(e){const a=new Float32Array(Ke*8);let s=0;const t=(o,n,r,i,c,l)=>{const f=o*8,h=e[f+3],m=e[f+4];a.set([e[f]-Math.cos(m)*n*h,e[f+1]-Math.sin(m)*n*h,e[f+2]-r*h,Math.cos(m),i*h,c*h,l,Math.sin(m)],8*s++)};for(const o of[0,1])t(o,.4,0,2.5,.5,.55),t(o,.2,.35,.55,1.35,.4);for(let o=Le;o<pe;o++)t(o,.1,0,.72,1.75,.5);for(let o=pe;o<he;o++)t(o,0,0,.62,.52,.5);for(let o=Oe;o<firsts[8];o++)t(o,.05,0,.5,1.05,.5);return a}export const models={whaleShark:Me,manta:Re,turtle:Ee,fish:j,kelp:oe,hammerhead:Te,eagleRay:qe,discFish:X,cuttlefish:Fe,seaDragon:Se,nautilus:Be,moonJelly:ge,seaNettle:ze};
