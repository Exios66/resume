// Animal space runs from tail (-X) to snout (+X). Keep the skin coordinates
// separate from the swimming pose so markings move with each body.
const { sin, cos, PI } = Math;
function animal(kind) {
  const vertices = [];
  function tri(a,b,c,m) {
    for(const p of [a,b,c]) vertices.push(...p,m);
  }
  function span(a,b,c,d,m) {
    tri(a,b,c,m);
    tri(a,c,d,m);
  }
  if (kind === "shark") {
    // Wide blunt head, tapering peduncle, long swept pectorals and a tall upper lobe.
    const stations = [[-2.41,.095,.099,.01],[-2.08,.12,.12,0],[-1.52,.22,.24,0],
      [-.88,.34,.36,0],[-.22,.45,.46,0],[.52,.5,.49,0],[1.1,.52,.45,-.01],
      [1.57,.51,.36,-.04],[1.94,.48,.24,-.08],[2.14,.37,.116,-.1],[2.18,.25,.04,-.11]];
    const at = ([x,w,h,z],a) => [x,w*cos(a),z+h*sin(a)];
    for(let i=1;i<stations.length;i++) for(let j=0;j<24;j++) {
      const a=j*PI/12,b=(j+1)*PI/12;
      span(at(stations[i-1],a),at(stations[i],a),at(stations[i],b),at(stations[i-1],b),16);
      if(i===stations.length-1) tri(at(stations[i],a),at(stations[i],b),[2.18,0,-.11],18);
    }
    for(const s of [-1,1]) {
      span([.78,s*.39,-.08],[.16,s*.41,-.15],[-.74,s*1.27,-.44],[-.49,s*1.29,-.39],16);
      tri([-1.03,s*.12,-.1],[-1.66,s*.64,-.23],[-1.44,s*.1,-.17],16);
      for(let i=0;i<5;i++) {
        const x=.74+i*.092;
        span([x,s*.527,.115],[x+.024,s*.527,.115],[x+.054,s*.533,-.17],[x+.03,s*.533,-.17],18);
      }
      for(let i=0;i<10;i++) {
        const eye = a => [1.86+.061*cos(a),s*.501,-.042+.047*sin(a)];
        tri([1.86,s*.501,-.042],eye(i*PI/5),eye((i+1)*PI/5),18);
      }
    }
    span([.18,0,.39],[-.6,0,.33],[-.67,0,.88],[-.56,0,.93],16);
    tri([-1.38,0,.19],[-1.9,0,.15],[-1.89,0,.44],16);
    span([-2.24,0,.09],[-2.98,0,1.03],[-3.08,0,1.03],[-2.52,0,0],16);
    span([-2.52,0,0],[-3.02,0,-.65],[-2.87,0,-.61],[-2.24,0,-.08],16);
  } else if (kind==="ray") {
    for(const s of [-1,1]) {
      span([.58,0,.1],[.43,.48*s,0],[-.35,1.54*s,.07],[-.5,0,.1],17);
      tri([.5,s*.19,0],[.84,s*.27,.02],[.47,s*.31,0],17);
      tri([-.31,0,.05],[-.35,s*.06,.07],[-1.82,0,.04],17);
    }
  } else {
    for(const s of [-1,1]) {
      tri([.48,0,0],[-.32,0,0],[.03,0,.18*s],s===1?19:20);
      tri([-.23,0,0],[-.51,0,.16*s],[-.47,0,0],5);
    }
  }
  return new Float32Array(vertices);
}

export function shoal(gl) {
  const poses = new Float32Array(99*6);
  const instances = gl.createBuffer();
  const models = {};
  for (const kind of ["shark","ray","fish"]) {
    const mesh=animal(kind);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    models[kind] = {buffer, count:mesh.length/4};
  }
  return t => {
    let cursor=0;
    function swim(x,y,z,size,heading,beat) {
      poses[cursor++]=x;
      poses[cursor++]=y;
      poses[cursor++]=z;
      poses[cursor++]=size;
      poses[cursor++]=heading;
      poses[cursor++]=beat;
    }
    for (let i=0;i<2;i++) {
      const a=t*(i?.095:.085)+(i?2.56:-.16);
      swim(sin(a)*8.1,(i?10:5)-cos(a)*1.85,(i?3.35:2.06)+.21*sin(2*a),
        i?.97:1.14,Math.atan2(1.85*sin(a),8.1*cos(a)),t*2.1+i);
    }
    for(let i=0;i<3;i++) {
      const a=t*.17+i*2.1;
      swim(sin(a)*7,6.3+3*cos(a),1.15+2*i+.5*sin(a),.86,Math.atan2(-3*sin(a),7*cos(a)),t*2.4+i);
    }
    for(let i=0;i<94;i++) {
      const a=t*.21+.032*i+(i>51?2:0);
      swim(8*cos(a)+sin(i*23)*.59,6.5+4*sin(a)+cos(i*13),
        (i>51?3.88:.94)+.61*sin(i*3.87)+.28*cos(a*3+i),.29+.13*sin(i*43),
        Math.atan2(4*cos(a),-8*sin(a)),t*8+i);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    gl.bufferData(gl.ARRAY_BUFFER,poses,gl.STREAM_DRAW);
    for(const loc of [1,2]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribDivisor(loc,1);
    }
    function school(model,first,count) {
      gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,first*24);
      gl.vertexAttribPointer(2,2,gl.FLOAT,false,24,first*24+16);
      gl.bindBuffer(gl.ARRAY_BUFFER,model.buffer);
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
      gl.drawArraysInstanced(gl.TRIANGLES,0,model.count,count);
    }
    school(models.shark,0,2);
    school(models.ray,2,3);
    school(models.fish,5,94);
    for(const loc of [1,2]) {
      gl.disableVertexAttribArray(loc);
      gl.vertexAttribDivisor(loc,0);
    }
    gl.vertexAttrib4f(1,0,0,0,0);
  };
}
