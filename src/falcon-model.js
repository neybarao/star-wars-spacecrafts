import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const points = [
  { id:'cabine', title:'Cabine lateral', anchor:[4.33,.82,2.06], offset:[4,3,5], body:'A cabine fica fora do eixo central. Esse volume deslocado quebra a simetria do casco e torna a Falcon reconhecível mesmo de longe.' },
  { id:'antena', title:'Antena circular', anchor:[-1.7,1.65,.30], offset:[-4,4,4], body:'Este é o prato circular da configuração escolhida: a Falcon de Uma Nova Esperança.' },
  { id:'rampa', title:'Rampa de embarque', anchor:[2.95,-.79,.9], offset:[4,-3,3], body:'Acesso à nave pelo lado inferior do casco. A vista de inspeção desce para mostrar a abertura entre o casco e a rampa.' },
  { id:'motores', title:'Motores traseiros', anchor:[0,.0,-3.63], offset:[1,2,-6], body:'A faixa azul corre ao longo da popa. Vista por trás, ela destaca a curva larga do conjunto de propulsão.' },
  { id:'mandibulas', title:'Mandíbulas frontais', anchor:[.82,.57,4.4], offset:[2,4,5], body:'As duas extensões do casco deixam um vão aberto na proa e criam a silhueta bifurcada característica da nave.' },
];

export function buildFalcon() {
  const ship=new T.Group();
  // Original deterministic texture, shared across the hull materials.
  const canvas=typeof document==='undefined'?null:document.createElement('canvas');
  if(canvas)canvas.width=canvas.height=512;
  const cx=canvas?.getContext('2d');
  let wear=null;
  if(cx){
  let grainSeed=3921;
  const noise=()=>{grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0;return grainSeed/4294967296;};
  const grains=cx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const n=(512*y+x)*4;
    const v=Math.round(228+7*Math.sin(x*.043+y*.011)+5*Math.cos(y*.031-x*.020)+(noise()-.5)*25);
    grains.data[n]=v;grains.data[n+1]=v;grains.data[n+2]=v-2;grains.data[n+3]=255;
  }
  cx.putImageData(grains,0,0);
  for(let i=0;i<640;i++){
    const x=noise()*512,y=noise()*512,l=2+noise()*28;
    cx.strokeStyle=i%3?'rgba(31,23,19,.15)':'rgba(254,244,219,.18)';
    cx.lineWidth=.3+noise()*1.5;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+l,y+(.2-noise())*5);cx.stroke();
  }
  for(let i=0;i<75;i++){
    const x=noise()*512,y=noise()*512,r=2+noise()*31;
    const wash=cx.createRadialGradient(x,y,0,x,y,r);wash.addColorStop(0,'rgba(32,28,23,.32)');wash.addColorStop(1,'rgba(42,29,22,0)');
    cx.fillStyle=wash;cx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Broken, irregular grime strokes and slightly exposed metal at scratch edges.
  for(let i=0;i<42;i++){
    const x=noise()*512,y=noise()*512,w=3+noise()*44,h=.5+noise()*3;
    cx.fillStyle='rgba(26,24,20,.14)';cx.fillRect(x,y,w,h);
    cx.fillStyle='rgba(252,243,221,.10)';cx.fillRect(x,y+h,w*.76,.7);
  }
  wear=new T.CanvasTexture(canvas);wear.colorSpace=T.SRGBColorSpace;wear.anisotropy=4;
  }
  const steel=(c,r=.79,m=.33)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:wear,bumpMap:wear,bumpScale:.010});
  const base=steel(0x807d73), dark=steel(0x292e32,.82), rib=steel(0x60635b), trim=steel(0xada695);
  const panels=[0xa9a698,0x86867c,0xb0aa96,0x969184,0xa29a89,0x797c74].map(x=>steel(x));
  const red=steel(0x6e4137), glass=new T.MeshStandardMaterial({color:0x1b2830,roughness:.24,metalness:.10});
  const oxidation=steel(0x524839,.89,.24), insetMetal=steel(0x21282c,.85,.20);
  const rawAlloy=steel(0x767771,.62,.52), underSkin=steel(0x494942,.84,.34), pipe=steel(0x645547,.77,.45);
  const glow=new T.MeshStandardMaterial({color:0x85b2d0,emissive:0x2877ac,emissiveIntensity:1.25,roughness:.53});
  let seed=63;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const mesh=(geo,mat,x=0,y=0,z=0)=>{
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);ship.add(o);return o;
  };
  const box=(x,y,z,w,h,l,mat=base,angle=0)=>{
    const o=mesh(new T.BoxGeometry(w,h,l),mat,x,y,z);o.rotation.y=angle;return o;
  };
  const cyl=(x,y,z,r,h,mat=base,n=24)=>mesh(new T.CylinderGeometry(r,r,h,n),mat,x,y,z);
  const ring=(x,y,z,r,t,mat=trim)=>{
    const o=mesh(new T.TorusGeometry(r,t,7,40),mat,x,y,z);o.rotation.x=Math.PI/2;return o;
  };
  function sector(a,b,ri,ro,y,mat,side=1) {
    const pos=[], idx=[], uvs=[], n=10;
    for(let i=0;i<=n;i++){
      const t=a+(b-a)*i/n;
      for(const r of [ri,ro]){
        const x=Math.sin(t)*r,z=Math.cos(t)*r;
        pos.push(x,side*(y+(3.72-r)*.14),z);uvs.push(.5+x/8,.5+z/8);
      }
      if(i){const k=i*2;if(side===-1)idx.push(k-2,k,k-1,k-1,k,k+1);else idx.push(k-2,k-1,k,k-1,k+1,k);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(idx);geo.computeVertexNormals();return mesh(geo,mat);
  }
  // Chamfered armor with a second ring of vertices for real highlight edges.
  function plateCap(x,y,z,w,l,h,mat,angle=0,side=1){
    const q=Math.min(w,l)*.16, bevel=Math.min(q*.56,h*.60);
    const border=(W,L,t)=>[[-W/2+t,-L/2],[W/2-t,-L/2],[W/2,-L/2+t],[W/2,L/2-t],[W/2-t,L/2],[-W/2+t,L/2],[-W/2,L/2-t],[-W/2,-L/2+t]];
    const rings=[[w,l,0],[w,l,h-bevel],[w-2*bevel,l-2*bevel,h]];
    const vertex=[],uv=[],idx=[];
    for(const [width,length,level] of rings)for(const [a,b] of border(width,length,Math.max(.012,q-bevel*(level===h?1:0)))){
      vertex.push(a,side*level,b);uv.push(.5+(x+a)/8,.5+(z+b)/8);
    }
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      const a=j*8+i,b=j*8+(i+1)%8,c=b+8,d=a+8;
      idx.push(a,d,c,a,c,b);
    }
    for(let i=1;i<7;i++)idx.push(16,16+i+1,16+i);
    if(side<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertex,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();
    const o=mesh(flat,mat,x,y,z);o.rotation.y=angle;return o;
  }
  // Revolved, layered hull; exposed belt separates the two beveled shells.
  const profile=[[0,-.75],[.63,-.75],[1.26,-.60],[3.50,-.32],[3.64,-.23],[3.69,-.17],[3.69,.10],[3.62,.16],[3.51,.28],[1.3,.65],[.8,.73],[0,.73]];
  mesh(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),100),base);
  cyl(0,0,0,3.71,.23,dark,100);
  for (let i=0;i<96;i++){
    const a=i/96*Math.PI*2,x=Math.sin(a)*3.68,z=Math.cos(a)*3.68;
    if(z>-2.6) box(x,0,z,.072,.19,.084,i%4===0?trim:rib,a);
  }
  for(const side of [-1,1]){
    for(let i=0;i<26;i++){
      const a=i/26*Math.PI*2,b=(i+1)/26*Math.PI*2;
      sector(a+.011,b-.008,1.15,2.53,.33,panels[i%panels.length],side);
      sector(a+.010+(i%4)*.006,b-.019,2.58,3.49,.34,[3,10,18].includes(i)&&side>0?red:panels[(i+3)%panels.length],side);
      const t=(a+b)/2;
      for(let j=0;j<4;j++){
        const r=1.42+rand()*1.86,u=t+(rand()-.5)*.13;
        const w=.06+rand()*.14,h=.021+rand()*.041,l=.08+rand()*.23,mat=rand()>.34?rib:trim;
        plateCap(Math.sin(u)*r,side*(.35+(3.72-r)*.14),Math.cos(u)*r,w,l,h,mat,u,side);
      }
      for(let j=0;j<2;j++){
        const y=.344+j*.002,ri=1.49+1.22*j,ro=1.86+1.20*j;
        if((i+j)%3!==0)sector(a+.034+(i%4)*.007,b-.021,ri,ro,y+.012,panels[(i+2*j+4)%panels.length],side);
      }
    }
    for(let i=0;i<39;i++){
      const a=i/39*Math.PI*2+(side<0?.04:0);
      const r=1.43+rand()*1.84, y=side*(.35+(3.72-r)*.14);
      const x=Math.sin(a)*r,z=Math.cos(a)*r;
      const w=.09+rand()*.22,l=.09+rand()*.36;
      box(x,y+side*.025,z,w,.038,l,i%7===0?oxidation:dark,a);
      plateCap(x+Math.cos(a)*.015,y+side*.051,z,w*.76,l*.72,.025,i%4===0?trim:rib,a,side);
      if(i%4===0)for(let j=-1;j<=1;j++){
        const d=j*.053;
        box(x+d*Math.cos(a),y+side*.075,z-d*Math.sin(a),.012,.022,l*.59,dark,a);
      }
      if(i%5===0)cyl(x,y+side*.065,z,.055,.033,trim,12);
    }
    cyl(0,side*.71,0,1.24,.11,dark,40);
    cyl(0,side*.78,0,1.06,.10,base,40);
    ring(0,side*.84,0,.76,.027,dark);
    ring(0,side*.83,0,.98,.018,trim);
    for(let i=0;i<16;i++){
      const a=i/16*Math.PI*2;
      cyl(Math.sin(a)*.91,side*.844,Math.cos(a)*.91,.033,.028,rib,8);
    }
    cyl(0,side*.84,0,.40,.10,insetMetal);
    cyl(0,side*.893,0,.26,.055,rawAlloy);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(Math.sin(a)*.55,side*.837,Math.cos(a)*.55,.06,.033,.21,i%2?trim:rib,a);
    }
  }
  // Exposed sidewall recesses and pipes around the midline.
  const tube=(from,to,r,mat)=>{
    const A=new T.Vector3(...from),B=new T.Vector3(...to),v=B.clone().sub(A),p=A.clone().lerp(B,.5);
    const o=mesh(new T.CylinderGeometry(r,r,v.length(),7),mat,p.x,p.y,p.z);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  };
  for(let i=0;i<12;i++){
    const a=.35+i*.51;
    if(Math.cos(a)<-.64 || (a>.85&&a<1.75))continue;
    const coord=(t,r,y)=>[Math.sin(t)*r,y,Math.cos(t)*r];
    box(...coord(a,3.72,.034),.35,.15,.043,dark,a);
    for(let j=-2;j<=2;j++)box(...coord(a+j*.022,3.75,.03),.024,.11,.034,j===0?trim:rib,a);
    tube(coord(a-.13,3.73,-.11),coord(a+.13,3.73,-.11),.020,trim);
    tube(coord(a-.105,3.75,.135),coord(a+.105,3.75,.135),.017,rib);
  }
  for(const a of [.92,2.42,3.45,4.64,5.19]){
    const r=2.81,x=Math.sin(a)*r,z=Math.cos(a)*r,y=.34+(3.72-r)*.14;
    box(x,y+.018,z,.5,.06,.29,dark,a);
    for(let j=-3;j<=3;j++){
      const u=j*.060;
      box(x+Math.cos(a)*u,y+.055,z-Math.sin(a)*u,.022,.04,.26,j===0?trim:rib,a);
    }
    tube([x,y+.07,z],[x+.17,y+.065,z+.22],.022,trim);
  }
  for(const s of [-1,1]){
    const outline=[[.64,2.35],[2.15,2.34],[1.57,4.88],[1.08,5.24],[.70,5.24]].map(([x,z])=>[s*x,z]);
    const sh=new T.Shape();outline.forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));sh.closePath();
    const jawGeo=new T.ExtrudeGeometry(sh,{depth:.43,bevelEnabled:true,bevelSize:.065,bevelThickness:.049,bevelSegments:3,steps:1});
    const jp=jawGeo.attributes.position;
    for(let k=0;k<jp.count;k++){
      const forward=T.MathUtils.clamp((-jp.getY(k)-2.7)/2.65,0,1);
      jp.setZ(k,.21+(jp.getZ(k)-.21)*(1-forward*.46));
    }
    jawGeo.computeVertexNormals();
    const mand=mesh(jawGeo,base,0,-.225,0);
    mand.rotation.x=-Math.PI/2;
    for(let i=0;i<3;i++){
      const z=3.42+i*.55;
      plateCap(s*(1.38-i*.14),.195-(z-3.2)*.045,z,.73-i*.14,.39,.038,i===1?red:panels[(i+2)%panels.length],s*.18);
      box(s*.88,-.12,z,.06,.18,.36,dark);
    }
    box(s*1.58,-.14,3.57,.27,.2,1.05,rib,s*.23);
    for(let i=0;i<6;i++){
      const z=2.90+i*.35,x=s*(1.46-i*.079);
      const y=.214-(z-2.90)*.039;
      box(x,y,z,.49-i*.021,.014,.035,dark,s*.20);
      plateCap(x+s*.19,y+.009,z-.085,.078,.19,.023,i%3?rib:oxidation,s*.14);
      plateCap(x-s*.17,y+.010,z+.10,.041,.13,.021,trim,s*.15);
      if(i>1){
        const railX=s*(.826-i*.009);
        tube([railX,y-.13,z-.19],[railX,y-.13,z+.12],.018,rawAlloy);
        plateCap(x+s*.10,y-.104,z-.095,.048,.129,.041,pipe,s*.16,-1);
      }
    }
    tube([s*.77,.06,3.15],[s*.77,.06,4.88],.028,rib);
  }
  // Off-center passage with paneled shoulders and a framed, filled cockpit.
  box(2.99,.025,.61,1.94,.61,.78,rib,-.2);
  box(3.18,.36,.68,1.35,.12,.58,base,-.2);
  for(let i=0;i<6;i++){
    box(2.53+i*.21,.44,.62+i*.036,.064,.046,.57,i%2?rib:rawAlloy,-.2);
    box(2.58+i*.21,.09,.27+i*.036,.10,.12,.045,dark,-.2);
  }
  const cockpitCenter=new T.Vector3(4.02,.12,0);
  const cabin=mesh(new T.CylinderGeometry(.43,.46,1.19,12),base,4.02,.12,1.30);cabin.rotation.x=Math.PI/2;
  for(const z of [.80,1.03,1.81]){
    mesh(new T.TorusGeometry(z===.80?.465:.441,.020,6,32),z===1.03?dark:rawAlloy,4.02,.12,z);
  }
  // The tapered glazing is built pane-by-pane, not as an open tube.
  const radial=(r,a,z)=>[cockpitCenter.x+Math.cos(a)*r,cockpitCenter.y+Math.sin(a)*r,z];
  const panes=(entries,mat)=>{
    const geo=new T.BufferGeometry(),vertices=[],uvs=[];
    entries.forEach(c=>{for(const k of [0,1,2,0,2,3]){
      vertices.push(...c[k]);uvs.push(k===1||k===2?1:0,k>=2?1:0);
    }});
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeVertexNormals();
    mesh(geo,mat);
  };
  const clearGlass=glass.clone();clearGlass.side=T.DoubleSide;
  const frames=rawAlloy.clone();frames.side=T.DoubleSide;
  const n=8;
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,u=.055;
    const topHalf=i<4;
    panes([[radial(.425,a+u,1.85),radial(.425,b-u,1.85),radial(.286,b-u,2.47),radial(.286,a+u,2.47)]],topHalf?clearGlass:frames);
    tube(radial(.432,a,1.83),radial(.294,a,2.49),.023,rawAlloy);
    tube(radial(.360,a,2.13),radial(.360,b,2.13),.014,dark);
  }
  mesh(new T.CircleGeometry(.281,n),glass,4.02,.12,2.487);
  mesh(new T.TorusGeometry(.283,.029,7,n),trim,4.02,.12,2.49);
  tube([3.79,.12,2.51],[4.25,.12,2.51],.019,rawAlloy);
  tube([4.02,-.11,2.51],[4.02,.35,2.51],.017,rawAlloy);
  for(const side of [-1,1]){
    for(let j=0;j<4;j++)box(4.02+side*.408,.13,1.08+j*.14,.046,.063,.083,j===2?insetMetal:rawAlloy);
    tube([4.02+side*.418,.25,.90],[4.02+side*.387,.23,1.82],.019,rib);
  }
  // A shallower concave reflector and its compact truss mount.
  cyl(-1.7,.81,.30,.17,.23,dark);
  tube([-1.87,.83,.21],[-1.79,1.11,.39],.043,rawAlloy);
  tube([-1.52,.83,.37],[-1.72,1.11,.39],.043,rawAlloy);
  const dish=new T.Group();
  dish.position.set(-1.7,1.18,.30);dish.rotation.z=-.49;dish.rotation.x=.28;ship.add(dish);
  const dishProfile=[[0,0],[.12,.005],[.31,.048],[.50,.151],[.54,.186],[.54,.232],[.50,.213],[.30,.109],[.12,.062],[0,.055]];
  const dishMesh=new T.Mesh(new T.LatheGeometry(dishProfile.map(([r,y])=>new T.Vector2(r,y)),42),trim);dish.add(dishMesh);
  const rimRing=new T.Mesh(new T.TorusGeometry(.536,.023,7,44),rib);rimRing.rotation.x=Math.PI/2;rimRing.position.y=.216;dish.add(rimRing);
  const receiver=new T.Mesh(new T.CylinderGeometry(.027,.049,.30,12),rawAlloy);receiver.position.y=.201;dish.add(receiver);
  const tip=new T.Mesh(new T.SphereGeometry(.039,12,8),dark);tip.position.y=.358;dish.add(tip);
  // Ramp, belly plates and rear engine strip.
  const ramp=box(2.78,-.71,.92,.62,.13,1.29,trim,-.21);ramp.rotation.x=-.24;
  for(let i=0;i<5;i++)box(2.78,-.65,.48+i*.19,.5,.02,.027,dark,-.21);
  for(let i=0;i<23;i++){
    const t=Math.PI-.76+i/22*1.52,x=Math.sin(t)*3.68,z=Math.cos(t)*3.68;
    box(x,.0,z,.24,.21,.15,dark,t);
    box(Math.sin(t)*3.76,-.07,Math.cos(t)*3.76,.204,.033,.068,trim,t);
    box(Math.sin(t)*3.76,.085,Math.cos(t)*3.76,.205,.027,.068,oxidation,t);
    box(Math.sin(t)*3.77,.01,Math.cos(t)*3.77,.201,.085,.062,glow,t);
  }
  // Recessed cooling wells. Lathe profiles show a slanted lip and inner wall.
  for(const [x,z] of [[-1.12,-2.05],[1.05,-2.03],[-.53,-2.3],[.48,-2.37],[-.94,-2.76],[.82,-2.78]]){
    const y=.34+(3.72-Math.hypot(x,z))*.14;
    const profile=[[.207,.015],[.245,.027],[.252,.052],[.245,.072],[.218,.078],[.183,.060],[.169,.017],[.183,.015]];
    const rim=mesh(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),28),rawAlloy,x,y,z);
    rim.geometry.userData.batchable=true;
    cyl(x,y+.019,z,.184,.032,insetMetal,26);
    ring(x,y+.033,z,.165,.011,dark);
    for(let j=-3;j<=3;j++){
      const d=j*.046,l=Math.sqrt(.163**2-d*d)*1.84;
      plateCap(x+d,y+.042,z,.020,l,.018,rib);
    }
    for(let j=0;j<4;j++){
      const a=Math.PI*j/2+.40;
      cyl(x+Math.sin(a)*.226,y+.083,z+Math.cos(a)*.226,.017,.016,underSkin,8);
    }
  }
  for(const s of [-1,1]){
    for(const [x,z,l,w] of [[1.86,2.28,.55,.32],[2.52,1.39,.46,.27],[2.40,-1.54,.39,.25]]){
      const y=.395+(3.72-Math.hypot(x,z))*.12,rot=s*.33;
      box(s*x,y,z,w,.045,l,insetMetal,rot);
      for(let b=0;b<5;b++){
        const zz=z-l*.37+b*l*.165;
        box(s*x+s*.028,y+.030,zz,w*.8,.018,.031,b%2===0?rawAlloy:dark,rot);
      }
      for(const k of [-1,1])box(s*x+k*.15,y+.025,z,.031,.031,l*.96,k===s?trim:rib,rot);
    }
    tube([s*2.49,.442,1.14],[s*2.27,.494,.87],.027,oxidation);
    tube([s*2.27,.494,.87],[s*1.97,.530,.95],.027,oxidation);
  }
  // Asymmetric repair covers and grouped pipes follow the pressure hull.
  for(const side of [-1,1])for(const [cx,cz,angle] of [[1.80,1.65,.37],[-2.29,-.37,-.49],[1.95,-1.2,.63],[-2.18,1.05,-.32]]){
    const skin=(x,z)=>side*(.344+(3.72-Math.hypot(x,z))*.14);
    const xy=(u,v)=>[cx+Math.cos(angle)*u+Math.sin(angle)*v,cz-Math.sin(angle)*u+Math.cos(angle)*v];
    for(let channel=0;channel<3;channel++){
      const u=channel*.089-.089;
      const [x,z]=xy(u,-.24+channel*.05),[tx,tz]=xy(u,.10);
      const [ex,ez]=xy(u+.073,.23+channel*.035);
      tube([x,skin(x,z)+side*.023,z],[tx,skin(tx,tz)+side*.023,tz],.015,channel===1?pipe:rawAlloy);
      tube([tx,skin(tx,tz)+side*.023,tz],[ex,skin(ex,ez)+side*.023,ez],.015,channel===1?pipe:rawAlloy);
      plateCap(x,skin(x,z),z,.057,.082,.031,rib,angle,side);
      plateCap(ex,skin(ex,ez),ez,.067,.074,.031,dark,angle,side);
    }
    const [px,pz]=xy(-.23,.11);
    plateCap(px,skin(px,pz)-side*.004,pz,.22,.29,.033,underSkin,angle,side);
    plateCap(px,skin(px,pz)+side*.026,pz,.17,.24,.021,panels[1],angle,side);
  }
  // Batch fixed small pieces by material; keep the main hull geometry for hotspot occlusion.
  const buckets=new Map();
  for(const object of [...ship.children]){
    if(!object.isMesh||(!object.geometry.userData.batchable&&['LatheGeometry','ExtrudeGeometry','SphereGeometry'].includes(object.geometry.type)))continue;
    object.updateMatrix();
    const g=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    g.applyMatrix4(object.matrix);
    if(!buckets.has(object.material))buckets.set(object.material,[]);
    buckets.get(object.material).push(g);
  }
  for(const [mat,geometries] of buckets){
    const merged=mergeGeometries(geometries);
    if(!merged){geometries.forEach(g=>g.dispose());continue;}
    for(const object of [...ship.children]){
      if(object.material===mat&&(object.geometry.userData.batchable||!['LatheGeometry','ExtrudeGeometry','SphereGeometry'].includes(object.geometry.type))){
        ship.remove(object);object.geometry.dispose();
      }
    }
    ship.add(new T.Mesh(merged,mat));geometries.forEach(g=>g.dispose());
  }
  return ship;
}
