import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Shared original worn-metal swatch. No downloaded art or model is needed.
let weather;
function wear(){
  if(weather||typeof document==='undefined')return weather;
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d');if(!ctx)return;
  let state=10951;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const out=ctx.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const i=(y*256+x)*4,v=222+12*Math.sin(x*.044+y*.031)+7*Math.cos(y*.095)+(rand()-.5)*48;
    out.data[i]=v+1;out.data[i+1]=v;out.data[i+2]=v-3;out.data[i+3]=255;
  }
  ctx.putImageData(out,0,0);
  for(let i=0;i<215;i++){
    const x=256*rand(),y=256*rand();
    ctx.strokeStyle=i%5?'#342c2249':'#fff4c742'; ctx.lineWidth=.4+rand()*.8;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*16,y+(rand()-.5)*2);ctx.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const bumpMap=new T.CanvasTexture(c);bumpMap.anisotropy=4;
  return weather={map,bumpMap,bumpScale:.035};
}
function finishes(color,alt){
  const matte=(tone,roughness=.75,metalness=.22)=>new T.MeshStandardMaterial({color:tone,roughness,metalness,...wear()});
  return {
    skin:matte(color,.78,.18),plate:matte(alt,.85,.22),light:matte(0xa7a59b,.76,.28),
    edge:matte(0x555e61,.80,.28), dark:matte(0x20292e,.88,.20), pipe:matte(0x7e7c72,.63,.45),
    rust:matte(0x675849,.83,.35),glass:new T.MeshPhysicalMaterial({color:0x1b303d,roughness:.43,metalness:0,specularIntensity:.19,emissive:0x111b23,emissiveIntensity:.55}),
    sky:new T.MeshStandardMaterial({color:0x87b9cf,roughness:.6,metalness:.1,emissive:0x5287a3,emissiveIntensity:1.1}),
    warm:new T.MeshStandardMaterial({color:0xa46e52,roughness:.68,metalness:.12,emissive:0x9b4d36,emissiveIntensity:.74}),
  };
}
function mesh(g,geo,mat,x=0,y=0,z=0){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o;}
function box(g,m,x,y,z,a,b,c){return mesh(g,new T.BoxGeometry(a,b,c),m,x,y,z);}
function cyl(g,m,x,y,z,a,b,h,n=20){return mesh(g,new T.CylinderGeometry(a,b,h,n),m,x,y,z);}
function along(g,m,x,y,z,a,b,h,n=20){const o=cyl(g,m,x,y,z,a,b,h,n);o.rotation.x=Math.PI*.5;return o;}
function alongX(g,m,x,y,z,a,b,h,n=20){const o=cyl(g,m,x,y,z,a,b,h,n);o.rotation.z=-Math.PI*.5;return o;}
function ring(g,m,x,y,z,r,t,n=22){return mesh(g,new T.TorusGeometry(r,t,6,n),m,x,y,z);}
function tube(g,m,a,b,r=.022,n=6){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),p=A.clone().lerp(B,.5);
  const o=cyl(g,m,p.x,p.y,p.z,r,r,v.length(),n);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
}
function shape(pts){const curve=new T.Shape();pts.forEach(([x,y],i)=>i?curve.lineTo(x,y):curve.moveTo(x,y));curve.closePath();return curve;}
function panelUV(geo){
  const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(Math.abs(n.getZ(i))>.72)u.setXY(i,.50+x*.103,.5+y*.103);
    else u.setXY(i,.50+(Math.abs(n.getX(i))>.68?y:x)*.103,.39+z*.51);
  }
  return geo;
}
function plan(g,m,pts,y,depth,b=.04){
  const o=mesh(g,panelUV(new T.ExtrudeGeometry(shape(pts.map(([x,z])=>[x,-z])),{depth,bevelEnabled:!!b,bevelSize:b,bevelThickness:b,bevelSegments:1})),m,0,y,0);
  o.rotation.x=-Math.PI*.5;return o;
}
function vertical(g,m,pts,z,d,b=.04){
  return mesh(g,panelUV(new T.ExtrudeGeometry(shape(pts),{depth:d,bevelEnabled:!!b,bevelSize:b,bevelThickness:b,bevelSegments:1})),m,0,0,z);
}
function skin(g,m,pts,n){
  const v=pts.map(p=>new T.Vector3(...p)), geo=new T.BufferGeometry(),idx=[];
  for(let i=1;i<pts.length-1;i++){
    const positive=v[i].clone().sub(v[0]).cross(v[i+1].clone().sub(v[0])).dot(new T.Vector3(...n))>0;
    idx.push(0,positive?i:i+1,positive?i+1:i);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(pts.flatMap(([x,y,z])=>[(x+y*.69)*.18+.5,z*.125+.5]),2));
  geo.setIndex(idx);geo.computeVertexNormals();return mesh(g,geo,m);
}
function canopy(g,m,profile){
  for(let i=0;i<profile.length-1;i++){
    const [z,w,y,W,Y]=profile[i], [z2,w2,y2,W2,Y2]=profile[i+1];
    skin(g,m.glass,[[-w,y,z],[w,y,z],[w2,y2,z2],[-w2,y2,z2]],[0,1,0]);
    tube(g,m.edge,[-w,y+.012,z],[w,y+.012,z],.03);
    for(const k of [-1,1]){
      skin(g,m.glass,[[k*w,y,z],[k*W,Y,z],[k*W2,Y2,z2],[k*w2,y2,z2]],[k,0,0]);
      tube(g,m.edge,[k*w,y,z],[k*w2,y2,z2],.026);
      tube(g,m.pipe,[k*W,Y,z],[k*W2,Y2,z2],.028);
      tube(g,m.edge,[k*w,y,z],[k*W,Y,z],.023);
    }
  }
}
// Chamfered skin sections instead of an extruded silhouette. Each section describes
// a real change of cross-section, and the shoulder and belly use different finishes.
function loft(g,m,stations,verticalAxis=false){
  const cross=([z,w,low,ridge])=>{
    const height=ridge-low;
    return [[-.62*w,low,z],[.62*w,low,z],[w,low+height*.29,z],[w,low+height*.51,z],
      [.74*w,ridge-height*.12,z],[.48*w,ridge,z],[-.48*w,ridge,z],[-.74*w,ridge-height*.12,z],
      [-w,low+height*.51,z],[-w,low+height*.29,z]];
  };
  const transform=([x,y,z])=>verticalAxis?[x,z,y]:[x,y,z];
  const ringNormals=[[0,-1,0],[1,-1,0],[1,0,0],[1,1,0],[.6,1,0],[0,1,0],
    [-.6,1,0],[-1,1,0],[-1,0,0],[-1,-1,0]];
  for(let i=0;i<stations.length-1;i++){
    const a=cross(stations[i]),b=cross(stations[i+1]);
    for(let j=0;j<10;j++){
      const k=(j+1)%10, f=j===0?m.edge:(j===2||j===8?m.edge:(j===4||j===6?m.light:m.skin));
      skin(g,f,[a[j],a[k],b[k],b[j]].map(transform),transform(ringNormals[j]));
    }
  }
  skin(g,m.edge,cross(stations[0]).map(transform),transform([0,0,-1]));
  skin(g,m.skin,cross(stations.at(-1)).map(transform),transform([0,0,1]));
}
function latheZ(g,material,x,y,z,profile,segments=32){
  const o=mesh(g,new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u,v)),segments),material,x,y,z);
  o.rotation.x=Math.PI*.5;return o;
}
// A hollow, stepped exhaust assembly. The warm inner wall and its ribs are visible
// independently from the muted throat illumination.
function cap(g,m,x,y,z,r,lit=m.sky){
  const p=(u,v)=>[u*r,v*r];
  latheZ(g,m.edge,x,y,z,[p(.90,.32),p(1,.12),p(1.02,-.02),p(.98,-.19),p(.92,-.28),p(.81,-.28),p(.77,-.12),p(.82,.08)].reverse(),36);
  latheZ(g,m.rust,x,y,z,[p(.81,-.17),p(.74,-.08),p(.67,.04),p(.61,.22)].reverse(),32);
  along(g,m.dark,x,y,z+r*.211,r*.605,r*.605,.035,30);
  along(g,lit,x,y,z+r*.19,r*.344,r*.384,.022,26);
  ring(g,m.pipe,x,y,z-r*.294,r*.871,.015,32);
  ring(g,m.edge,x,y,z+r*.057,r*.632,.021,26);
  for(let j=0;j<14;j++){
    const a=j*Math.PI/7,cos=Math.cos(a),sin=Math.sin(a), cos2=Math.cos(a+.065),sin2=Math.sin(a+.065);
    tube(g,m.pipe,[x+cos*r*.69,y+sin*r*.69,z+r*.033],[x+cos2*r*.807,y+sin2*r*.807,z-r*.211],.014,5);
    const end=[x+cos*r*.989,y+sin*r*.989,z-r*.065];
    tube(g,m.dark,[x+cos*r*.970,y+sin*r*.970,z+r*.108],end,.012,5);
  }
}
// Narrow dark rebates and bright lip, set into a real armor/channel boundary.
function seam(g,m,a,b,w=.015){
  tube(g,m.dark,a,b,w,5);
  const high=([x,y,z])=>[x,y+w*.8,z+w*.38];
  tube(g,m.pipe,high(a),high(b),w*.42,5);
}
function vent(g,m,x,y,z,w,d,axis=0){
  const base=box(g,m.dark,x,y,z,w,.027,d);base.rotation.y=axis;
  for(let i=1;i<=5;i++){
    const dx=w*(i/6-.5);
    const slat=box(g,m.edge,x+Math.cos(axis)*dx,y+.022,z-Math.sin(axis)*dx,.018,.027,d*.78);slat.rotation.y=axis;
  }
}
function nuts(g,m,x,z,y,w,d){
  for(const a of [-1,1])for(const b of [-1,1]){
    cyl(g,m.edge,x+a*w*.41,y,z+b*d*.41,.024,.024,.025,6);
  }
}
function pack(s){
  const batches=new Map(),old=[];
  s.updateMatrixWorld(true);
  s.traverse(o=>{
    if(!o.isMesh||o.geometry.type==='ExtrudeGeometry'||o.geometry.type==='SphereGeometry')return;
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrixWorld);
    if(!batches.has(o.material))batches.set(o.material,[]);
    batches.get(o.material).push(geo);old.push(o);
  });
  old.forEach(o=>{o.removeFromParent();o.geometry.dispose();});
  for(const [m,parts] of batches){
    const merged=mergeGeometries(parts);if(merged)s.add(new T.Mesh(merged,m));
    parts.forEach(x=>x.dispose());
  }
  return s;
}

function aWing(){
  const s=new T.Group(),m=finishes(0xa8a49b,0x744945);
  const shell=[[-2.28,-3.30],[2.28,-3.30],[2.30,-1.96],[1.95,-.55],[.52,3.77],[.29,4.02],[-.29,4.02],[-.52,3.77],[-1.95,-.55],[-2.30,-1.96]];
  plan(s,m.edge,shell,-.38,.47,.09);
  loft(s,m,[[-3.29,2.22,-.27,.33],[-2.38,2.32,-.35,.43],[-1.49,2.18,-.37,.47],[-.51,1.91,-.34,.43],[.41,1.62,-.29,.36],[1.63,1.20,-.25,.30],[2.91,.77,-.19,.22],[3.75,.47,-.14,.18],[4.03,.245,-.089,.118]]);
  const raceway=[[-2.50,.70,.43],[-1.46,.65,.48],[-.43,.54,.47],[.69,.43,.383],[1.81,.35,.305],[2.93,.27,.237],[3.87,.19,.149]];
  for(let i=0;i<raceway.length-1;i++){
    const [z,x,y]=raceway[i],[end,w,h]=raceway[i+1];
    skin(s,m.light,[[-x,y,z+.024],[x,y,z+.024],[w,h,end-.026],[-w,h,end-.026]],[0,1,0]);
    seam(s,m,[-x,y+.012,z],[x,y+.012,z],.011);
  }
  const canopyBase=box(s,m.edge,0,.42,.25,1.02,.19,2.51);canopyBase.rotation.x=.065;
  canopy(s,m,[[-1.15,.21,.94,.46,.54],[-.48,.40,1.03,.56,.61],[.28,.37,.96,.52,.57],[1.28,.19,.61,.41,.44]]);
  plan(s,m.dark,[[-.45,-1.05],[.45,-1.05],[.48,-1.54],[-.48,-1.54]],.43,.12,.03);
  for(const k of [-1,1]){
    // The field markings conform to the declining wedge instead of sitting on a constant plane.
    const panels=[[[.46,3.26,.207],[.73,2.61,.244],[.72,2.13,.268],[.52,2.24,.274]],
      [[.63,2.18,.27],[.91,1.46,.312],[1.50,.11,.37],[1.10,.22,.39]],
      [[1.12,.12,.401],[1.52,-.03,.395],[2.04,-1.44,.413],[1.66,-1.66,.464]],
      [[1.50,-1.52,.477],[2.04,-1.47,.414],[2.08,-2.86,.383],[1.52,-2.87,.453]]];
    for(const patch of panels){
      const q=patch.map(([x,z,y])=>[k*x,y+.013,z]);skin(s,m.plate,q,[0,1,0]);seam(s,m,q[1],q[2],.012);
    }
    const shoulder=[[k*.78,1.13],[k*.98,.69],[k*1.61,-.90],[k*1.46,-1.28],[k*1.18,-.65]];
    plan(s,m.skin,shoulder,.39,.031,.008);
    for(let i=0;i<6;i++){
      const x=k*(.8+i*.155),z=.70-i*.47;
      tube(s,m.edge,[x,.408,z],[x+k*.56,.407,z-.18],.011,5);nuts(s,m,x,z,.425,.10,.16);
    }
    const x=k*1.42;
    along(s,m.edge,x,.12,-2.14,.54,.64,2.10);
    along(s,m.skin,x,.15,-2.31,.57,.57,1.73);
    latheZ(s,m.edge,x,.15,-1.23,[[.46,-.08],[.53,.02],[.53,.155],[.48,.246],[.426,.246],[.40,.14],[.37,-.105]],34);
    along(s,m.dark,x,.15,-1.27,.370,.370,.038,25);
    for(let j=0;j<13;j++){
      const a=j*Math.PI*2/13,ux=Math.cos(a),uy=Math.sin(a);
      const A=[x+ux*.13,.15+uy*.13,-1.19],B=[x+ux*.394,.15+uy*.394,-1.026];
      tube(s,m.pipe,A,B,.019,5);
    }
    for(const z of [-1.57,-1.93,-2.64]){
      tube(s,m.rust,[x+k*.43,.474,z],[x+k*.46,.405,z-.21],.028);
      box(s,m.dark,x+k*.35,.51,z,.20,.075,.067);
    }
    for(const z of [-1.58,-2.34,-2.87])ring(s,m.edge,x,.15,z,.568,.035);
    const fin=vertical(s,m.skin,[[x-k*.12,.39],[x+k*.38,.39],[x+k*.24,1.60],[x+k*.08,1.70],[x-k*.117,1.37]],-3.15,.75,.055);
    fin.rotation.y=k*.018;
    vertical(s,m.plate,[[x-k*.04,.80],[x+k*.29,.80],[x+k*.17,1.52],[x+k*.03,1.57]],-3.15,.092,.013);
    cap(s,m,x,.15,-3.29,.524,m.warm);
    vent(s,m,k*1.12,.448,-.91,.43,.54,k*.25);
    tube(s,m.pipe,[k*1.90,.13,-1.30],[k*2.16,.17,-2.80],.044);
    for(let j=0;j<5;j++)box(s,j%2?m.edge:m.rust,k*2.22,-.068,-1.58-j*.29,.139,.146,.085);
    tube(s,m.light,[k*.80,-.459,.92],[k*1.94,-.456,-1.69],.037);
  }
  plan(s,m.edge,[[-.62,-1.36],[.62,-1.36],[.44,.95],[-.44,.95]],-.50,.11,.04);
  for(let i=0;i<6;i++)box(s,i%3?m.rust:m.pipe,0,-.53,-.99+i*.27,.49,.041,.11);
  return pack(s);
}

function bWing(){
  const s=new T.Group(),m=finishes(0x929a98,0x765748);
  const spine=[[-.66,3.53],[.50,3.43],[.72,.67],[.61,-2.30],[.40,-4.21],[-.27,-4.53],[-.55,-3.76],[-.74,-.20]];
  vertical(s,m.edge,spine,-.58,1.04,.09);
  loft(s,m,[[-4.35,.32,-.39,.44],[-3.64,.47,-.56,.69],[-2.16,.58,-.58,.79],[-.64,.69,-.60,.87],[.66,.75,-.59,.85],[2.31,.65,-.55,.74],[3.42,.49,-.46,.54]],true);
  for(const k of [-1,1]){
    tube(s,m.dark,[k*.525,-3.66,.38],[k*.66,-.85,.41],.038);
    tube(s,m.rust,[k*.58,-.86,.53],[k*.57,2.72,.44],.024);
  }
  // Individual access doors interrupt the long forward field.
  for(let j=0;j<7;j++){
    const y=-3.87+j*.97,W=.20+Math.min(j,4)*.039;
    const pts=[[-W,y,.79],[W,y+.065,.79],[W+.065,y+.82,.869],[-W-.063,y+.79,.869]];
    skin(s,j===2||j===5?m.plate:m.light,pts,[0,0,1]);
    seam(s,m,[-W,y,.811],[W,y+.065,.811],.018);
    for(const k of [-1,1])along(s,m.rust,k*W,y+.14,.844,.032,.032,.038,7);
  }
  for(let j=0;j<15;j++){
    const y=2.62-j*.44,span=.43-Math.max(0,-2-y)*.042;
    tube(s,m.edge,[-span,y,.86],[span,y,.86],.016);
    for(const x of [-span*.94,span*.77])box(s,j%4?m.pipe:m.plate,x,y+.08,.871,.045,.073,.029);
  }
  for(const k of [-1,1]){
    tube(s,m.rust,[k*.54,2.47,.59],[k*.53,1.10,.64],.036);
    tube(s,m.pipe,[k*.43,-1.07,.81],[k*.34,-3.67,.81],.032);
    const left=[[k*.44,-.94],[k*1.04,-1.23],[k*2.93,-1.60],[k*3.21,-1.20],[k*3.12,-.73],[k*.56,-.39]];
    vertical(s,m.skin,left,-.19,.39,.065);
    alongX(s,m.edge,k*.66,-.68,.04,.29,.34,.48,22);
    alongX(s,m.pipe,k*.909,-.68,.04,.21,.23,.12,22);
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      tube(s,m.rust,[k*.49,-.68+Math.sin(a)*.294,.04+Math.cos(a)*.294],[k*.81,-.68+Math.sin(a)*.272,.04+Math.cos(a)*.272],.018);
    }
    tube(s,m.pipe,[k*.85,-.73,-.21],[k*2.74,-.97,-.226],.028);
    tube(s,m.edge,[k*.95,-1.14,-.22],[k*2.79,-1.50,-.26],.030);
    vertical(s,m.plate,[[k*1.64,-.90],[k*2.89,-1.03],[k*2.79,-1.23],[k*1.53,-1.16]],.232,.065,.022);
    for(let j=0;j<8;j++){
      const x=k*(.73+j*.31),y=-.72-j*.049;
      box(s,j%3?m.edge:m.rust,x,y,.279,.15,.075,.06);tube(s,m.edge,[x,y+.08,.268],[x,y-.36,.268],.009,5);
    }
    along(s,m.dark,k*3.06,-1.14,.28,.119,.145,1.21,12);
    along(s,m.pipe,k*3.06,-1.14,.94,.076,.10,.41,12);
  }
  const podY=3.82;
  latheZ(s,m.skin,0,podY,.03,[[.27,-1.027],[.43,-1.018],[.56,-.97],[.63,-.80],[.656,-.52],[.657,.59],[.617,.812],[.548,.988],[.494,1.018],[.452,.991]],40);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    tube(s,m.edge,[Math.cos(a)*.651,podY+Math.sin(a)*.651,-.54],[Math.cos(a)*.650,podY+Math.sin(a)*.65,.56],.018);
    along(s,m.rust,Math.cos(a)*.548,podY+Math.sin(a)*.548,.934,.030,.030,.029,6);
  }
  along(s,m.glass,0,podY,1.145,.445,.57,.39,18);
  ring(s,m.edge,0,podY,1.354,.445,.054,24);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    tube(s,m.pipe,[Math.cos(a)*.335,podY+Math.sin(a)*.335,1.354],[Math.cos(a)*.447,podY+Math.sin(a)*.447,1.354],.018);
  }
  for(const z of [-.76,-.47,.65])ring(s,m.edge,0,podY,z,.629,.044);
  const gyro=ring(s,m.rust,0,podY-.33,.10,.85,.058,28);gyro.rotation.y=Math.PI*.5;
  for(const k of [-1,1])for(const y of [-.02,.70]){
    along(s,m.skin,k*.64,y,-.58,.39,.44,1.77,22);
    along(s,m.edge,k*.64,y,.32,.337,.379,.20,22);
    ring(s,m.pipe,k*.64,y,-.61,.416,.032);
    cap(s,m,k*.64,y,-1.47,.38,m.warm);
  }
  for(let j=0;j<6;j++)box(s,j%2?m.rust:m.edge,0,.3,-.73+j*.13,.43,.39,.054);
  along(s,m.dark,0,-4.28,.44,.30,.35,.95,18);
  along(s,m.skin,0,-4.26,.68,.289,.31,1.14,18);
  return pack(s);
}

function yWing(){
  const s=new T.Group(),m=finishes(0xaaa596,0x917041);
  const head=[[-.67,4.31],[.67,4.31],[.98,3.88],[.96,2.64],[.59,2.26],[-.59,2.26],[-.96,2.64],[-.98,3.88]];
  plan(s,m.edge,head,-.40,.20,.073);
  loft(s,m,[[2.25,.56,-.25,.17],[2.58,.82,-.35,.30],[2.97,.95,-.42,.36],[3.58,.91,-.37,.34],[3.98,.77,-.30,.30],[4.31,.63,-.187,.198]]);
  for(const k of [-1,1]){
    const A=[k*.89,.10,2.75],B=[k*.94,.089,3.75],C=[k*.75,.138,4.03];
    seam(s,m,A,B,.021);seam(s,m,B,C,.018);
    for(let j=0;j<5;j++)box(s,j%2?m.edge:m.dark,k*.93,.01,2.84+j*.172,.062,.121,.087);
  }
  plan(s,m.plate,[[-.61,4.27],[.61,4.27],[.72,4.02],[.62,3.88],[-.63,3.88],[-.72,4.02]],.284,.045,.013);
  canopy(s,m,[[2.66,.32,.61,.53,.30],[3.09,.48,.64,.65,.32],[3.65,.42,.55,.61,.27],[3.88,.17,.34,.40,.246]]);
  box(s,m.edge,0,.335,2.24,1.21,.16,.25);
  const bridge=[[-.58,2.51],[.58,2.51],[.62,-2.58],[.52,-2.93],[-.52,-2.93],[-.62,-2.58]];
  plan(s,m.dark,bridge,-.28,.45,.036);
  for(let j=0;j<13;j++){
    const z=1.71-j*.323;
    box(s,j%3?m.rust:m.pipe,0,.17,z,.48,.17,.235);
    box(s,j%2?m.edge:m.light,0,.32,z,.36,.068,.098);
    for(const k of [-1,1])box(s,m.edge,k*.42,-.088,z,.24,.35,.131);
  }
  cyl(s,m.edge,0,.28,2.04,.29,.29,.16);
  mesh(s,new T.SphereGeometry(.23,20,12,0,Math.PI*2,0,Math.PI*.5),m.pipe,0,.42,2.04);
  box(s,m.glass,0,.57,2.233,.113,.12,.063);
  for(const k of [-1,1]){
    box(s,m.plate,k*.75,.297,3.70,.18,.068,1.02);
    tube(s,m.light,[k*.58,.36,2.11],[k*.56,.29,-2.59],.052);
    tube(s,m.rust,[k*.46,-.29,1.97],[k*.43,-.31,-2.60],.042);
    box(s,m.edge,k*1.43,-.05,-.04,2.02,.37,.79);
    box(s,m.skin,k*1.55,.115,-.08,1.98,.21,.59);
    box(s,m.pipe,k*1.38,.272,-.21,1.47,.079,.117);
    for(const y of [-.28,.359]){
      tube(s,m.rust,[k*.63,y,.08],[k*2.02,y*.62,.069],.039);
      tube(s,m.pipe,[k*.71,y,-.275],[k*2.02,y*.62,-.31],.034);
      for(let j=0;j<5;j++)box(s,m.edge,k*(.83+j*.243),y,-.123,.10,.083,.37);
    }
    for(let j=0;j<9;j++){const x=.71+j*.153;box(s,m.dark,k*x,.301,.031,.055,.034,.309);}
    const x=k*2.32;
    latheZ(s,m.skin,x,.03,-.19,[[.40,-1.04],[.51,-.96],[.556,-.74],[.574,-.56],[.582,.544],[.551,.77],[.487,1.14],[.45,1.218],[.392,1.218],[.35,1.12],[.33,.87]],38);
    latheZ(s,m.edge,x,.03,.82,[[.34,-.07],[.35,.14],[.391,.26],[.424,.31]],28);
    along(s,m.dark,x,.03,.794,.324,.321,.031,22);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,u=Math.cos(a),v=Math.sin(a);
      tube(s,m.pipe,[x+u*.146,.03+v*.146,.857],[x+Math.cos(a+.26)*.365,.03+Math.sin(a+.26)*.365,1.02],.014);
      const y1=.03+v*.566,x1=x+u*.566;
      box(s,j%4?m.edge:m.rust,x1,y1,-.482,.066,.058,.17);
    }
    along(s,m.pipe,x,.03,.96,.112,.147,.21,16);
    ring(s,m.pipe,x,.03,1.016,.425,.041,28);
    along(s,m.edge,x,.03,.86,.361,.40,.10,18);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      tube(s,m.edge,[x+Math.sin(a)*.18,.03+Math.cos(a)*.18,.977],[x+Math.sin(a)*.395,.03+Math.cos(a)*.395,.977],.019);
      const y=.030+Math.sin(a)*.546,q=x+Math.cos(a)*.546;
      box(s,j%2?m.plate:m.pipe,q,y,-.67,.087,.087,.63);
    }
    for(const z of [-.37,-1.27,-3.09,-4.04])ring(s,m.edge,x,.03,z,z<-2?.542:.555,z<-2?.089:.037,28);
    along(s,m.pipe,x,.03,-1.68,.34,.31,.98);
    along(s,m.dark,x,.03,-3.95,.34,.28,.24);
    cap(s,m,x,.03,-4.14,.49);
    for(const z of [-1.56,-2.04,-2.48,-3.41]){
      for(let j=0;j<4;j++){
        const a=j*Math.PI*.5+Math.PI*.25; const Y=.03+Math.sin(a)*.36,X=x+Math.cos(a)*.36;
        box(s,m.rust,X,Y,z,.146,.142,.156);
        tube(s,m.pipe,[X,Y,z-.118],[X+(X-x)*.345,Y+(Y-.03)*.345,z-.31],.020);
      }
    }
    for(let j=0;j<4;j++){
      const a=Math.PI*.25+j*Math.PI*.5,sin=Math.sin(a),cos=Math.cos(a);
      const X=x+cos*.484,Y=.03+sin*.484;
      tube(s,m.skin,[X,Y,-1.06],[X,Y,-4.11],.058,7);
      tube(s,m.pipe,[x+cos*.33,.03+sin*.33,-1.44],[X,Y,-2.13],.036);
    }
    vent(s,m,k*.76,.312,3.23,.19,.44);
  }
  return pack(s);
}

function jedi(){
  const s=new T.Group(),m=finishes(0xb0a99c,0x6e4546);
  const delta=[[-2.43,-3.09],[2.43,-3.09],[2.65,-2.51],[1.90,-.09],[1.16,2.00],[.12,4.43],[-.12,4.43],[-1.16,2.00],[-1.90,-.09],[-2.65,-2.51]];
  plan(s,m.edge,delta,-.29,.32,.08);
  loft(s,m,[[-3.10,2.41,-.20,.28],[-2.56,2.65,-.26,.36],[-1.61,2.24,-.31,.425],[-.59,1.91,-.322,.415],[.56,1.51,-.275,.34],[1.76,1.09,-.24,.272],[2.85,.62,-.165,.187],[3.80,.224,-.106,.123],[4.44,.089,-.054,.07]]);
  const focus=[[-3.05,.73,.295],[-2.25,.62,.408],[-1.18,.54,.467],[-.2,.455,.402],[.95,.365,.329],[1.93,.23,.278],[3.02,.169,.191],[4.21,.070,.111]];
  for(let j=0;j<focus.length-1;j++){
    const [z,w,h]=focus[j],[Z,W,H]=focus[j+1];
    skin(s,m.plate,[[-w,h,z],[w,h,z],[W,H,Z],[-W,H,Z]],[0,1,0]);
    seam(s,m,[-w,h+.006,z],[w,h+.006,z],.012);
  }
  plan(s,m.light,[[-.60,-2.67],[.60,-2.67],[.71,-2.27],[.62,-1.78],[-.62,-1.78],[-.71,-2.27]],.31,.105,.029);
  canopy(s,m,[[-2.18,.28,.75,.53,.39],[-1.55,.47,.91,.65,.45],[-.77,.45,.80,.59,.41],[-.04,.18,.36,.36,.32]]);
  const droidX=-1.01,droidZ=-.55;
  cyl(s,m.dark,droidX,.263,droidZ,.348,.355,.11);
  cyl(s,m.plate,droidX,.337,droidZ,.315,.315,.10);
  mesh(s,new T.SphereGeometry(.258,22,14,0,Math.PI*2,0,Math.PI*.5),m.light,droidX,.393,droidZ);
  box(s,m.glass,droidX,.574,droidZ+.214,.13,.115,.07);
  for(const k of [-1,1]){
    const sill=[[1.02,.413,-.61],[1.25,.38,-1.25],[2.24,.29,-2.62],[2.06,.28,-2.87],[1.45,.346,-1.84]];
    const plate=sill.map(([v,y,z])=>[k*v,y,z]);
    skin(s,m.plate,plate,[0,1,0]);seam(s,m,plate[0],plate[1],.017);
    seam(s,m,[k*1.16,.337,.79],[k*2.38,.260,-2.23],.023);
    tube(s,m.edge,[k*.64,.384,-.18],[k*1.96,.322,-2.55],.018);
    for(let j=0;j<5;j++){
      const x=k*(.88+j*.235),z=-1.68-j*.207;
      const y=.424-j*.023;
      nuts(s,m,x,z,y,.16,.23);
    }
    for(let j=0;j<8;j++){
      const a=j/8,x=k*(.38+a*1.52),z=2.76-a*5.67;
      tube(s,m.edge,[x,.30,z],[x+k*(.20+a*.41),.29,z-.19],.011,5);
      if(j%2===0)nuts(s,m,x,z,.337,.13,.20);
    }
    vent(s,m,k*1.44,.305,-2.47,.47,.66,k*.15);
    latheZ(s,m.light,k*1.19,-.125,-2.56,[[.32,-.53],[.391,-.45],[.414,-.31],[.413,-.052],[.37,.167],[.32,.338],[.267,.444],[.218,.405],[.202,.30]],32);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      box(s,j%3?m.edge:m.rust,k*1.19+Math.cos(a)*.405,-.125+Math.sin(a)*.405,-2.583,.063,.080,.13);
    }
    cap(s,m,k*1.19,-.125,-3.19,.341);
    ring(s,m.edge,k*1.19,-.125,-2.825,.36,.030);
    tube(s,m.rust,[k*.46,-.372,1.29],[k*1.83,-.373,-2.42],.036);
    for(let i=0;i<6;i++)box(s,i%2?m.dark:m.rust,k*(.76+i*.131),-.38,-1.39-i*.146,.097,.043,.19);
  }
  return pack(s);
}

const ship=(meta,build,points)=>({...meta,build,points});
const point=(id,title,anchor,offset,body)=>({id,title,anchor,offset,body});
export const ships={
  'a-wing':ship({
    id:'a-wing', name:'A-wing',rowLabel:'A-wing',serial:'004',short:'RZ-1 / Endor',type:'Caça interceptador',length:'6,9 m',context:['Afiliação','Aliança Rebelde'],home:[8.9,11,12.8],target:[0,.16,.34],
    official:'https://www.starwars.com/databank/a-wing-fighter',summary:'O interceptador compacto da Aliança combina um casco em ponta de flecha com dois motores de grandes dimensões.',
    story:['Velocidade nos hangares rebeldes',[
      ['01 / Forma','Uma flecha compacta','A silhueta em cunha une a cabine baixa a um conjunto de propulsão que ocupa boa parte da traseira.'],
      ['02 / Episódio VI','Esquadrão Verde','Os caças A-wing do Esquadrão Verde voaram na Batalha de Endor.'],
      ['03 / Legado','Um projeto que evoluiu','O conceito continuou a evoluir e chegou a integrar a frota da Resistência. Este modelo representa a versão rebelde.'],
    ]],
  },aWing,[
    point('cabine-a','Cabine baixa',[0,1.13,.01],[2.5,3.2,4.6],'A cabine é baixa e fica encaixada no centro da cunha. As molduras dividem as superfícies do vidro.'),
    point('motor-a','Motores duplos',[1.42,.15,-3.55],[3,2.3,-5],'As naceles traseiras têm anéis independentes e bocais recuados, ladeados pelas aletas do casco.'),
    point('casco-a','Casco em cunha',[.60,.45,2.20],[2,4,4],'O nariz afilado e as placas largas nas laterais formam o perfil em ponta de flecha.'),
  ]),
  'b-wing':ship({
    id:'b-wing',name:'B-wing',rowLabel:'B-wing',serial:'005',short:'B-WING / ENDOR',type:'Caça pesado',length:'16,9 m',context:['Afiliação','Aliança Rebelde'],home:[9.5,5.6,14.8],target:[0,-.12,.1],
    official:'https://www.starwars.com/databank/b-wing-fighter/',summary:'Um caça assimétrico construído em torno de uma grande asa principal, com cabine cilíndrica em uma ponta e motores no centro.',
    story:['A lâmina da Aliança',[
      ['01 / Forma','Uma asa quase inteira','A asa principal concentra a cabine em uma ponta, os motores no centro e um módulo pesado na base.'],
      ['02 / Cabine','O piloto permanece nivelado','O sistema giroscópico permite orientar a cabine independentemente da inclinação lateral da estrutura.'],
      ['03 / Episódio VI','Na frota rebelde','O B-wing aparece em O Retorno de Jedi entre as naves da Aliança Rebelde.'],
    ]],
  },bWing,[
    point('cabine-b','Cabine giroscópica',[0,3.84,1.43],[2.8,1.9,5],'A cápsula cilíndrica e o anel ao seu redor destacam a montagem giroscópica no extremo da asa.'),
    point('motor-b','Motores centrais',[.69,.31,-1.70],[3.4,2.5,-5],'Os quatro bocais ficam agrupados no centro, em vez de distribuídos nas extremidades.'),
    point('asas-b','Asas auxiliares',[2.67,-.98,.36],[3.7,2.2,4.7],'As duas superfícies laterais projetam-se para fora logo abaixo dos motores.'),
  ]),
  'y-wing':ship({
    id:'y-wing',name:'Y-wing',rowLabel:'Y-wing',serial:'006',short:'Y-WING / REBELDE',type:'Caça-bombardeiro',length:'23,4 m',context:['Afiliação','Aliança Rebelde'],home:[8.7,11.0,13.5],target:[0,.08,.14],
    official:'https://www.starwars.com/databank/y-wing-starfighter/',summary:'Um veterano da frota rebelde, com cauda em dois braços, motores separados e estrutura central exposta.',
    story:['Uma nave para várias gerações',[
      ['01 / Origem','Das Guerras Clônicas','O Y-wing já voava na época das Guerras Clônicas e continuou em serviço na geração rebelde.'],
      ['02 / Função','Mais que um caça','A nave é usada tanto em combates entre caças quanto em missões de bombardeio.'],
      ['03 / Forma','Estrutura à mostra','Nesta interpretação da versão rebelde, a cabeça conserva o revestimento; a espinha central revela conexões e módulos de serviço.'],
    ]],
  },yWing,[
    point('cabine-y','Cabine dianteira',[0,.73,3.28],[3,2.6,4.7],'O módulo dianteiro concentra os painéis externos que contrastam com a espinha sem revestimento.'),
    point('estrutura-y','Espinha de serviço',[.39,.36,.78],[3,4,4],'Tubos, nervuras e módulos expostos ligam a seção do piloto à região dos motores.'),
    point('nacela-y','Nacela e suporte',[2.32,.32,-2.80],[4,2.5,-4],'A armação prolonga o conjunto de propulsão e deixa um vão ao redor do eixo traseiro.'),
  ]),
  'jedi-starfighter':ship({
    id:'jedi-starfighter',name:'Jedi Starfighter',rowLabel:'Jedi Starfighter',serial:'007',short:'DELTA-7 / ORDEM JEDI',type:'Caça da Ordem Jedi',length:'8 m',context:['Variante','Delta-7'],home:[8.6,10.5,13.1],target:[0,.1,.3],
    official:'https://www.starwars.com/databank/delta-7-jedi-starfighter',summary:'A versão Delta-7 é uma nave monolugar em forma de cunha, criada para os reflexos dos pilotos Jedi.',
    story:['Uma cunha para os Jedi',[
      ['01 / Origem','Construído para a Ordem','O Delta-7 foi projetado como caça individual para os Jedi, com controles responsivos e sistemas simplificados.'],
      ['02 / Episódio II','Nos anéis de Geonosis','Obi-Wan Kenobi pilotou um Delta-7 enquanto era perseguido por Jango Fett nos anéis do planeta.'],
      ['03 / Forma','Nariz alongado','O formato em cunha ocupa quase toda a nave. A cabine aparece recuada, no trecho mais largo da fuselagem.'],
    ]],
  },jedi,[
    point('cabine-j','Cabine recuada',[0,.97,-1.25],[3,3,4.8],'O cockpit fica na região traseira da cunha, entre o nariz comprido e a linha dos motores.'),
    point('droide-j','Módulo astromecânico',[-1.01,.73,-.55],[-3,3,4.8],'O domo lateral fica separado da cabine e é contornado por uma placa de acesso.'),
    point('motor-j','Propulsão traseira',[1.19,-.12,-3.54],[3,2.6,-4.5],'Os dois bocais ficam embutidos sob a base larga do casco.'),
  ]),
};
