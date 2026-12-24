// Draw the six imaginary landscapes as one nearest-sampled atlas for Blender and WebGL, and a patch that lays
// each night bare of its moon: a room has the painting on all four walls, but one moon is enough.
const fs = require("node:fs");
const { chromium } = require(process.cwd() + "/node_modules/playwright");

function murals() {
  const [atlas,bare] = [true,false].map(moon => paint(moon));
  const {width,height} = atlas, [lit,dark] = [atlas,bare].map(c => c.getContext("2d").getImageData(0,0,width,height));
  // Keep only what the moon, its rings, its glow and its path on the water had covered, and two pixels round it,
  // where the compressed atlas still carries a trace. A few flat pixels cost far less than a second atlas.
  const near = new Uint8Array(width*height), size = 448;
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const i = y*width+x;
    if (![0,1,2].some(c => Math.abs(lit.data[4*i+c]-dark.data[4*i+c])>1)) continue;
    for (let b=-2;b<=2;b++) for (let a=-2;a<=2;a++) {
      const u=x+a, v=y+b;
      if (Math.floor(u/size)===Math.floor(x/size) && Math.floor(v/size)===Math.floor(y/size) && u>=0 && v>=0) near[v*width+u] = 1;
    }
  }
  // The third night belongs to Between bursts, whose room paints its own open sky.
  near.forEach((on,i) => { if (!on || i<size*width && i%width>=2*size) dark.data.fill(0,4*i,4*i+4); });
  bare.getContext("2d").putImageData(dark,0,0);
  return [atlas.toDataURL("image/webp",.94),bare.toDataURL("image/webp",.94)].map(url => url.split(",")[1]);

  function paint(moon) {
    const size = 448;
    const canvas = document.createElement("canvas");
    canvas.width = size * 3;
    canvas.height = size * 2;
    const p = canvas.getContext("2d");
    let seed = 817;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function block(x,y,w,h,c) {
      p.fillStyle = c;
      p.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
    }
    const colors = [
      ["#090f28","#2d3d89","#bd7ca7","#ffb478","#352951","#181735"],
      ["#041c3a","#1375a1","#66c3d6","#ffd89f","#245681","#0d2e4c"],
      ["#180f35","#633c95","#c86596","#ffc692","#512356","#240f37"],
      ["#061930","#07566b","#34adac","#e4e9b8","#116174","#062736"],
      ["#211335","#863a55","#e5754c","#ffd688","#743244","#2e1a38"],
      ["#0a2031","#205369","#65a078","#ffe191","#235452","#0c262e"]
    ];
    for (let k=0; k<6; k++) {
      p.setTransform(1,0,0,1,(k%3)*size,Math.floor(k/3)*size);
      p.save();
      p.beginPath();
      p.rect(0,0,size,size);
      p.clip();
      const [night,sky,dusk,sun,ridge,shadow] = colors[k];
      const g = p.createLinearGradient(0,0,0,320);
      [night,sky,dusk,sun].forEach((c,i) => g.addColorStop([0,.55,.82,1][i],c));
      block(0,0,size,size,g);
      for (let i=0;i<950;i++) {
        const x=random()*size, y=random()*238;
        block(x,y,1,1,random()>.65 ? "#fff8db" : "#dae7ff88");
        if (i%45 === 0) {
          block(x-2,y,5,1,"#fff8db88");
          block(x,y-3,1,7,"#fff8db88");
        }
      }
      const mx = [224,282,156,245,224,184][k], my = [126,150,132,160,150,150][k];
      const r = [48,32,37,51,61,36][k];
      const glow=p.createRadialGradient(mx,my,r*.6,mx,my,r*2.4);
      glow.addColorStop(0,sun+"bb");
      glow.addColorStop(1,sun+"00");
      if (moon) block(0,0,448,320,glow);
      if (moon) for (let y=-r;y<=r;y++) {
        const w=Math.sqrt(r*r-y*y);
        block(mx-w,my+y,2*w,1,y < r*.45 ? "#fff3c6" : sun);
        if (k===0 || k===2) {
          const h=Math.sqrt((r-4)**2-(y+3)**2);
          if (h>0) block(mx-h+3,my+y,h*2,1,night);
        }
      }
      // Fine meridians, like an engraved celestial atlas.
      if (moon) for (const radius of [r+8,r+11,r+26,148,152]) {
        for (let i=0;i<1440;i++) {
          const a=i*Math.PI/720;
          const x=mx+radius*Math.sin(a), y=my+radius*Math.cos(a);
          block(x,y,1,1,"#fff0c866");
          if (i%90===0) block(x-1,y-1,3,3,"#ffe6a6");
        }
      }
      for(let i=0;i<75;i++) {
        const x=random()*size, y=172+random()*108;
        for(let j=0;j<10;j++) block(x+random()*44-22,y+random()*8,random()*48,1+random()*2,"#ffeed333");
      }
      for(let layer=0;layer<3;layer++) {
        let rough=0;
        for(let x=0;x<size;x++) {
          rough=rough*.88+random()*5-2.5;
          const wave=Math.sin(x*.038+layer*9+k)+.45*Math.cos(x*.083-layer);
          const y=270+layer*25+rough-(k===3 ? 9 : 24)*wave-Math.abs(x-224)*.17;
          const c=[dusk,ridge,shadow][layer];
          block(x,y,1,344-y,c);
          if (layer===0) block(x,y,1,2+random()*6,"#ffe7cc99");
          if (layer===1 && k%2===0 && random()>.83) {
            const h=random()*57;
            block(x,y-h,9,h+4,ridge);
            block(x+4,y-h-10,1,12,ridge);
            for(let l=0;l<h;l+=5) if(random()>.4) block(x+2,y-l,2,2,sun);
          }
          if (layer===2 && k%2 && random()>.8) {
            const h=random()*42;
            for(let l=0;l<h;l++) block(x-l*.14,y-h+l,1+l*.28,1,c);
          }
        }
      }
      block(0,328,448,120,shadow);
      for(let i=0;i<3800;i++) {
        const x=random()*448, y=328+random()*120;
        block(x,y,random()*15,1,Math.abs(x-mx)<random()*49 && moon ? sun+"77" : sky+"77");
      }
      p.restore();
    }
    return canvas;
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const [atlas,bare] = await page.evaluate(murals);
    fs.writeFileSync("assets/emergence/murals.webp",Buffer.from(atlas,"base64"));
    fs.writeFileSync("assets/emergence/moonless.webp",Buffer.from(bare,"base64"));
  } finally { await browser.close(); }
})();
