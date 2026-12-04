import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Shared original painted-metal finish. The texture only changes surface finish;
// all large joints, ribs and engine details are actual geometry.
let finishes,solarMaps;
function panelMaps(){
  if(typeof document==='undefined')return {};
  if(solarMaps)return solarMaps;
  const panel=document.createElement('canvas');panel.width=512;panel.height=768;
  const ctx=panel.getContext('2d');
  if(!ctx)return {};
  const columns=19, rows=34, cw=panel.width/columns, rh=panel.height/rows;
  ctx.fillStyle='#40434b';ctx.fillRect(0,0,panel.width,panel.height);
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    const q=(x*31+y*19+x*y*11)%17,base=125+q;
    const ca=x*cw+1.25,cb=y*rh+1.25;
    const fill=ctx.createLinearGradient(ca,cb,ca+cw,cb+rh);
    fill.addColorStop(0,'rgb('+(base-18)+','+(base-7)+','+(base+4)+')');
    fill.addColorStop(1,'rgb('+(base+5)+','+(base+12)+','+(base+19)+')');
    ctx.fillStyle=fill;ctx.fillRect(ca,cb,cw-2.5,rh-2.5);
    ctx.fillStyle='#a9c4d555';
    for(let line=1;line<=4;line++)ctx.fillRect(ca+1.5,cb+line*(rh-2.0)/5,cw-5.1,.46);
    ctx.fillStyle='#d4d4c8a0';ctx.fillRect(ca+cw*.51,cb+1,.75,rh-4.8);
  }
  const tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return solarMaps={tex};
}
function finishMaps(){
  if(typeof document==='undefined')return {};
  if(finishes)return finishes;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  if(!ctx)return {};
  let state=8847;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const image=ctx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=4*(y*512+x);
    const pat=9*Math.sin(.035*x+.014*y)+5*Math.sin(.098*y-.025*x)+4*Math.sin(.051*x-.09*y);
    const v=227+pat+(rand()-.5)*32;
    image.data[i]=v+2;image.data[i+1]=v;image.data[i+2]=v-3;image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  for(let i=0;i<105;i++){
    const x=rand()*512,y=rand()*512,r=4+rand()*30;
    const wash=ctx.createRadialGradient(x,y,0,x,y,r);
    wash.addColorStop(0,'rgba(64,48,34,.22)');wash.addColorStop(1,'rgba(64,48,34,0)');
    ctx.fillStyle=wash;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<1200;i++){
    const x=rand()*512,y=rand()*512,len=1+rand()*22;
    ctx.strokeStyle=i%5?'rgba(54,45,40,.23)':'rgba(253,249,222,.36)';
    ctx.lineWidth=.45+rand();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+.12*len*(rand()-.6));ctx.stroke();
  }
  const color=new T.CanvasTexture(canvas);color.colorSpace=T.SRGBColorSpace;color.anisotropy=4;
  const bump=new T.CanvasTexture(canvas);bump.anisotropy=4;
  return finishes={color,bump};
}
function painted(palette){
  const maps=finishMaps(), out=materials(palette);
  if(maps.color)for(const [key,mat] of Object.entries(out)){
    if(['glass','pink','redLight','dark','cell','cell2'].includes(key))continue;
    mat.map=maps.color;mat.bumpMap=maps.bump;mat.bumpScale=.022;
  }
  return out;
}
// Batch unmoving small details by finish; retain shell meshes used for hotspot occlusion.
function pack(ship){
  const batches=new Map(), removed=[];
  ship.updateMatrixWorld(true);
  ship.traverse(obj=>{
    if(!obj.isMesh||['SphereGeometry','ExtrudeGeometry','LatheGeometry'].includes(obj.geometry.type))return;
    if(Array.isArray(obj.material))return;
    const g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
    g.applyMatrix4(obj.matrixWorld);
    if(obj.matrixWorld.determinant()<0){
      // Mirrored wings have opposite winding after baking the world transform.
      for(const attr of Object.values(g.attributes)){
        const a=attr.array,n=attr.itemSize;
        for(let i=0;i<attr.count;i+=3)for(let k=0;k<n;k++){
          const j=(i+1)*n+k,l=(i+2)*n+k,tmp=a[j];a[j]=a[l];a[l]=tmp;
        }
      }
    }
    if(!batches.has(obj.material))batches.set(obj.material,[]);
    batches.get(obj.material).push(g);removed.push(obj);
  });
  removed.forEach(obj=>{obj.removeFromParent();obj.geometry.dispose();});
  for(const [material,geos] of batches){
    const result=mergeGeometries(geos);
    if(result)ship.add(new T.Mesh(result,material));
    geos.forEach(g=>g.dispose());
  }
  return ship;
}

const materials = (palette) => Object.fromEntries(Object.entries(palette).map(([name,[color,roughness=.63,metalness=.3,emissive=0]]) =>
  [name,new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?1.35:0})]));
function place(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
const box=(p,m,x,y,z,a,b,c)=>place(p,new T.BoxGeometry(a,b,c),m,x,y,z);
const disc=(p,m,x,y,z,r,h,n=24)=>place(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
const zcyl=(p,m,x,y,z,front,back,l,n=24,open=false)=>{
  const o=place(p,new T.CylinderGeometry(front,back,l,n,1,open),m,x,y,z);o.rotation.x=Math.PI/2;return o;
};
const hoop=(p,m,x,y,z,r,t,n=32)=>place(p,new T.TorusGeometry(r,t,7,n),m,x,y,z);
function bar(parent,material,a,b,r=.027,n=7){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),c=A.clone().lerp(B,.5);
  const o=place(parent,new T.CylinderGeometry(r,r,d.length(),n),material,c.x,c.y,c.z);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
}
function slab(parent,material,polygon,depth,x,y,z,rotation=-Math.PI/2){
  const shape=new T.Shape();
  polygon.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();
  const o=place(parent,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),material,x,y,z);
  o.rotation.x=rotation;return o;
}
// Closed stepped profile with an actual open bore, sharing vertices for smooth
// curved walls. Each segment gets its own vertices so machined shoulders stay crisp.
function sleeve(parent,material,x,y,profile,resolution=24){
  const pos=[], uv=[], indices=[];
  for(let j=0;j<profile.length-1;j++){
    const base=pos.length/3, [z0,r0]=profile[j], [z1,r1]=profile[j+1];
    for(let ring=0;ring<2;ring++){
      const z=ring?z1:z0,r=ring?r1:r0;
      for(let i=0;i<=resolution;i++){
        const a=i*Math.PI*2/resolution;
        pos.push(Math.cos(a)*r,Math.sin(a)*r,z);uv.push(i/resolution,(j+ring)/(profile.length-1));
      }
    }
    for(let i=0;i<resolution;i++){
      const a=base+i,b=a+resolution+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  return place(parent,g,material,x,y,0);
}
function plate(parent,material,points,y,sign=1,thickness=.026){
  const shape=new T.Shape();
  points.forEach(([x,z],i)=>i?shape.lineTo(x,-sign*z):shape.moveTo(x,-sign*z));shape.closePath();
  const bevel=Math.min(.015,thickness*.54);
  const raised=new T.ExtrudeGeometry(shape,{
    depth:thickness,bevelEnabled:true,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel,steps:1,
  });
  const g=new T.BufferGeometry().copy(raised);raised.dispose();
  const uvs=g.getAttribute('uv'),positions=g.getAttribute('position');
  for(let i=0;i<uvs.count;i++)uvs.setXY(i,.04+positions.getX(i)*.23,.1+positions.getY(i)*.29);
  const o=place(parent,g,material,0,y,0);o.rotation.x=-sign*Math.PI/2;
  return o;
}
function xWingRootBraces(p,m,outer,vertical,side){
  // Articulated high-load wing-root hardware: backed plates, hinge collar,
  // an actuator with a visible stepped shaft and fastening ears.
  const inner=-outer;
  const link=vertical>0?m.warm:m.edge;
  for(const direction of [outer,inner]){
    const sign=Math.sign(direction),y=direction*1.02;
    plate(p,m.edge,[[.10,-.22],[.78,-.43],[.89,-1.18],[.32,-1.27],[.10,-1.03]],y,sign,.024);
    plate(p,link,[[.17,-.30],[.68,-.46],[.73,-.98],[.27,-1.10],[.17,-.87]],y+sign*.028,sign,.017);
    for(const [x,z] of [[.228,-.42],[.651,-.53],[.641,-.89],[.315,-.952]])
      disc(p,m.alloy,x,y+sign*.055,z,.026,.018,6);
  }
  const foot=[.23,outer*1.44,-1.72],head=[1.03,outer*1.43,-1.48],join=[.60,outer*1.44,-1.605];
  bar(p,m.edge,foot,join,.052,10);
  bar(p,m.alloy,join,head,.027,10);
  bar(p,m.warm,[.53,outer*1.44,-1.631],[.65,outer*1.44,-1.586],.055,10);
  for(const [x,y,z] of [foot,head]){
    disc(p,m.panel,x,y,z,.078,.050,12);
    disc(p,m.alloy,x,y+Math.sign(outer)*.027,z,.032,.017,6);
  }
  const edgeTone=side>0?m.warm:m.panel;
  for(const [tip,leading,trail] of [[1.24,-.46,-1.86],[2.21,-.67,-1.80],[3.07,-.78,-1.75]]){
    const twist=tip*.045;
    plate(p,edgeTone,[[tip,leading],[tip+.47,leading-.11],[tip+.45,trail+twist],[tip+.10,trail-.10]],outer,Math.sign(outer),.011);
    bar(p,m.edge,[tip-.06,outer*1.25,leading-.03],[tip+.045,outer*1.25,trail-.10],.011,5);
    for(const k of [0,1]){
      const x=tip+.17+k*.16;
      disc(p,m.edge,x,outer*1.24,leading-.14-x*.018,.014,.016,6);
      disc(p,m.alloy,x,outer*1.24,trail+.09,.012,.016,6);
    }
  }
}
function poly(parent,material,coords,normal,uvs=null){
  const positions=coords.flat(),indices=[];
  const vec=coords.map(p=>new T.Vector3(...p));
  for(let j=1;j<coords.length-1;j++){
    const a=vec[j].clone().sub(vec[0]).cross(vec[j+1].clone().sub(vec[0]));
    if(a.dot(new T.Vector3(...normal))>=0)indices.push(0,j,j+1);else indices.push(0,j+1,j);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs??coords.flatMap(([x,y,z])=>[x*.155+.5,z*.167+.5]),2));
  g.setIndex(indices);g.computeVertexNormals();
  return place(parent,g,material);
}
function hull(parent,material,sections){
  const verts=[],ind=[],uv=[];
  for(const [z,w,y,h] of sections){
    const b=w*.17,c=h*.30;
    const cross=[[-w+b,y-h],[w-b,y-h],[w,y-h+c],[w,y+h-c],[w-b,y+h],[-w+b,y+h],[-w,y+h-c],[-w,y-h+c]];
    cross.forEach(([x,y1],i)=>{verts.push(x,y1,z);uv.push(i/7,(z+3)/8);});
  }
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<8;j++){
    const a=i*8+j,b=i*8+(j+1)%8;ind.push(a,b,b+8,a,b+8,a+8);
  }
  const l=verts.length/3-8;
  for(let i=1;i<7;i++)ind.push(0,i+1,i,l,l+i,l+i+1);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);
  const flat=geo.toNonIndexed();flat.computeVertexNormals();return place(parent,flat,material);
}

export const xWingPoints=[
  {id:'cabine-x',title:'Cabine do piloto',anchor:[0,.85,1],offset:[3,3,5],body:'O vidro escuro cobre a cabine baixa, encaixada entre o nariz comprido e o conjunto de asas.'},
  {id:'asa-x',title:'Asas em X',anchor:[3.2,1.57,-.48],offset:[4,4,4],body:'Neste modelo, as quatro asas estão abertas. Vistas de frente, formam o X que distingue a silhueta do caça.'},
  {id:'motor-x',title:'Conjunto de motores',anchor:[1.03,.65,-2.84],offset:[3,2,-5],body:'Quatro naceles, duas de cada lado, envolvem a parte traseira da fuselagem.'},
  {id:'droide-x',title:'Encaixe do droide',anchor:[0,1,-.39],offset:[1,4,4],body:'O encaixe do astromecânico fica logo atrás da cabine. A cúpula se destaca sobre a fuselagem.'},
];

export function buildXWing(){
  const s=new T.Group();
  const m=painted({hull:[0xa8a195,.83,.15],panel:[0x807d74,.84,.18],edge:[0x505752,.79,.28],
    red:[0x704642,.84,.14],dark:[0x20272c,.77,.29],glass:[0x101e29,.48,0],
    alloy:[0x929590,.65,.48],warm:[0x81796b,.82,.23],turbine:[0x4c5051,.66,.54],heat:[0x62594d,.74,.39],pink:[0xa65768,.61,.22,0x7b2e39]});
  hull(s,m.hull,[[-2.65,.59,0,.32],[-1.94,.69,0,.41],[-.63,.66,0,.43],[.70,.54,.01,.35],[3.55,.25,0,.16],[4.38,.17,-.01,.12],[4.56,.075,-.01,.07]]);
  hull(s,m.panel,[[-2.55,.43,-.34,.11],[-1.6,.57,-.44,.11],[.6,.42,-.31,.08],[3.7,.165,-.12,.04]]);
  // Separate framed windshield, roof glass, and side glazing above the cockpit well.
  const roofGlass=new T.MeshPhysicalMaterial({color:0x14242f,roughness:.40,metalness:0,emissive:0x101b24,emissiveIntensity:.66,specularIntensity:.18});
  const sideGlass=roofGlass.clone();sideGlass.color.setHex(0x1a2b36);sideGlass.roughness=.46;
  const frontGlass=roofGlass.clone();frontGlass.color.setHex(0x142128);frontGlass.roughness=.36;
  const frame=m.edge;
  const shell=[[-.15,.27,.727,.40,.466],[.36,.292,.742,.411,.464],[1.05,.232,.668,.358,.420],[1.57,.156,.514,.307,.356],[1.84,.118,.402,.255,.329]];
  hull(s,m.dark,[[-.20,.40,.465,.14],[1.12,.348,.428,.123],[1.86,.252,.336,.063]]);
  for(let i=0;i<shell.length-1;i++){
    const [z0,w0,y0,side0,bot0]=shell[i];
    const [z1,w1,y1,side1,bot1]=shell[i+1];
    const topMat=i===3?frontGlass:roofGlass;
    poly(s,topMat,[[-w0,y0,z0],[w0,y0,z0],[w1,y1,z1],[-w1,y1,z1]],[0,1,0]);
    bar(s,frame,[-w0,y0+.006,z0],[w0,y0+.006,z0],i===1?.039:.027,6);
    for(const k of [-1,1]){
      const high0=[k*w0,y0,z0],high1=[k*w1,y1,z1],low0=[k*side0,bot0,z0],low1=[k*side1,bot1,z1];
      poly(s,sideGlass,[high0,low0,low1,high1],[k,0,0]);
      bar(s,frame,high0,high1,.028,6);
      bar(s,m.panel,low0,low1,.031,6);
      bar(s,frame,high0,low0,i===1?.036:.022,6);
    }
  }
  bar(s,frame,[-.118,.402,1.84],[.118,.402,1.84],.023,6);
  poly(s,m.panel,[[-.27,.727,-.15],[.27,.727,-.15],[.40,.466,-.15],[-.40,.466,-.15]],[0,0,-1]);
  for(const k of [-1,1]){
    const stripe=box(s,m.red,k*.41,.33,1.45,.082,.028,1.3);stripe.rotation.y=k*-.1;
    const stripe2=box(s,m.panel,k*.26,.24,2.60,.15,.025,.85);stripe2.rotation.y=k*-.1;
  }
  for(const side of [-1,1]){
    const top=side>0?1:-1;
    for(const [z,y,w] of [[2.99,.203,.295],[2.53,.232,.34],[2.03,.268,.393],[1.47,.306,.45],[.79,.355,.524]]){
      bar(s,m.edge,[-w*.92,top*y,z],[w*.92,top*y,z],.012,5);
      for(const k of [-1,1])box(s,m.alloy,k*w*.78,top*(y+.014),z+.07,.028,.019,.063);
    }
    for(let j=0;j<6;j++){
      const z=1.77+j*.18,x=side*(.465-j*.023),y=.22-j*.013;
      const vent=box(s,m.dark,x,y,z,.035,.076,.080);vent.rotation.y=-side*.101;
    }
    for(let j=0;j<7;j++){
      const z=-.82-j*.19;
      box(s,j%3===0?m.alloy:m.edge,side*.66,.063,z,.11,.095,.123);
    }
    bar(s,m.warm,[side*.65,.0,-2.24],[side*.69,.097,-1.32],.034);
  }
  // Service hatches on the taper, inset access panels and rimmed sensor blister.
  for(const [z,y,w,l] of [[3.28,.188,.187,.35],[2.37,.234,.213,.41],[1.81,.279,.245,.27]]){
    const hud=[[-w,z-l*.32],[-w+.043,z-l*.5],[w-.044,z-l*.5],[w,z-l*.34],[w*.84,z+l*.46],[-w*.84,z+l*.46]];
    plate(s,m.edge,hud,y,1,.009);
    const raised=hud.map(([x,zz])=>[x*.85,z+(zz-z)*.82]);
    plate(s,m.panel,raised,y+.013,1,.012);
    for(const x of [-w*.62,w*.62])for(const zz of [z-l*.29,z+l*.30])disc(s,m.alloy,x,y+.036,zz,.013,.013,6);
  }
  for(const k of [-1,1]){
    bar(s,m.alloy,[k*.469,.284,1.68],[k*.286,.166,3.55],.024,6);
    bar(s,m.heat,[k*.286,.166,3.55],[k*.190,.103,4.30],.023,6);
    for(let j=0;j<4;j++){
      const x=k*(.51-j*.051),z=1.31+j*.31;
      box(s,m.panel,x,.087-j*.010,z,.047,.219-j*.024,.135).rotation.y=k*-.11;
    }
  }
  box(s,m.edge,0,.35,.67,.81,.10,.10);
  for(const k of [-1,1]){
    box(s,m.alloy,k*.398,.479,.25,.046,.035,.11);
    box(s,m.panel,k*.391,.455,-.03,.047,.029,.096);
  }
  disc(s,m.edge,0,.49,-.42,.31,.13);
  place(s,new T.SphereGeometry(.24,20,12,0,Math.PI*2,0,Math.PI/2),m.alloy,0,.55,-.42);
  box(s,m.glass,0,.73,-.21,.13,.10,.061);
  for(let j=0;j<6;j++)box(s,j===2?m.red:m.edge,0,.43,-.82-j*.23,.21,.027,.12);
  for(const side of [-1,1])for(const vertical of [-1,1]){
    const g=new T.Group();g.position.set(side*.49,vertical*.28,-.04);g.rotation.z=side*vertical*.38;g.scale.x=side;s.add(g);
    const outer=vertical>0?.08:-.08;
    slab(g,m.hull,[[0,.02],[3.72,.83],[3.72,1.83],[.86,2.32],[0,1.64]],.12,0,-.059,0);
    slab(g,m.panel,[[.92,.34],[3.56,.86],[3.53,1.12],[1.21,.75]],.020,0,outer,0,vertical>0?-Math.PI/2:Math.PI/2).scale.y=vertical;
    for(let j=0;j<4;j++){
      const at=.89+j*.49;
      box(g,j===0||j===3?m.red:m.edge,at,outer*1.03,-.89-j*.104,.38,.035,j===2?.077:.12);
    }
    for(let j=0;j<8;j++){
      const at=1.05+j*.32,z=-.94-j*.045;
      bar(g,m.edge,[at,outer,z+.25],[at+.11,outer,z-.77+j*.052],.017,6);
      box(g,j%3===0?m.alloy:m.panel,at+.045,outer,z-.30,.094,.027,.25);
      if(j%2===0)box(g,m.dark,at+.066,outer*.98,z-.55,.104,.035,.154);
    }
    for(let j=0;j<12;j++){
      const at=.82+j*.235;
      box(g,j%3===0?m.warm:m.edge,at,outer,-2.17+j*.043,.072,.061,.13);
    }
    bar(g,m.warm,[.92,outer,-1.88],[3.4,outer,-1.69],.019);
    xWingRootBraces(g,m,outer,vertical,side);
    // Both sides have different service bays; underside exposed lines are not copied decals.
    const inner=-outer;
    const belly=[[.64,inner,-.64],[2.73,inner,-1.04],[2.67,inner,-1.59],[.71,inner,-1.88]];
    poly(g,m.panel,belly,[0,-vertical,0]);
    for(let j=0;j<8;j++){
      const x=.85+j*.27,z=-1.05-j*.047;
      bar(g,m.dark,[x,inner*1.04,z+.21],[x+.08,inner*1.04,z-.42],.014,5);
      if(j%2===0){
        box(g,m.edge,x,inner*1.05,z-.16,.14,.032,.216);
        for(let k=0;k<3;k++)box(g,m.alloy,x-.045+k*.046,inner*1.22,z-.17,.018,.017,.16);
      }else box(g,m.warm,x,inner*1.06,z+.05,.085,.045,.12);
    }
    bar(g,m.edge,[.57,inner*1.30,-1.68],[1.67,inner*1.30,-1.52],.026);
    bar(g,m.warm,[1.67,inner*1.30,-1.52],[2.47,inner*1.23,-1.50],.018);
    for(let j=0;j<5;j++){
      const x=1.23+j*.43,z=-1.98+j*.056;
      box(g,m.edge,x,inner*1.09,z,.125,.035,.064);
      box(g,m.alloy,x+.064,inner*1.18,z,.024,.020,.055);
    }
    box(g,m.red,3.35,outer,-1.37,.34,.028,.66);
    box(g,m.edge,3.70,0,-1.19,.20,.22,.64);
    for(let j=0;j<4;j++)box(g,m.alloy,3.58,0,-1.49+j*.13,.12,.24,.031);
    zcyl(g,m.alloy,3.72,0,.2,.044,.077,2.92,10);
    zcyl(g,m.panel,3.72,0,1.24,.048,.056,.49,9);
    zcyl(g,m.edge,3.72,0,1.71,.030,.045,.56,8);
    const cx=.75,cy=vertical*.085;
    zcyl(g,m.hull,cx,cy,-1.30,.36,.32,1.67,28,true);
    // Actual bored inlet lip and compressor fan behind it. The fan and nozzle
    // have depth rather than a surface painted black.
    sleeve(g,m.alloy,cx,cy,[[-.295,.299],[-.347,.323],[-.52,.351],[-.56,.341],[-.56,.302],[-.437,.25],[-.333,.252],[-.296,.271],[-.295,.299]],36);
    zcyl(g,m.dark,cx,cy,-.543,.242,.244,.018,24);
    zcyl(g,m.turbine,cx,cy,-.471,.069,.103,.130,18);
    hoop(g,m.heat,cx,cy,-.39,.243,.014,36);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      const v=(r,ang,z)=>[cx+Math.cos(ang)*r,cy+Math.sin(ang)*r,z];
      const A=v(.074,a-.12,-.478),B=v(.226,a+.09,-.401),C=v(.229,a+.30,-.433),D=v(.081,a+.17,-.510);
      poly(g,m.turbine,[A,B,C,D],[0,0,1]);
      poly(g,m.heat,[A,B,C,D],[0,0,-1]);
    }
    zcyl(g,m.panel,cx,cy,-2.17,.31,.22,.66,32);
    sleeve(g,m.heat,cx,cy,[[-2.42,.239],[-2.50,.26],[-2.61,.266],[-2.75,.264],[-2.83,.246],[-2.86,.218],[-2.86,.182],[-2.81,.179],[-2.65,.139],[-2.52,.122],[-2.43,.126],[-2.42,.239]],36);
    zcyl(g,m.dark,cx,cy,-2.542,.146,.139,.055,24);
    zcyl(g,m.pink,cx,cy,-2.57,.084,.081,.032,18);
    hoop(g,m.turbine,cx,cy,-2.669,.155,.011,28);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,ux=Math.cos(a),uy=Math.sin(a);
      bar(g,j%2?m.turbine:m.heat,[cx+ux*.128,cy+uy*.128,-2.55],[cx+ux*.181,cy+uy*.181,-2.807],.013,6);
      box(g,j%3===0?m.warm:m.edge,cx+ux*.306,cy+uy*.306,-1.93,.054,.056,.198).rotation.z=a;
      if(j%2===0)bar(g,m.warm,[cx+ux*.321,cy+uy*.321,-1.05],[cx+ux*.352,cy+uy*.352,-1.81],.017,6);
    }
    for(const z of [-.68,-.90,-1.72,-2.13,-2.49]){
      hoop(g,z===-1.72?m.warm:m.edge,cx,cy,z,z>-1.8?.348:.269,.023);
    }
    hoop(g,m.turbine,cx,cy,-2.838,.220,.023,36);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      box(g,m.panel,cx+Math.cos(a)*.312,cy+Math.sin(a)*.312,-1.61,.10,.085,.43);
    }
  }
  return pack(s);
}

export const tiePoints=[
  {id:'cabine-tie',title:'Janela frontal',anchor:[0,.06,1.43],offset:[2,2,5],body:'A janela circular fica no centro da cabine esférica. As nervuras dividem o vidro escuro em setores.'},
  {id:'painel-tie',title:'Painel solar',anchor:[3.2,2.29,.57],offset:[5,3,2],body:'Os painéis escuros emoldurados dos dois lados formam a silhueta hexagonal do TIE Fighter.'},
  {id:'braco-tie',title:'Braço de ligação',anchor:[1.87,.27,.26],offset:[2,3,5],body:'O braço liga a cabine a um painel lateral. Anéis e nervuras destacam a estrutura no vão entre os volumes.'},
];

export function buildTIE(){
  const s=new T.Group();
  const m=painted({body:[0x7d8991,.78,.19],pale:[0x929ca1,.82,.23],panel:[0x56626d,.86,.20],
    recess:[0x242f37,.83,.24],cell:[0x566c7d,.79,.06],cell2:[0x50667a,.79,.07],
    rib:[0x697b86,.74,.37],frame:[0x46515c,.73,.38],joint:[0x73766e,.75,.43],glass:[0x101a22,.40,.23],redLight:[0xb45b56,.58,.24,0x732d2b]});
  const pv=panelMaps().tex;
  for(const mat of [m.cell,m.cell2]){
    if(pv)mat.map=pv;
    // Very low neutral fill keeps the blue-gray cells readable from the unlit side.
    mat.emissive.setHex(0x233c4a);mat.emissiveIntensity=.28;
    if(pv)mat.emissiveMap=pv;
  }
  place(s,new T.SphereGeometry(1.18,36,24),m.body);
  place(s,new T.SphereGeometry(1.19,32,12,0,Math.PI*2,0,.59),m.pale);
  zcyl(s,m.panel,0,0,1.00,.88,.99,.23,24);
  zcyl(s,m.glass,0,0,1.163,.756,.792,.13,24);
  hoop(s,m.pale,0,0,1.25,.773,.061);
  hoop(s,m.rib,0,0,1.258,.345,.038,24);
  hoop(s,m.panel,0,0,1.271,.721,.018);
  // Machined flange, gasket and multiple thicknesses around the pressure glass.
  sleeve(s,m.frame,0,0,[[1.278,.805],[1.259,.845],[1.211,.862],[1.153,.844],[1.153,.787],[1.196,.777],[1.264,.760],[1.277,.774],[1.278,.805]],42);
  hoop(s,m.recess,0,0,1.278,.769,.014,48);
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8,xx=Math.cos(a)*.816,yy=Math.sin(a)*.816;
    zcyl(s,m.recess,xx,yy,1.242,.020,.020,.023,8);
    zcyl(s,j%4===0?m.joint:m.rib,xx,yy,1.258,.013,.013,.014,6);
  }
  const hatch=new T.Group();hatch.position.set(0,1.168,0);s.add(hatch);
  disc(hatch,m.recess,0,.014,0,.343,.057,26);
  disc(hatch,m.frame,0,.044,0,.299,.048,26);
  const upper=hoop(hatch,m.rib,0,.074,0,.274,.015,28);upper.rotateX(Math.PI/2);
  for(const x of [-.155,.155]){
    box(hatch,m.panel,x,.082,-.037,.145,.040,.220);
    bar(hatch,m.joint,[x-.041,.095,-.134],[x+.041,.095,-.134],.021,8);
  }
  // Cockpit has separate service housings around the rear pressure sphere.
  for(const sign of [-1,1])for(const [h,z] of [[.48,-.66],[-.41,-.64]]){
    const x=sign*.753;
    const housing=box(s,m.frame,x,h,z,.21,.21,.45);housing.rotation.y=sign*.28;
    for(let j=0;j<5;j++)box(s,j%2?m.rib:m.joint,x+sign*.09,h-.076+j*.038,z+.008,.035,.016,.31).rotation.y=sign*.28;
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;bar(s,m.pale,[Math.cos(a)*.345,Math.sin(a)*.345,1.27],[Math.cos(a)*.764,Math.sin(a)*.764,1.27],.028);
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
    zcyl(s,m.recess,x*.886,y*.886,1.111,.027,.027,.031,7);
    zcyl(s,m.rib,x*.886,y*.886,1.131,.015,.015,.017,6);
    for(let k=0;k<6;k++){
      const z=.49-k*.23,r=Math.sqrt(1.181**2-z**2);
      const next=z-.18,r2=Math.sqrt(1.181**2-next**2);
      bar(s,m.panel,[x*r,y*r,z],[x*r2,y*r2,next],.019,5);
    }
  }
  for(const h of [-.53,.52]){
    const r=Math.sqrt(1.18**2-h*h);
    const seam=hoop(s,m.panel,0,h,0,r,.023,40);seam.rotateX(Math.PI*.5);
  }
  const rear=place(s,new T.CylinderGeometry(.55,.65,.22,18),m.recess,0,0,-1.10);rear.rotation.x=-Math.PI/2;
  hoop(s,m.pale,0,0,-1.23,.51,.035);
  for(const x of [-.23,.23]){
    zcyl(s,m.recess,x,0,-1.27,.145,.165,.19,12);
    zcyl(s,m.redLight,x,0,-1.376,.051,.051,.041,10);
    hoop(s,m.panel,x,0,-1.374,.092,.028,12);
  }
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    box(s,m.rib,Math.cos(a)*.462,Math.sin(a)*.462,-1.237,.084,.071,.05);
  }
  for(const side of [-1,1]){
    const arm=new T.Group();arm.rotation.z=-side*Math.PI/2; s.add(arm);
    disc(arm,m.recess,0,1.18,0,.46,.23,18);
    disc(arm,m.body,0,1.86,0,.33,1.51,18);
    disc(arm,m.panel,0,2.09,0,.42,.48,12);
    disc(arm,m.pale,0,2.40,0,.43,.18,16);
    disc(arm,m.recess,0,2.61,0,.61,.30,16);
    disc(arm,m.body,0,2.82,0,.58,.20,16);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4,x=Math.sin(a),z=Math.cos(a);
      bar(arm,m.pale,[x*.31,1.37,z*.31],[x*.43,2.44,z*.43],.037);
      bar(arm,m.recess,[x*.44,2.46,z*.44],[x*.55,2.67,z*.55],.039);
      disc(arm,m.joint,x*.539,2.755,z*.539,.036,.027,8);
    }
    // Distinct bushing stack and retaining flange on the articulated pylon.
    for(const [pos,rad,h] of [[1.43,.389,.056],[1.66,.363,.047],[2.49,.49,.075],[2.69,.587,.048]]){
      disc(arm,m.frame,0,pos,0,rad,h,30);
      const gasket=hoop(arm,m.recess,0,pos+h/2,0,rad*.96,.014,40);gasket.rotateX(Math.PI/2);
    }
    const panel=new T.Group();panel.position.x=side*3.12;panel.rotation.y=side*Math.PI/2;s.add(panel);
    const hex=[[-.95,-3.80],[.95,-3.80],[2.32,0],[.95,3.80],[-.95,3.80],[-2.32,0]];
    slab(panel,m.recess,hex,.14,0,0,-.07,0);
    for(const face of [-1,1]){
      const plateZ=face*.106,trimZ=face*.143;
      for(let j=0;j<hex.length;j++){
        const A=hex[j],B=hex[(j+1)%hex.length];
        const tile=[[A[0]*.09,A[1]*.09],[A[0]*.918,A[1]*.918],[B[0]*.918,B[1]*.918],[B[0]*.09,B[1]*.09]];
        poly(panel,j%2?m.cell2:m.cell,tile.map(([x,y])=>[x,y,plateZ]),[0,0,face],tile.flatMap(([x,y])=>[.5+x/4.64,.5+y/7.60]));
        bar(panel,m.rib,[A[0],A[1],trimZ],[B[0],B[1],trimZ],.064);
        bar(panel,m.panel,[A[0]*.105,A[1]*.105,trimZ],[A[0]*.96,A[1]*.96,trimZ],.046);
        bar(panel,m.recess,[A[0]*.955,A[1]*.955,face*.118],[B[0]*.955,B[1]*.955,face*.118],.022,6);
        // Reinforced perimeter rail in three visible depths: braced strap,
        // gasket and vented inserts. Attachments follow the outline instead
        // of adding generic surface cubes.
        const edging=Math.atan2(B[1]-A[1],B[0]-A[0]);
        bar(panel,m.joint,[A[0]*1.003,A[1]*1.003,face*.158],[B[0]*1.003,B[1]*1.003,face*.158],.021,8);
        for(let k=1;k<=8;k++){
          const f=k/9, x=A[0]*(1-f)+B[0]*f, y=A[1]*(1-f)+B[1]*f;
          const shoe=box(panel,m.frame,x*.979,y*.979,face*.183,.102,.064,.036);shoe.rotation.z=edging;
          zcyl(panel,m.recess,x*.991,y*.991,face*.204,.022,.022,.018,8);
          zcyl(panel,k%3===0?m.joint:m.pale,x*.991,y*.991,face*.218,.014,.014,.014,6);
          if(k%2===0){
            const strap=box(panel,m.panel,x*.939,y*.939,face*.126,.153,.043,.03);
            strap.rotation.z=edging+Math.PI/2;
          }
        }
        const corner=box(panel,m.frame,A[0]*.964,A[1]*.964,face*.169,.225,.137,.056);
        corner.rotation.z=edging;
        zcyl(panel,m.pale,A[0]*.966,A[1]*.966,face*.202,.034,.034,.029,8);
        zcyl(panel,m.recess,A[0]*.966,A[1]*.966,face*.222,.015,.015,.014,6);
        for(let j2=1;j2<=3;j2++){
          const f=j2/4,c=[A[0]*(1-f)+B[0]*f,A[1]*(1-f)+B[1]*f];
          bar(panel,m.recess,[c[0]*.21,c[1]*.21,face*.111],[c[0]*.886,c[1]*.886,face*.111],.012,5);
        }
        for(let i=1;i<=3;i++){
          const t=i/4,a=[A[0]*t,A[1]*t],b=[B[0]*t,B[1]*t];
          const aa=a.map((c,k)=>c*.96+b[k]*.04),bb=b.map((c,k)=>c*.96+a[k]*.04);
          bar(panel,m.panel,[aa[0],aa[1],face*.121],[bb[0],bb[1],face*.121],.011);
        }
      }
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        zcyl(panel,m.rib,Math.cos(a)*.474,Math.sin(a)*.474,face*.289,.021,.021,.033,6);
      }
      zcyl(panel,m.panel,0,0,face*.18,.53,.53,.18,18);
      zcyl(panel,m.frame,0,0,face*.263,.382,.422,.082,24);
      zcyl(panel,m.body,0,0,face*.306,.298,.341,.115,24);
      hoop(panel,m.pale,0,0,face*.365,.244,.022,30);
      hoop(panel,m.recess,0,0,face*.379,.198,.019,30);
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3,u=Math.cos(a),v=Math.sin(a);
        const shoulder=box(panel,m.frame,u*.596,v*.596,face*.219,.200,.116,.090);
        shoulder.rotation.z=a;
        zcyl(panel,m.joint,u*.682,v*.682,face*.265,.029,.029,.026,8);
        zcyl(panel,m.recess,u*.682,v*.682,face*.286,.014,.014,.014,6);
      }
    }
  }
  return pack(s);
}
