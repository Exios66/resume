// The words on the entrance, drawn once as white on black for the shader to cut: the two lines on the front, and the plaque by the doors.
import { words, sign, door } from "./portico.js";

const serif = "Newsreader, 'Times New Roman', serif", plain = "Inter, 'Helvetica Neue', Arial, sans-serif";
// Both faces must be there before anything is drawn, or the words would be cut in a stand-in.
export const faces = () => Promise.all(["600 100px Newsreader","500 40px Newsreader","600 24px Inter"].map(face => document.fonts.load(face))).catch(() => {});
function sheet(width, height) {
  const canvas = Object.assign(document.createElement("canvas"),{ width, height }), pen = canvas.getContext("2d");
  pen.fillStyle = "#000"; pen.fillRect(0,0,width,height);
  pen.fillStyle = "#fff"; pen.textBaseline = "alphabetic";
  return { canvas, pen };
}
// A line with air between its letters, in the middle of the band it stands in. Its letters fill share of the band's height.
function spaced(pen, { text, half, tall }, top, scale, share, apart, weight) {
  const height = tall*scale, capital = .66, size = height*share/capital, letters = [...text];
  pen.font = weight+" "+size.toFixed(1)+"px "+serif;
  const gap = size*apart, wide = letters.map(c => pen.measureText(c).width), all = wide.reduce((a,b) => a+b+gap,-gap), fit = Math.min(1,half*2*scale*.97/all);
  let x = (half*2*scale-all*fit)/2;
  pen.save();
  letters.forEach((c,i) => { pen.setTransform(fit,0,0,1,x,top+height*(1+share)/2); pen.fillText(c,0,0); x += (wide[i]+gap)*fit; });
  pen.restore();
}
// The name fills the upper two thirds of the sheet, and what the museum says the lower third, as their bands are to each other.
export const bands = { wide:4096, high:220, split:words.name.tall/(words.name.tall+words.thesis.tall) };
export function inscribed() {
  const { canvas, pen } = sheet(bands.wide,bands.high), scale = bands.wide/(2*words.name.half);
  spaced(pen,words.name,0,scale,.56,.30,600);
  spaced(pen,words.thesis,words.name.tall*scale,scale,.58,.16,600);
  return canvas;
}

// What the plaque says: the three pieces of mathematics on the front, each with the rule it was made by.
export const entries = [
  ["THE GABLE",["The path of three equations that Edward Lorenz","published in 1963."],["dx/dt = 10 (y − x)","dy/dt = x (28 − z) − y","dz/dt = xy − 8z/3"],["Drawn from one start, it circles two points","and never repeats."]],
  ["THE FLOOR",["A Penrose tiling. Two rhombs, cut again and again","by the golden ratio. No shift of the endless floor","lays it over itself."]],
  ["THE DOORS",["This maze was grown, not drawn. Each cell backs","its neighbours and holds back those a little","farther off. The screens follow from that rule."]]
];
const wide = 960, high = Math.round(wide*sign.tall/sign.wide), left = 76;
function lettered(pen, ink) {
  pen.strokeStyle = pen.fillStyle = ink; pen.lineWidth = 4; pen.textBaseline = "alphabetic";
  pen.strokeRect(30,30,wide-60,high-60);
  let y = 122;
  entries.forEach(([title,...parts],k) => {
    if (k) { pen.fillRect(left,y-22,wide-2*left,2.5); y += 56; }
    pen.font = "600 35px "+plain;
    let x = left;
    for (const c of title) { pen.fillText(c,x,y); x += pen.measureText(c).width+6; }
    y += 58;
    parts.forEach((lines,part) => {
      const sum = part===1;
      pen.font = (sum ? "italic 600 46px " : "500 38px ")+serif;
      if (sum) y += 8;
      for (const line of lines) { pen.fillText(line,sum ? left+60 : left,y); y += sum ? 60 : 51; }
      if (sum) y += 6;
    });
    y += 20;
  });
}
export function engraved() {
  const { canvas, pen } = sheet(wide,high);
  lettered(pen,"#fff");
  return canvas;
}
// The same plaque for the label reader (label-reader.js), which shows a print large and gives its words as text.
const sentence = title => title[0]+title.slice(1).toLowerCase();
export const plaqueLabel = {
  title:"The rules behind the front",
  notes:entries.map(([title,...parts]) => sentence(title)+". "+parts.map((lines,part) => lines.join(part===1 ? "; " : " ")+(part===1 ? "." : "")).join(" ")),
  print:{ at:[sign.x,door.y-.05,sign.z], face:Math.PI, w:sign.wide, h:sign.tall, draw(pen, w, h) {
    pen.fillStyle = "#2b211b"; pen.fillRect(0,0,w,h);
    pen.save(); pen.scale(w/wide,h/high); lettered(pen,"#ecc98a"); pen.restore();
  } }
};
