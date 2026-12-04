import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Hand-built study meshes. Distress is generated here, not imported from licensed imagery.
let wear;
function distress(){
  if(wear||typeof document==='undefined')return wear;
  const c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d');if(!ctx)return null;
  let n=27491;const r=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const img=ctx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const p=(y*512+x)*4,q=232+7*Math.sin(x*.032+y*.019)+4*Math.cos(y*.059-x*.008)+(r()-.5)*23;
    img.data[p]=q;img.data[p+1]=q-1;img.data[p+2]=q-3;img.data[p+3]=255;
  }
  ctx.putImageData(img,0,0);
  for(let i=0;i<90;i++){
    const x=r()*512,y=r()*512,d=5+r()*34,g=ctx.createRadialGradient(x,y,0,x,y,d);
    g.addColorStop(0,'rgba(44,36,30,.18)');g.addColorStop(1,'rgba(44,36,30,0)');
    ctx.fillStyle=g;ctx.fillRect(x-d,y-d,d*2,d*2);
  }
  for(let i=0;i<800;i++){const x=r()*512,y=r()*512;ctx.strokeStyle=i%7?'rgba(36,37,37,.13)':'rgba(255,252,230,.22)';ctx.lineWidth=.5+r();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r()*30,y+r()*3);ctx.stroke();}
  const map=new T.CanvasTexture(c), bump=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  wear={map,bumpMap:bump,bumpScale:.012};return wear;
}
function material(color,roughness=.78,metalness=.34,finish=true){
  return new T.MeshStandardMaterial({color,metalness,roughness,...(finish?distress():null)});
}
function palette(body=0x969996,accent=0x524f40,second=0x7a7e7d){
  return {
    body:material(body),accent:material(accent,.81,.29),panel:material(second),
    light:material(0xafb0a1,.69,.39), rail:material(0x595e60,.72,.52),
    dark:material(0x242b30,.84,.25), soot:material(0x151b20,.91,.11),
    glass:material(0x202c35,.29,.13,false), glassShade:material(0x17252b,.40,.12,false),
    inner:material(0x3c3d3f,.72,.38), bare:material(0x8d908b,.69,.39),
    burnt:material(0x4d4841,.88,.24), bronze:material(0x70685a,.74,.33),
    glow:new T.MeshStandardMaterial({color:0x9ac3df,emissive:0x267cab,emissiveIntensity:1.15,roughness:.5}),
  };
}
function add(p,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;
}
const box=(p,m,x,y,z,w,h,d)=>add(p,new T.BoxGeometry(w,h,d),m,x,y,z);
function axis(p,m,x,y,z,r1,r2,len,along='z',steps=24){
  const o=add(p,new T.CylinderGeometry(r1,r2,len,steps),m,x,y,z);
  if(along==='z')o.rotation.x=Math.PI/2;
  if(along==='x')o.rotation.z=-Math.PI/2;
  return o;
}
const ring=(p,m,x,y,z,r,t,along='z',steps=32)=>{
  const o=add(p,new T.TorusGeometry(r,t,7,steps),m,x,y,z);
  if(along==='y')o.rotation.x=Math.PI/2;
  if(along==='x')o.rotation.y=Math.PI/2;
  return o;
};
function pipe(p,m,a,b,r=.026){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),c=A.clone().lerp(B,.5);
  const o=add(p,new T.CylinderGeometry(r,r,d.length(),8),m,c.x,c.y,c.z);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
}
function plate(p,m,points,y,d,bevel=.025){
  const sh=new T.Shape();points.forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));sh.closePath();
  const o=add(p,new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bevel>0,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel,curveSegments:4}),m,0,y,0);
  o.rotation.x=-Math.PI/2;return o;
}
function loft(p,m,slices,{segments=12,square=.64,occlude=true}={}){
  const pos=[],uv=[],ind=[];
  const q=t=>Math.sign(t)*Math.pow(Math.abs(t),square);
  slices.forEach(([z,w,h,y=0],i)=>{
    for(let j=0;j<=segments;j++){
      const a=j/segments*Math.PI*2;
      pos.push(w*q(Math.sin(a)),y+h*q(Math.cos(a)),z);
      uv.push(j/segments,i/(slices.length-1));
      if(i&&j){const v=i*(segments+1)+j,u=v-segments-1;ind.push(u-1,v-1,u,u,v-1,v);}
    }
  });
  for(const [i,flip] of [[0,true],[slices.length-1,false]]){
    const [z,,,y=0]=slices[i],c=pos.length/3;pos.push(0,y,z);uv.push(.5,.5);
    for(let j=0;j<segments;j++){const a=i*(segments+1)+j;ind.push(c,flip?a:a+1,flip?a+1:a);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
  const o=add(p,g,m);o.userData.occluder=occlude;return o;
}
// Raised service plates follow the hull profile, with true gaps and chamfered ends.
function profileAt(profile,z,a,square=.64,lift=0){
  let i=1;while(i<profile.length-1&&profile[i][0]<z)i++;
  const A=profile[i-1],B=profile[i],t=T.MathUtils.clamp((z-A[0])/(B[0]-A[0]),0,1);
  const q=x=>Math.sign(x)*Math.pow(Math.abs(x),square);
  return [T.MathUtils.lerp(A[1],B[1],t)*q(Math.sin(a))+lift*Math.sin(a),T.MathUtils.lerp(A[3]??0,B[3]??0,t)+T.MathUtils.lerp(A[2],B[2],t)*q(Math.cos(a))+lift*Math.cos(a),z];
}
function skin(p,m,profile,z0,z1,a0,a1,{lift=.032,square=.64,arc=4,chamfer=.1}={}){
  const pos=[],uv=[],idx=[],steps=4;
  for(let i=0;i<=steps;i++){
    const u=i/steps,z=T.MathUtils.lerp(z0,z1,u),lip=(i===0||i===steps)?chamfer:0;
    for(let j=0;j<=arc;j++){
      const v=j/arc,a=T.MathUtils.lerp(a0,a1,T.MathUtils.lerp(lip,1-lip,v));
      pos.push(...profileAt(profile,z,a,square,lift));uv.push((a+Math.PI)/(Math.PI*2),(z+5)/10);
      if(i&&j){const k=i*(arc+1)+j,h=k-arc-1;idx.push(h-1,k-1,h,h,k-1,k);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return add(p,g,m);
}
function cover(p,m,profile,z0,z1,a0,a1,square=.64,paint=m.panel){
  skin(p,m.dark,profile,z0-.023,z1+.023,a0-.015,a1+.015,{lift:.022,square});
  skin(p,paint,profile,z0,z1,a0,a1,{lift:.046,square});
  for(const z of [z0+.06,z1-.06]){
    const start=profileAt(profile,z,a0+.025,square,.053),end=profileAt(profile,z,a1-.025,square,.053);
    if(a1-a0<.26)pipe(p,m.rail,start,end,.012);
    else for(const a of [a0+.040,a1-.040]){
      const q=profileAt(profile,z,a,square,.061);
      add(p,new T.IcosahedronGeometry(.022,0),m.bare,...q);
    }
  }
}
function glazed(p,m,profile,square=.66){
  loft(p,m.dark,profile,{segments:20,square,occlude:false});
  const panes=[-1.52,-.97,-.40,.40,.97,1.52];
  for(let i=1;i<profile.length;i++){
    const za=profile[i-1][0],zb=profile[i][0];
    for(let j=1;j<panes.length;j++){
      const a=panes[j-1],b=panes[j];skin(p,j%2?m.glassShade:m.glass,profile,za+.026,zb-.025,a+.026,b-.026,{lift:.029,square,arc:3,chamfer:.026});
      pipe(p,m.rail,profileAt(profile,za,a,square,.047),profileAt(profile,zb,a,square,.047),.017);
    }
    for(let j=1;j<panes.length;j++){
      const a=panes[j-1],b=panes[j],mid=(a+b)/2;
      for(const [lo,hi] of [[a,mid],[mid,b]])pipe(p,m.bare,profileAt(profile,za,lo,square,.040),profileAt(profile,za,hi,square,.040),.015);
    }
  }
}
function collar(p,m,x,y,z,r,d,flip=false){
  const outline=[[.89,-.49],[1,-.32],[1,.12],[.92,.43],[.80,.49],[.78,.15],[.84,-.26],[.89,-.49]];
  const g=new T.LatheGeometry(outline.map(([u,v])=>new T.Vector2(u*r,v*d)),32);
  const o=add(p,g,m,x,y,z);o.rotation.x=flip?-Math.PI/2:Math.PI/2;return o;
}
function grids(p,m,x,y,z,w,h,n=5){
  box(p,m.soot,x,y,z,w,.036,h);
  for(let i=0;i<n;i++)box(p,i%3===0?m.light:m.rail,x,y+.029,z+(i-(n-1)/2)*h/n,w*.86,.026,h/n*.32);
}
function bolts(p,m,a,b,n=5,y=.016){
  for(let i=0;i<n;i++){const t=(i+.5)/n;axis(p,m,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+y,a[2]+(b[2]-a[2])*t,.026,.026,.021,'y',7);}
}
function nacelle(p,m,x,y,z,r,l){
  const pylon=new T.Group();pylon.position.set(x,y,z);p.add(pylon);
  const shell=[
    [-l*.482,r*.82,r*.82,0],[-l*.36,r*.98,r*.98,0],[-l*.17,r,r,0],
    [ l*.18,r*.91,r*.91,0],[l*.384,r*.87,r*.87,0],[l*.468,r*.79,r*.79,0],
  ];
  loft(pylon,m.body,shell,{segments:32,square:1});
  for(let side=0;side<10;side++){
    const a=side/10*Math.PI*2;
    cover(pylon,m,shell,-l*.347,-l*.19,a+.047,a+.55,1,side%3?m.panel:m.bronze);
    cover(pylon,m,shell,-l*.152,l*.15,a+.032,a+.51,1,side%4?m.body:m.bare);
    if(side%2===0)cover(pylon,m,shell,l*.19,l*.368,a+.07,a+.43,1,m.panel);
    const q=profileAt(shell,-l*.235,a+.29,1,.072);
    const v=box(pylon,m.dark,...q,.054,.031,.22);v.rotation.z=-a;
  }
  collar(pylon,m.bare,0,0,l*.472,r*.84,l*.117);
  collar(pylon,m.inner,0,0,-l*.494,r*.88,l*.136,true);
  axis(pylon,m.soot,0,0,l*.495,r*.71,r*.71,l*.025);
  axis(pylon,m.inner,0,0,l*.528,r*.14,r*.24,l*.103);
  ring(pylon,m.rail,0,0,l*.536,r*.67,r*.036);
  ring(pylon,m.bronze,0,0,-l*.561,r*.67,r*.049);
  ring(pylon,m.glow,0,0,-l*.579,r*.36,r*.036);
  axis(pylon,m.dark,0,0,-l*.555,r*.61,r*.61,l*.038);
  for(let i=0;i<17;i++){
    const a=i/17*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);
    pipe(pylon,m.rail,[dx*r*.20,dy*r*.20,l*.543],[Math.cos(a+.093)*r*.66,Math.sin(a+.093)*r*.66,l*.548],r*.018);
    if(i%2===0)pipe(pylon,m.light,[dx*r*.42,dy*r*.42,-l*.572],[dx*r*.62,dy*r*.62,-l*.561],r*.020);
  }
}
function batch(group){
  group.updateMatrixWorld(true);
  const buckets=new Map();
  group.traverse(o=>{
    if(!o.isMesh||o.userData.occluder||Array.isArray(o.material))return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    if(!buckets.has(o.material))buckets.set(o.material,[]);
    buckets.get(o.material).push([o,g]);
  });
  for(const [m,entries] of buckets){
    const merged=mergeGeometries(entries.map(v=>v[1]));
    if(merged){
      entries.forEach(([o])=>{o.removeFromParent();o.geometry.dispose();});
      add(group,merged,m);
    }
    entries.forEach(([,g])=>g.dispose());
  }
  return group;
}

export function buildRazor(){
  const g=new T.Group(),m=palette(0xa1a09a,0x86714e,0x727a7b);
  const skinLine=[[-3.92,.75,.53,-.22],[-3.15,1.08,.80,-.15],[-1.56,1.45,1.02,-.10],[.82,1.42,.99,-.09],[2.18,1.12,.71,-.04],[3.32,.81,.45,-.03],[4.18,.59,.24,-.13]];
  loft(g,m.body,skinLine,{segments:28});
  loft(g,m.panel,[[-3.64,.65,.33,.28],[-1.25,.91,.31,.66],[.81,.85,.30,.70],[1.76,.67,.25,.54]],{segments:12});
  loft(g,m.dark,[[1.17,.77,.23,.64],[1.75,.76,.42,.62],[2.86,.57,.30,.55],[3.83,.41,.119,.30]],{segments:12,occlude:false});
  glazed(g,m,[[1.35,.70,.25,.69],[1.86,.69,.31,.70],[2.77,.55,.22,.63],[3.71,.39,.105,.35]]);
  for(const s of [-1,1]){
    for(const [index,[za,zb]] of [[-3.52,-2.90],[-2.83,-2.16],[-2.08,-1.43],[-1.34,-.68],[-.60,.11],[.21,.97],[1.06,1.88],[2.02,2.66],[2.77,3.37],[3.46,3.97]].entries()){
      const paint=[m.panel,m.body,m.bare,m.body,m.bronze,m.body,m.panel,m.body,m.bare,m.body][index];
      const aa=s>0?[.39,.94]:[-.94,-.39], ab=s>0?[1.10,1.56]:[-1.56,-1.10];
      cover(g,m,skinLine,za,zb,...aa,.64,paint);
      cover(g,m,skinLine,za+.08,zb-.04,...ab,.64,index%3===1?m.bare:m.panel);
      if(index<7)cover(g,m,skinLine,za+.04,zb-.055,...(s>0?[2.05,2.69]:[-2.69,-2.05]),.64,index%3===2?m.burnt:m.body);
    }
    for(const z of [-2.9,-1.48,.11,1.83,3.11]){
      for(const [lo,hi] of [[.33,.62],[.68,.98],[1.02,1.34]]){
        pipe(g,m.rail,profileAt(skinLine,z,s*lo,.64,.055),profileAt(skinLine,z,s*hi,.64,.055),.014);
      }
    }
    pipe(g,m.light,[s*.66,.86,1.48],[s*.54,.77,2.73],.025);
    pipe(g,m.rail,[s*.54,.77,2.73],[s*.39,.43,3.72],.032);
    pipe(g,m.light,[s*.39,.94,1.74],[s*.30,.68,3.33],.030);
    const wing=plate(g,m.body,[[s*1.10,.69],[s*2.68,-.50],[s*2.57,-2.02],[s*1.0,-2.77]],.15,.25,.067);
    wing.userData.occluder=true;
    plate(g,m.panel,[[s*1.28,.38],[s*2.34,-.60],[s*2.24,-1.62],[s*1.20,-2.45]],.43,.055);
    nacelle(g,m,s*2.34,1.13,-.75,.79,3.75);
    for(let j=0;j<8;j++){
      const z=-2.92+j*.58;
      box(g,j%4===1?m.accent:m.panel,s*(j>5?1.03:1.30),-.22,z,.15,.12,.35);
      box(g,m.dark,s*(j>5?1.08:1.42),-.51,z,.07,.085,.31);
      box(g,m.rail,s*.67,-.86,z,.12,.042,.25);
    }
    plate(g,m.accent,[[s*.38,-2.1],[s*.72,-2.27],[s*.59,1.22],[s*.32,1.45]],.77,.023);
    grids(g,m,s*.88,.92,-.70,.23,.96,8);
    const exchanger=new T.Group();exchanger.position.set(s*1.31,.14,-1.47);exchanger.rotation.z=s*.65;g.add(exchanger);
    box(exchanger,m.soot,0,.015,0,.45,.095,1.12);
    for(let j=0;j<9;j++){
      box(exchanger,j%4===0?m.bare:m.rail,0,.071,-.49+j*.12,.385,.039,.038);
      if(j%3===0)box(exchanger,m.bronze,s*.17,.083,-.49+j*.12,.08,.038,.077);
    }
    ring(g,m.bronze,s*2.34,1.13,-.75-.654,.788,.026);
    ring(g,m.rail,s*2.34,1.13,-.75+.630,.727,.027);
    pipe(g,m.rail,[s*.85,.84,-2.58],[s*1.11,.84,-1.18],.053);
    pipe(g,m.rail,[s*1.11,.84,-1.18],[s*1.66,.84,-.91],.045);
    pipe(g,m.light,[s*.69,.92,-1.84],[s*.81,.79,-2.62],.025);
    bolts(g,m.light,[s*.75,.87,-2.04],[s*.75,.98,.77],9);
    box(g,m.dark,s*.82,-1.02,-.69,.52,.25,1.35);
    box(g,m.rail,s*.82,-1.17,-.70,.30,.068,1.09);
  }
  const cargo=box(g,m.dark,0,-.23,-3.94,1.17,.80,.12);cargo.rotation.x=.20;
  for(let i=0;i<8;i++)box(g,i%3===0?m.panel:m.rail,0,-.57+i*.09,-4.013,1.02,.046,.045);
  box(g,m.accent,0,.69,-3.10,.52,.064,.78);
  for(const x of [-.56,.56]){
    box(g,m.rail,x,-.23,-4.05,.081,.70,.072);
    for(let i=0;i<4;i++)axis(g,m.bare,x,-.49+i*.18,-4.10,.037,.037,.029,'z',7);
  }
  for(const s of [-1,1]){
    pipe(g,m.burnt,[s*.72,-.73,-2.69],[s*.70,-.85,-1.92],.047);
    pipe(g,m.rail,[s*.70,-.85,-1.92],[s*.83,-.94,.22],.038);
    pipe(g,m.bronze,[s*.83,-.94,.22],[s*.71,-.76,1.74],.028);
  }
  pipe(g,m.rail,[0,.91,2.1],[0,.50,3.45],.032);
  return batch(g);
}

export function buildSlave(){
  const g=new T.Group(),m=palette(0x858579,0x66413a,0x626b53);
  // In flight, the broad lower deck turns upright, with the cockpit above it.
  const upright=[[-1.33,1.98,1.05,-1.91],[-.71,2.24,1.72,-.96],[.16,1.63,3.60,.35],[.79,1.24,4.02,.30],[1.33,.86,3.31,.32],[1.69,.47,2.66,.22]];
  loft(g,m.panel,upright,{segments:32,square:.79});
  const skirt=[[-1.87,2.02,.35,-2.55],[-1.33,2.54,.49,-2.46],[.03,2.60,.54,-2.39],[1.26,2.07,.57,-2.37],[2.06,1.47,.35,-2.15]];
  loft(g,m.accent,skirt,{segments:32,square:.92});
  for(let k=0;k<16;k++){
    const a=k*Math.PI/8;
    for(const [i,[za,zb]] of [[-1.67,-.94],[-.89,-.16],[-.11,.57],[.62,1.24],[1.28,1.82]].entries())
      cover(g,m,skirt,za,zb,a+.05,a+.35,.92,(i+k)%6===0?m.burnt:m.accent);
  }
  loft(g,m.body,[[-1.19,1.80,.46,-1.98],[-.1,2.14,.53,-1.85],[1.18,1.75,.63,-1.54],[2.1,1.12,.41,-1.31]],{segments:28,square:.78});
  // Raised canopy runs along the silhouette's narrow upper half.
  loft(g,m.dark,[[1.15,.45,2.14,.61],[1.57,.60,1.86,.97],[1.85,.57,1.43,1.17],[2.18,.26,.89,1.40]],{segments:16,square:.94,occlude:false});
  glazed(g,m,[[1.25,.31,.55,1.49],[1.63,.42,.72,1.51],[1.92,.34,.51,1.47],[2.23,.13,.17,1.51]],.91);
  for(const s of [-1,1]){
    pipe(g,m.light,[s*.31,2.02,1.31],[s*.39,2.13,1.65],.040);
    pipe(g,m.rail,[s*.39,2.13,1.65],[s*.13,1.70,2.22],.040);
    pipe(g,m.accent,[s*.77,.02,1.44],[s*.54,1.23,1.79],.045);
    for(const [j,[z0,z1]] of [[-.74,-.27],[-.20,.24],[.31,.67],[.74,1.04],[1.10,1.39],[1.45,1.61]].entries()){
      for(const [b,[lo,hi]] of [[.19,.53],[.59,1.04],[1.11,1.48]].entries()){
        const aa=s>0?[lo,hi]:[-hi,-lo];
        cover(g,m,upright,z0,z1,...aa,.79,(j+b)%4===1?m.body:(j+2*b)%5===1?m.bronze:m.panel);
      }
    }
    for(let j=0;j<5;j++){
      const z=.21+j*.235,at=s*.84;
      pipe(g,j%2?m.panel:m.rail,profileAt(upright,z,at,.79,.067),profileAt(upright,z,at+s*.12,.79,.078),.024);
    }
    const fairing=loft(g,m.body,[[-.82,.49,.43,-.51],[.15,.63,.49,-.49],[.72,.46,.40,-.45]],{segments:14,occlude:false});
    fairing.position.x=s*1.64;
    axis(g,m.rail,s*1.98,-.50,.08,.63,.7,.37,'x');
    ring(g,m.light,s*2.21,-.50,.08,.52,.054,'x');
    axis(g,m.inner,s*2.29,-.50,.08,.39,.47,.19,'x');
    for(const rk of [.27,.42])ring(g,m.bronze,s*2.383,-.50,.08,rk,.028,'x');
    for(let j=0;j<10;j++){
      const t=j*Math.PI/5,cy=Math.sin(t),cz=Math.cos(t);
      const xy=s*2.402;pipe(g,m.rail,[xy,-.50+cy*.27,.08+cz*.27],[xy,-.50+cy*.46,.08+cz*.46],.018);
      add(g,new T.IcosahedronGeometry(.041,0),m.bare,xy,-.50+cy*.49,.08+cz*.49);
    }
    const v=new T.Group();v.position.set(s*2.26,-.55,.13);v.rotation.z=s*.18;g.add(v);
    plate(v,m.panel,[[s*.03,-1.38],[s*1.65,-.91],[s*1.60,.37],[s*.71,1.02],[0,.79]],-.035,.12,.034);
    plate(v,m.body,[[s*.16,-1.23],[s*1.49,-.82],[s*1.40,.28],[s*.68,.77],[s*.11,.59]],.113,.025);
    for(let i=0;i<6;i++)box(v,i%4===1?m.accent:m.rail,s*(.41+i*.145),.15,-.57+i*.12,.08,.033,.74-i*.058);
    for(let i=0;i<11;i++){
      const a=-.87+i*.18;
      box(g,i%3?m.rail:m.light,s*(2.29-Math.abs(a)*.37),-2.46,a*1.5,.13,.18,.12);
    }
    pipe(g,m.dark,[s*1.77,-1.19,-1.07],[s*1.85,-.35,-.76],.073);
    pipe(g,m.rail,[s*1.85,-.35,-.76],[s*1.53,.02,-.99],.052);
  }
  for(let q=0;q<8;q++){
    const y=-2.05+q*.59,z=q<6?-1.20:-.93;
    box(g,m.dark,0,y,z,.86-q*.039,.13,.14);
    for(const s of [-1,1])box(g,q%3===0?m.light:m.rail,s*(.52-q*.030),y,z-.075,.09,.18,.09);
  }
  for(const x of [-.68,.68]){
    collar(g,m.rail,x,-2.21,-1.83,.43,.23,true);
    axis(g,m.soot,x,-2.21,-1.83,.32,.34,.14);
    ring(g,m.bronze,x,-2.21,-1.957,.30,.027);
    ring(g,m.glow,x,-2.21,-1.921,.22,.026);
    for(let j=0;j<9;j++){const a=j/9*Math.PI*2;pipe(g,m.rail,[x+.23*Math.cos(a),-2.21+.23*Math.sin(a),-1.94],[x+.32*Math.cos(a),-2.21+.32*Math.sin(a),-1.974],.017);}
  }
  box(g,m.dark,0,-1.22,2.06,.68,.36,.14);
  for(let i=0;i<5;i++)box(g,m.rail,0,-1.38+i*.071,2.142,.57,.031,.034);
  return batch(g);
}

export function buildGhost(){
  const g=new T.Group(),m=palette(0xb0aa90,0x80623e,0x596769);
  const shell=plate(g,m.dark,[[-3.78,-2.1],[-2.98,-3.28],[2.98,-3.28],[3.78,-2.1],[3.06,1.62],[1.53,3.45],[.64,4.16],[-.64,4.16],[-1.53,3.45],[-3.06,1.62]],-.43,.54,.14);
  shell.userData.occluder=true;
  const skinLine=[[-3.11,2.93,.55,.21],[-2.28,3.55,.68,.26],[.54,3.12,.78,.18],[1.96,2.54,.65,.16],[3.05,1.65,.47,.11],[3.77,.83,.28,.02],[4.15,.54,.24,-.03]];
  loft(g,m.body,skinLine,{segments:28,square:.53});
  loft(g,m.body,[[-2.54,1.88,.30,.65],[-1.47,1.59,.43,.72],[.08,1.13,.37,.69],[1.21,.62,.35,.43],[3.17,.50,.32,.23],[4.08,.41,.19,.12]],{segments:14});
  glazed(g,m,[[2.73,.47,.18,.36],[3.08,.50,.24,.39],[3.51,.51,.21,.34],[3.79,.39,.13,.25]],.69);
  for(let i=0;i<5;i++){
    const k=(i-2)*.19;
    pipe(g,m.light,[k,.50,2.97],[k*.89,.32,3.79],.022);
  }
  pipe(g,m.panel,[-.43,.33,3.76],[.43,.33,3.76],.035);
  // Recess in the stern for the detachable shuttle; framed docking platform.
  box(g,m.soot,0,.60,-2.61,1.77,.24,1.31);
  box(g,m.dark,0,.71,-2.57,1.52,.036,1.15);
  for(let j=0;j<7;j++)box(g,j%2?m.rail:m.panel,0,.745,-3.04+j*.158,1.31,.022,.051);
  loft(g,m.panel,[[-3.22,.51,.24,.85],[-2.88,.60,.34,.88],[-2.09,.42,.25,.92],[-1.70,.25,.16,.85]],{segments:12,occlude:false});
  box(g,m.dark,0,1.01,-1.75,.51,.11,.14);
  axis(g,m.dark,0,1.02,.27,.49,.56,.14,'y',22);
  axis(g,m.panel,0,1.15,.27,.38,.46,.19,'y',24);
  ring(g,m.light,0,1.18,.27,.34,.027,'y');
  box(g,m.glass,0,1.23,.35,.25,.072,.20);
  for(const s of [-1,1]){
    plate(g,m.panel,[[s*.82,2.42],[s*1.75,2.08],[s*2.91,.69],[s*3.23,-1.70],[s*2.44,-2.54],[s*1.67,-1.68],[s*1.18,-.16]],.72,.042,.027);
    plate(g,m.body,[[s*1.12,1.85],[s*1.83,1.71],[s*2.68,.55],[s*3.02,-1.59],[s*2.61,-1.89],[s*1.91,-1.25],[s*1.34,-.34]],.785,.035);
    plate(g,m.accent,[[s*2.61,-1.80],[s*2.95,-1.61],[s*2.57,.49],[s*2.32,.79]],.84,.029);
    plate(g,m.dark,[[s*1.41,.35],[s*1.79,.20],[s*2.00,-.95],[s*1.64,-1.04]],.849,.025);
    grids(g,m,s*1.76,.933,-.58,.21,.72,7);
    for(const [j,[za,zb]] of [[-2.81,-2.2],[-2.14,-1.48],[-1.39,-.62],[-.56,.21],[.29,1.03],[1.10,1.81],[1.91,2.57],[2.63,3.16],[3.24,3.68]].entries()){
      const ab=s>0?[1.03,1.50]:[-1.50,-1.03],ac=s>0?[1.53,2.12]:[-2.12,-1.53];
      cover(g,m,skinLine,za,zb,...ab,.53,j%4===1?m.bare:m.panel);
      cover(g,m,skinLine,za+.08,zb-.069,...ac,.53,j%5===2?m.accent:m.body);
    }
    for(const [i,[x,z,w,d]] of [[2.15,.25,.26,.68],[2.34,-.27,.31,.62],[2.53,-.80,.36,.51],[2.61,-1.32,.32,.54]].entries()){
      const outline=[[s*(x-w/2),z-d/2],[s*(x+w/2),z-d/2+.10],[s*(x+w/2-.05),z+d/2],[s*(x-w/2),z+d/2]];
      plate(g,m.dark,outline,.836,.017,.010);
      plate(g,i%3?m.bare:m.accent,outline.map(([u,v])=>[s*x+(u-s*x)*.87,z+(v-z)*.87]),.864,.028,.013);
    }
    for(const z of [-3.045,-2.70,-2.15]){
      pipe(g,m.rail,[s*.81,.77,z],[s*.92,.92,z],.027);
      pipe(g,m.bare,[s*.92,.92,z],[s*.92,.90,z+.29],.024);
    }
    for(let j=0;j<9;j++){
      const z=-2.75+j*.53,x=s*(j<3?3.04:j<6?2.93:2.45-(j-6)*.35);
      box(g,j%3===1?m.accent:m.rail,x,.02,z,.18,.28,.31);
      box(g,j%4===0?m.body:m.panel,x*.91,-.40,z,.21,.08,.31);
    }
    box(g,m.dark,s*1.77,.12,-3.28,1.40,.82,.40);
    box(g,m.panel,s*1.77,.15,-3.51,1.22,.68,.14);
    for(let j=0;j<4;j++){
      box(g,j%2?m.glow:m.soot,s*1.77,.35-j*.14,-3.61,1.05,.074,.058);
      box(g,m.burnt,s*1.77,.41-j*.14,-3.66,1.07,.019,.17);
      for(let k=0;k<7;k++)box(g,m.rail,s*1.77+(k-3)*.143,.354-j*.141,-3.658,.032,.075,.105);
    }
    for(const edge of [-1,1])box(g,m.bare,s*1.77+edge*.545,.13,-3.647,.066,.60,.12);
    for(let i=0;i<8;i++)box(g,i%3?m.panel:m.rail,s*1.78+(i-3.5)*.157,.568,-3.35,.088,.073,.24);
    pipe(g,m.rail,[s*1.24,.96,-1.99],[s*1.77,.94,-1.77],.047);
    pipe(g,m.rail,[s*1.77,.94,-1.77],[s*2.24,.88,-2.08],.047);
    bolts(g,m.light,[s*2.73,.84,-1.64],[s*2.51,.84,.28],8);
    box(g,m.panel,s*.70,-.36,3.64,.45,.18,.54);
  }
  const ramp=box(g,m.dark,0,-.37,3.646,1.40,.13,1.19);ramp.rotation.x=.18;
  for(let j=0;j<8;j++)box(g,m.rail,0,-.466+j*.022,3.15+j*.13,1.17,.036,.058);
  return batch(g);
}

export function buildScimitar(){
  const g=new T.Group(),m=palette(0x596062,0x5d4741,0x373e43);
  // The elongated, flattened nose carries the silhouette well beyond the rear cabin.
  const skinLine=[[-3.72,1.03,.62,-.10],[-2.79,1.29,.85,-.05],[-1.31,1.15,.78,-.06],[.43,.94,.42,-.12],[2.17,.64,.26,-.21],[3.56,.34,.13,-.21],[4.47,.11,.073,-.18]];
  loft(g,m.body,skinLine,{segments:24,square:.61});
  const prow=plate(g,m.panel,[[-1.00,-.41],[1.00,-.41],[.69,2.09],[.36,3.63],[.11,4.46],[-.11,4.46],[-.36,3.63],[-.69,2.09]],-.23,.11,.039);prow.userData.occluder=true;
  loft(g,m.panel,[[-2.43,.95,.53,.48],[-1.73,1.10,.73,.65],[-.96,.91,.54,.73],[-.24,.63,.35,.50]],{segments:18,square:.83});
  glazed(g,m,[[-1.29,.72,.16,1.04],[-.87,.70,.22,1.10],[-.47,.56,.24,.86],[-.16,.38,.11,.70]],.84);
  for(let i=0;i<5;i++){
    const x=(i-2)*.238;
    pipe(g,m.rail,[x,1.27,-.97],[x*.82,.90,-.40],.034);
    pipe(g,m.panel,[x*.82,.90,-.40],[x*.54,.75,-.18],.027);
  }
  // Folded flank panels wrap around the compact aft section.
  for(const s of [-1,1]){
    const v=new T.Group();v.position.set(s*1.02,-.29,-1.70);v.rotation.z=s*1.13;g.add(v);
    const poly=[[s*.02,-1.87],[s*1.91,-1.47],[s*2.53,-.70],[s*2.59,.46],[s*1.85,1.52],[s*.17,1.27]];
    const folded=plate(v,m.dark,poly,0,.17,.052);folded.userData.occluder=true;
    plate(v,m.body,[[s*.12,-1.71],[s*1.78,-1.34],[s*2.37,-.64],[s*2.39,.39],[s*1.77,1.31],[s*.20,1.18]],.19,.06,.034);
    for(let i=0;i<9;i++){
      const placeZ=-1.16+i*.24,span=(.96+Math.sin(i/8*Math.PI)*.66);
      box(v,i%5===1?m.accent:m.panel,s*(.81+span*.15),.284,placeZ,span,.037,.125);
      pipe(v,m.rail,[s*.43,.291,placeZ-.03],[s*(1.45+Math.sin(i/8*Math.PI)*.64),.291,placeZ-.03],.017);
    }
    pipe(v,m.light,[s*.18,.25,-1.66],[s*1.72,.27,-1.34],.03);
    pipe(v,m.rail,[s*1.72,.27,-1.34],[s*2.37,.27,-.64],.033);
    pipe(v,m.rail,[s*2.37,.27,-.64],[s*2.37,.27,.39],.033);
    for(const [j,[z0,z1,ll,rr]] of [[-1.55,-1.05,.28,1.85],[-.99,-.52,.31,2.10],[-.45,.01,.38,2.27],[.08,.57,.41,2.12],[.64,.98,.45,1.80]].entries()){
      const polygon=[[s*ll,z0],[s*(rr-.21),z0-.05],[s*rr,z0+.15],[s*(rr-.10),z1],[s*(ll+.12),z1]];
      plate(v,m.soot,polygon,-.037,.023,.016);
      plate(v,j%3===2?m.burnt:m.panel,polygon.map(([x,z])=>[x*.972,z*.97]),-.075,.021,.014);
      const mid=(z0+z1)*.5;
      for(let k=0;k<5;k++)box(v,k%3?m.rail:m.bare,s*(rr-.18-k*.14),-.10,mid,.071,.039,(z1-z0)*.73);
      pipe(v,m.bronze,[s*(ll+.14),-.107,mid],[s*(rr-.29),-.107,mid],.025);
    }
    for(const [j,[z0,z1]] of [[-2.93,-2.3],[-2.24,-1.53],[-1.46,-.80],[-.72,-.12],[-.05,.63],[.70,1.37],[1.45,2.05],[2.12,2.69],[2.77,3.28],[3.36,3.89],[3.93,4.27]].entries()){
      const aa=s>0?[.31,.91]:[-.91,-.31],ab=s>0?[1.05,1.51]:[-1.51,-1.05];
      cover(g,m,skinLine,z0,z1,...aa,.61,j%4===1?m.rail:m.panel);
      cover(g,m,skinLine,z0+.04,z1-.05,...ab,.61,j%5===1?m.burnt:m.body);
    }
    axis(g,m.panel,s*1.14,-.22,-1.38,.52,.52,.27,'x');
    axis(g,m.rail,s*1.31,-.22,-1.38,.41,.46,.18,'x');
    ring(g,m.rail,s*.61,-.09,-3.32,.36,.072);
    axis(g,m.dark,s*.61,-.09,-3.41,.30,.36,.53);
    ring(g,m.glow,s*.61,-.09,-3.70,.23,.028);
    collar(g,m.rail,s*.61,-.09,-3.71,.35,.18,true);
    for(let j=0;j<12;j++){const a=j/12*Math.PI*2,u=Math.cos(a),v=Math.sin(a);pipe(g,j%3?m.panel:m.bare,[s*.61+u*.245,-.09+v*.245,-3.737],[s*.61+u*.308,-.09+v*.308,-3.788],.018);}
    for(let i=0;i<9;i++){
      const z=-.02+i*.45,x=s*(.71-i*.062),y=.13-i*.021;
      box(g,i%4?m.panel:m.accent,x,y,z,.13,.054,.23);
      box(g,m.rail,x*.90,y-.08,z+.06,.077,.04,.21);
    }
    pipe(g,m.rail,[s*.85,.18,.17],[s*.39,.04,2.84],.035);
    pipe(g,m.panel,[s*.39,.04,2.84],[s*.18,-.054,4.05],.025);
    bolts(g,m.light,[s*.69,.19,.70],[s*.35,.08,2.80],7);
  }
  plate(g,m.dark,[[-.55,.86],[.55,.86],[.34,1.62],[.18,2.23],[-.18,2.23],[-.34,1.62]],-.41,.061,.02);
  for(let k=0;k<6;k++)box(g,m.rail,0,-.438,1.0+k*.174,.84-k*.091,.036,.069);
  grids(g,m,0,.34,.33,.58,.78,8);
  return batch(g);
}

export const ships={
  'razor-crest':{
    id:'razor-crest',serial:'008',name:'Razor Crest',rowLabel:'Razor Crest',short:'RAZOR CREST',
    type:'Patrulha',length:'Não informado',context:['Piloto','Din Djarin'],
    summary:'Antiga nave militar que serviu de transporte e moradia para Din Djarin e Grogu.',
    official:'https://www.starwars.com/databank/razor-crest',home:[9.8,8.3,15.7],target:[0,.2,0],
    poster:'<g fill="#2c363e" stroke="#aeb7bc" stroke-width="2"><path d="M198 72l32-19 32 19 23 84 21 48-21 76-28 29h-54l-28-29-21-76 21-48z"/><path d="M121 92h35l13 27v125l-11 25h-41l-10-25V120zM304 92h35l14 28v124l-10 25h-41l-11-25V119z"/><path d="M170 161h18m84 0h19M164 227h26m79 0h22M204 111l26-16 26 16-4 34h-44z" stroke="#e4b56a"/></g>',
    story:['A casa do Mandaloriano',[
      ['01 / Origem','Antes do Império','A Razor Crest foi uma nave militar de patrulha antes de se tornar o transporte de Din Djarin.'],
      ['02 / The Mandalorian','Vida a bordo','Além de levar o Mandaloriano e Grogu de mundo em mundo, a nave serviu de alojamento para os dois.'],
      ['03 / Contexto','Em movimento','Manter-se em trânsito ajudava a dupla a ficar fora do alcance dos remanescentes imperiais.'],
    ]],
    build:buildRazor,points:[
      {id:'rc-cabine',title:'Cabine dianteira',anchor:[.19,.920,2.47],offset:[3,3,5],body:'Painéis escuros facetados e montantes dividem a janela no alto da proa.'},
      {id:'rc-motores',title:'Naceles gêmeas',anchor:[2.37,1.94,-.69],offset:[5,4,1],body:'Os cilindros de propulsão ficam elevados ao lado da fuselagem, com a estrutura de fixação visível.'},
      {id:'rc-porão',title:'Porta do porão',anchor:[.18,-.27,-4.10],offset:[1,-.6,-5],body:'A placa estriada na traseira está encaixada entre o casco central e os motores.'},
    ],
  },
  'slave-i':{
    id:'slave-i',serial:'009',name:'Slave I',rowLabel:'Slave I (classe Firespray)',short:'SLAVE I',
    type:'Firespray-31',length:'Não informado',context:['Piloto','Boba Fett'],
    summary:'A nave de perseguição pilotada por Jango Fett e herdada por Boba Fett. Aqui, está na posição vertical de voo.',
    official:'https://www.starwars.com/databank/boba-fetts-starship',home:[8.8,4.6,19.0],target:[0,.25,0],
    poster:'<g fill="#3b4940" stroke="#b3a89a" stroke-width="2"><path d="M207 66q31-25 48 4l26 140 35 30-10 50-40 22h-73l-45-26-5-40 41-41z"/><path d="M145 242l-45-8-16-31 70 4 20 24m110 11 70-39 23 26-29 15-34 24" fill="#293745"/><path d="M195 262h72l35 22-35 20h-73l-38-25z" fill="#64413a"/><path d="M220 114q24-6 32 6l12 48-51 1z" fill="#202a35" stroke="#e4b56a"/></g>',
    story:['De Jango a Boba Fett',[
      ['01 / Origem','Um Firespray modificado','Este modelo de patrulha e perseguição pertenceu a Jango Fett nos últimos anos da República.'],
      ['02 / Legado','Herança de caçador','Após a morte de Jango, Boba herdou a nave e mais tarde a recuperou de Hondo Ohnaka.'],
      ['03 / Episódio V','Saída de Cloud City','Boba deixou Cloud City a bordo da nave com Han Solo congelado em carbonita, rumo a Tatooine.'],
    ]],
    build:buildSlave,points:[
      {id:'si-cabine',title:'Cabine alongada',anchor:[.12,1.65,2.26],offset:[3,2.5,4.9],body:'O vidro acompanha a inclinação do corpo. Esta vista mostra a cabine na posição vertical de voo.'},
      {id:'si-estabilizador',title:'Estabilizador lateral',anchor:[3.2,-.13,.15],offset:[5,3,3],body:'O apêndice lateral encaixa em um pivô circular, distinto do casco principal.'},
      {id:'si-saia',title:'Saia do casco',anchor:[.15,-2.48,1.89],offset:[3,-2,4],body:'O conjunto inferior arredondado concentra placas em vinho desbotado e detalhes de montagem.'},
      {id:'si-propulsao',title:'Propulsão traseira',anchor:[.65,-2.32,-1.99],offset:[1,-1,-5],body:'A vista por trás destaca dois conjuntos circulares rebaixados na borda inferior.'},
    ],
  },
  ghost:{
    id:'ghost',serial:'010',name:'Ghost',rowLabel:'Ghost',short:'GHOST',
    type:'VCX-100',length:'Não informado',context:['Piloto','Hera Syndulla'],
    summary:'Cargueiro personalizado de Hera Syndulla, usado como base móvel por sua tripulação rebelde.',
    official:'https://www.starwars.com/databank/ghost',home:[10.2,8.9,15.4],target:[0,0,.1],
    poster:'<g fill="#344046" stroke="#bdb8a4" stroke-width="2"><path d="M229 48l38 23 27 49 66 38 29 110-37 36H108l-38-36 29-110 66-38 27-49z"/><path d="M202 84h55l-9 37h-36zM213 250h34l12 46h-58z" fill="#19242d"/><path d="M155 151l-43 46-14 58 28-3 37-85m142-16 43 46 14 58-28-3-37-85" stroke="#d0a56e"/><circle cx="230" cy="169" r="27"/></g>',
    story:['A base móvel da tripulação rebelde',[
      ['01 / Origem','Cargueiro personalizado','A Ghost é um cargueiro leve VCX-100 modificado e pilotado por Hera Syndulla.'],
      ['02 / Rebels','Um posto avançado a bordo','Durante o Império, a nave levava a tripulação rebelde de Hera e servia de base para suas operações de apoio a Lothal.'],
      ['03 / Curiosidade','Phantom e Phantom II','Após a perda do ônibus auxiliar Phantom, a tripulação passou a operar com a Phantom II, uma nave reaproveitada.'],
    ]],
    build:buildGhost,points:[
      {id:'gh-proa',title:'Cabine da proa',anchor:[0,.60,3.43],offset:[2.7,3,5],body:'O posto de pilotagem fica na ponta da fuselagem, à frente dos volumes mais largos do cargueiro.'},
      {id:'gh-dorsal',title:'Módulo dorsal',anchor:[.12,1.30,.28],offset:[2.5,4,4],body:'O módulo circular fica no alto da fuselagem, entre a cabine e o berço traseiro.'},
      {id:'gh-doca',title:'Berço da nave auxiliar',anchor:[.07,1.20,-2.56],offset:[2,4,-5],body:'O encaixe traseiro recebe a nave auxiliar destacável. A tripulação operou a Phantom e depois a Phantom II.'},
      {id:'gh-motores',title:'Módulos de propulsão',anchor:[1.76,.22,-3.67],offset:[3,2,-5],body:'Painéis rebaixados e aberturas horizontais marcam os dois conjuntos na popa.'},
    ],
  },
  scimitar:{
    id:'scimitar',serial:'011',name:'Scimitar',rowLabel:'Sith Infiltrator / Scimitar',short:'SCIMITAR',
    type:'Infiltrador Sith',length:'26,5 m',context:['Piloto','Darth Maul'],
    summary:'A nave pessoal de Darth Maul, usada como base durante a busca pela rainha Amidala em Tatooine.',
    official:'https://www.starwars.com/databank/sith-infiltrator',home:[10.6,8.0,15.7],target:[0,.15,0],
    poster:'<g fill="#2d3942" stroke="#aeb5bc" stroke-width="2"><path d="M230 41l18 67 22 88 73 29 13 66-53 28-47-34h-52l-47 34-53-28 13-66 73-29 22-88z"/><path d="M198 211q32-29 64 0v47h-64z" fill="#1b2632" stroke="#e4b56a"/><path d="M117 260l62-33m-54 58 62-40m156 15-62-33m54 58-62-40" fill="none"/></g>',
    story:['A nave de Darth Maul',[
      ['01 / Função','Deslocamento discreto','Maul usava a nave pessoal para se deslocar em missões a mando de Darth Sidious.'],
      ['02 / Episódio I','A busca em Tatooine','A nave pousou em Tatooine e tornou-se a base de operações de Maul enquanto ele procurava Amidala.'],
      ['03 / Curiosidade','Busca à distância','A partir da nave, Maul lançou três droides-sonda para encontrar a rainha e seus protetores Jedi.'],
    ]],
    build:buildScimitar,points:[
      {id:'sc-cabine',title:'Cabine elevada',anchor:[0,1.30,-.83],offset:[3,3.5,4],body:'A cabine se eleva junto à parte traseira da nave. As faixas estreitas dividem o vidro sobre o casco.'},
      {id:'sc-proa',title:'Proa alongada',anchor:[.05,.11,3.22],offset:[3,3.4,5],body:'O nariz estreito avança muito à frente da cabine. Placas e juntas diminuem de tamanho até a ponta.'},
      {id:'sc-painel',title:'Painéis laterais',anchor:[1.98,1.58,-1.58],offset:[4.8,2.9,3],body:'Os painéis angulados envolvem a região traseira e são montados sobre articulações laterais.'},
      {id:'sc-motor',title:'Conjunto traseiro',anchor:[.63,-.11,-3.78],offset:[2,1.8,-5],body:'As aberturas circulares de propulsão ficam rebaixadas na extremidade oposta à proa.'},
    ],
  },
};
