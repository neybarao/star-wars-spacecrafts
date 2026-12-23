import * as T from 'three';
import { ease, fuselage, Kit, machine, pod, range } from './hull-kit.js';

const {sin,cos,PI}=Math;

function buildTantive(){
  const k=new Kit({tile:1.3,seed:175}),{gear,dark,steel,burnt,parts}=machine(k),rand=k.rand;
  const white=k.material(0xada99d,{skin:'capital'}),pale=k.material(0xbab6aa,{skin:'capital'}),aged=k.material(0x8d897e,{skin:'capital'}),red=k.material(0x642d24,{skin:'capital'});
  const lamp=k.material(0xffefd0,{skin:null,glow:0xffdc9a,glowPower:1.9}),glow=k.material(0xe0f1ff,{skin:null,glow:0x7cc0ff,glowPower:3}),blocks=[gear,aged,white,dark,steel];
  const paint=()=>{const q=rand();return q<.28?aged:q<.64?white:pale;};
  const lights=(surface,n,size=.009)=>{for(const _ of range(n))k.block(lamp,surface(rand(),rand()),[size,size,size]);};
  // Transverse hammerhead: a drum lying across the bow with rounded ends.
  const Z=3.72,drum=(a,x)=>{const t=Math.max(0,Math.abs(x)-.92)/.36,f=Math.sqrt(Math.max(.02,1-t*t*.80));return [x,cos(a)*.43*f,Z+sin(a)*.56*f];};
  k.loft(white,range(29).map(i=>{const x=-1.28+i*2.56/28;return range(28).map(j=>drum(j*PI/14,x));}),{shell:true,smooth:true});
  for(const x0 of [-.90,-.44,.02,.48])for(const j of range(12)){const a=j*PI/6;if(sin(a+.26)<-.75)continue;k.skinPlate(j===0||j===6?red:paint(),(a,x)=>drum(a,x),[a+.015,a+PI/6-.015],[x0,x0+.42],.016,{nu:3,flip:true});}
  for(const s of [1,-1]){
    k.lathe(red,[[.42,-.04],[.445,0],[.445,.05],[.40,.09]].map(([r,h])=>[r*1.03,h]),[s*.98,0,Z],[s,0,0],36);k.lathe(aged,[[.30,0],[.29,.05],[.14,.09],[0,.095]],[s*1.255,0,Z],[s,0,0],28);
    for(const i of range(10)){const a=i*PI/5;k.block(gear,[s*1.27,cos(a)*.20,Z+sin(a)*.20],[.06,.05,.05]);}
  }
  for(const v of [.12,.0,-.12])lights((u)=>[-1.05+2.1*u,v,Z+Math.sqrt(1-(v/.43)**2)*.56+.012],30,.010);k.block(dark,[0,.24,Z+.47],[1.3,.05,.06],{r:[-.6,0,0]});k.block(lamp,[0,.245,Z+.500],[.9,.012,.012]);
  // Slender neck, widening through the midships section.
  const f=fuselage([[3.40,.32,-.27,.27,.09],[2.6,.33,-.29,.29,.10],[1.3,.36,-.32,.32,.11],[.9,.47,-.40,.40,.13],[-.9,.52,-.44,.44,.14],[-1.35,.66,-.52,.52,.16],[-2.45,.74,-.58,.58,.17]]);
  k.loft(aged,f.rings,{shell:true});
  for(const s of [1,-1]){
    k.tiles(f.side(s),[.03,.97],[-2.4,3.35],3,30,(i,j)=>j===12||j===13||j===23?red:paint(),.014,{flip:s<0});k.tiles(f.shoulder(s),[.05,.95],[-2.4,3.35],1,18,paint,.012,{flip:s<0});
    lights((u,v)=>{const z=-2.3+5.5*u;return [s*(f.at(z)[1]+.014),-.10+v*.2,z];},70);
    // Escape pods sit in ranks below the waist.
    for(const i of range(7)){const z=.72-i*.23,x=f.at(z)[1];k.tube(white,[s*(x-.02),-.17,z],[s*(x+.075),-.17,z],.080,.072,16);k.tube(red,[s*(x+.07),-.17,z],[s*(x+.085),-.17,z],.050,.045,14);}
    k.pipe(steel,[[s*.30,.31,3.2],[s*.33,.34,1.5],[s*.44,.42,.7]],.018);k.machinery(blocks,[s*(f.at(-1.7)[1]+.012),.08,-1.7],[0,1,0],[0,0,-s],[.36,.9],{cell:.09,high:.07});
  }
  k.tiles(f.deck,[.03,.97],[-2.4,3.35],3,28,(i,j)=>j===11||j===12?red:paint(),.014,{flip:true});k.tiles(f.keel,[.03,.97],[-2.4,3.35],2,16,paint,.012);
  k.deckMachinery(blocks,[0,.46,-1.0],[.46,.8],{cell:.10,high:.12});
  // Twin turrets above and below, sensor dish and masts.
  for(const v of [1,-1]){
    k.lathe(gear,v>0?[[.22,.38],[.22,.50],[.17,.56],[0,.58]]:[[0,-.58],[.17,-.56],[.22,-.50],[.22,-.38]],[0,0,.18],[0,1,0],24);k.block(white,[0,v*.60,.16],[.20,.12,.24]);for(const x of [-.055,.055]){k.tube(steel,[x,v*.61,.22],[x,v*.65,.76],.022,.017,8);k.tube(dark,[x,v*.647,.70],[x,v*.654,.82],.028,.028,8);}
  }
  k.tube(gear,[0,.50,-1.95],[0,.80,-1.95],.055,.040,12);k.at({p:[0,.84,-1.92],r:[.95,0,0]},()=>{k.lathe(pale,[[.30,.10],[.18,.03],[0,0]],[0,0,0],[0,1,0],32);k.lathe(aged,[[0,-.015],[.18,.012],[.305,.095]],[0,0,0],[0,1,0],32);k.ring(gear,[0,.098,0],[0,1,0],.302,.010,32);k.tube(steel,[0,0,0],[0,.19,0],.010,.007,6);});
  for(const [x,z,l] of [[-.2,-1.3,.40],[.22,-1.42,.30]])k.tube(steel,[x,.50,z],[x,.50+l,z-.04],.011,.006,6);
  // Broad engine block with eleven drives in rows of four, three and four.
  const block=fuselage([[-1.75,.70,-.54,.54,.15],[-2.15,1.28,-.76,.76,.20],[-2.70,1.36,-.82,.82,.20],[-3.05,1.32,-.80,.80,.20]]);k.loft(white,block.rings,{shell:true});
  for(const s of [1,-1]){k.tiles(block.side(s),[.04,.96],[-3.0,-2.18],3,2,(i)=>i===1?red:paint(),.022,{flip:s<0});k.tiles(block.shoulder(s),[.05,.95],[-3.0,-2.18],1,2,paint,.018,{flip:s<0});k.block(red,[s*1.40,0,-2.55],[.08,.34,.55]);}
  k.tiles(block.deck,[.03,.97],[-3.0,-2.18],5,2,paint,.022,{flip:true});k.tiles(block.keel,[.03,.97],[-3.0,-2.18],5,2,paint,.022);
  k.deckMachinery(blocks,[0,.84,-2.62],[1.6,.42],{cell:.12,high:.10});k.block(dark,[0,0,-3.06],[2.4,1.4,.08]);k.faceMachinery(blocks,[0,0,-3.10],[2.3,1.3],{aft:true,cell:.15,high:.14});
  const drives=[...[-.98,-.33,.33,.98].flatMap(x=>[[x,.52],[x,-.52]]),[-.66,0],[0,0],[.66,0]];
  for(const [x,h] of drives){
    k.lathe(white,[[.24,-4.02],[.285,-3.86],[.295,-3.30],[.25,-3.02]],[x,h,0],[0,0,1],30,{shell:true});k.nozzle({shell:burnt,inner:burnt,glow},[x,h,-3.92],.255,.46,{n:28});
    k.wrap([x,h],[-3.80,-3.36],6,.294,.016,i=>i%6===1?red:paint(),{nu:3});k.ring(gear,[x,h,-3.32],[0,0,1],.292,.016,28);k.ring(steel,[x,h,-3.90],[0,0,1],.272,.018,28);
    for(const i of range(8)){const a=i*PI/4+.2;k.block(gear,[x+cos(a)*.250,h+sin(a)*.250,-4.16],[.035,.028,.28],{r:[0,0,a-PI/2]});}
  }
  return k.finish([{p:[0,.3,-4.9],color:0x80c2ff,power:3.2,reach:2.4},{p:[0,-.4,-4.9],color:0x80c2ff,power:2.2,reach:2.2}]);
}

function buildHome(){
  const k=new Kit({tile:1.3,seed:186}),{gear,dark,steel,burnt,parts}=machine(k),rand=k.rand;
  const hull=k.material(0x918d86,{skin:'capital',relief:.35,metal:.22}),pale=k.material(0xa19d95,{skin:'capital',relief:.35,metal:.22}),blue=k.material(0x868684,{skin:'capital',relief:.35,metal:.24}),warm=k.material(0x837a71,{skin:'capital',relief:.35});
  const lamp=k.material(0xfff0d0,{skin:null,glow:0xffdf9c,glowPower:1.9}),glow=k.material(0xe4f4ff,{skin:null,glow:0x86c6ff,glowPower:2.8}),blocks=[gear,blue,warm,dark];
  // Grown rather than built: a smooth, swelling cigar with no straight run.
  const h=pod(ease([[4.62,.05,.04,.05],[4.25,.36,.22,.26],[3.2,.74,.42,.46],[1.7,1.02,.60,.60],[.1,1.22,.70,.68],[-1.5,1.30,.74,.72],[-2.9,1.12,.64,.62],[-3.8,.80,.48,.46],[-4.15,.62,.38,.36]],5),.92);
  k.loft(hull,h.rings(56),{shell:true,smooth:true});
  // Long flowing armour strips follow the length of the hull.
  for(const i of range(18)){
    const a0=i*PI/9+.02,a1=a0+PI/9-.04;let z=4.0-rand()*.7;
    while(z>-3.6){const l=.7+rand()*1.7,end=Math.max(-3.9,z-l);if(rand()<.80)k.skinPlate(rand()<.24?blue:rand()<.16?warm:pale,h.skin,[a0+rand()*.05,a1-rand()*.05],[end,z],.016+rand()*.018,{nu:4,nv:Math.max(3,Math.round(l*5))});z=end-.05;}
  }
  // Smooth pods emerge from the shell: observation, sensor and bay volumes.
  const blister=(a,z,w,l,height,material)=>{
    const c=new T.Vector3(...h.skin(a,z)),e=.01,u=new T.Vector3(...h.skin(a+e,z)).sub(c).normalize(),along=new T.Vector3(...h.skin(a,z+e)).sub(c).normalize(),n=u.clone().cross(along).normalize();
    const m=new T.Matrix4().makeBasis(u,n,along.clone().multiplyScalar(-1)).setPosition(c.addScaledVector(n,-height*.30)).scale(new T.Vector3(w*1.18,height*.86,l*1.22));
    k.add(new T.SphereGeometry(1,32,20),material,{matrix:m,shell:true});
    const collar=new T.TorusGeometry(1,.030,6,44).rotateX(PI/2);k.add(collar,gear,{matrix:m.clone().multiply(new T.Matrix4().makeTranslation(0,.36,0).scale(new T.Vector3(.935,.6,.935)))});
    for(const _ of range(10)){const q=rand()*2*PI,t=.35+rand()*.35,p=new T.Vector3(cos(q)*cos(t),sin(t),sin(q)*cos(t)).multiplyScalar(1.012).applyMatrix4(m);k.block(lamp,p,[.010,.010,.010]);}
  };
  for(const row of [[1.57,2.35,.30,.78,.20,pale],[1.35,.75,.34,.70,.26,hull],[1.86,-.35,.38,.82,.30,blue],[1.45,-1.55,.42,.78,.34,pale],[1.70,-2.75,.34,.62,.28,hull],
    [.35,2.0,.24,.72,.20,hull],[.22,.35,.30,.92,.24,pale],[.42,-1.25,.32,.70,.28,blue],[.15,-2.55,.30,.72,.24,hull],[2.78,1.55,.26,.80,.22,pale],[2.95,-.15,.30,.78,.26,hull],[2.70,-1.75,.34,.86,.28,pale],[3.02,-2.95,.24,.52,.20,blue],
    [4.45,1.2,.36,.88,.22,hull],[4.95,-.9,.36,.80,.24,pale],[4.55,-2.2,.38,.70,.26,blue],[5.65,.55,.28,.74,.20,warm],[3.75,-.95,.28,.74,.20,hull]])blister(...row);
  // Recessed galleries of windows along each flank.
  for(const [a,z0,z1] of [[.72,3.4,-3.2],[2.42,3.3,-3.2],[-.42,3.0,-3.0],[3.56,3.0,-3.0]]){
    const line=range(34).map(i=>{const z=z0+(z1-z0)*i/33,p=new T.Vector3(...h.skin(a,z));return p.multiply(new T.Vector3(1.012,1.012,1)).toArray();});k.pipe(gear,line,.020,6);
    for(const _ of range(90)){const z=z0+(z1-z0)*rand(),p=new T.Vector3(...h.skin(a+(rand()<.5?-1:1)*(.035+rand()*.03),z)).multiply(new T.Vector3(1.020,1.020,1));k.block(lamp,p,[.012,.012,.020]);}
  }
  for(const _ of range(260)){const z=-3.7+7.4*rand(),a=rand()*2*PI,p=new T.Vector3(...h.skin(a,z)).multiply(new T.Vector3(1.022,1.022,1));k.block(rand()<.7?lamp:gear,p,[.012,.012,.014]);}
  // Bow hangar and stern propulsion.
  k.block(dark,[-.98,-.02,1.35],[.16,.18,.88],{r:[0,.17,0]});k.block(lamp,[-1.055,.02,1.35],[.012,.016,.70],{r:[0,.17,0]});k.block(dark,[.98,-.02,1.35],[.16,.18,.88],{r:[0,-.17,0]});k.block(lamp,[1.055,.02,1.35],[.012,.016,.70],{r:[0,-.17,0]});
  k.loft(gear,[h.rings(40).at(-1),h.rings(40).at(-1).map(([x,y])=>[x*.92,y*.92,-4.24])]);k.faceMachinery(blocks,[0,0,-4.24],[.90,.46],{aft:true,cell:.09,high:.09});
  for(const [x,y,r] of [[-.30,.13,.155],[.30,.13,.155],[0,-.12,.165],[-.50,-.10,.10],[.50,-.10,.10],[0,.23,.09]]){k.lathe(pale,[[r*1.08,-4.42],[r*1.20,-4.32],[r*1.12,-4.05]],[x,y,0],[0,0,1],26);k.nozzle({shell:burnt,inner:burnt,glow},[x,y,-4.24],r,.30,{n:24});}
  return k.finish([{p:[0,.05,-4.95],color:0x8ccaff,power:2,reach:2}]);
}

function buildHand(){
  const k=new Kit({tile:1.2,seed:197}),{gear,dark,steel,burnt,parts}=machine(k),rand=k.rand;
  const hull=k.material(0x5f666e,{skin:'capital',metal:.26}),pale=k.material(0x747a80,{skin:'capital',metal:.26}),shade=k.material(0x474d55,{skin:'capital',metal:.28}),tan=k.material(0x67604f,{skin:'capital'}),deep=k.material(0x3a4c62,{skin:'capital'});
  const lamp=k.material(0xffecc8,{skin:null,glow:0xffd28a,glowPower:1.9}),glow=k.material(0xe2f2ff,{skin:null,glow:0x7abcff,glowPower:3}),blocks=[gear,shade,dark,hull,steel];
  const paint=()=>{const q=rand();return q<.015?tan:q<.07?deep:q<.36?shade:q<.70?hull:pale;};
  // Spindle hull: flared prow, narrow neck and a heavy stern.
  const h=pod(ease([[4.75,.05,.10,.10],[4.35,.24,.34,.32],[3.7,.36,.46,.42],[2.8,.35,.40,.38],[1.6,.42,.42,.40],[0,.54,.50,.48],[-1.6,.64,.58,.56],[-2.9,.70,.62,.60],[-3.7,.66,.60,.58],[-4.1,.58,.54,.52]],4),1);
  k.loft(shade,h.rings(40),{shell:true,smooth:true});
  const n=14;let z=4.25;
  while(z>-4.0){
    const l=.24+rand()*.26,end=Math.max(-4.05,z-l),band=rand()<.05;
    for(const i of range(n)){if(rand()<.05)continue;k.skinPlate(band?tan:paint(),h.skin,[i*2*PI/n+.016,(i+1)*2*PI/n-.016],[end+.008,z-.008],.014+rand()*.018,{nu:3,nv:2});}z=end;
  }
  for(const _ of range(360)){const zz=-3.9+8*rand(),a=rand()*2*PI,p=new T.Vector3(...h.skin(a,zz)).multiply(new T.Vector3(1.055,1.055,1));k.block(rand()<.8?lamp:gear,p,[.012,.012,.016]);}
  // Armoured spines and side sponsons.
  for(const a of [PI/2,-PI/2,.42,PI-.42,-.42,PI+.42]){
    const spine=Math.abs(cos(a))<.1;
    for(const i of range(24)){const zz=3.5-i*.31,p=new T.Vector3(...h.skin(a,zz)).multiply(new T.Vector3(1.03,1.03,1));k.block(i%6===2?tan:blocks[i%5],p,[spine?.20:.11,.075+rand()*.06,.22],{r:[0,0,a-PI/2]});}
  }
  const fin=(s,points,w,material)=>k.loft(material,[points.map(([zz,y])=>[-w,y*s,zz]),points.map(([zz,y])=>[-w*.55,y*s*1.015,zz]),points.map(([zz,y])=>[w*.55,y*s*1.015,zz]),points.map(([zz,y])=>[w,y*s,zz])],{shell:true});
  // Prow blades above and below the bow.
  fin(1,[[4.25,.25],[3.95,.66],[3.05,.72],[2.55,.36]],.075,hull);fin(-1,[[4.20,.22],[3.90,.60],[3.10,.64],[2.70,.34]],.075,hull);
  for(const s of [1,-1])k.block(tan,[0,s*.70,3.45],[.09,.05,.66]);
  // Observation tower, with its pod raised far above the stern.
  fin(1,[[-1.35,.48],[-1.95,1.20],[-2.65,1.22],[-3.15,.52]],.13,pale);for(const s of [1,-1])k.machinery(blocks,[s*.13,.90,-2.25],[0,1,0],[0,0,-s],[.42,.66],{cell:.08,high:.05});
  const top=pod(ease([[-1.42,.05,.05,.05],[-1.60,.27,.13,.11],[-2.10,.38,.19,.15],[-2.75,.34,.17,.14],[-3.10,.16,.09,.08]],4),.9);
  k.at({p:[0,1.30,0]},()=>{
    k.loft(hull,top.rings(36),{shell:true,smooth:true});for(const i of range(10))for(const [a,b] of [[-3.0,-2.45],[-2.42,-1.90]])k.skinPlate(rand()<.2?tan:paint(),top.skin,[i*PI/5+.02,(i+1)*PI/5-.02],[a,b],.014,{nu:3,nv:3});
    for(const i of range(26)){const a=.12+i*(PI-.24)/25;for(const zz of [-1.62,-1.72]){const p=top.skin(a,zz);k.block(lamp,[p[0]*1.03,p[1]*1.03,p[2]+.01],[.016,.022,.022]);}}
    k.tube(steel,[0,.17,-2.4],[0,.52,-2.48],.016,.007,8);k.tube(steel,[.10,.16,-2.6],[.10,.36,-2.66],.010,.005,6);
  });
  // Ventral keel, stern fins and hangar mouths.
  fin(-1,[[-1.4,.46],[-2.0,.98],[-3.1,1.02],[-3.6,.50]],.10,hull);k.block(tan,[0,-1.01,-2.55],[.13,.07,.90]);
  for(const s of [1,-1]){
    k.loft(hull,[[[s*.52,.10,-2.3],[s*.52,-.10,-2.3],[s*.52,-.10,-4.0],[s*.52,.10,-4.0]],[[s*1.10,.05,-3.0],[s*1.10,-.05,-3.0],[s*1.10,-.05,-4.15],[s*1.10,.05,-4.15]]],{shell:true});k.block(tan,[s*1.11,0,-3.6],[.06,.15,1.0]);k.machinery(blocks,[s*.84,.075,-3.35],[1,0,0],[0,0,1],[.36,.7],{cell:.08,high:.05});
    k.block(dark,[s*.575,-.02,-.35],[.08,.16,1.0]);k.block(lamp,[s*.618,.02,-.35],[.010,.014,.84]);k.block(tan,[s*.585,.09,-.35],[.09,.035,1.08]);k.block(tan,[s*.585,-.13,-.35],[.09,.035,1.08]);
    for(const i of range(5)){const zz=2.35-i*.72,p=new T.Vector3(...h.skin(s>0?.95:PI-.95,zz)).multiply(new T.Vector3(1.04,1.04,1));k.ball(gear,p,.060,{n:14});k.tube(steel,p,[p.x+s*.13,p.y+.07,p.z+.15],.014,.010,6);}
  }
  k.block(dark,[0,0,-4.12],[.86,.80,.10]);k.faceMachinery(blocks,[0,0,-4.17],[.8,.74],{aft:true,cell:.09,high:.09});
  for(const [x,y,r] of [[-.27,.23,.20],[.27,.23,.20],[-.27,-.24,.20],[.27,-.24,.20]]){k.lathe(pale,[[r*1.05,-4.42],[r*1.18,-4.30],[r*1.10,-4.0]],[x,y,0],[0,0,1],28);k.nozzle({shell:burnt,inner:burnt,glow},[x,y,-4.20],r,.40,{n:28});}
  k.nozzle({shell:gear,inner:burnt,glow},[0,0,-4.16],.09,.24,{n:18});
  return k.finish([{p:[0,0,-5.0],color:0x84c2ff,power:2.4,reach:2}]);
}

export const ships={
  'tantive-iv':{
    id:'tantive-iv',serial:'015',name:'Tantive IV',rowLabel:'Tantive IV',short:'TANTIVE IV',type:'Corveta',length:'126,68 m',
    context:['Origem','Alderaan'],summary:'A corveta de Leia levou os planos da Estrela da Morte de Scarif ao início de Uma Nova Esperança.',
    official:'https://www.starwars.com/databank/tantive-iv',home:[-10.4,5.6,12.4],target:[0,0,.02],build:buildTantive,
    poster:'<g fill="#9b978e" stroke="#e3ddc9" stroke-width="2"><path d="M94 151h76v18h148v-20h52l19 15v32l-19 15h-52v-20H170v18H94l-26-13v-31z"/><path fill="#865348" d="M324 161h59v7h-59zM324 191h59v7h-59z"/><path fill="#2c3236" d="M74 168h69v8H74zM74 183h69v8H74zM74 198h69v7H74z"/></g>',
    story:['A corveta de Alderaan',[
      ['01 / Função','Missões públicas e secretas','Bail Organa e Leia usaram a nave em missões diplomáticas do Senado e em operações da Aliança Rebelde.'],
      ['02 / Episódio IV','Planos da Estrela da Morte','Depois de receber os planos transmitidos em Scarif, a corveta foi interceptada por Darth Vader sobre Tatooine.'],
      ['03 / Legado','De volta à frota','Leia recuperou a nave anos mais tarde. O Databank registra a sua destruição na batalha de Exegol.'],
    ]],
    points:[
      {id:'tantive-ponte',title:'Ponte transversal',anchor:[-.82,.36,3.95],offset:[-2.8,2.4,4.6],body:'A proa alarga para os lados. No modelo, as janelas seguem a borda dianteira dessa travessa.'},
      {id:'tantive-corredor',title:'Seção central',anchor:[-.36,.22,1.55],offset:[-3.8,2.2,3],body:'O casco estreito conecta a ponte ao bloco de propulsão. As bandas e juntas interrompem o perfil cilíndrico.'},
      {id:'tantive-motores',title:'Banco de motores',anchor:[-.98,.54,-4.40],offset:[-2.8,1.8,-5],body:'Onze bocais individuais formam o bloco de propulsão. O modelo preserva as três fileiras e as braçadeiras entre os motores.'},
    ],
  },
  'home-one':{
    id:'home-one',serial:'016',name:'Home One',rowLabel:'Home One',short:'HOME ONE',type:'Cruzador Mon Calamari',length:'1.200 m',
    context:['Origem','Mon Cala'],summary:'Nave de exploração convertida em capitânia, a bordo da qual Ackbar liderou a frota rebelde em Endor.',
    official:'https://www.starwars.com/databank/home-one',home:[-11,6,11.6],target:[0,0,.01],build:buildHome,
    poster:'<g stroke="#d6c5ad" stroke-width="2"><path fill="#7a7367" d="M66 183c25-43 83-49 132-48 78 1 125 10 178 30l26 15-27 17c-64 23-119 27-177 24-43-1-103-3-132-38z"/><g fill="#968370"><ellipse cx="163" cy="158" rx="29" ry="15"/><ellipse cx="204" cy="151" rx="26" ry="14"/><ellipse cx="240" cy="164" rx="26" ry="11"/><ellipse cx="160" cy="205" rx="36" ry="15"/><ellipse cx="261" cy="202" rx="38" ry="13"/></g></g>',
    story:['De exploração a capitânia',[
      ['01 / Origem','Uma nave civil','O cruzador Mon Calamari foi construído para exploração civil e depois adaptado para a frota rebelde.'],
      ['02 / Episódio VI','A batalha de Endor','A Home One serviu como capitânia do almirante Ackbar e centro de comando da frota rebelde durante a batalha.'],
      ['03 / Legado','A Nova República','Depois da guerra, a nave passou a servir como capitânia da frota da Nova República.'],
    ]],
    points:[
      {id:'home-dorso',title:'Volumes dorsais',anchor:[-.10,1.08,-.35],offset:[-2.8,3.4,3.4],body:'Volumes de alturas diferentes quebram a linha do dorso. De cima, seus contornos acompanham a curvatura do casco.'},
      {id:'home-placas',title:'Blindagem do casco',anchor:[-1.36,.40,-1.75],offset:[-4.4,2,2.6],body:'A nave recebeu blindagem reforçada na adaptação militar. No modelo, placas irregulares acompanham o casco arredondado.'},
      {id:'home-popa',title:'Propulsão traseira',anchor:[-.30,.14,-4.56],offset:[-2.2,1.6,-4.9],body:'A popa abre espaço para vários bocais agrupados. Observe como eles se encaixam nos volumes arredondados.'},
    ],
  },
  'invisible-hand':{
    id:'invisible-hand',serial:'017',name:'Invisible Hand',rowLabel:'Invisible Hand',short:'INVISIBLE HAND',type:'Capitânia separatista',length:'Não informado',
    context:['Facção','Separatistas'],summary:'A capitânia de Grievous durante o ataque a Coruscant, onde Palpatine foi mantido prisioneiro.',
    official:'https://www.starwars.com/databank/invisible-hand',home:[-11,5.2,12],target:[0,0,.14],build:buildHand,
    poster:'<g fill="#63646b" stroke="#acaaa8" stroke-width="2"><path d="M71 160l68-9 37 13 53 1 38-15 61 6 69 24-69 26-58 6-40-14h-56l-41 14-62-11z"/><path d="M134 161l-6-33 25-21 28 11 5 45" fill="#88838a"/><path d="M78 177l60-8 38 11 63 2 43-11 78 8" stroke="#b49653" stroke-width="5" fill="none"/></g>',
    story:['Uma capitânia sobre Coruscant',[
      ['01 / Função','Comando separatista','O general Grievous liderou da Invisible Hand o ataque separatista a Coruscant.'],
      ['02 / Episódio III','Resgate a bordo','Anakin e Obi-Wan entraram na nave para resgatar o chanceler Palpatine, capturado durante o ataque.'],
      ['03 / Curiosidade','Um pouso em duas partes','Com a nave se partindo, Anakin conseguiu pousar a seção dianteira em Coruscant.'],
    ]],
    points:[
      {id:'hand-torre',title:'Torre de observação',anchor:[0,1.38,-1.62],offset:[-2.8,1.4,4.4],body:'A estrutura elevada interrompe o perfil baixo. O modelo diferencia o painel iluminado da moldura metálica.'},
      {id:'hand-proa',title:'Proa afilada',anchor:[-.36,.28,3.40],offset:[-3,2,4.2],body:'A seção dianteira se estreita em direção ao nariz. Faixas ocres e placas cinza acompanham seu contorno.'},
      {id:'hand-popa',title:'Núcleo de propulsão',anchor:[-.27,.24,-4.62],offset:[-2.4,1.6,-5],body:'Vistos pela traseira, os bocais têm anéis externos e ressaltos que os separam da fuselagem escura.'},
    ],
  },
};
