import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Shared original painted-metal finish. The texture only changes surface finish;
// all large joints, ribs and engine details are actual geometry.
let finishes;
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
const zcyl=(p,m,x,y,z,front,back,l,n=24)=>{
  const o=place(p,new T.CylinderGeometry(front,back,l,n),m,x,y,z);o.rotation.x=Math.PI/2;return o;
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
function hull(parent,material,sections){
  const verts=[],ind=[],uv=[];
  for(const [z,w,y,h] of sections){
    verts.push(-w,y-h,z,w,y-h,z,w,y+h,z,-w,y+h,z);
    uv.push(.07,(z+3)/8,.40,(z+3)/8,.74,(z+3)/8,.99,(z+3)/8);
  }
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<4;j++){
    const a=i*4+j,b=i*4+(j+1)%4;ind.push(a,b,b+4,a,b+4,a+4);
  }
  const l=verts.length/3-4;
  ind.push(0,2,1,0,3,2,l,l+1,l+2,l,l+2,l+3);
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
    red:[0x704642,.84,.14],dark:[0x20272c,.77,.29],glass:[0x142631,.38,.35],
    alloy:[0x909591,.64,.51],warm:[0x8a8071,.81,.24],pink:[0xcc747f,.54,.2,0x852934]});
  hull(s,m.hull,[[-2.65,.59,0,.32],[-1.94,.69,0,.41],[-.63,.66,0,.43],[.70,.54,.01,.35],[3.55,.25,0,.16],[4.38,.17,-.01,.12],[4.56,.075,-.01,.07]]);
  hull(s,m.panel,[[-2.55,.43,-.34,.11],[-1.6,.57,-.44,.11],[.6,.42,-.31,.08],[3.7,.165,-.12,.04]]);
  hull(s,m.glass,[[-.16,.36,.59,.13],[.37,.39,.58,.15],[1.44,.29,.41,.09],[1.78,.24,.36,.045]]);
  for(const k of [-1,1]){
    bar(s,m.alloy,[k*.36,.71,-.16],[k*.29,.52,1.45],.035);
    bar(s,m.alloy,[k*.29,.52,1.45],[k*.24,.405,1.78],.025);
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
  box(s,m.edge,0,.35,.67,.81,.10,.10);box(s,m.edge,0,.58,.38,.80,.045,.066);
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
    box(g,m.red,3.35,outer,-1.37,.34,.028,.66);
    box(g,m.edge,3.70,0,-1.19,.20,.22,.64);
    for(let j=0;j<4;j++)box(g,m.alloy,3.58,0,-1.49+j*.13,.12,.24,.031);
    zcyl(g,m.alloy,3.72,0,.2,.044,.077,2.92,10);
    zcyl(g,m.panel,3.72,0,1.24,.048,.056,.49,9);
    zcyl(g,m.edge,3.72,0,1.71,.030,.045,.56,8);
    const cx=.75,cy=vertical*.085;
    zcyl(g,m.hull,cx,cy,-1.30,.36,.32,1.67,24);
    zcyl(g,m.alloy,cx,cy,-.47,.315,.358,.24,24);
    hoop(g,m.edge,cx,cy,-.31,.268,.036);
    zcyl(g,m.dark,cx,cy,-.33,.237,.237,.07,18);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      bar(g,m.panel,[cx+Math.sin(a)*.10,cy+Math.cos(a)*.10,-.278],[cx+Math.sin(a)*.215,cy+Math.cos(a)*.215,-.278],.012);
    }
    zcyl(g,m.panel,cx,cy,-2.19,.31,.22,.71,20);
    zcyl(g,m.edge,cx,cy,-2.62,.258,.238,.21,20);
    zcyl(g,m.dark,cx,cy,-2.748,.19,.19,.052,24);
    zcyl(g,m.pink,cx,cy,-2.784,.118,.118,.053,16);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,ux=Math.cos(a),uy=Math.sin(a);
      bar(g,m.edge,[cx+ux*.18,cy+uy*.18,-2.816],[cx+ux*.253,cy+uy*.253,-2.736],.014,5);
      box(g,j%3===0?m.warm:m.edge,cx+ux*.307,cy+uy*.307,-1.93,.065,.065,.203);
      if(j%2===0)bar(g,m.warm,[cx+ux*.32,cy+uy*.32,-1.05],[cx+ux*.36,cy+uy*.36,-1.81],.016);
    }
    for(const z of [-.68,-.90,-1.72,-2.13,-2.49]){
      hoop(g,z===-1.72?m.warm:m.edge,cx,cy,z,z>-1.8?.348:.269,.023);
    }
    hoop(g,m.alloy,cx,cy,-2.78,.185,.030);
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
    recess:[0x242f37,.83,.24],cell:[0x15242d,.64,.31],cell2:[0x1e303d,.7,.31],
    rib:[0x697b86,.73,.36],glass:[0x101c24,.33,.32],redLight:[0xc16b63,.54,.24,0x7c2a23]});
  place(s,new T.SphereGeometry(1.18,36,24),m.body);
  place(s,new T.SphereGeometry(1.19,32,12,0,Math.PI*2,0,.59),m.pale);
  zcyl(s,m.panel,0,0,1.00,.88,.99,.23,24);
  zcyl(s,m.glass,0,0,1.163,.756,.792,.13,24);
  hoop(s,m.pale,0,0,1.25,.773,.061);
  hoop(s,m.rib,0,0,1.258,.345,.038,24);
  hoop(s,m.panel,0,0,1.271,.721,.018);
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
      const a=k*Math.PI/4;
      bar(arm,m.pale,[Math.sin(a)*.31,1.37,Math.cos(a)*.31],[Math.sin(a)*.43,2.44,Math.cos(a)*.43],.042);
    }
    const panel=new T.Group();panel.position.x=side*3.12;panel.rotation.y=side*Math.PI/2;s.add(panel);
    const hex=[[-.95,-3.80],[.95,-3.80],[2.32,0],[.95,3.80],[-.95,3.80],[-2.32,0]];
    slab(panel,m.recess,hex,.14,0,0,-.07,0);
    for(const face of [-1,1]){
      const plateZ=face*.085,trimZ=face*.125;
      for(let j=0;j<hex.length;j++){
        const A=hex[j],B=hex[(j+1)%hex.length];
        const tile=[[A[0]*.09,A[1]*.09],[A[0]*.918,A[1]*.918],[B[0]*.918,B[1]*.918],[B[0]*.09,B[1]*.09]];
        slab(panel,j%2?m.cell2:m.cell,tile,.014,0,0,plateZ,0);
        bar(panel,m.rib,[A[0],A[1],trimZ],[B[0],B[1],trimZ],.064);
        bar(panel,m.panel,[A[0]*.105,A[1]*.105,trimZ],[A[0]*.96,A[1]*.96,trimZ],.055);
        for(let j2=1;j2<=3;j2++){
          const f=j2/4,c=[A[0]*(1-f)+B[0]*f,A[1]*(1-f)+B[1]*f];
          bar(panel,m.recess,[c[0]*.21,c[1]*.21,face*.111],[c[0]*.886,c[1]*.886,face*.111],.012,5);
        }
        for(let i=1;i<=8;i++){
          const t=i/9,a=[A[0]*t,A[1]*t],b=[B[0]*t,B[1]*t];
          const aa=a.map((c,k)=>c*.96+b[k]*.04),bb=b.map((c,k)=>c*.96+a[k]*.04);
          bar(panel,m.panel,[aa[0],aa[1],face*.105],[bb[0],bb[1],face*.105],.015);
        }
      }
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        zcyl(panel,m.rib,Math.cos(a)*.474,Math.sin(a)*.474,face*.289,.021,.021,.033,6);
      }
      zcyl(panel,m.panel,0,0,face*.18,.53,.53,.18,12);
      zcyl(panel,m.body,0,0,face*.27,.34,.38,.12,12);
      hoop(panel,m.pale,0,0,face*.332,.24,.037,16);
    }
  }
  return pack(s);
}
