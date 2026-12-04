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
function cap(g,m,x,y,z,r){
  along(g,m.edge,x,y,z,r,r*.94,.19,22);
  along(g,m.dark,x,y,z-.106,r*.83,r*.91,.035,22);
  along(g,m.sky,x,y,z-.137,r*.46,r*.55,.029,22);
  ring(g,m.pipe,x,y,z-.153,r*.70,.023);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,cos=Math.cos(a),sin=Math.sin(a);
    tube(g,m.edge,[x+cos*r*.59,y+sin*r*.59,z-.161],[x+cos*r*.89,y+sin*r*.89,z-.104],.017,5);
  }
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
  plan(s,m.skin,shell,.02,.29,.088);
  plan(s,m.light,[[-.73,-2.71],[.73,-2.71],[.73,-.88],[.41,3.72],[.23,3.89],[-.23,3.89],[-.41,3.72],[-.73,-.88]],.31,.08,.032);
  const canopyBase=box(s,m.edge,0,.42,.25,1.02,.19,2.51);canopyBase.rotation.x=.065;
  canopy(s,m,[[-1.15,.21,.94,.46,.54],[-.48,.40,1.03,.56,.61],[.28,.37,.96,.52,.57],[1.28,.19,.61,.41,.44]]);
  plan(s,m.dark,[[-.45,-1.05],[.45,-1.05],[.48,-1.54],[-.48,-1.54]],.43,.12,.03);
  for(const k of [-1,1]){
    const cheek=[[k*.48,3.36],[k*.80,1.44],[k*1.46,-.35],[k*2.03,-1.76],[k*2.03,-2.80],[k*1.44,-2.92],[k*1.23,-1.61],[k*.63,.65]];
    plan(s,m.plate,cheek,.333,.055,.011);
    const shoulder=[[k*.78,1.13],[k*.98,.69],[k*1.61,-.90],[k*1.46,-1.28],[k*1.18,-.65]];
    plan(s,m.skin,shoulder,.39,.031,.008);
    for(let i=0;i<6;i++){
      const x=k*(.8+i*.155),z=.70-i*.47;
      tube(s,m.edge,[x,.408,z],[x+k*.56,.407,z-.18],.011,5);nuts(s,m,x,z,.425,.10,.16);
    }
    const x=k*1.42;
    along(s,m.edge,x,.12,-2.14,.54,.64,2.10);
    along(s,m.skin,x,.15,-2.31,.57,.57,1.73);
    along(s,m.dark,x,.18,-1.20,.46,.55,.30);
    for(const z of [-1.58,-2.34,-2.87])ring(s,m.edge,x,.15,z,.568,.035);
    const fin=vertical(s,m.skin,[[x-k*.12,.39],[x+k*.38,.39],[x+k*.24,1.60],[x+k*.08,1.70],[x-k*.117,1.37]],-3.15,.75,.055);
    fin.rotation.y=k*.018;
    vertical(s,m.plate,[[x-k*.04,.80],[x+k*.29,.80],[x+k*.17,1.52],[x+k*.03,1.57]],-3.15,.092,.013);
    cap(s,m,x,.15,-3.29,.524);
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
  vertical(s,m.skin,spine,.42,.24,.072);
  const front=[[-.44,2.85],[.29,2.78],[.45,.68],[.35,-3.65],[.16,-4.26],[-.22,-4.28],[-.36,-2.33]];
  vertical(s,m.light,front,.71,.12,.031);
  for(let j=0;j<15;j++){
    const y=2.62-j*.44,span=.43-Math.max(0,-2-y)*.042;
    tube(s,m.edge,[-span,y,.86],[span,y,.86],.016);
    for(const x of [-span*.94,span*.77])box(s,j%4?m.pipe:m.plate,x,y+.08,.871,.045,.073,.029);
  }
  for(const k of [-1,1]){
    tube(s,m.rust,[k*.54,2.47,.59],[k*.53,1.10,.64],.036);
    tube(s,m.pipe,[k*.43,-1.07,.81],[k*.34,-3.67,.81],.032);
    const left=[[k*.44,-.94],[k*1.04,-1.23],[k*2.93,-1.60],[k*3.21,-1.20],[k*3.12,-.73],[k*.56,-.39]];
    vertical(s,m.skin,left,-.19,.39,.055);
    vertical(s,m.plate,[[k*1.64,-.90],[k*2.89,-1.03],[k*2.79,-1.23],[k*1.53,-1.16]],.232,.065,.022);
    for(let j=0;j<8;j++){
      const x=k*(.73+j*.31),y=-.72-j*.049;
      box(s,j%3?m.edge:m.rust,x,y,.279,.15,.075,.06);tube(s,m.edge,[x,y+.08,.268],[x,y-.36,.268],.009,5);
    }
    along(s,m.dark,k*3.06,-1.14,.28,.119,.145,1.21,12);
    along(s,m.pipe,k*3.06,-1.14,.94,.076,.10,.41,12);
  }
  const podY=3.82;
  along(s,m.skin,0,podY,.03,.63,.68,1.99,30);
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
    cap(s,m,k*.64,y,-1.47,.38);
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
  plan(s,m.skin,head,-.22,.46,.10);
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
    for(let j=0;j<9;j++){const x=.71+j*.153;box(s,m.dark,k*x,.301,.031,.055,.034,.309);}
    const x=k*2.32;
    along(s,m.skin,x,.03,-.19,.55,.58,2.02,26);
    along(s,m.dark,x,.03,.87,.498,.56,.27,26);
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
  plan(s,m.skin,delta,-.02,.27,.068);
  plan(s,m.plate,[[-.79,-3.06],[.79,-3.06],[.54,-1.22],[.41,1.68],[.10,4.19],[-.10,4.19],[-.39,1.70],[-.55,-1.23]],.25,.068,.011);
  plan(s,m.light,[[-.60,-2.67],[.60,-2.67],[.71,-2.27],[.62,-1.78],[-.62,-1.78],[-.71,-2.27]],.31,.105,.029);
  canopy(s,m,[[-2.18,.28,.75,.53,.39],[-1.55,.47,.91,.65,.45],[-.77,.45,.80,.59,.41],[-.04,.18,.36,.36,.32]]);
  const droidX=-1.01,droidZ=-.55;
  cyl(s,m.dark,droidX,.263,droidZ,.348,.355,.11);
  cyl(s,m.plate,droidX,.337,droidZ,.315,.315,.10);
  mesh(s,new T.SphereGeometry(.258,22,14,0,Math.PI*2,0,Math.PI*.5),m.light,droidX,.393,droidZ);
  box(s,m.glass,droidX,.574,droidZ+.214,.13,.115,.07);
  for(const k of [-1,1]){
    const tile=[[k*2.48,-2.51],[k*1.31,-1.62],[k*.83,-.64],[k*1.12,-.55],[k*1.58,-1.53],[k*2.22,-2.77]];
    plan(s,m.plate,tile,.26,.037,.009);
    for(let j=0;j<8;j++){
      const a=j/8,x=k*(.38+a*1.52),z=2.76-a*5.67;
      tube(s,m.edge,[x,.30,z],[x+k*(.20+a*.41),.29,z-.19],.011,5);
      if(j%2===0)nuts(s,m,x,z,.337,.13,.20);
    }
    vent(s,m,k*1.44,.305,-2.47,.47,.66,k*.15);
    along(s,m.dark,k*1.19,-.125,-2.54,.388,.42,1.19,22);
    along(s,m.light,k*1.19,-.125,-2.76,.378,.36,.74,22);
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
