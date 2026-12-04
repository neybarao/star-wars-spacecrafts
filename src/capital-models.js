import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU=Math.PI*2;
const rand=(seed)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let metalMap;
function surfaceMap(){
  if(typeof document==='undefined')return null;
  if(metalMap)return metalMap;
  const c=document.createElement('canvas'); c.width=c.height=512;
  const g=c.getContext('2d'); if(!g)return null;
  const n=rand(72);g.fillStyle='#e0dfdb';g.fillRect(0,0,512,512);
  for(let i=0;i<280;i++){
    const x=n()*512,y=n()*512,w=5+n()*66,h=2+n()*25;
    g.fillStyle=i%5?'rgba(53,49,44,.055)':'rgba(248,247,240,.24)';
    g.fillRect(x,y,w,h);
    g.fillStyle='rgba(62,56,49,.075)';g.fillRect(x,y+h,w,.9);
  }
  for(let i=0;i<1500;i++){
    g.strokeStyle=i%4?'rgba(41,36,27,.09)':'rgba(255,252,244,.16)';
    const x=n()*512,y=n()*512;g.beginPath();g.moveTo(x,y);g.lineTo(x+1+n()*15,y+n()*.9);g.stroke();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return metalMap=t;
}
function palette(base,trim,accent,engine){
  const metal=(c,r=.80,m=.32)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:surfaceMap()});
  const color=new T.Color(base);
  return {
    base:metal(base), trim:metal(trim,.71,.42), accent:metal(accent,.84,.22), recess:metal(0x1e282f,.88,.28),
    pipe:metal(0x525b60,.68,.43), window:metal(0x283d4a,.36,.2),
    blemish:metal(0x625e55,.88,.17),
    plates:[.73,.84,.92,1.04,1.11,1.19].map(x=>metal(color.clone().multiplyScalar(x))),
    light:new T.MeshStandardMaterial({color:engine,emissive:engine,emissiveIntensity:.95,roughness:.57}),
    port:new T.MeshStandardMaterial({color:0x8ca1b0,emissive:0x526575,emissiveIntensity:.30,roughness:.74})
  };
}
function add(parent,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;
}
const box=(s,m,x,y,z,w,h,d)=>add(s,new T.BoxGeometry(w,h,d),m,x,y,z);
const pipe=(s,m,x,y,z,rf,rr,d,n=20)=>{
  const o=add(s,new T.CylinderGeometry(rf,rr,d,n),m,x,y,z);o.rotation.x=Math.PI/2;return o;
};
const ring=(s,m,x,y,z,r,t,n=24)=>add(s,new T.TorusGeometry(r,t,6,n),m,x,y,z);
function geo(pos,index,uv){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(index)g.setIndex(index);g.computeVertexNormals();return g;
}
function batch(ship){
  const batches=new Map();
  for(const o of [...ship.children]){
    if(!o.isMesh||o.userData.occluder)continue;
    o.updateMatrix();
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g.applyMatrix4(o.matrix);
    if(!batches.has(o.material))batches.set(o.material,[]);
    batches.get(o.material).push([o,g]);
  }
  for(const [m,items] of batches){
    const g=mergeGeometries(items.map(x=>x[1]));
    if(g){for(const [o] of items){ship.remove(o);o.geometry.dispose();}add(ship,g,m);}
    for(const [,copy] of items)copy.dispose();
  }
  return ship;
}
// Every hull plan is an individually authored sectional loft. Shared methods
// only supply plate seams, azimuthal engine rings and low-draw-call batching.
function loft(s,m,sections){
  const p=[],uv=[],idx=[];
  for(const [z,w,y,top,bottom] of sections){
    const profile=[[-w,y],[0,y+top],[w,y],[w*.985,y-.14],[0,y-bottom],[-w*.985,y-.14]];
    profile.forEach(([x,v],j)=>{p.push(x,v,z);uv.push(j/5,(z+4.5)/9);});
  }
  const last=(sections.length-1)*6;
  for(let i=0;i<last;i+=6)for(let j=0;j<6;j++){
    const a=i+j,b=i+(j+1)%6;idx.push(a,a+6,b,b,a+6,b+6);
  }
  for(let j=1;j<5;j++){idx.push(0,j,j+1,last,last+j+1,last+j);}
  const g=geo(p,idx,uv), flat=g.toNonIndexed();
  g.dispose();flat.computeVertexNormals();
  const hull=add(s,flat,m);hull.userData.occluder=true;return hull;
}
function planeAt(sections,z){
  let i=0;while(i<sections.length-2&&sections[i+1][0]<z)i++;
  const a=sections[i],b=sections[i+1],k=T.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1);
  return a.map((v,j)=>v+(b[j]-v)*k);
}
const deckY=(sections,x,z,side=1)=>{
  const [,w,y,t,b]=planeAt(sections,z);
  return side>0?y+t*Math.max(0,1-Math.abs(x)/w):y-b*Math.max(0,1-Math.abs(x)/w)-.11*Math.min(1,Math.abs(x)/w);
};
function plate(s,m,sec,x,z,w,l,side=1,depth=.009){
  const coords=[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]];
  const positions=coords.flatMap(([xx,zz])=>[xx,deckY(sec,xx,zz,side)+side*depth,zz]);
  add(s,geo(positions,side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3],[0,0,1,0,1,1,0,1]),m);
}
function skin(s,m,sec,seed,step=.22,skip=()=>false){
  const n=rand(seed);
  const [,rear]=sec[0];
  for(const side of [-1,1]){
    for(let z=sec[0][0]+.20;z<sec.at(-1)[0]-.16;z+=step){
      const wide=Math.min(planeAt(sec,z-step*.49)[1],planeAt(sec,z+step*.49)[1]);
      const pitch=wide>2.2?.235:wide>1.1?.156:.105;
      for(let x=-wide+pitch;x<wide-pitch*.62;x+=pitch){
        const j=x+(n()-.5)*pitch*.27;
        if(skip(j,z,side))continue;
        plate(s,m.plates[Math.floor(n()*m.plates.length)],sec,j,z,pitch*(.79+n()*.13),step*(.83+n()*.12),side);
        if(n()<.10){
          plate(s,n()>.25?m.pipe:m.blemish,sec,j,z+step*.17,pitch*.32,step*.12,side,.017);
        }
      }
    }
  }
  for(let z=sec[0][0]+.095;z<sec.at(-1)[0]-.16;z+=.115){
    const [,w,y]=planeAt(sec,z);
    const ratio=1-w/rear;
    for(const sign of [-1,1]){
      const node=box(s,n()<.18?m.trim:m.recess,sign*(w-.01),y-.055,z,.042,.085+.07*n(),.043+.041*n());
      node.rotation.y=sign*(.21+.1*ratio);
      if(n()<.10)box(s,m.port,sign*(w+.014),y-.04,z,.01,.011,.028);
    }
  }
}
// Face-aligned bevels: dark seams separate plates without forcing a high-contrast texture.
function fittedSlab(s,m,sec,x,z,w,l,h,side=1){
  const positions=[],uv=[],n=8;
  const outline=[[-.50,-.42],[-.40,-.50],[.40,-.50],[.50,-.42],[.50,.42],[.40,.50],[-.40,.50],[-.50,.42]];
  for(let tier=0;tier<3;tier++){
    const f=tier===2?.91:1;
    for(let j=0;j<n;j++){
      const [u,v]=outline[j],xx=x+u*w*f,zz=z+v*l*f;
      positions.push(xx,deckY(sec,xx,zz,side)+side*(tier===0?.014:tier===1?h*.73:h),zz);
      uv.push(u+.5,v+.5);
    }
  }
  const idx=[];
  for(let t=0;t<2;t++)for(let j=0;j<n;j++){
    const a=t*n+j,b=t*n+(j+1)%n;
    idx.push(a,a+n,b,b,a+n,b+n);
  }
  for(let j=1;j<n-1;j++)idx.push(2*n,2*n+j+1,2*n+j);
  if(side<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
  const raw=geo(positions,idx,uv),flat=raw.toNonIndexed();raw.dispose();flat.computeVertexNormals();
  return add(s,flat,m);
}
function serviceRun(s,m,sec,z0,z1,ratio,side,seed){
  const n=rand(seed);
  for(let z=z0;z<z1;z+=.207){
    const w=Math.min(planeAt(sec,z-.11)[1],planeAt(sec,z+.11)[1]);
    for(const sign of [-1,1]){
      const x=sign*w*ratio,y=deckY(sec,x,z,side);
      const bw=Math.min(.26,w*.26),len=.12+n()*.038;
      fittedSlab(s,m.recess,sec,x,z,bw*1.10,len*1.17,.032,side);
      fittedSlab(s,m.plates[Math.floor(n()*6)],sec,x+sign*bw*.14,z,bw*.66,len,.046,side);
      for(let j=0;j<3;j++){
        const v=z+(j-1)*.035,xx=x-sign*bw*.36;
        box(s,j===2?m.trim:m.pipe,xx,deckY(sec,xx,v,side)+side*.049,v,bw*.23,.022,.017);
      }
      if(n()<.37)box(s,m.trim,x,y+side*.064,z-len*.24,bw*.21,.026,.045);
    }
  }
}
function engine(s,m,x,y,z,r){
  pipe(s,m.pipe,x,y,z-.035,r*.89,r*1.15,.28);
  pipe(s,m.recess,x,y,z-.187,.97*r,.93*r,.084);
  ring(s,m.trim,x,y,z-.231,.92*r,r*.069);
  ring(s,m.pipe,x,y,z-.24,.71*r,r*.04);
  pipe(s,m.light,x,y,z-.224,.61*r,.61*r,.04,28);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    const xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;
    const rib=box(s,m.pipe,xx,yy,z-.10,r*.17,r*.11,.19);rib.rotation.z=a;
    const vane=box(s,i%4===0?m.trim:m.recess,x+Math.cos(a)*r*.732,y+Math.sin(a)*r*.732,z-.246,r*.23,r*.045,.044);vane.rotation.z=a;
    if(i%4===0)pipe(s,m.trim,xx,yy,z-.195,r*.056,r*.056,.029,8);
  }
}
function city(s,m,pieces,seed){
  const n=rand(seed);
  for(const [x,z,w,l,h,ridge] of pieces){
    box(s,m.recess,x,ridge+h*.35,z,w*1.018,h*.71,l*1.015);
    box(s,m.base,x,ridge+h*.60,z,w,h*.8,l);
    box(s,m.trim,x,ridge+h*.99,z,w*.97,.035,l*.96);
    for(let j=z-l*.43;j<z+l*.45;j+=.095){
      for(const sign of [-1,1]){
        box(s,n()>.53?m.trim:m.pipe,x+sign*w*.492,ridge+h*.63,j,.027,.034+.025*n(),.035+.024*n());
        if(n()>.82)box(s,m.port,x+sign*w*.51,ridge+h*.71,j,.006,.009,.018);
      }
      if(n()<.59){
        const xx=x+(n()-.5)*w*.68;
        box(s,n()>.25?m.plates[Math.floor(n()*m.plates.length)]:m.recess,xx,ridge+h+.025,j,.049+n()*.13,.028+n()*.066,.048+n()*.13);
      }
    }
  }
}
function crown(s,m,x,y,z,w=1.1){
  box(s,m.recess,x,y,z,w*.26,.40,.30);
  box(s,m.base,x,y+.18,z-.04,w*.48,.15,.33);
  box(s,m.base,x,y+.31,z+.025,w,.165,.275);
  box(s,m.window,x,y+.34,z+.17,w*.76,.049,.017);
  for(let i=0;i<9;i++)box(s,m.trim,x+(i-4)*w*.076,y+.34,z+.181,.013,.054,.008);
  for(const sign of [-1,1]){
    const xx=x+sign*w*.35;
    box(s,m.pipe,xx,y+.426,z-.035,.105,.072,.111);
    const dome=add(s,new T.IcosahedronGeometry(.104,1),m.trim,xx,y+.51,z-.035);
    dome.userData.occluder=true;
  }
}
function hangar(s,m,x,y,z,w,l){
  box(s,m.recess,x,y+.049,z,w,.063,l);
  box(s,m.pipe,x,y+.036,z,w*.75,.025,l*.77);
  for(const j of [-1,1]){
    // Raised outer lip, intermediate sill and recessed interior framing.
    box(s,m.trim,x+j*w*.514,y-.038,z,.090,.115,l*1.035);
    box(s,m.pipe,x+j*w*.458,y-.005,z,.039,.094,l*.93);
    box(s,m.recess,x+j*w*.413,y+.019,z,.023,.096,l*.80);
    box(s,m.trim,x,y-.043,z+j*l*.516,w,.107,.056);
    box(s,m.pipe,x,y-.008,z+j*l*.467,w*.86,.109,.042);
    for(let a=-l*.43;a<l*.45;a+=.102){
      box(s,m.trim,x+j*w*.437,y-.006,z+a,.069,.083,.035);
      box(s,m.port,x+j*w*.398,y-.012,z+a,.031,.013,.022);
    }
    for(let a=0;a<5;a++)box(s,m.plates[3],x+j*(.06+a*.071)*w,y+.024,z,.013,.013,l*.69);
  }
}

function imperial(){
  const s=new T.Group(),m=palette(0x939b9d,0xb0b8b5,0x717a7d,0x80b6e8);
  const sec=[[-4.02,2.64,0,.50,.50],[-3.63,2.71,0,.58,.48],[-2.88,2.47,0,.60,.43],[-1.43,1.96,0,.51,.39],[1.14,1.13,0,.39,.24],[4.23,.035,0,.059,.07]];
  loft(s,m.base,sec);skin(s,m,sec,985,.205,(x,z,side)=>side<0&&Math.abs(x)<.50&&z>-.36&&z<1.22);
  city(s,m,[[0,-2.06,2.91,2.70,.175,.38],[0,-2.34,2.47,2.24,.19,.55],[0,-2.57,1.98,1.90,.21,.74],[0,-2.66,1.46,1.54,.23,.92],[0,-2.87,.88,.94,.153,1.14]],104);
  crown(s,m,0,1.39,-2.94,1.34);
  for(const x of [-2.34,-1.23,0,1.23,2.34]){
    engine(s,m,x,Math.abs(x)>2?-.08:.04,-4.01,Math.abs(x)<1.3?.42:.218);
  }
  hangar(s,m,0,-.455,.33,1.04,1.67);
  serviceRun(s,m,sec,-2.89,2.67,.73,1,891);
  serviceRun(s,m,sec,-3.04,1.78,.67,-1,624);
  for(const q of [-1,1]){
    for(let z=-2.98;z<-.43;z+=.323){
      const w=planeAt(sec,z)[1],x=q*w*.56;
      fittedSlab(s,m.base,sec,x,z,.27,.20,.062);fittedSlab(s,m.trim,sec,x+q*.044,z,.16,.123,.078);
      const y=deckY(sec,x,z)+.085;
      for(let i=0;i<4;i++)box(s,m.recess,x+(i-1.5)*.027,y,z-.04,.014,.012,.055);
    }
  }
  for(const q of [-1,1])for(let i=0;i<11;i++){
    const z=-2.75+i*.197,w=planeAt(sec,z)[1];
    const x=q*(w-.42);
    box(s,m.pipe,x,deckY(sec,x,z)+.032,z,.16,.064,.082);
    box(s,m.trim,x,deckY(sec,x,z)+.066,z,.085,.026,.067);
  }
  return batch(s);
}
function executor(){
  const s=new T.Group(),m=palette(0x6c7784,0x89969f,0x616b73,0xd87b65);
  const sec=[[-4.32,1.42,0,.31,.48],[-4.12,1.75,0,.34,.49],[-3.30,2.53,0,.34,.45],[-2.23,2.13,0,.31,.39],[.54,1.17,0,.25,.27],[4.43,.021,0,.035,.045]];
  loft(s,m.base,sec);skin(s,m,sec,30,.154);
  const n=rand(650);
  city(s,m,[[0,-2.1,1.56,3.29,.18,.28],[0,-2.2,1.22,2.71,.16,.44],[0,-2.59,.83,1.54,.153,.63],[0,-2.97,.54,.54,.14,.78]],84);
  // A continuous engineering avenue with deliberate lanes, stepped blocks
  // and narrow shadow gaps instead of random speckle scattered across the shell.
  const blueGrey=[m.base,m.pipe,m.plates[1],m.plates[3],m.plates[4],m.trim];
  for(let z=-3.71;z<2.36;z+=.173){
    const width=Math.min(1.72,planeAt(sec,z)[1]*1.38);
    if(z>-.29)fittedSlab(s,m.recess,sec,0,z,Math.min(.124,width*.17),.167,.029);
    for(const side of [-1,1]){
      for(let row=0;row<3;row++){
        const x=side*width*(.105+row*.138);
        if(z>1.42&&row===2)continue;
        const g=deckY(sec,x,z),h=.050+n()*(z<-.46?.105:.065),w=Math.min(.115+n()*.065,width*.128);
        const l=.077+n()*.053;
        box(s,m.recess,x,g+h*.31,z,w*1.06,h*.63,l*1.06);
        box(s,blueGrey[Math.floor(n()*blueGrey.length)],x,g+h*.70,z,w,h*.69,l);
        if(row<2&&Math.round(z/.173)%4===0){
          box(s,m.trim,x+side*.013,g+h*1.13,z-.013,w*.61,h*.22,l*.74);
          box(s,m.port,x+side*w*.51,g+h*.58,z-.019,.007,.009,.025);
        }
        if(row===0)box(s,m.pipe,x,deckY(sec,x,z,-1)-.080,z,.10+n()*.09,.092+n()*.074,.116);
      }
    }
  }
  for(const z of [-3.76,-3.34,-2.85,-2.37,-1.87,-1.35,-.82,-.31]){
    for(const side of [-1,1]){
      const x=side*Math.min(.90,planeAt(sec,z)[1]*.66);
      const y=deckY(sec,x,z)+.028;
      box(s,m.pipe,x,y+.025,z,.16,.068,.24);
      for(let i=0;i<5;i++)box(s,i%2?m.pipe:m.trim,x+side*.023,y+.064,z+(i-2)*.036,.105,.020,.015);
    }
  }
  serviceRun(s,m,sec,-3.50,1.35,.75,-1,375);
  crown(s,m,0,1.01,-3.02,.79);
  // Thirteen red thrusters are laid across three engineering tiers.
  [[5,.36,.12],[5,.33,-.20],[3,.32,-.49]].forEach(([count,gap,y],tier)=>{
    for(let i=0;i<count;i++){
      const x=(i-(count-1)*.5)*gap;
      engine(s,m,x,y,-4.31+Math.abs(x)*.32,.138+(tier===1?.018:0));
    }
  });
  return batch(s);
}
function venator(){
  const s=new T.Group(),m=palette(0x9aa4a6,0xb2bdbe,0x813c3c,0x84c2ed);
  const sec=[[-4.02,1.68,0,.37,.40],[-3.58,2.19,0,.44,.45],[-2.64,2.34,0,.49,.42],[-1.89,1.59,0,.44,.34],[-.94,1.61,0,.42,.32],[1.01,1.06,0,.30,.22],[4.25,.037,0,.028,.027]];
  loft(s,m.base,sec);skin(s,m,sec,221,.202,(x,z,side)=>side>0&&Math.abs(x)<.45&&z<3.19);
  for(let z=-2.40;z<3.23;z+=.095){
    const w=Math.min(.38,planeAt(sec,z)[1]*.48);
    plate(s,m.recess,sec,0,z,w*1.02,.097,1,.016);
    if(Math.round(z/.095)%2===0)fittedSlab(s,m.pipe,sec,0,z,w*.58,.141,.035);
    for(const q of [-1,1]){
      plate(s,m.accent,sec,q*w*.69,z,w*.43,.097,1,.015);
      const x=q*w*.93;
      fittedSlab(s,m.trim,sec,x,z,.040,.091,.051);
      if(Math.round(z/.095)%4===0){
        fittedSlab(s,m.pipe,sec,q*w*1.09,z,.078,.094,.061);
        plate(s,m.recess,sec,q*w*1.1,z,.039,.037,1,.064);
      }
      if(Math.round(z/.095)%3===0)plate(s,m.port,sec,q*w*.31,z,.020,.029,1,.024);
    }
  }
  for(const q of [-1,1]){
    city(s,m,[[q*.58,-2.55,.75,1.54,.18,.32],[q*.53,-2.65,.53,1.14,.25,.51],[q*.53,-2.81,.39,.67,.32,.76]],72+q);
    const x=q*.52;
    box(s,m.recess,x,1.09,-2.85,.42,.15,.34);
    box(s,m.base,x,1.19,-2.83,.60,.14,.33);
    box(s,m.window,x,1.206,-2.659,.45,.043,.014);
    for(let i=0;i<6;i++)box(s,m.trim,x-.18+i*.073,1.207,-2.65,.012,.043,.012);
    for(let i=0;i<4;i++)engine(s,m,q*(.25+i*.38),i===3?-.14:.0,-4.00+(i===3?.16:0),[.27,.20,.165,.128][i]);
    for(let z=-3.61;z<-.96;z+=.12){
      const w=planeAt(sec,z)[1],xx=q*w*.63;
      plate(s,m.accent,sec,xx,z,.17,.11,1,.018);
    }
  }
  hangar(s,m,0,-.355,.49,.58,1.01);
  serviceRun(s,m,sec,-1.50,2.67,.66,1,92);
  serviceRun(s,m,sec,-3.01,1.63,.67,-1,882);
  return batch(s);
}
const direction=new T.Vector3(.28,.54,.795).normalize();
function stationMap(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=1536;c.height=768;
  const ctx=c.getContext('2d');if(!ctx)return null;
  const n=rand(14301);ctx.fillStyle='#7e8586';ctx.fillRect(0,0,c.width,c.height);
  for(let y=0,row=0;y<768;y+=8,row++){
    const cos=Math.max(.56,Math.sin(y/768*Math.PI));
    for(let x=-((row%3)*6)-n()*8;x<1536;){
      const w=(9+n()*22)/cos, district=4.4*Math.sin(x*.024+y*.018)+3.8*Math.cos(x*.008-y*.034);
      const v=123+Math.floor(n()*15+district);
      ctx.fillStyle='rgb('+v+','+(v+3)+','+(v+4)+')';
      ctx.fillRect(x+.36,y+.42,w-.63,7.64);
      if(n()<.51){ctx.fillStyle='rgba(35,44,49,.23)';ctx.fillRect(x+2,y+2,1+n()*4,.8+n()*1.4);}
      if(n()<.19){ctx.fillStyle='rgba(245,231,190,.40)';ctx.fillRect(x+w*.63,y+5,.8,.9);}
      if(n()<.34){ctx.fillStyle='rgba(240,242,235,.13)';ctx.fillRect(x+1.3,y+7,w*.65,.43);}
      x+=w;
    }
  }
  for(let j=0;j<160;j++){
    const x=n()*1536,y=n()*768,h=1+n()*3;
    ctx.fillStyle='rgba(34,45,52,.14)';ctx.fillRect(x,y,n()*14,h);
  }
  ctx.fillStyle='#465259';ctx.fillRect(0,380,1536,8);
  for(let x=0;x<1536;x+=10){
    ctx.fillStyle=x%30?'#6b777b':'#939f9f';ctx.fillRect(x+2,383.5,5.4,1.35);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function station(){
  const s=new T.Group(),m=palette(0x7f888b,0x9ba6a6,0x7b8589,0x88abc7);
  const radius=4.16,dishLimit=.292,dishDepth=.73;
  const dishOffset=(a)=>a<dishLimit?dishDepth*(1-(a/dishLimit)**2):0;
  const hull=new T.SphereGeometry(radius,224,144), p=hull.getAttribute('position'), norm=new T.Vector3(),
    color=new T.Color(),colors=[];
  for(let i=0;i<p.count;i++){
    norm.set(p.getX(i),p.getY(i),p.getZ(i)).normalize();
    const angle=Math.acos(T.MathUtils.clamp(direction.dot(norm),-1,1));
    const trench=Math.abs(norm.y);
    let r=radius;
    if(trench<.026)r-=.176*(1-T.MathUtils.smoothstep(trench,.013,.026));
    r-=dishOffset(angle);
    p.setXYZ(i,norm.x*r,norm.y*r,norm.z*r);
    const v=1+.023*Math.sin(i*7.572)+.031*Math.sin(norm.x*54+norm.z*47);
    color.setRGB(v,v,v);colors.push(color.r,color.g,color.b);
  }
  hull.setAttribute('color',new T.Float32BufferAttribute(colors,3));hull.computeVertexNormals();
  const paint=stationMap();
  const surface=new T.MeshStandardMaterial({color:paint?0xe3e7e8:0x859097,map:paint,roughness:.89,metalness:.23,vertexColors:true});
  const mesh=add(s,hull,surface);mesh.userData.occluder=true;
  const facing=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),direction);
  const placeRing=(m,radius,t,z)=>{
    const c=direction.clone().multiplyScalar(z);
    const o=ring(s,m,c.x,c.y,c.z,radius,t,64);o.quaternion.copy(facing);
  };
  const ringAt=(material,a,thickness,extra=.010)=>{
    const r=radius-dishOffset(a);
    placeRing(material,r*Math.sin(a),thickness,r*Math.cos(a)+extra);
  };
  ringAt(m.trim,.290,.024);
  ringAt(m.recess,.281,.027);
  ringAt(m.pipe,.241,.020);
  ringAt(m.pipe,.194,.017);
  ringAt(m.trim,.135,.018);
  ringAt(m.recess,.084,.012);
  const local=(a,theta,lift=0)=>{
    const r=radius-dishOffset(a);
    return new T.Vector3(r*Math.sin(a)*Math.cos(theta),r*Math.sin(a)*Math.sin(theta),r*Math.cos(a)+lift).applyQuaternion(facing);
  };
  for(let j=0;j<22;j++){
    const theta=(j+.17)*TAU/22,v=local(.290,theta,.018);
    const block=box(s,j%5===0?m.trim:m.pipe,v.x,v.y,v.z,.049,.076,.043);
    block.quaternion.copy(facing);block.rotateZ(theta-Math.PI/2);
    for(const a of [.16,.215,.258]){
      const p=local(a,theta,.017),pa=local(a-.020,theta,.017),pb=local(a+.020,theta,.017);
      const d=pb.clone().sub(pa);
      const rib=add(s,new T.CylinderGeometry(.012,.012,d.length(),5),j%4?m.pipe:m.trim,p.x,p.y,p.z);
      rib.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    }
  }
  const center=direction.clone().multiplyScalar(radius-dishDepth+.032);
  const node=pipe(s,m.recess,center.x,center.y,center.z,.096,.123,.058,20);
  node.quaternion.copy(facing).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));
  const burnished=new T.MeshStandardMaterial({color:0x68767d,roughness:.87,metalness:.29});
  const darkRing=new T.MeshStandardMaterial({color:0x39474f,roughness:.91,metalness:.27});
  for(const y of [-.094,.094]){
    const o=ring(s,burnished,0,y,0,4.137,.018,144);o.rotation.x=Math.PI/2;
  }
  for(const y of [-.066,.066]){
    const o=ring(s,darkRing,0,y,0,4.011,.012,144);o.rotation.x=Math.PI/2;
  }
  for(let i=0;i<128;i++){
    const a=i*TAU/128,r=4.008;
    const o=box(s,i%13===0?m.port:i%4===0?m.trim:m.pipe,r*Math.cos(a),-.012,r*Math.sin(a),.036,.034,.042+(i%3)*.014);o.rotation.y=-a;
    if(i%3===0)box(s,burnished,(r+.026)*Math.cos(a),.033,(r+.026)*Math.sin(a),.035,.026,.046).rotation.y=-a;
  }
  // Low raised strips, staggered around the exterior; their bevels become
  // visible near the limb instead of relying on a baked checker pattern.
  for(let band=0;band<12;band++){
    const latitude=-1.16+band*.213;
    if(Math.abs(latitude)<.103)continue;
    const y=radius*Math.sin(latitude),r=radius*Math.cos(latitude);
    for(let i=0;i<21;i++){
      const theta=(i+(band%3)*.31)*TAU/21;
      const x=r*Math.cos(theta),z=r*Math.sin(theta);
      const normal=new T.Vector3(x,y,z).normalize();
      if(normal.dot(direction)>.948 || (i+2*band)%5===0)continue;
      const o=box(s,(i+band)%7===0?m.pipe:burnished,x*1.001,y*1.001,z*1.001,.065+(i%4)*.018,.024,.013);
      o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
      if((i+band)%3===0){
        const p=o.position.clone().addScaledVector(normal,.009);
        const j=box(s,m.trim,p.x,p.y,p.z,.030,.006,.010);j.quaternion.copy(o.quaternion);
      }
    }
  }
  return batch(s);
}

const P=(id,title,anchor,offset,body)=>({id,title,anchor,offset,body});
const daggerPoster=(accent='#81939c',extra='')=>'<g fill="#202a34" stroke="#a9b8c1" stroke-width="2"><path d="M230 51l134 237-25 10H121l-25-10z"/><path d="M230 57v226m-110 3h220" fill="none" stroke="'+accent+'"/><path d="M203 212h54v53h-54zM211 187h38v66h-38z" fill="#101923"/>'+extra+'</g>';
const deathPoster='<g fill="#202a34" stroke="#a9b8c1" stroke-width="2"><circle cx="230" cy="180" r="124"/><ellipse cx="230" cy="180" rx="124" ry="28" fill="none"/><ellipse cx="230" cy="180" rx="67" ry="124" fill="none" opacity=".4"/><circle cx="275" cy="123" r="36" fill="#0d1822"/><circle cx="275" cy="123" r="24" fill="none" stroke="#e4b56a"/></g>';

export const ships={
  'star-destroyer':{
    id:'star-destroyer',name:'Destróier Estelar',rowLabel:'Star Destroyer',serial:'012',short:'IMPERIAL',
    type:'Classe Imperial',length:'1.600 m',context:['Facção','Império Galáctico'],summary:'A silhueta em cunha que anuncia a presença da frota imperial.',
    official:'https://www.starwars.com/databank/imperial-star-destroyer',home:[8,9,14],target:[0,.22,-.32],
    story:['O símbolo da frota imperial',[
      ['01 / Forma','Uma cunha em escala monumental','A proa estreita e a popa larga definem a forma do Destróier Estelar imperial.'],
      ['02 / Episódio IV','Na perseguição à Tantive IV','A abertura de Uma Nova Esperança põe um Destróier Estelar atrás da corveta de Leia, estabelecendo a diferença de escala entre as duas naves.'],
      ['03 / Operação','Mais do que uma nave de linha','O hangar ventral pode lançar caças TIE e outras embarcações menores. A ponte se eleva acima dos terraços da superestrutura.'],
    ]],
    poster:daggerPoster(),build:imperial,points:[
      P('ponte','Ponte de comando',[.12,1.72,-2.75],[3,3,4],'A torre destaca a ponte acima da superestrutura em terraços. Dois domos sobressaem no topo.'),
      P('hangar','Hangar ventral',[.04,-.51,.28],[2,-4,4],'A abertura no ventre do casco serve a naves menores; as bordas iluminadas ajudam a identificar a entrada.'),
      P('popa','Bocal de propulsão',[.03,.07,-4.38],[3,2,-5],'Os bocais principais ficam entre os menores. Placas e aros dão profundidade ao conjunto visto pela popa.'),
    ],
  },
  executor:{
    id:'executor',name:'Executor',rowLabel:'Super Star Destroyer / Executor',serial:'013',short:'EXECUTOR',
    type:'Superdestróier',length:'19.000 m',context:['Facção','Império Galáctico'],summary:'A nave-capitânia de Darth Vader, reconhecível pela longa ponta de flecha e pela superestrutura que parece uma cidade.',
    official:'https://www.starwars.com/databank/executor/',home:[8,9,14],target:[0,.1,-.17],
    story:['A capitânia de Darth Vader',[
      ['01 / Configuração','Uma ilha no dorso','A superestrutura densamente recortada contrasta com a placa contínua do casco em ponta de flecha.'],
      ['02 / Episódio V','O Esquadrão da Morte','A Executor liderou a força imperial no ataque a Hoth e perseguiu a Millennium Falcon até Bespin.'],
      ['03 / Episódio VI','O fim em Endor','Na batalha de Endor, a capitânia perdeu o controle e atingiu a segunda Estrela da Morte.'],
    ]],
    poster:daggerPoster('#ad8177','<path d="M216 122h28v149h-28z" fill="none" stroke="#c29b80"/>'),build:executor,points:[
      P('ilha','Ilha da superestrutura',[.30,.78,-2.00],[3,4,4],'Volumes de altura desigual agrupam-se no centro. Vistos de perto, lembram quadras e avenidas de uma cidade.'),
      P('ponte','Torre da capitânia',[.03,1.39,-2.85],[3,2,4],'A ponte trapezoidal fica perto da popa da ilha; os dois domos ajudam a distinguir sua silhueta.'),
      P('propulsao','Conjunto de treze motores',[.05,-.16,-4.68],[2,-.4,-5],'Treze propulsores, agrupados em níveis, compõem a assinatura vermelha da popa.'),
    ],
  },
  'death-star':{
    id:'death-star',name:'Estrela da Morte',rowLabel:'Death Star',serial:'014',short:'ESTRELA DA MORTE I',
    type:'Estação de batalha',length:'160 km',sizeLabel:'Diâmetro',context:['Facção','Império Galáctico'],summary:'A primeira estação de batalha imperial, com dimensões de uma pequena lua.',
    official:'https://www.starwars.com/databank/death-star',home:[7,6,19.7],target:[0,0,0],
    story:['Uma estação do tamanho de uma lua',[
      ['01 / Variante','A primeira Estrela da Morte','Este modelo representa a estação completa de Uma Nova Esperança, não a segunda estação, ainda em construção em O Retorno de Jedi.'],
      ['02 / Construção','Um projeto imperial secreto','O projeto começou durante as Guerras Clônicas, com a participação dos geonosianos. Tarkin supervisionou a etapa posterior da construção.'],
      ['03 / Escala','160 quilômetros','A largura no equador é de 160 km. A escala e a silhueta esférica explicam por que a estação é confundida com uma lua.'],
    ]],poster:deathPoster,build:station,points:[
      P('prato','Depressão circular',[1.08,2.13,3.32],[2,2,5],'O grande rebaixo circular quebra a curvatura regular da estação. Anéis concêntricos e relevos dão profundidade ao prato.'),
      P('trincheira','Trincheira equatorial',[1.54,.02,3.94],[3,.65,5],'Uma faixa rebaixada percorre o equador. É uma divisão visível entre os hemisférios, não apenas uma linha de pintura.'),
      P('placas','Malha de placas externas',[-1.76,2.05,3.19],[-3,4,5],'A superfície é composta por muitas placas, juntas e pontos de luz. A escala desses pequenos detalhes ajuda a ler a escala da esfera.'),
    ],
  },
  venator:{
    id:'venator',name:'Venator',rowLabel:'Venator-class Star Destroyer',serial:'018',short:'CLASSE VENATOR',
    type:'Cruzador de ataque',length:'1.155 m',context:['Facção','República Galáctica'],summary:'O cruzador da República, com duas pontes, listras vermelhas e um longo convés de voo dorsal.',
    official:'https://www.starwars.com/databank/republic-attack-cruiser',home:[8,10,14],target:[0,.1,-.21],
    story:['O cruzador da República',[
      ['01 / Variante','As cores das Guerras Clônicas','Esta versão retrata o cruzador de ataque republicano, com faixas vermelhas sobre o casco cinza.'],
      ['02 / Operação','Proa e convés de voo','A metade dianteira da espinha dorsal abriga um convés para operação de caças. Portas compridas abrem acesso pela parte superior.'],
      ['03 / Episódio III','A frota sobre Coruscant','Cruzadores deste tipo aparecem em A Vingança dos Sith e em The Clone Wars, onde servem à República Galáctica.'],
    ]],
    poster:daggerPoster('#ac5c50','<path d="M230 80v108m-31 34h62m-56-16v27m50-27v27" fill="none" stroke="#ad6457" stroke-width="5"/>'),build:venator,points:[
      P('conves','Convés de voo dorsal',[0,.45,1.52],[2,4,5],'A faixa comprida no dorso marca a área do convés de voo. O acesso superior distingue o Venator dos Destróieres Estelares imperiais.'),
      P('pontes','Torres gêmeas',[.48,1.33,-2.65],[3,3,4],'As duas estruturas de comando lado a lado formam uma das silhuetas mais reconhecíveis da classe.'),
      P('motores','Propulsão de popa',[.35,.06,-4.40],[2,1,-5],'Campânulas de tamanhos diferentes formam os dois conjuntos de propulsão.'),
    ],
  },
};
