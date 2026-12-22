// Low-resolution field drawings use the selected animal's actual stroke phase.
export function portraitCard(dialog) {
  const canvas=document.createElement("canvas");
  canvas.className="field-art";
  canvas.width=100;
  canvas.height=48;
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
    const ink="#081528", pearl="#e1ffed", gold="#ffbd59", teal="#447c99";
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
    if(kind===2 || kind===3) {
      const ray=kind===2;
      for(const side of [-1,1]) {
        const y=d=>24+side*d;
        if(ray) {
          poly(ink,[8,24],[37,y(2)],[35,y(5)],[43+stroke*6,y(23)],[71,y(6)],[81,y(5)],[73,24]);
          poly(teal,[39,y(4)],[43+stroke*6,y(21)],[69,y(5)],[55,y(9)]);
          poly(pearl,[66,y(4)],[52,y(13)],[56,y(6)],[62,y(4)]);
          dot(69,y(5),gold,2,2);
        } else {
          poly("#709566",[55,24],[66,y(9)],[46+12*stroke,y(23)],[42+10*stroke,y(19)]);
          poly(teal,[42,24],[26,y(16)],[34,y(4)]);
          dot(64,y(4),ink,12,3);
        }
      }
      if(ray) dot(7,24,ink,33);
      else {
        dot(61,20,"#83a075",17,9);
        dot(74,21,ink,2,2);
        for(let x=-20;x<=20;x++) for(let y=-14;y<=14;y++) {
          if(x*x/400+y*y/196>1) continue;
          const a=Math.abs(y), u=(x+24+(a>5?4:0))%9;
          dot(48+x,24+y,a===5 || u===0 ? "#492a21" : a>11 || u===1 ? gold : (x+y)%4 ? "#b96332" : "#eb9542");
        }
      }
    } else {
      const shark=kind===0, sucker=kind===1, yellow=kind===5;
      const fin=yellow?gold:sucker?"#9ab9bf":teal;
      const tip=9+5*stroke;
      poly(fin,[29,24],[tip,shark?3:12],[16,24],[tip+1,36],[29,26]);
      poly(fin,[39,20],[38,shark?6:12],[56,20]);
      for(let x=20;x<91;x++) {
        const u=(x-20)/71,h=(sucker?4:shark?10:9)*Math.pow(Math.sin(u*Math.PI),.5)*(shark?.58+u:1);
        for(let y=-Math.floor(h);y<=h;y++) {
          let c=y>h*.43?pearl:yellow?y< -3?gold:"#408ddd":sucker?Math.abs(y)<2?ink:"#a0b9b5":shark?"#315573":y< -3?teal:"#97d7e3";
          if(shark && y<3 && (x%11===0 || (x+(y+12)%8)%6===0 && y%4===0)) c=pearl;
          if(kind===4 && y===-2 && x%5===0 && x<70) c=ink;
          dot(x,24+y,c);
        }
      }
      if(sucker) dot(67,19,pearl,16);
      if(shark) for(let i=0;i<5;i++) dot(68+i*2,23,ink,1,5);
      poly(fin,[64,26],[47,37+stroke*2],[55,26]);
      dot(80,21,gold,4,4); dot(81,22,ink,2,2);
    }
  };
  card.remove=() => canvas.remove();
  return card;
}
