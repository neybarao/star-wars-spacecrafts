import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// All geometry and surface maps in this module are authored for this archive.
let wear;
function paintMap() {
  if(typeof document==='undefined')return undefined;
  if(wear)return wear;
  const c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d');if(!ctx)return undefined;
  let state=630;
  const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const im=ctx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=(x+y*512)*4;
    const n=229+6*Math.sin(x*.042+y*.12)+7*Math.cos(x*.026-y*.017)+(rng()-.5)*26;
    im.data.set([n+1,n,n-4,255],i);
  }
  ctx.putImageData(im,0,0);
  for(let j=0;j<170;j++){
    const x=rng()*512,y=rng()*512,r=2+rng()*24;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(36,25,19,.23)');g.addColorStop(1,'rgba(36,25,19,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let j=0;j<490;j++){
    const x=rng()*512,y=rng()*512,l=2+rng()*30;
    ctx.strokeStyle=j%4?'rgba(43,36,26,.15)':'rgba(252,244,222,.15)';
    ctx.lineWidth=.35+rng()*1.1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rng()-.5)*3,y+l);ctx.stroke();
  }
  wear=new T.CanvasTexture(c);wear.colorSpace=T.SRGBColorSpace;wear.anisotropy=4;return wear;
}
const mat=(color,roughness=.78,metalness=.25)=>{
  const map=paintMap();
  return new T.MeshStandardMaterial({color,roughness,metalness,map:map??null,bumpMap:map??null,bumpScale:.010});
};
const light=(color,emissiveIntensity=.9)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity,roughness:.57});
function mesh(g,mat,geo,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;
}
const box=(g,m,x,y,z,w,h,l)=>mesh(g,m,new T.BoxGeometry(w,h,l),x,y,z);
function zc(g,m,x,y,z,rA,rB,l,n=28){
  const o=mesh(g,m,new T.CylinderGeometry(rA,rB,l,n),x,y,z);o.rotation.x=Math.PI/2;return o;
}
const torus=(g,m,x,y,z,r,t=.018)=>mesh(g,m,new T.TorusGeometry(r,t,7,25),x,y,z);
function ell(g,m,x,y,z,rx,ry,rz){
  const o=mesh(g,m,new T.SphereGeometry(1,28,16),x,y,z);o.scale.set(rx,ry,rz);return o;
}
function rod(g,m,a,b,r=.028,n=7){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),p=A.clone().lerp(B,.5);
  const o=mesh(g,m,new T.CylinderGeometry(r,r,v.length(),n),...p);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
}
function sliceAt(profile,z){
  const first=profile[0],last=profile.at(-1);
  if(z<=first[0])return first.slice(1);if(z>=last[0])return last.slice(1);
  let i=1;while(profile[i][0]<z)i++;
  const a=profile[i-1],b=profile[i],f=(z-a[0])/(b[0]-a[0]);
  return a.slice(1).map((x,j)=>x+(b[j+1]-x)*f);
}
// Extra longitudinal rings preserve the proportions but round the broad forms.
function refine(p,steps=6){
  const out=[];
  for(let i=0;i<p.length-1;i++){
    const a=p[i-1]??p[i],b=p[i],c=p[i+1],d=p[i+2]??c;
    for(let j=0;j<steps;j++){
      const t=j/steps,t2=t*t,t3=t2*t;
      const r=[b[0]+t*(c[0]-b[0])];
      for(let k=1;k<=3;k++){
        const x=.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3);
        r.push(Math.max(Math.min(b[k],c[k]),Math.min(Math.max(b[k],c[k]),x)));
      }
      out.push(r);
    }
  }
  return [...out,p.at(-1)];
}
function coord(profile,z,a,offset=0){
  const [rx,ry,y=0]=sliceAt(profile,z);
  return [(rx+offset)*Math.cos(a),y+(ry+offset)*Math.sin(a),z];
}
function surface(g,m,profile,zs,a0=0,a1=Math.PI*2,sides=32,offset=0){
  const pts=[],uv=[],indices=[],norms=[];
  for(const z of zs)for(let j=0;j<=sides;j++){
    const a=a0+(a1-a0)*j/sides;pts.push(...coord(profile,z,a,offset));
    uv.push(a/(2*Math.PI),z/8.8+.5);
    const east=new T.Vector3(...coord(profile,z,a+.001,offset)).sub(new T.Vector3(...coord(profile,z,a-.001,offset)));
    const long=new T.Vector3(...coord(profile,z+.008,a,offset)).sub(new T.Vector3(...coord(profile,z-.008,a,offset)));
    east.cross(long).normalize();norms.push(...east);
  }
  const stride=sides+1;
  for(let i=0;i<zs.length-1;i++)for(let j=0;j<sides;j++){
    const k=i*stride+j,b=k+stride;indices.push(k,k+1,b,k+1,b+1,b);
  }
  const q=new T.BufferGeometry();
  q.setAttribute('position',new T.Float32BufferAttribute(pts,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  q.setAttribute('normal',new T.Float32BufferAttribute(norms,3));q.setIndex(indices);
  return mesh(g,m,q);
}
function hull(g,m,p,sides=44){
  const o=surface(g,m,p,p.map(x=>x[0]),0,Math.PI*2,sides);
  o.userData.occludesHotspots=true;return o;
}
function patches(g,p,palette,min,max,columns,rings,seed=42,rough=false){
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const dz=(max-min)/columns;
  for(let i=0;i<columns;i++)for(let j=0;j<rings;j++){
    const z=min+i*dz, a=(j+.085+rng()*.12+(i%2)*.18)*Math.PI*2/rings;
    const b=a+(.45+rng()*.40)*Math.PI*2/rings;
    const l=dz*(.60+rng()*.32), o=.010+rng()*(rough?.044:.025);
    const material=palette[Math.floor(rng()*palette.length)];
    surface(g,material,p,[z,z+l*.53,z+l],a,b,rough?5:3,o);
  }
}
function tracer(g,p,m,z0,z1,a,r=.013,steps=8,offset=.037){
  for(let i=0;i<steps;i++){
    const z=z0+(z1-z0)*i/steps, end=z0+(z1-z0)*(i+1)/steps;
    rod(g,m,coord(p,z,a,offset),coord(p,end,a,offset),r,5);
  }
}
function serviceBay(g,p,m,z,a,len=.33){
  surface(g,m.dark,p,[z-len*.52,z,z+len*.52],a-.14,a+.14,6,.035);
  for(const t of [-.14,.14])tracer(g,p,m.edge,z-len*.50,z+len*.50,a+t,.017,3,.052);
  for(let i=0;i<6;i++){
    const k=z-len*.38+len*.15*i;
    rod(g,i%3?m.edge:m.pale,coord(p,k,a-.11,.057),coord(p,k,a+.11,.057),.010,5);
  }
}
function markerLamps(g,shape,z,side,count,dz,warm,dark){
  for(let i=0;i<count;i++){
    const p=coord(shape,z+dz*i,side>0?.15:Math.PI-.15,.036),a=side*.16;
    const base=box(g,dark,...p,.054,.08,.104);base.rotation.z=a;
    p[0]+=side*.028;const lamp=box(g,warm,...p,.012,.015,.047);lamp.rotation.z=a;
  }
}
function engine(g,m,x,y,z,r,len=1){
  zc(g,m.base,x,y,z+len*.38,r*.82,r*.69,len*.87,36);
  zc(g,m.pale,x,y,z+.09,r*.89,r*.78,len*.19,34);
  const nozzle=[[r*.58,-.177],[r*.86,-.177],[r*.89,-.142],[r*.844,-.103],[r*.81,.026],[r*.72,.145],[r*.485,.145],[r*.48,.047],[r*.55,-.10],[r*.58,-.177]];
  const shell=mesh(g,m.edge,new T.LatheGeometry(nozzle.map(([a,b])=>new T.Vector2(a,b*len)),36),x,y,z);
  shell.rotation.x=Math.PI/2;
  torus(g,m.pale,x,y,z-.169*len,r*.811,r*.029);
  torus(g,m.dark,x,y,z-.181*len,r*.608,r*.043);
  zc(g,m.dark,x,y,z+.069*len,r*.51,r*.52,.033,28);
  zc(g,m.engine,x,y,z+.044*len,r*.418,r*.42,.014,28);
  zc(g,m.edge,x,y,z+.025*len,r*.16,r*.16,.037,18);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,c=Math.cos(a),s=Math.sin(a);
    rod(g,m.edge,[x+r*.18*c,y+r*.18*s,z+.005*len],[x+r*.47*c,y+r*.47*s,z-.019*len],r*.021,4);
    if(j%2===0)rod(g,m.edge,[x+r*.72*c,y+r*.72*s,z+.30*len],[x+r*.84*c,y+r*.84*s,z+.02],r*.043,5);
  }
}
function pack(g){
  const buckets=new Map(),remove=[];g.updateMatrixWorld(true);
  g.traverse(o=>{
    if(!o.isMesh||o.userData.occludesHotspots||o.geometry.type==='SphereGeometry')return;
    const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);
    if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(q);remove.push(o);
  });
  for(const o of remove){o.removeFromParent();o.geometry.dispose();}
  for(const [m,list] of buckets){
    const geo=mergeGeometries(list);if(geo)mesh(g,m,geo);
    list.forEach(x=>x.dispose());
  }
  return g;
}

function buildTantive(){
  const g=new T.Group();
  const m={base:mat(0xaaa498),pale:mat(0xc7bdb0),gray:mat(0x817d70),dark:mat(0x24282d),edge:mat(0x4d4c47,.68,.43),
    red:mat(0x734139),grayRed:mat(0x96544a),engine:light(0xe28e68,.77),lights:light(0xb4d7ed,.9)};
  const neck=[[-3.06,.80,.42,0],[-2.55,1.07,.59,0],[-1.81,.82,.49,0],[-1.28,.54,.39,0],[-.94,.43,.36,0],[.07,.38,.31,0],[1.15,.38,.31,0],[2.53,.41,.33,0],[3.09,.55,.36,0],[3.26,.51,.32,0]];
  const spine=refine(neck,4);
  hull(g,m.base,spine,60);
  patches(g,spine,[m.pale,m.base,m.base,m.gray,m.base,m.base,m.red],-2.67,3.10,24,14,114);
  for(const z of [-2.26,-1.89,-1.12,-.77,-.26,.62,1.24,1.93,2.42]){
    surface(g,z===-.77||z===1.93?m.red:m.edge,neck,[z,z+.045],0,Math.PI*2,34,.027);
  }
  for(const s of [-1,1]){
    for(let i=0;i<14;i++){
      const z=-1.25+i*.235,rad=.39+(i<3?.14/(i+1):0);
      box(g,i%4===0?m.red:m.gray,s*rad,.15,z,.12,.13,.145);
      if(i%2===0)box(g,m.dark,s*(rad+.064),.151,z,.026,.05,.095);
    }
    rod(g,m.edge,[s*.88,.26,-2.41],[s*.48,.26,-1.13],.063);
    rod(g,m.pale,[s*.35,.22,-.82],[s*.35,.22,2.49],.035);
    markerLamps(g,neck,.54,s,8,.22,m.lights,m.dark);
    const ring=mesh(g,m.red,new T.TorusGeometry(.25,.037,8,28),s*.535,-.085,.02);ring.rotation.y=Math.PI/2;
    const dock=mesh(g,m.dark,new T.CylinderGeometry(.21,.24,.14,20),s*.507,-.085,.02);dock.rotation.z=Math.PI/2;
  }
  for(const z of [-1.51,-1.32,-.81,-.66,.49,.65,1.75,1.93,2.54,2.69]){
    surface(g,m.dark,spine,[z,z+.017],0,Math.PI*2,50,.032);
    surface(g,m.pale,spine,[z+.018,z+.05],0,Math.PI*2,50,.048);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const [x,y]=coord(spine,z+.03,a,.051);
      const o=box(g,m.edge,x,y,z+.03,.050,.028,.071);o.rotation.z=a-Math.PI/2;
    }
  }
  for(const face of [.75,2.38,3.9,5.55]){
    tracer(g,spine,m.edge,-2.15,2.21,face,.018,24,.059);
    tracer(g,spine,m.gray,-.84,2.45,face+.076,.012,20,.043);
    for(const z of [-1.79,-.27,.90,2.19])serviceBay(g,spine,m,z,face+.18,.29);
  }
  // The transverse hammerhead is a double-ended pressure hull.
  const head=zc(g,m.pale,0,.06,3.46,.49,.52,.89,44);head.scale.y=1.80;head.userData.occludesHotspots=true;
  for(const s of [-1,1]){
    const flared=mesh(g,m.base,new T.CylinderGeometry(.571,.41,.57,38),s*.744,.06,3.46);flared.rotation.z=-s*Math.PI/2;
    const rim=mesh(g,m.grayRed,new T.CylinderGeometry(.55,.571,.12,38),s*1.053,.06,3.46);rim.rotation.z=-s*Math.PI/2;
    const outer=mesh(g,m.pale,new T.CylinderGeometry(.445,.55,.25,38),s*1.205,.06,3.46);outer.rotation.z=-s*Math.PI/2;
    const end=mesh(g,m.dark,new T.CylinderGeometry(.365,.419,.09,30),s*1.35,.06,3.46);end.rotation.z=-s*Math.PI/2;
    for(let i=0;i<6;i++){
      const a=(i-.5)*.28;
      box(g,m.dark,s*(.53+i*.126),.095+Math.sin(a)*.09,3.944+Math.sin(a)*.011,.108,.090,.028);
      box(g,m.lights,s*(.53+i*.126),.100+Math.sin(a)*.09,3.963+Math.sin(a)*.011,.073,.034,.010);
    }
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      rod(g,m.edge,[s*1.19,.06+.483*Math.sin(a),3.46+.483*Math.cos(a)],[s*1.29,.06+.429*Math.sin(a),3.46+.429*Math.cos(a)],.013);
    }
  }
  for(let i=0;i<8;i++)box(g,i%3?m.gray:m.red,-.72+i*.2,.53,3.51,.11,.038,.30);
  for(const sign of [-1,1]){
    for(const z of [3.11,3.47,3.75]){
      rod(g,m.edge,[sign*.34,.551,z],[sign*.87,.493,z],.013,5);
      rod(g,m.gray,[sign*.91,.498,z],[sign*1.21,.386,z],.012,5);
    }
    for(let j=0;j<9;j++){
      const x=sign*(.39+j*.101);
      box(g,j%4===0?m.red:m.pale,x,-.378,3.47,.067,.032,.41);
      box(g,m.dark,x,-.398,3.35,.032,.010,.062);
    }
  }
  // 11 distinct engines, held in a structural bank rather than one glowing surface.
  const count=[4,3,4];
  for(let row=0;row<3;row++)for(let j=0;j<count[row];j++){
    const x=(j-(count[row]-1)*.5)*.765,y=(row-1)*.68,z=-4.25+(row===1?-.035:0);
    engine(g,m,x,y,z,.394,1.38);
    box(g,m.dark,x,y,z+.65,.53,.45,.65);
  }
  for(const s of [-1,1]){
    box(g,m.red,s*1.07,.49,-2.87,.55,.22,.75);
    for(const h of [-.72,.68])rod(g,m.edge,[s*1.53,h,-3.57],[s*.62,h*.45,-1.84],.073);
    for(let i=0;i<5;i++)box(g,m.pale,s*(.50+i*.18),.87,-3.34,.084,.09,.44);
  }
  return pack(g);
}

function buildHome(){
  const g=new T.Group();
  const m={base:mat(0x827a6c,.87),pale:mat(0x9a8d7a,.88),gray:mat(0x776d60,.9),dark:mat(0x302e2e,.85),edge:mat(0x564c44,.83,.33),
    bronze:mat(0x86664a,.84),engine:light(0x80a6bc,.69),window:light(0xd7aa77,.79)};
  const p=[[-4.18,.17,.18,.02],[-4.02,.62,.42,0],[-3.63,1.00,.68,-.01],[-2.98,1.36,.86,-.03],[-2.02,1.54,.90,-.04],[-1.08,1.58,.85,-.12],[-.31,1.48,.72,-.055],[.57,1.30,.63,0],[1.55,1.11,.56,.035],[2.53,.83,.46,.035],[3.30,.62,.36,.02],[3.96,.344,.247,0],[4.25,.17,.15,0],[4.34,.01,.01,0]];
  const shell=refine(p,7);
  hull(g,m.base,shell,80);
  const tone=[m.base,mat(0x877d6d,.86),mat(0x817566,.88),mat(0x8e8170,.9),m.base];
  patches(g,shell,tone,-3.89,4.20,31,23,333);
  // Layered shell channels, narrow capsule inserts and small lit ports on each deck.
  for(const a of [.19,.40,.84,1.17,1.99,2.54,2.86,3.46,4.33,5.04,5.75,6.01]){
    tracer(g,shell,m.edge,-3.63,3.94,a,.010,28,.031);
    for(let n=0;n<18;n++){
      const z=-3.61+n*.42, ar=a+.045+.02*Math.sin(n*1.42);
      const ar2=ar+.034+.023*(n%4);
      surface(g,n%6===0?m.dark:m.pale,shell,[z,z+.058+(n%5)*.023],ar,ar2,3,.047);
      if(n%3===0)surface(g,m.window,shell,[z+.022,z+.048],ar+.010,ar+.030,2,.050);
    }
  }
  for(const side of [-1,1]){
    const sections=[[-3.59,.61,.55,.14,.47],[-2.90,1.06,.42,.39,.63],[-2.18,1.38,.29,.42,.72],[-1.39,1.47,.29,.45,.83],[-.42,1.39,.18,.44,.68],[.28,1.31,.16,.36,.59],[1.09,1.03,.13,.37,.62],[2.03,.83,.17,.33,.58],[2.93,.63,.13,.31,.45]];
    sections.forEach(([z,x,y,r,l],i)=>{
      const u=side*(x+(side<0&&i%3===0?.13:0));
      ell(g,i%3===0?m.bronze:m.pale,u,y,z,r,r*.65,l);
      ell(g,i%2===0?m.gray:m.base,u*1.027,-y*.94-.12,z+.07,r*.94,r*.60,l*.94);
      for(let j=0;j<4;j++){
        const dz=(j-1.5)*l*.27;
        box(g,m.dark,u+side*r*.80,y+.065,z+dz,.06,.045,.086);
        if(j%3!==1)box(g,m.window,u+side*r*.84,y+.068,z+dz,.014,.012,.050);
      }
      rod(g,m.edge,[u*.96,y+.064,z+l*.43],[u*1.035,y+.04,z-l*.43],.014,6);
      for(let j=0;j<7;j++){
        const offset=(j-3)*l*.17;
        const rr=r*Math.sqrt(Math.max(.15,1-(offset/l)**2));
        rod(g,m.edge,[u-side*rr*.35,y+rr*.53,z+offset],[u+side*rr*.70,y+rr*.44,z+offset+l*.028],.009,5);
      }
    });
    for(const z of [-2.93,-2.32,-1.7,-1.12,-.30,.38,1.04,1.72,2.35]){
      markerLamps(g,p,z,side,6,.068,m.window,m.dark);
    }
    const x=side*.62;
    engine(g,m,x,.14,-3.95,.225,.48);
    engine(g,m,side*.91,-.22,-3.77,.188,.50);
    engine(g,m,side*.33,-.35,-4.06,.22,.51);
    ell(g,m.gray,side*.57,-.34,-3.60,.31,.38,.55);
  }
  const dorsal=[[-2.63,.64,.18,.58],[-2.05,.57,.24,.75],[-1.1,.56,.22,.73],[-.46,.46,.17,.64],[.18,.32,.12,.60],[1.31,.37,.19,.49],[2.09,.28,.10,.45],[2.53,.22,.12,.41]];
  dorsal.forEach(([z,w,h,y],i)=>{
    ell(g,i===2?m.bronze:m.pale,Math.sin(i*1.8)*.16,y,z,w,h,.33+(i%4)*.094);
    for(let j=0;j<6;j++){
      const x=(j-2.5)*w*.25;
      if(j%3!==0)box(g,m.window,x,y+.07,z+.27,.045,.016,.023);
    }
  });
  engine(g,m,0,.11,-4.20,.235,.53);
  return pack(g);
}

function buildHand(){
  const g=new T.Group();
  const m={base:mat(0x53565c,.78),pale:mat(0x73757b,.72,.34),gray:mat(0x4c5158,.76),dark:mat(0x1b2025,.79),edge:mat(0x30353b,.73,.37),
    gold:mat(0x947844,.81),ash:mat(0x777164,.88),engine:light(0x82b4d2,.84),window:light(0xcfb076,.64)};
  const p=[[-4.22,.55,.31,-.065],[-3.99,.84,.52,-.09],[-3.60,1.03,.59,-.09],[-3.05,1.05,.63,-.06],[-2.16,.92,.66,-.05],[-1.5,.74,.47,-.03],[-.96,.60,.46,0],[-.13,.58,.45,.01],[.53,.68,.45,.02],[1.21,.91,.51,.025],[1.98,1.13,.47,.02],[2.79,1.05,.36,.005],[3.51,.78,.25,-.01],[4.02,.41,.16,-.04],[4.34,.15,.075,-.08],[4.38,.02,.02,-.09]];
  const shell=refine(p,7);
  hull(g,m.base,shell,64);
  const shellPlates=[m.base,mat(0x51565d,.79),mat(0x5b5d62,.77),mat(0x585c63,.80),m.base];
  patches(g,shell,shellPlates,-4.08,4.14,33,19,3914);
  for(const a of [.19,.55,.86,1.27,1.87,2.29,2.68,3.02,3.57,4.14,4.63,5.18,5.69]){
    tracer(g,shell,m.edge,-3.85,3.99,a,.010,33,.035);
    for(let j=0;j<16;j++){
      const z=-3.78+j*.48, da=.055+.02*(j%4);
      surface(g,j%5?m.edge:m.ash,shell,[z,z+.020+(j%3)*.016],a-.038,a+da,3,.043);
      if((j+a*10)%3<.8)surface(g,m.window,shell,[z+.035,z+.058],a+.008,a+.026,2,.044);
    }
  }
  for(const a of [.37,1.11,2.08,2.78,3.8,5.56]){
    for(const z of [-3.41,-2.82,-1.88,-.82,.71,1.50,2.19])serviceBay(g,shell,m,z,a,.224);
  }
  for(const s of [-1,1]){
    const a=s>0?.04:Math.PI-.16;
    surface(g,m.gold,shell,Array.from({length:65},(_,i)=>-3.92+i*8.02/64),a+.017,a+.111,5,.053);
    for(let i=0;i<14;i++){
      const z=-3.62+i*.245,[x,y]=coord(p,z,s>0?-.25:Math.PI+.25,.062);
      box(g,i%3===1?m.ash:m.dark,x,y,z,.086,.108,.144);
      if(i%2===0)box(g,m.window,x+s*.05,y+.015,z,.017,.024,.067);
    }
    for(const z of [1.00,1.49,1.96,2.45,2.94,3.42]){
      const x=s*coord(p,z,.56,.035)[0],y=coord(p,z,.56,.035)[1];
      box(g,m.edge,x,y,z,.145,.072,.27);
      rod(g,m.pale,[x,y+.04,z-.115],[x,y+.04,z+.115],.019);
    }
    for(const [x,y,z,r] of [[.71,.15,-4.17,.25],[.41,-.29,-4.26,.20]]){
      engine(g,m,s*x,y,z,r,1.00);
    }
    const rail=box(g,m.pale,s*.86,-.06,-2.48,.19,.58,1.31);rail.rotation.y=s*-.16;
    rod(g,m.edge,[s*.83,.39,-3.42],[s*.64,.38,-1.91],.059);
    rod(g,m.ash,[s*.90,.21,-3.30],[s*.63,.19,-1.38],.034);
  }
  engine(g,m,0,.20,-4.25,.266,1.00);
  const belly=[[-3.48,.48,.22,-.22],[-2.58,.54,.46,-.29],[-1.84,.48,.37,-.32],[-.92,.39,.30,-.40],[-.10,.35,.28,-.39],[.70,.43,.22,-.30],[1.73,.64,.13,-.32],[2.52,.55,.13,-.23],[3.67,.22,.08,-.11],[4.19,.05,.028,-.13]];
  const keel=refine(belly,5);
  hull(g,m.gray,keel,38);patches(g,keel,[m.gray,m.base,shellPlates[1]],-3.33,3.86,19,13,17);
  for(const a of [3.8,4.48,4.88,5.50])tracer(g,keel,m.edge,-3.22,3.64,a,.013,25);
  for(const z of [-2.52,-1.88,-1.2,-.63,.04,.66])serviceBay(g,keel,m,z,Math.PI*1.51,.28);
  // Slanted dorsal observation structure, stacked decks, inset wraparound bridge.
  const tower=[[-2.88,.37,.35,.42],[-2.60,.40,.49,.50],[-2.36,.34,.69,.57],[-1.97,.29,.64,.51],[-1.68,.21,.42,.40],[-1.53,.09,.17,.28]];
  hull(g,m.pale,refine(tower,4),30);patches(g,tower,[m.gray,m.base,m.pale],-2.78,-1.62,10,12,998);
  const top=box(g,m.gray,0,1.23,-2.48,.53,.14,.76);top.rotation.x=-.12;
  box(g,m.gold,0,1.30,-2.44,.47,.067,.58);
  box(g,m.dark,0,1.22,-2.08,.43,.065,.037);
  for(let i=0;i<6;i++)box(g,m.window,-.173+i*.067,1.225,-2.055,.044,.018,.012);
  rod(g,m.ash,[0,1.30,-2.64],[0,1.63,-2.83],.018);
  for(let j=0;j<15;j++){
    const z=-1.48+j*.294,y=coord(p,z,Math.PI/2,.05)[1];
    box(g,j%4===0?m.gold:m.pale,0,y,z,.16,.046,.146);
    box(g,m.dark,.26,y-.035,z,.088,.042,.199);
  }
  return pack(g);
}

export const ships={
  'tantive-iv':{
    id:'tantive-iv',serial:'015',name:'Tantive IV',rowLabel:'Tantive IV',short:'TANTIVE IV',type:'Corveta',length:'126,68 m',
    context:['Origem','Alderaan'],summary:'A corveta de Leia levou os planos da Estrela da Morte de Scarif ao início de Uma Nova Esperança.',
    official:'https://www.starwars.com/databank/tantive-iv',home:[10,7.2,13],target:[0,0,.02],build:buildTantive,
    poster:'<g fill="#9b978e" stroke="#e3ddc9" stroke-width="2"><path d="M94 151h76v18h148v-20h52l19 15v32l-19 15h-52v-20H170v18H94l-26-13v-31z"/><path fill="#865348" d="M324 161h59v7h-59zM324 191h59v7h-59z"/><path fill="#2c3236" d="M74 168h69v8H74zM74 183h69v8H74zM74 198h69v7H74z"/></g>',
    story:['A corveta de Alderaan',[
      ['01 / Função','Missões públicas e secretas','Bail Organa e Leia usaram a nave em missões diplomáticas do Senado e em operações da Aliança Rebelde.'],
      ['02 / Episódio IV','Planos da Estrela da Morte','Depois de receber os planos transmitidos em Scarif, a corveta foi interceptada por Darth Vader sobre Tatooine.'],
      ['03 / Legado','De volta à frota','Leia recuperou a nave anos mais tarde. O Databank registra a sua destruição na batalha de Exegol.'],
    ]],
    points:[
      {id:'tantive-ponte',title:'Ponte transversal',anchor:[.92,.37,3.79],offset:[3,3.1,5],body:'A proa alarga para os lados. No modelo, as janelas seguem a borda dianteira dessa travessa.'},
      {id:'tantive-corredor',title:'Seção central',anchor:[.40,.24,1.30],offset:[4,2.8,3.8],body:'O casco estreito conecta a ponte ao bloco de propulsão. As bandas e juntas interrompem o perfil cilíndrico.'},
      {id:'tantive-motores',title:'Banco de motores',anchor:[.86,.58,-4.42],offset:[3,2.1,-5.2],body:'Onze bocais individuais formam o bloco de propulsão. O modelo preserva as três fileiras e as braçadeiras entre os motores.'},
    ],
  },
  'home-one':{
    id:'home-one',serial:'016',name:'Home One',rowLabel:'Home One',short:'HOME ONE',type:'Cruzador Mon Calamari',length:'1.200 m',
    context:['Origem','Mon Cala'],summary:'Nave de exploração convertida em capitânia, a bordo da qual Ackbar liderou a frota rebelde em Endor.',
    official:'https://www.starwars.com/databank/home-one',home:[11,7.2,12.4],target:[0,0,.01],build:buildHome,
    poster:'<g stroke="#d6c5ad" stroke-width="2"><path fill="#7a7367" d="M66 183c25-43 83-49 132-48 78 1 125 10 178 30l26 15-27 17c-64 23-119 27-177 24-43-1-103-3-132-38z"/><g fill="#968370"><ellipse cx="163" cy="158" rx="29" ry="15"/><ellipse cx="204" cy="151" rx="26" ry="14"/><ellipse cx="240" cy="164" rx="26" ry="11"/><ellipse cx="160" cy="205" rx="36" ry="15"/><ellipse cx="261" cy="202" rx="38" ry="13"/></g></g>',
    story:['De exploração a capitânia',[
      ['01 / Origem','Uma nave civil','O cruzador Mon Calamari foi construído para exploração civil e depois adaptado para a frota rebelde.'],
      ['02 / Episódio VI','A batalha de Endor','A Home One serviu como capitânia do almirante Ackbar e centro de comando da frota rebelde durante a batalha.'],
      ['03 / Legado','A Nova República','Depois da guerra, a nave passou a servir como capitânia da frota da Nova República.'],
    ]],
    points:[
      {id:'home-dorso',title:'Volumes dorsais',anchor:[.10,.98,-1.14],offset:[2.9,4.0,3.4],body:'Volumes de alturas diferentes quebram a linha do dorso. De cima, seus contornos acompanham a curvatura do casco.'},
      {id:'home-placas',title:'Blindagem do casco',anchor:[1.58,.33,-1.60],offset:[4.8,2.6,3.0],body:'A nave recebeu blindagem reforçada na adaptação militar. No modelo, placas irregulares acompanham o casco arredondado.'},
      {id:'home-popa',title:'Propulsão traseira',anchor:[.62,.12,-4.11],offset:[2.5,2.3,-4.9],body:'A popa abre espaço para vários bocais agrupados. Observe como eles se encaixam nos volumes arredondados.'},
    ],
  },
  'invisible-hand':{
    id:'invisible-hand',serial:'017',name:'Invisible Hand',rowLabel:'Invisible Hand',short:'INVISIBLE HAND',type:'Capitânia separatista',length:'Não informado',
    context:['Facção','Separatistas'],summary:'A capitânia de Grievous durante o ataque a Coruscant, onde Palpatine foi mantido prisioneiro.',
    official:'https://www.starwars.com/databank/invisible-hand',home:[10.4,7.4,13],target:[0,0,.14],build:buildHand,
    poster:'<g fill="#63646b" stroke="#acaaa8" stroke-width="2"><path d="M71 160l68-9 37 13 53 1 38-15 61 6 69 24-69 26-58 6-40-14h-56l-41 14-62-11z"/><path d="M134 161l-6-33 25-21 28 11 5 45" fill="#88838a"/><path d="M78 177l60-8 38 11 63 2 43-11 78 8" stroke="#b49653" stroke-width="5" fill="none"/></g>',
    story:['Uma capitânia sobre Coruscant',[
      ['01 / Função','Comando separatista','O general Grievous liderou da Invisible Hand o ataque separatista a Coruscant.'],
      ['02 / Episódio III','Resgate a bordo','Anakin e Obi-Wan entraram na nave para resgatar o chanceler Palpatine, capturado durante o ataque.'],
      ['03 / Curiosidade','Um pouso em duas partes','Com a nave se partindo, Anakin conseguiu pousar a seção dianteira em Coruscant.'],
    ]],
    points:[
      {id:'hand-torre',title:'Torre de observação',anchor:[.15,1.39,-2.31],offset:[3.3,3.2,4.9],body:'A estrutura elevada interrompe o perfil baixo. O modelo diferencia o painel iluminado da moldura metálica.'},
      {id:'hand-proa',title:'Proa afilada',anchor:[.65,.28,2.94],offset:[3.1,3.0,4.5],body:'A seção dianteira se estreita em direção ao nariz. Faixas ocres e placas cinza acompanham seu contorno.'},
      {id:'hand-popa',title:'Núcleo de propulsão',anchor:[.56,.04,-4.34],offset:[2.9,2.4,-5.05],body:'Vistos pela traseira, os bocais têm anéis externos e ressaltos que os separam da fuselagem escura.'},
    ],
  },
};
