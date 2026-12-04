import * as T from 'three';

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
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const cx=canvas.getContext('2d');
  let grainSeed=3921;
  const noise=()=>{grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0;return grainSeed/4294967296;};
  const grains=cx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const n=(512*y+x)*4;
    const v=Math.round(228+7*Math.sin(x*.043+y*.011)+5*Math.cos(y*.031-x*.020)+(noise()-.5)*25);
    grains.data[n]=v;grains.data[n+1]=v;grains.data[n+2]=v-2;grains.data[n+3]=255;
  }
  cx.putImageData(grains,0,0);
  for(let i=0;i<410;i++){
    const x=noise()*512,y=noise()*512,l=2+noise()*28;
    cx.strokeStyle=i%3?'rgba(36,29,23,.12)':'rgba(255,251,231,.16)';
    cx.lineWidth=.3+noise()*1.5;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+l,y+(.2-noise())*5);cx.stroke();
  }
  for(let i=0;i<54;i++){
    const x=noise()*512,y=noise()*512,r=3+noise()*22;
    const wash=cx.createRadialGradient(x,y,0,x,y,r);wash.addColorStop(0,'rgba(42,29,22,.24)');wash.addColorStop(1,'rgba(42,29,22,0)');
    cx.fillStyle=wash;cx.fillRect(x-r,y-r,r*2,r*2);
  }
  const wear=new T.CanvasTexture(canvas);wear.colorSpace=T.SRGBColorSpace;wear.anisotropy=4;
  const steel=(c,r=.69,m=.32)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:wear});
  const base=steel(0x999388), dark=steel(0x3b4145), rib=steel(0x686a66), trim=steel(0xb9b0a0);
  const panels=[0xaaa395,0x8c8981,0xb3aa98,0x9a968b,0xa09885,0x7c7c74].map(x=>steel(x));
  const red=steel(0x78473f), glass=steel(0x152c38,.28,.58);
  const glow=new T.MeshStandardMaterial({color:0x8aceff,emissive:0x47a8ff,emissiveIntensity:1.5,roughness:.4});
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
  // Revolved, layered hull; exposed belt separates the two beveled shells.
  const profile=[[0,-.75],[.63,-.75],[1.26,-.60],[3.56,-.32],[3.72,-.16],[3.72,.12],[3.55,.28],[1.3,.65],[.8,.73],[0,.73]];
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
        const r=1.42+rand()*1.86, u=t+(rand()-.5)*.13;
        box(Math.sin(u)*r,side*(.35+(3.72-r)*.14),Math.cos(u)*r,.06+rand()*.13,.025+rand()*.065,.08+rand()*.25,rand()>.34?rib:trim,u);
      }
    }
    cyl(0,side*.73,0,1.26,.16,dark,40);
    cyl(0,side*.84,0,1.06,.14,base,40);
    ring(0,side*.92,0,.76,.045);
    cyl(0,side*.92,0,.40,.14,dark);
    cyl(0,side*1.00,0,.27,.10,trim);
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
    const mand=mesh(new T.ExtrudeGeometry(sh,{depth:.46,bevelEnabled:true,bevelSize:.08,bevelThickness:.07,bevelSegments:2,steps:1}),base,0,-.24,0);
    mand.rotation.x=-Math.PI/2;
    for(let i=0;i<3;i++){
      const z=3.42+i*.55;
      box(s*(1.38-i*.14),.30,z,.72-i*.15,.055,.37,i===1?red:panels[(i+2)%panels.length],s*.18);
      box(s*.88,-.12,z,.06,.18,.36,dark);
    }
    box(s*1.58,-.14,3.57,.27,.2,1.05,rib,s*.23);
  }
  // Off-center connection tunnel and cockpit canopy.
  box(3.03,.04,.59,2.0,.63,.85,rib,-.2);
  box(3.24,.40,.67,1.54,.11,.52,trim,-.2);
  const pod=mesh(new T.CylinderGeometry(.43,.54,1.42,12),base,4.04,.14,1.33);
  pod.rotation.x=Math.PI/2;
  const front=mesh(new T.CylinderGeometry(.29,.43,.53,10),glass,4.04,.14,2.28);
  front.rotation.x=Math.PI/2;
  for(let i=0;i<10;i++){
    const t=i/10*Math.PI*2;box(4.04+Math.cos(t)*.355,.14+Math.sin(t)*.355,2.29,.046,.043,.51,trim);
  }
  mesh(new T.TorusGeometry(.287,.037,7,20),trim,4.04,.14,2.55);
  for(const side of [-1,1]){
    const k=4.04+side*.379;
    for(let j=0;j<3;j++)box(k,.20,1.71+j*.145,.046,.086,.11,glass);
    tube([k,.29,1.63],[k,.29,2.14],.019,rib);
  }
  const dish=mesh(new T.SphereGeometry(.54,24,12,0,Math.PI*2,0,Math.PI/2),trim,-1.7,1.29,.30);
  dish.scale.y=.34;dish.rotation.z=-.42;
  cyl(-1.7,.96,.30,.17,.49,dark);
  const lip=ring(-1.7,1.30,.30,.54,.036,rib);lip.rotation.z=-.42;
  box(-1.7,1.58,.30,.075,.24,.075,dark);
  // Ramp, belly plates and rear engine strip.
  const ramp=box(2.78,-.71,.92,.62,.13,1.29,trim,-.21);ramp.rotation.x=-.24;
  for(let i=0;i<5;i++)box(2.78,-.65,.48+i*.19,.5,.02,.027,dark,-.21);
  for(let i=0;i<23;i++){
    const t=Math.PI-.76+i/22*1.52,x=Math.sin(t)*3.68,z=Math.cos(t)*3.68;
    box(x,.0,z,.23,.18,.15,dark,t);
    box(Math.sin(t)*3.77,.01,Math.cos(t)*3.77,.201,.085,.062,glow,t);
  }
  for(const [x,z] of [[-1.12,-2.05],[1.05,-2.03],[-.53,-2.3],[.48,-2.37],[-.94,-2.76],[.82,-2.78]]){
    cyl(x,.53,z,.24,.10,dark,18);ring(x,.59,z,.18,.022);
    for(let i=-2;i<=2;i++)box(x+i*.049,.59,z,.019,.035,.27,rib);
  }
  return ship;
}
