import * as T from 'three';
import { Kit } from './hull-kit.js';

// Z points forward, Y up. Starboard is therefore -X: the cockpit sits on the
// pilot's right and the dish on the left, as on the Episode IV ship.
export const points = [
  { id:'cabine', title:'Cabine lateral', anchor:[-4.22,.52,2.62], offset:[-3.4,2.6,5.2], body:'A cabine fica fora do eixo central, a estibordo. Esse volume deslocado quebra a simetria do casco e torna a Falcon reconhecível mesmo de longe.' },
  { id:'antena', title:'Antena circular', anchor:[1.72,1.42,1.62], offset:[4,3.4,5], body:'Este é o prato circular da configuração escolhida: a Falcon de Uma Nova Esperança.' },
  { id:'rampa', title:'Rampa de embarque', anchor:[-2.05,-.98,1.42], offset:[-3.4,-3.2,4], body:'Acesso à nave pelo lado inferior do casco. A vista de inspeção desce para mostrar a abertura entre o casco e a rampa.' },
  { id:'motores', title:'Motores traseiros', anchor:[0,.02,-3.92], offset:[1.6,1.7,-6], body:'A faixa azul corre ao longo da popa. Vista por trás, ela destaca a curva larga do conjunto de propulsão.' },
  { id:'mandibulas', title:'Mandíbulas frontais', anchor:[.95,.42,4.75], offset:[2.4,3.2,5], body:'As duas extensões do casco deixam um vão aberto na proa e criam a silhueta bifurcada característica da nave.' },
];

const R=3.72, RIM=.25;
const crown=r=>RIM+(R-Math.min(r,R))*.152;
const {sin,cos,PI}=Math;

export function buildFalcon(){
  const k=new Kit({tile:3.4,seed:71}),rand=k.rand;
  const hull=k.material(0xa7a294,{skin:'worn'}),light=k.material(0xb9b4a4,{skin:'worn'}),aged=k.material(0x8f897b,{skin:'worn'});
  const under=k.material(0x77736a,{skin:'worn'}),dark=k.material(0x2b2d2e,{skin:'metal',metal:.35});
  const gear=k.material(0x77756c,{skin:'metal',metal:.42}),steel=k.material(0x94938b,{skin:'metal',metal:.55}),pipe=k.material(0x6b5c4c,{skin:'metal',metal:.4});
  const rust=k.material(0x5a2f25,{skin:'worn'}),ochre=k.material(0x8f7c57,{skin:'worn'});
  const glass=k.glass(),glow=k.material(0xbfe2ff,{skin:null,glow:0x5fb4ff,glowPower:3.2});
  // Lathe profiles run up the outside and in over the top; mirrored ones reverse.
  const facing=(profile,s)=>{const out=profile.map(([r,y])=>[r,y*s]);return s<0?out.reverse():out;};
  const parts=[gear,gear,dark,aged,steel,pipe];
  const polar=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  const plateMaterial=()=>{const q=rand();return q<.022?rust:q<.045?ochre:q<.30?light:q<.52?aged:hull;};

  // Structural body under the plating: two shallow cones around a deep waist.
  for(const s of [1,-1])k.lathe(under,facing([[R-.30,0],[R-.30,.15],[R,.17],[R-.02,RIM-.012],[1.0,crown(1)-.012],[1.0,.60],[0,.60]],s),[0,0,0],[0,1,0],96,{shell:true});

  // Feature zones stay clear of the regular plating.
  const pits=[[.92,2.45,.40],[-.86,2.50,.36],[2.05,2.35,.34],[-2.12,2.40,.38]];
  const vents=[-.80,-.48,-.16,.16,.48,.80].map(a=>[PI+a,Math.abs(a)<.3?2.86:2.72]);
  const wrap=a=>Math.atan2(sin(a),cos(a));
  const clear=(a,r,side)=>{
    const [x,,z]=polar(a,r,0);
    if(Math.abs(x)<.56&&z>0)return false;
    if(Math.abs(z)<.62&&Math.abs(x)>1)return false;
    if(pits.some(([b,q,w])=>Math.hypot(x-sin(b)*q,z-cos(b)*q)<w+.10))return false;
    if(side>0&&vents.some(([b,q])=>Math.hypot(x-sin(b)*q,z-cos(b)*q)<.35))return false;
    return true;
  };
  for(const s of [1,-1]){
    const rings=[[1.13,1.74,22],[1.75,2.40,30],[2.41,3.06,38],[3.07,3.70,44]];
    rings.forEach(([r0,r1,n],band)=>{
      const step=PI*2/n,phase=band*.07+(s<0?.04:0);
      for(let i=0;i<n;i++){
        const span=rand()<.22&&i<n-1?2:1,a=phase+i*step,b=a+span*step;
        const spans=rand()<.30?[[r0,r0+(r1-r0)*(.35+rand()*.3)]]:[[r0,r1]];
        if(spans[0][1]!==r1)spans.push([spans[0][1],r1]);
        for(const [p,q] of spans){
          // Test the footprint, not only the middle, so plates end at features.
          const pieces=[];const cells=4;
          for(let c=0;c<cells;c++){
            const u0=a+(b-a)*c/cells,u1=a+(b-a)*(c+1)/cells;
            const ok=[u0,u1].every(u=>[p,(p+q)/2,q].every(r=>clear(u,r,s)));
            if(ok){const last=pieces.at(-1);if(last&&last[1]===c)last[1]=c+1;else pieces.push([c,c+1]);}
          }
          const material=plateMaterial(),h=.016+rand()*.022;
          for(const [c0,c1] of pieces){
            const u0=a+(b-a)*c0/cells+.0035,u1=a+(b-a)*c1/cells-.0035;
            k.skinPlate(material,(u,r)=>polar(u,r,s*crown(r)),[u0,u1],[p+.008,q-.008],h,{nu:c1-c0,flip:s>0,turn:(u0+u1)/2});
            // A few flush service fittings, aligned with their plate.
            if(rand()<.32){
              const u=u0+(u1-u0)*(.25+rand()*.5),r=p+(q-p)*(.25+rand()*.5);
              const n=new T.Vector3(sin(u)*.152,s,cos(u)*.152).normalize(),out=new T.Vector3(cos(u),0,-sin(u)),along=out.clone().cross(n);
              const c=new T.Vector3(...polar(u,r,s*crown(r))).addScaledVector(n,h);
              k.machinery(parts,c,out,along,[.10+rand()*.14,.12+rand()*.24],{cell:.085,high:.045,low:.012,pipes:.3});
            }
          }
        }
      }
    });
    // Exposed service pits: rim, sunken floor and packed machinery.
    for(const [a,r,w] of pits){
      const n=new T.Vector3(sin(a)*.152,s,cos(a)*.152).normalize(),c=new T.Vector3(...polar(a,r,s*crown(r)));
      k.lathe(aged,[[w+.09,-.01],[w+.09,.030],[w+.05,.046],[w,.040],[w-.01,-.005]],c.toArray(),n.toArray(),30);
      const u=new T.Vector3(cos(a),0,-sin(a)),v=u.clone().cross(n);
      k.machinery(parts,c.clone().addScaledVector(n,-.008),u,v,[w*1.36,w*1.36],{cell:.075,high:.085,low:.012,pipes:.32,fill:.95});
      for(let i=0;i<4;i++){
        const t=i*PI/2+.78,m=c.clone().addScaledVector(u,cos(t)*w*.84).addScaledVector(v,sin(t)*w*.84);
        k.block(gear,m.addScaledVector(n,.012),[.10,.045,.10],{basis:[u,n,v.clone().multiplyScalar(-1)]});
      }
    }
    // Central raised drum and gun well.
    k.lathe(hull,facing([[1.10,.55],[1.10,.72],[1.03,.80],[.70,.86],[.66,.86],[.62,.80],[.44,.78],[.40,.70],[0,.70]],s),[0,0,0],[0,1,0],48);
    for(let i=0;i<24;i++){
      const a=i*PI/12;
      k.block(i%3?gear:dark,polar(a,1.10,s*.66),[.11,.10,.05],{r:[0,a,0]});
      if(i%2===0)k.block(i%4?aged:gear,polar(a,.87,s*.835),[.10,.035,.17],{r:[0,a,0]});
    }
    k.lathe(steel,facing([[.40,.70],[.40,.76],[.36,.78],[.34,.72]],s),[0,0,0],[0,1,0],32);
    k.lathe(glass,facing([[.33,.715],[.30,.745],[0,.752]],s),[0,0,0],[0,1,0],24);
    for(let i=0;i<8;i++)k.tube(steel,[0,s*.757,0],polar(i*PI/4,.33,s*.73),.010,.010,5);
    // Quad laser: yoke, breech and four stepped barrels.
    k.block(gear,[0,s*.83,.02],[.17,.16,.24]);
    for(const x of [-.11,.11])k.block(dark,[x,s*.86,.02],[.05,.20,.15]);
    for(const x of [-.075,.075])for(const y of [.84,.925]){
      k.tube(dark,[x,s*y,.10],[x,s*(y+.02),.40],.026,.022,8);
      k.tube(steel,[x,s*(y+.02),.40],[x,s*(y+.055),.86],.013,.011,7);
      k.tube(dark,[x,s*(y+.053),.83],[x,s*(y+.060),.90],.019,.019,7);
    }
    // Spine to the bow and the two arms that end in docking rings.
    const arm=(points,material,top)=>k.slab(material,points,s*.36,s*top,{bevel:.05,shell:true,tint:0});
    arm([[-.46,1.0],[.46,1.0],[.50,3.62],[-.50,3.62]],hull,.60);
    for(let i=0;i<5;i++){
      const z=1.30+i*.48;
      k.slab(i===2?rust:plateMaterial(),[[-.40,z],[-.03,z],[-.03,z+.42],[-.40,z+.42]],s*.59,s*.622,{bevel:.010});
      k.slab(plateMaterial(),[[.03,z],[.40,z],[.40,z+.42],[.03,z+.42]],s*.59,s*.618,{bevel:.010});
    }
    k.machinery(parts,[0,s*.60,3.42],[1,0,0],[0,0,s],[.74,.26],{cell:.085,high:.07});
    for(const side of [-1,1]){
      arm([[side*1.0,-.40],[side*3.55,-.56],[side*3.55,.56],[side*1.0,.40]],hull,.60);
      for(let i=0;i<5;i++){
        const x=side*(1.42+i*.44),w=.37+i*.025;
        k.slab(i===3&&side*s>0?rust:plateMaterial(),[[x-.20,-w],[x+.20,-w],[x+.20,-.03],[x-.20,-.03]],s*.59,s*.620,{bevel:.010});
        k.slab(plateMaterial(),[[x-.20,.03],[x+.20,.03],[x+.20,w],[x-.20,w]],s*.59,s*.622,{bevel:.010});
      }
      for(const z of [-1,1])for(let i=0;i<9;i++){
        const x=side*(1.35+i*.25),depth=z*(.44+i*.017);
        k.block(parts[Math.floor(rand()*parts.length)],[x,s*(crown(Math.abs(x))+.05),depth],[.13+rand()*.08,.09+rand()*.10,.07]);
      }
    }
  }

  // Docking rings, one per side.
  for(const side of [-1,1]){
    k.lathe(hull,[[.60,-.62],[.60,.02],[.56,.09],[.47,.11],[.44,.09],[.44,-.02],[0,-.02]],[side*3.78,0,0],[side,0,0],40,{shell:true});
    k.ring(steel,[side*3.89,0,0],[1,0,0],.47,.022,40);
    k.lathe(gear,[[.34,0],[.34,.05],[.29,.07],[.10,.07],[.08,.04],[0,.04]],[side*3.77,0,0],[side,0,0],28);
    for(let i=0;i<12;i++){
      const a=i*PI/6;k.block(i%3?dark:aged,[side*3.62,sin(a)*.60,cos(a)*.60],[.28,.07,.12],{r:[-a,0,0]});
    }
    for(let i=0;i<8;i++){const a=i*PI/4+.2;k.tube(steel,[side*3.76,sin(a)*.18,cos(a)*.18],[side*3.80,sin(a)*.42,cos(a)*.42],.016,.016,6);}
  }

  // Recessed waist packed with machinery; the engine arc breaks it at the stern.
  for(let i=0;i<150;i++){
    const a=i/150*PI*2;
    if(Math.abs(wrap(a-PI))<1.02||Math.abs(sin(a))>.985||(cos(a)>.80))continue;
    const tall=.10+rand()*.18,deep=.07+rand()*.17;
    k.block(parts[Math.floor(rand()*parts.length)],polar(a,R-.30+deep/2,(rand()-.5)*.06),[.07+rand()*.07,tall,deep],{r:[0,a,0]});
  }
  for(const y of [-.085,.09])for(let i=0;i<72;i++){
    const a=i/72*PI*2,b=(i+1)/72*PI*2;
    if(Math.abs(wrap(a-PI))<1.05||cos(a)>.80)continue;
    k.tube(y>0?gear:pipe,polar(a,R-.13,y),polar(b,R-.13,y),.018,.018,6);
  }
  for(let i=0;i<34;i++){
    const a=.68+i*.052;
    for(const t of [a,-a])if(Math.abs(sin(t))<.98)k.block(i%4?hull:aged,polar(t,R-.10,0),[.045,.32,.20],{r:[0,t,0]});
  }

  // Sublight drive: continuous glowing arc behind vertical vanes.
  const arc=(r,y0,y1,material,from,to,n=44)=>{
    const rows=[];for(let i=0;i<=n;i++){const a=PI+from+(to-from)*i/n;rows.push([polar(a,r-.10,y0),polar(a,r,y0),polar(a,r,y1),polar(a,r-.10,y1)]);}
    k.loft(material,rows,{tint:0});
  };
  arc(R-.08,-.135,.135,glow,-.98,.98);
  arc(R+.10,.145,.215,aged,-1.03,1.03);arc(R+.10,-.215,-.145,aged,-1.03,1.03);
  arc(R+.03,.215,.262,hull,-1.05,1.05);arc(R+.03,-.262,-.215,hull,-1.05,1.05);
  for(let i=0;i<=42;i++){
    const a=PI-.99+i*1.98/42,major=i%7===0;
    k.block(major?hull:dark,polar(a,R+.01,0),[major?.055:.016,.29,major?.20:.13],{r:[0,a,0]});
  }
  arc(R+.02,-.012,.012,dark,-.98,.98);

  // Six heat exchangers across the stern deck.
  for(const [a,r] of vents){
    const n=new T.Vector3(sin(a)*.152,1,cos(a)*.152).normalize(),c=new T.Vector3(...polar(a,r,crown(r)));
    const u=new T.Vector3(cos(a),0,-sin(a)),v=u.clone().cross(n);
    k.lathe(aged,[[.325,-.02],[.325,.035],[.30,.058],[.275,.058],[.262,.03],[.262,.005]],c.toArray(),n.toArray(),32);
    k.lathe(dark,[[.262,.008],[0,.008]],c.toArray(),n.toArray(),32);
    for(let i=-5;i<=5;i++){
      const d=i*.045,l=Math.sqrt(.255**2-d*d)*2;
      k.block(gear,c.clone().addScaledVector(u,d).addScaledVector(n,.026),[.017,.028,l],{basis:[u,n,v.clone().multiplyScalar(-1)]});
    }
    k.block(steel,c.clone().addScaledVector(n,.035),[.50,.022,.028],{basis:[u,n,v.clone().multiplyScalar(-1)]});
    k.tube(steel,c.clone().addScaledVector(n,.02),c.clone().addScaledVector(n,.055),.055,.045,14);
  }

  // Mandibles: thick at the root, thin at the tip, plated above and below.
  k.mirror(side=>{
    const outer=z=>z<3.2?2.42:z>5.72?1.30-(z-5.72)*.9:2.42-(z-3.2)/2.52*1.12;
    const inner=z=>z>5.72?.62+(z-5.72)*.35:.62;
    const thick=z=>.27-(z-2.7)*.036;
    const section=z=>{const i=inner(z),o=outer(z),h=thick(z),b=.05;return [[i,-h+b,z],[i+b,-h,z],[o-b,-h,z],[o,-h+b,z],[o,h-b,z],[o-b,h,z],[i+b,h,z],[i,h-b,z]];};
    k.loft(under,[2.55,3.2,4.0,4.9,5.72,5.96].map(section),{shell:true});
    for(const s of [1,-1])for(let i=0;i<6;i++){
      const z0=3.36+i*.415,z1=z0+.40,cut=.34+rand()*.32;
      const top=(u,z)=>[inner(z)+.03+(outer(z)-inner(z)-.06)*u,s*thick(z),z];
      if(z1>5.95)continue;
      k.skinPlate(i===1&&s>0?rust:plateMaterial(),top,[.005,cut-.008],[z0,z1],.026,{nu:1,flip:s>0});
      k.skinPlate(plateMaterial(),top,[cut+.008,.995],[z0,z1],.022+rand()*.014,{nu:1,flip:s>0});
      if(i%2===0)k.machinery(parts,top(.62,z0+.2).map((v,j)=>j===1?v+s*.026:v),[1,0,0],[0,0,s],[.22,.26],{cell:.075,high:.05});
    }
    // Machinery in both side walls and a notched bow.
    for(let i=0;i<13;i++){
      const z=3.30+i*.185;
      k.block(parts[i%parts.length],[inner(z)-.012,(rand()-.5)*.08,z],[.07,.16+rand()*.12,.13]);
      if(z>3.45)k.block(parts[(i+2)%parts.length],[outer(z)+.004,(rand()-.5)*.05,z],[.08,.13+rand()*.10,.14],{r:[0,-.42,0]});
    }
    k.pipe(steel,[[.575,.09,3.3],[.575,.07,5.6]],.022);k.pipe(pipe,[[.58,-.09,3.3],[.58,-.07,5.4]],.020);
    k.block(dark,[.92,0,5.90],[.36,.15,.14]);
    for(let i=0;i<5;i++)k.block(gear,[.80+i*.06,0,5.965],[.022,.13,.05]);
    for(const y of [-.10,.10])k.block(aged,[.92,y,5.95],[.42,.045,.10]);
  });
  // Cargo clamp face between the mandibles.
  k.block(under,[0,0,3.45],[1.26,.62,.50],{shell:true,tint:0});
  k.machinery(parts,[0,0,3.70],[-1,0,0],[0,1,0],[1.16,.52],{cell:.10,high:.13,low:.03});
  k.block(dark,[0,0,3.74],[.38,.28,.16]);
  k.ring(steel,[0,0,3.83],[0,0,1],.115,.022,24);

  // Cockpit: access tube, elbow, cabin and glazed nose cone, to starboard.
  k.tube(hull,[-2.95,.02,.75],[-4.10,.02,1.62],.42,.40,18,{shell:true});
  for(let i=0;i<5;i++){
    const t=.36+i*.15,p=[-2.95-1.15*t,.02,.75+.87*t];k.ring(i%2?gear:aged,p,[-1.15,0,.87],.415,.026,28);
  }
  k.ball(aged,[-4.17,.02,1.68],.425,{shell:true});
  k.tube(hull,[-4.22,.02,1.66],[-4.22,.02,2.52],.43,.43,24,{shell:true});
  for(const z of [1.92,2.24,2.50])k.ring(z>2.4?steel:gear,[-4.22,.02,z],[0,0,1],.432,.018,32);
  for(let i=0;i<14;i++){
    const a=i*PI/7+.1;
    k.block(i%5===0?rust:i%2?light:aged,[-4.22+cos(a)*.434,.02+sin(a)*.434,2.08],[.15,.022,.27],{basis:[new T.Vector3(-sin(a),cos(a),0),new T.Vector3(cos(a),sin(a),0),new T.Vector3(0,0,1)]});
    if(i%2)k.block(gear,[-4.22+cos(a)*.44,.02+sin(a)*.44,2.37],[.10,.03,.13],{basis:[new T.Vector3(-sin(a),cos(a),0),new T.Vector3(cos(a),sin(a),0),new T.Vector3(0,0,1)]});
  }
  const cone=(r,a,z)=>[-4.22+cos(a)*r,.02+sin(a)*r,z];
  k.tube(glass,[-4.22,.02,2.50],[-4.22,.02,3.20],.405,.205,9,{tint:0});
  k.tube(glass,[-4.22,.02,3.19],[-4.22,.02,3.205],.20,.20,18,{tint:0});
  for(let i=0;i<9;i++){
    const a=i*PI*2/9+PI/2;
    k.tube(aged,cone(.425,a,2.50),cone(.222,a,3.21),.023,.017,6);
    // The lower panels of the cone are metal, not glass.
    if(sin(a+PI/9)<-.35)k.loft(hull,[[cone(.425,a,2.5),cone(.425,a+PI*2/9,2.5),cone(.40,a+PI*2/9,2.5),cone(.40,a,2.5)],[cone(.222,a,3.2),cone(.222,a+PI*2/9,3.2),cone(.20,a+PI*2/9,3.2),cone(.20,a,3.2)]]);
  }
  k.ring(aged,[-4.22,.02,2.80],[0,0,1],.336,.015,27);
  k.ring(aged,[-4.22,.02,3.205],[0,0,1],.208,.024,27);
  for(let i=0;i<4;i++)k.tube(aged,cone(.06,i*PI/2+.4,3.21),cone(.205,i*PI/2+.4,3.21),.010,.010,5);
  k.ring(aged,[-4.22,.02,3.21],[0,0,1],.062,.010,18);

  // Rectenna on its pedestal, forward of the port arm.
  k.block(gear,[1.72,crown(2.36)+.06,1.55],[.40,.16,.40]);
  k.tube(dark,[1.72,.55,1.55],[1.72,.82,1.55],.115,.095,16);
  for(const x of [-.10,.10])k.block(steel,[1.72+x,.88,1.55],[.035,.26,.12]);
  k.at({p:[1.72,.98,1.60],r:[.72,.22,0]},()=>{
    k.lathe(light,[[.60,.235],[.40,.11],[.18,.035],[0,.02]],[0,0,0],[0,1,0],44);
    k.lathe(aged,[[0,-.02],[.18,-.005],[.41,.075],[.62,.235]],[0,0,0],[0,1,0],44,{shell:true});
    k.ring(aged,[0,.235,0],[0,1,0],.61,.018,48);
    for(let i=0;i<12;i++){const a=i*PI/6;k.tube(gear,polar(a,.18,-.022),polar(a,.60,.200),.012,.010,5);}
    k.tube(gear,[0,-.13,0],[0,.02,0],.11,.15,16);
    k.tube(steel,[0,.02,0],[0,.36,0],.020,.013,8);k.tube(dark,[0,.34,0],[0,.40,0],.036,.028,12);
    for(let i=0;i<3;i++)k.tube(steel,polar(i*2.094,.30,.075),[0,.33,0],.007,.007,5);
  });

  // Boarding ramp, lowered from the starboard belly.
  // The open bay has a lit ceiling, so the gap above the ramp reads as an interior.
  const lamp=k.material(0xffe2b4,{skin:null,glow:0xffc878,glowPower:1.6});
  k.block(gear,[-2.05,-.50,.92],[.70,.10,1.25]);
  for(const x of [-.37,.37])k.block(aged,[-2.05+x,-.55,.92],[.07,.10,1.34]);
  for(const z of [.27,1.57])k.block(aged,[-2.05,-.55,z],[.80,.10,.07]);
  for(let i=0;i<5;i++)k.block(steel,[-2.05,-.555,.45+i*.235],[.62,.03,.035]);
  for(const x of [-.24,.24])k.block(lamp,[-2.05+x,-.556,.92],[.035,.014,1.08]);
  k.at({p:[-2.05,-.80,1.02],r:[.36,0,0]},()=>{
    k.block(hull,[0,0,0],[.56,.07,1.30]);
    for(let i=0;i<8;i++)k.block(dark,[0,.045,-.50+i*.145],[.46,.022,.030]);
    for(const x of [-.27,.27])k.block(aged,[x,.05,0],[.035,.09,1.24]);
  });
  for(const x of [-.33,.33])k.tube(steel,[-2.05+x,-.50,.62],[-2.05+x*.86,-.92,1.32],.022,.022,7);
  // Landing gear bays stay closed: outlined doors on the belly.
  for(const [x,z] of [[1.0,2.55],[-1.0,2.55],[2.2,-1.35],[-2.2,-1.35]]){
    const y=-crown(Math.hypot(x,z))-.02;k.block(aged,[x,y,z],[.46,.10,.66]);k.block(gear,[x,y-.05,z],[.05,.03,.60]);
  }
  return k.finish([{p:[0,0,-4.25],color:0x6cb8ff,power:5,reach:2.6},{p:[1.9,0,-3.75],color:0x6cb8ff,power:3,reach:2},{p:[-1.9,0,-3.75],color:0x6cb8ff,power:3,reach:2}]);
}
