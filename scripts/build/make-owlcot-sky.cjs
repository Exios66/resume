// node scripts/build/make-owlcot-sky.cjs (requires cwebp). The night sky is decorative.
const {execFileSync} = require("node:child_process");
let seed = 6867;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const hash = Float32Array.from({length: 65536}, rand);
const {floor, abs, exp, sqrt, sin, cos, max, min, hypot, pow} = Math;
const smooth = a => a*a*(3-2*a);
function noise(x,y) {
  let i = floor(x), j = floor(y);
  const a = smooth(x-i), b = smooth(y-j);
  const v = (u,w) => hash[(u&255)+((w&255)<<8)];
  return ((1-a)*v(i,j)+a*v(i+1,j))*(1-b) + b*((1-a)*v(i,j+1)+a*v(i+1,j+1));
}
function gas(x,y) {
  let c = 0, weight = .48;
  for(let k=0;k<8;k++) {
    c += weight*(noise(x,y)-.5);
    [x,y] = [1.82*x+1.11*y+13,1.82*y-1.11*x+23];
    weight *= .59;
  }
  return c;
}
function build(w,h,tag) {
  const data = new Float32Array(w*h*3);
  const tall = h>w;
  const scale = min(w,h);
  const cx = w*(tall?.79:.84), cy = h*(tall?.185:.23);
  const radius = scale*(tall?.087:.108);
  function add(i,c,t) {
    data[i] += c[0]*t; data[i+1] += c[1]*t; data[i+2] += c[2]*t;
  }
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const k = (j*w+i)*3;
    const x=i/w, y=j/h, u=i/scale, v=j/scale;
    const p = gas(4*u+8,4*v+44), q = gas(6*u+2*p,6*v+p);
    const a = gas(9*u+2*q+93,9*v+2*p);
    const b = gas(19*u-2*a,19*v+2*q);
    const f = p*.45+q*.32+a*.18+b*.09;
    const band = y-.69+.58*x-.08*cos(x*7)+f*.61;
    const edge = min(1, pow(abs(x-.5)*2.55,2)+pow(abs(y-.42)*2.1,2));
    const core = exp(-abs(band)*6);
    const cloud = max(0,.51+f*2.5+.36*b);
    const haze = (.1+core*1.5)*(.055+edge)*cloud;
    const rim = exp(-abs(band+.055+.16*a)*37);
    const strand = exp(-abs(band+.035+.12*a+.07*b)*92);
    add(k,[3,4,16],.82+cloud*.55);
    add(k,[20,20,83],haze*1.5);
    const hot = smooth(max(0,min(1,x*2.4-.65+p)));
    const light = haze*(.42+cloud*cloud+.27*b);
    add(k,[17,91,148],light*(1-hot));
    add(k,[135,32,102],light*hot);
    add(k,[84,194,200],rim*(1-hot)*edge*cloud*1.5);
    add(k,[238,106,59],rim*hot*edge*cloud*1.6);
    add(k,[255,219,175],strand*edge*cloud*1.5);
    // Backlit dust obscures the center of each filament.
    const shadow = .86*exp(-abs(band-.01+q*.09)*22)*(.7+.5*a);
    for(let l=0;l<3;l++) data[k+l]*=1-shadow;
    const px=(i-cx)/radius, py=(j-cy)/radius;
    const d=hypot(px,py);
    add(k,[106,66,184],.52*exp(-abs(d-1)*2.8));
    if (rand()<.011+core*edge*.055 && d>1) {
      const lum=pow(rand(),4)*.97+.05;
      add(k,rand()<.5?[172,199,255]:[255,226,203],lum);
    }
  }
  // Diffraction spikes on just the brightest stars.
  for(let n=0;n<w*h/2400;n++) {
    const x=floor(rand()*w), y=floor(rand()*h), strength=pow(rand(),4);
    const tint = rand()<.72 ? [136,190,255] : [255,168,110];
    for(let j=-9;j<=9;j++) for(let i=-9;i<=9;i++) {
      if(x+i<0||x+i>=w||y+j<0||y+j>=h) continue;
      const d=hypot(i,j);
      add(((y+j)*w+x+i)*3,tint,(.35*exp(-d*.45)+(i*j===0?exp(-d*.65)*1.45:0))*strength);
    }
  }
  // Oblique gas giant. Project each visible pixel onto the sphere before sampling
  // the parallel cloud bands, then light the rings in front of and behind it.
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const x=(i-cx)/radius,y=(j-cy)/radius,d=hypot(x,y);
    if(d>2.7) continue;
    const k=(j*w+i)*3, row=.407*x+.913*y, col=.913*x-.407*y;
    const ring=hypot(col,row*5.8);
    if(d<=1) {
      const z=sqrt(1-d*d), lat=row-.19*z;
      const level=lat*42+gas(col*3,lat*15)*1.3;
      const clouds=.65+.17*sin(level)+.1*sin(level*2.4)+.27*noise(8,level*.64);
      const lit=max(0,-.85*x-.5*y+.18*z);
      data.fill(0,k,k+3);
      add(k,[16,9,44],clouds);
      add(k,[87,47,118],pow(lit,.45));
      add(k,[203,108,34],lit*clouds*1.23);
      add(k,[255,203,119],pow(lit,5)*clouds);
      add(k,[100,91,152],pow(d,15)*(.27+lit));
      if(row>0 && ring>1.27 && ring<2.45) for(let c=0;c<3;c++) data[k+c]*=.58;
    }
    if (ring>1.35 && ring<2.45 && (row>0||d>1)) {
      const t=ring<1.56?.33:ring<1.95?.91:ring<2.04?.04:ring<2.31?.7:.24;
      const glow=t*(.78+.19*cos(ring*126)+.17*sin(ring*44))*(col>0&&row<0?.34:1);
      add(k,[253,181,128],glow);
    }
  }
  const out = Buffer.alloc(w*h*3);
  for(let i=0;i<out.length;i++) out[i]=max(0,min(255,Math.round(data[i]/4)*4));
  const ppm = Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),out]);
  execFileSync("cwebp",["-quiet","-q","93","-m","6","-o","assets/emergence/sky-"+tag+".webp","--","-"],{input:ppm});
}
build(864,540,"wide");
build(300,620,"tall");
