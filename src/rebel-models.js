import { fuselage, Kit, machine, range, wedge } from './hull-kit.js';

const {sin,cos,PI}=Math;
function aWing(){
  const k=new Kit({tile:2.7,seed:41}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const white=k.material(0xb3afa3,{skin:'painted'}),pale=k.material(0xc0bcaf,{skin:'painted'}),aged=k.material(0x918c80,{skin:'worn'});
  const red=k.material(0x63241a,{skin:'painted'}),glow=k.material(0xffd0b8,{skin:null,glow:0xff6a3a,glowPower:2.8});
  // Broad, blunt arrowhead. The flat deck narrows toward the engines.
  const body=wedge([[3.55,.50,.34,.10,.09,.045],[3.38,.72,.46,.15,.13,.06],[2.0,1.36,.84,.30,.21,.075],[.6,1.94,1.12,.42,.28,.09],[-1.0,2.34,1.22,.50,.33,.10],[-2.35,2.30,1.16,.48,.33,.10],[-2.55,2.16,1.10,.42,.29,.09]]);
  k.loft(aged,body.rings,{shell:true});
  for(const s of [1,-1]){
    const paint=(i,j)=>rand()<.2?aged:rand()<.5?pale:white;
    k.tiles(body.flank(s),[.04,.96],[.65,3.30],2,3,()=>red,.022,{flip:s>0});
    k.tiles(body.flank(s),[.04,.96],[-2.4,.60],2,4,paint,.022,{flip:s>0});
    k.tiles(body.belly(s),[.04,.96],[-2.4,3.3],2,7,paint,.018,{flip:s<0});
    // Edge trough with recessed equipment and the swivelling cannon.
    for(const i of range(16)){const z=2.9-i*.33,[,w]=body.at(z);k.block(parts[i%5],[s*(w+.012),0,z],[.07,.09+rand()*.05,.20]);}
    k.lathe(gear,[[.21,-.20],[.21,.20],[.16,.24],[0,.24]],[s*2.36,0,-.35],[0,1,0],22);k.lathe(gear,[[0,-.24],[.16,-.24],[.21,-.20]],[s*2.36,0,-.35],[0,1,0],22);
    k.block(white,[s*2.44,0,-.42],[.24,.24,.86]);k.tube(steel,[s*2.44,0,-.02],[s*2.44,0,.72],.062,.050,12);
    k.tube(burnt,[s*2.44,0,.72],[s*2.44,0,1.56],.030,.026,10);k.tube(dark,[s*2.44,0,1.46],[s*2.44,0,1.68],.044,.040,12);
  }
  k.tiles(body.top,[.03,.97],[1.35,3.36],3,3,(i)=>i===1?pale:red,.020,{flip:true,stagger:false});
  k.tiles(body.top,[.02,.98],[-2.45,1.30],4,5,()=>rand()<.25?aged:rand()<.5?pale:white,.016,{flip:true});
  k.tiles(body.under,[.02,.98],[-2.45,3.3],3,7,()=>rand()<.3?aged:white,.016);
  k.deckMachinery(parts,[0,-.30,-.6],[.9,2.0],{down:true,cell:.12,high:.08});
  // Bubble canopy fairs into the spine.
  const arch=(z,w,h)=>range(13).map(i=>{const a=PI*i/12;return [cos(a)*w,.42+sin(a)**.86*h,z];});
  const bubble=[[1.28,.12,.03],[1.02,.27,.20],[.62,.36,.36],[.12,.40,.45],[-.40,.40,.46]];
  k.loft(glass,bubble.map(b=>arch(...b)),{smooth:true,closed:false,caps:[false,false],tint:0,shell:true});
  k.loft(white,[[-.38,.415,.475],[-.78,.42,.46],[-1.5,.38,.34],[-2.3,.28,.16]].map(b=>arch(...b)),{closed:false,caps:[false,false],shell:true});
  for(const i of [2,3,4])k.pipe(i===4?white:gear,arch(...bubble[i]).map(([x,y,z])=>[x*1.01,y+.004,z]),i===4?.030:.017);
  for(const j of [0,4,8,12])k.pipe(j%12?gear:white,bubble.map(b=>arch(...b)[j]),j%12?.015:.032);
  k.deckMachinery(parts,[0,.72,-1.55],[.24,.9],{cell:.09,high:.06});
  // Two oversized engines, half sunk into the hull, each with paired fins.
  for(const s of [1,-1]){
    const x=s*1.32,y=.20;
    k.lathe(white,[[.42,-2.95],[.56,-2.70],[.58,-.55],[.54,-.30],[.47,-.22],[.43,-.28],[.41,-.62]],[x,y,0],[0,0,1],36,{shell:true});
    k.lathe(dark,[[.41,-.60],[0,-.60]],[x,y,0],[0,0,1],30);k.lathe(steel,[[.14,-.6],[.13,-.42],[.06,-.32],[0,-.31]],[x,y,0],[0,0,1],20);
    for(const i of range(12)){const a=i*PI/6;k.block(gear,[x+cos(a)*.27,y+sin(a)*.27,-.50],[.26,.022,.10],{r:[.5,0,a]});}
    k.wrap([x,y],[-1.30,-.58],9,.58,.018,i=>i%4===1?red:rand()<.3?aged:pale);k.wrap([x,y],[-2.1,-1.36],8,.58,.018,()=>rand()<.4?aged:white);k.wrap([x,y],[-2.68,-2.16],11,.575,.022,()=>rand()<.5?gear:burnt);
    for(const z of [-1.33,-2.13])k.ring(gear,[x,y,z],[0,0,1],.585,.016,36);
    k.nozzle({shell:burnt,inner:burnt,glow},[x,y,-2.80],.50,.72);
    for(const i of range(14)){const a=i*PI/7;k.block(gear,[x+cos(a)*.485,y+sin(a)*.485,-3.12],[.04,.03,.44],{r:[0,0,a-PI/2]});}
    for(const v of [1,-1]){
      const p=v>0?y+.50:y-.50,h=v*.92,lean=s*.16;
      const fin=(t,o)=>[[x+lean*t-o,p+h*t,-1.75-.72*t],[x+lean*t+o,p+h*t,-1.75-.72*t],[x+lean*t+o,p+h*t,-3.18-.10*t],[x+lean*t-o,p+h*t,-3.18-.10*t]];
      k.loft(white,[fin(0,.060),fin(.96,.036),fin(1,.018)],{shell:true});
      for(const f of [1,-1])for(const j of range(3)){
        const t0=.14+j*.27,t1=t0+.24,o=f*(.062-.024*t0);
        const face=(u,t)=>[x+lean*t+f*(.060-.025*t),p+h*t,-1.82-.70*t+(-1.30+.60*t)*u];
        k.skinPlate(j===1?red:pale,face,[.04,.96],[t0,t1],.012,{flip:(f*v)>0});
      }
    }
  }
  k.block(dark,[0,.06,-2.58],[1.5,.50,.08]);k.faceMachinery(parts,[0,.06,-2.62],[1.4,.46],{aft:true,cell:.11,high:.12});
  return k.finish([1,-1].map(s=>({p:[s*1.32,.2,-3.75],color:0xff7a48,power:1.4,reach:1.7})));
}

function bWing(){
  const k=new Kit({tile:2.6,seed:52}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const hull=k.material(0xa7a599,{skin:'painted'}),pale=k.material(0xb7b4a8,{skin:'painted'}),aged=k.material(0x87837a,{skin:'worn'}),brown=k.material(0x5d3c30,{skin:'worn'});
  const glow=k.material(0xffd9d2,{skin:null,glow:0xff6f6a,glowPower:2.6});
  const paint=()=>{const q=rand();return q<.10?brown:q<.34?aged:q<.68?pale:hull;};
  // Local Z runs down the blade: cockpit above, weapons pod below.
  k.at({r:[PI/2,0,0]},()=>{
    const f=fuselage([[4.05,.13,-.34,.40,.06],[3.4,.155,-.46,.52,.07],[1.2,.19,-.66,.70,.08],[-.7,.22,-.80,.82,.09],[-1.7,.24,-.78,.80,.09],[-3.2,.24,-.60,.62,.09]]);
    k.loft(aged,f.rings,{shell:true});
    for(const s of [1,-1]){
      k.tiles(f.side(s),[.03,.97],[-3.1,3.95],3,13,paint,.020,{flip:s<0});
      for(const i of range(7))k.machinery(parts,[s*(f.at(-2.2+i*.85)[1]+.018),(rand()-.5)*.5,-2.2+i*.85],[0,1,0],[0,0,-s],[.24,.32],{cell:.08,high:.05});
      k.pipe(steel,[[s*.255,-.30,-1.2],[s*.235,-.29,.8],[s*.195,-.22,3.2]],.018);
    }
    k.tiles(f.deck,[.02,.98],[-3.1,3.9],1,12,paint,.014,{flip:true});
    for(const i of range(26))k.block(parts[i%5],[0,f.at(-2.9+i*.26)[2]-.02,-2.9+i*.26],[.16+rand()*.14,.09+rand()*.07,.19]);
  });
  // Gyroscopic cockpit at the upper end.
  const y=3.55;
  k.lathe(hull,[[.40,-1.22],[.56,-1.02],[.62,-.70],[.62,.66],[.58,.74]],[0,y,0],[0,0,1],40,{shell:true});
  k.lathe(dark,[[0,-1.22],[.40,-1.22]],[0,y,0],[0,0,1],28);k.faceMachinery(parts,[0,y,-1.22],[.5,.5],{aft:true,cell:.10,high:.10});
  k.wrap([0,y],[-.62,-.06],10,.62,.020,paint);k.wrap([0,y],[0,.60],8,.62,.020,paint);
  for(const z of [-.67,-.03,.63])k.ring(gear,[0,y,z],[0,0,1],.628,.020,40);
  k.lathe(glass,[[.56,.74],[.52,1.02],[.38,1.24],[.20,1.33],[0,1.35]],[0,y,0],[0,0,1],32,{shell:true});
  for(const i of range(10)){const a=i*PI/5+PI/10;k.pipe(pale,[[.57,.74],[.53,1.02],[.39,1.24],[.21,1.335]].map(([r,z])=>[cos(a)*r,y+sin(a)*r,z]),.018);}
  k.ring(pale,[0,y,1.025],[0,0,1],.525,.018,36);k.ring(pale,[0,y,1.33],[0,0,1],.205,.022,28);k.ring(aged,[0,y,.75],[0,0,1],.58,.034,40);
  // Four engines grouped around the spine, directly under the cockpit.
  k.block(aged,[0,2.05,-.62],[1.00,1.30,1.25],{shell:true,tint:0});
  for(const s of [1,-1]){k.machinery(parts,[s*.51,2.05,-.55],[0,1,0],[0,0,-s],[1.15,1.0],{cell:.12,high:.09});
    for(const v of [1,-1]){
      const x=s*.44,h=2.05+v*.46;
      k.lathe(hull,[[.31,-1.45],[.36,-1.30],[.36,-.35],[.31,-.22],[.27,-.24],[.26,-.45]],[x,h,0],[0,0,1],30,{shell:true});k.lathe(dark,[[.26,-.42],[0,-.42]],[x,h,0],[0,0,1],24);
      k.wrap([x,h],[-1.24,-.42],7,.36,.016,paint);k.nozzle({shell:burnt,inner:burnt,glow},[x,h,-1.38],.315,.56);k.ring(steel,[x,h,-1.36],[0,0,1],.34,.018,28);
      for(const i of range(8)){const a=i*PI/4;k.block(gear,[x+cos(a)*.31,h+sin(a)*.31,-1.66],[.04,.03,.34],{r:[0,0,a-PI/2]});}
    }}
  // Folding S-foils and their wingtip cannons.
  k.mirror(()=>{
    k.lathe(gear,[[.24,-.60],[.24,.60],[.18,.66],[0,.66]],[.30,.95,0],[0,0,1],22);k.ring(steel,[.30,.95,.40],[0,0,1],.245,.022,22);
    const tip=3.05,wing=v=>(x,t)=>[x,.95+v*(.075-.028*(x/tip)),(.62-.10*x)-(1.24-.13*x)*t];
    k.loft(aged,[.34,tip].map(x=>{const h=.075-.028*x/tip;return [[x,.95-h,.60-.10*x],[x,.95,.68-.10*x],[x,.95+h,.60-.10*x],[x,.95+h,-.60+.03*x],[x,.95-h,-.60+.03*x]];}),{shell:true});
    for(const v of [1,-1]){k.tiles(wing(v),[.52,tip],[.06,.94],6,2,paint,.014,{flip:v<0});k.machinery(parts,[1.55,.95+v*.075,-.30],[1,0,0],[0,0,v],[1.5,.18],{cell:.09,high:.05});}
    k.tube(hull,[tip+.06,.95,-.52],[tip+.06,.95,.46],.105,.095,16);k.tube(steel,[tip+.06,.95,.46],[tip+.06,.95,1.05],.050,.042,12);k.tube(burnt,[tip+.06,.95,1.05],[tip+.06,.95,1.62],.022,.020,8);k.tube(dark,[tip+.06,.95,1.55],[tip+.06,.95,1.72],.036,.036,10);
  });
  // Composite weapons pod at the foot of the blade.
  k.lathe(hull,[[.16,-.98],[.28,-.80],[.31,-.30],[.31,.62],[.25,.86],[.12,.98],[0,1.0]],[0,-4.16,0],[0,0,1],30,{shell:true});
  k.wrap([0,-4.16],[-.26,.56],7,.31,.016,paint);k.ring(gear,[0,-4.16,.60],[0,0,1],.315,.018,28);k.lathe(dark,[[0,-.98],[.16,-.98]],[0,-4.16,0],[0,0,1],20);
  k.tube(steel,[0,-4.16,.92],[0,-4.16,1.75],.055,.038,12);k.tube(dark,[0,-4.16,1.70],[0,-4.16,1.86],.052,.052,12);
  for(const s of [1,-1])k.tube(burnt,[s*.17,-4.24,.72],[s*.17,-4.24,1.36],.028,.024,8);
  return k.finish([{p:[0,2.05,-2.35],color:0xff7a70,power:2,reach:2}]);
}

function yWing(){
  const k=new Kit({tile:2.6,seed:64}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const white=k.material(0xafaa9c,{skin:'worn'}),pale=k.material(0xbbb6a7,{skin:'painted'}),aged=k.material(0x8c8678,{skin:'worn'}),yellow=k.material(0x94762f,{skin:'worn'});
  const pipe=k.material(0x6d5d49,{skin:'metal',metal:.4}),glow=k.material(0xffd7c2,{skin:null,glow:0xff7044,glowPower:2.6});
  const all=[...parts,aged,pipe,gear];
  // Armoured head: a flat, tapered wedge with the cockpit on top.
  const head=wedge([[4.45,.42,.26,.10,.10,.05],[4.30,.62,.42,.17,.15,.07],[3.4,.86,.58,.30,.24,.10],[2.35,.94,.62,.40,.28,.12],[1.95,.80,.56,.38,.27,.12]]);
  k.loft(aged,head.rings,{shell:true});
  for(const s of [1,-1]){
    k.tiles(head.flank(s),[.05,.95],[2.02,4.28],2,4,(i,j)=>j===3||(i===0&&j===2)?yellow:rand()<.3?aged:pale,.022,{flip:s>0});
    k.tiles(head.belly(s),[.05,.95],[2.02,4.28],1,4,()=>rand()<.4?aged:white,.018,{flip:s<0});
    for(const i of range(8))k.block(parts[i%5],[s*(head.at(2.2+i*.26)[1]+.01),0,2.2+i*.26],[.06,.12,.17]);
    k.tube(steel,[s*.17,-.02,4.42],[s*.17,-.02,4.86],.040,.034,10);k.tube(dark,[s*.17,-.02,4.80],[s*.17,-.02,4.96],.052,.052,12);
  }
  k.tiles(head.top,[.03,.97],[3.62,4.30],3,1,i=>i===1?yellow:pale,.022,{flip:true,stagger:false});k.tiles(head.under,[.03,.97],[2.0,4.3],2,4,()=>white,.018);
  const c=[[3.62,.17,.10,.27,.30],[3.18,.33,.20,.32,.64],[2.62,.38,.24,.37,.80],[2.30,.38,.24,.39,.78]],rim=([z,w,t,lo,hi])=>[[-w,lo,z],[w,lo,z],[w*.98,(lo+hi)/2,z],[t,hi,z],[-t,hi,z],[-w*.98,(lo+hi)/2,z]];
  k.loft(glass,c.map(rim),{shell:true});k.loft(white,[[2.32,.40,.26,.39,.80],[2.0,.38,.24,.38,.66]].map(rim),{shell:true});
  for(const j of range(6))k.pipe(j<2?aged:gear,c.map(s=>rim(s)[j]),j<2?.030:.018);for(const i of [1,2,3]){const r=rim(c[i]);k.pipe(gear,[...r.slice(1),r[0]],i===3?.028:.016);}
  // Ion turret behind the canopy.
  k.lathe(gear,[[.20,.66],[.20,.76],[.14,.80],[0,.80]],[0,0,2.12],[0,1,0],20);for(const x of [-.07,.07]){k.tube(steel,[x,.83,2.1],[x,.86,2.72],.026,.020,8);k.tube(dark,[x,.858,2.66],[x,.862,2.78],.032,.032,8);}
  // Stripped spine: a girder carrying layered pipes and machinery.
  k.block(dark,[0,0,-.30],[.72,.34,4.6],{shell:true,tint:0});
  k.deckMachinery(all,[0,.17,-.25],[.70,4.3],{cell:.12,high:.20,low:.03,fill:.94,pipes:.28});k.deckMachinery(all,[0,-.17,-.25],[.70,4.3],{down:true,cell:.12,high:.13,low:.03});
  for(const s of [1,-1]){
    k.machinery(all,[s*.36,0,-.25],[0,1,0],[0,0,-s],[.30,4.3],{cell:.11,high:.12,low:.02});
    k.pipe(steel,[[s*.24,.32,1.9],[s*.27,.40,1.2],[s*.27,.38,-.4],[s*.20,.36,-1.9]],.030);k.pipe(pipe,[[s*.10,.34,1.9],[s*.12,.44,.7],[s*.12,.42,-1.1]],.024);
    for(const i of range(8))k.block(aged,[s*.33,.10,1.65-i*.52],[.06,.50,.06]);
  }
  // Astromech dome between head and spine.
  k.lathe(gear,[[.23,.30],[.23,.42],[.20,.43]],[0,0,1.62],[0,1,0],24);k.ball(pale,[0,.42,1.62],.19,{cut:PI/2,n:24});k.block(dark,[0,.53,1.76],[.07,.05,.05]);
  // Cross member carrying both nacelles.
  k.block(aged,[0,0,-1.35],[3.7,.20,1.05],{shell:true,tint:0});
  for(const s of [1,-1]){k.deckMachinery(all,[s*1.05,.10,-1.35],[1.25,.98],{cell:.13,high:.14,low:.02,pipes:.3});k.deckMachinery(all,[s*1.05,-.10,-1.35],[1.25,.98],{down:true,cell:.13,high:.10});
    k.pipe(steel,[[s*.35,.20,-1.0],[s*1.0,.24,-1.0],[s*1.6,.18,-1.05]],.034);k.pipe(burnt,[[s*.35,.18,-1.70],[s*1.6,.18,-1.70]],.030);}
  k.block(dark,[0,0,-2.62],[.60,.40,.10]);k.faceMachinery(all,[0,0,-2.66],[.56,.36],{aft:true,cell:.10,high:.12});
  // Nacelles: domed intake, bare reactor section, vectral vanes on long struts.
  for(const s of [1,-1]){
    const x=s*2.08;
    k.lathe(white,[[.50,-.42],[.54,-.32],[.54,.10],[.52,.30],[.43,.56],[.28,.72],[.12,.79],[0,.80]],[x,0,0],[0,0,1],40,{shell:true});
    const dome=(a,t)=>{const r=.54*cos(t),z=.10+.70*sin(t);return [x+cos(a)*r,sin(a)*r,z];};
    for(const i of range(8))k.skinPlate(i%4===0?yellow:rand()<.4?aged:pale,dome,[i*PI/4+.03,(i+1)*PI/4-.03],[.10,1.12],.014,{nu:4,nv:4});
    k.wrap([x,0],[-.36,.06],8,.54,.016,()=>rand()<.4?aged:white);k.ring(gear,[x,0,.80],[0,0,1],.10,.020,18);k.ring(gear,[x,0,.08],[0,0,1],.546,.014,40);
    k.tube(dark,[x,0,-.42],[x,0,-2.55],.40,.38,28,{shell:true});
    for(const i of range(64)){
      const a=(i%16)*PI/8+.1,z=-.66-Math.floor(i/16)*.48,h=.05+rand()*.12;
      k.block(all[Math.floor(rand()*all.length)],[x+cos(a)*(.39+h/2),sin(a)*(.39+h/2),z],[.09+rand()*.06,h,.20+rand()*.24],{r:[0,0,a-PI/2]});
    }
    for(const z of [-.46,-1.38,-2.30])k.ring(z<-2?aged:steel,[x,0,z],[0,0,1],.47,.034,36);
    for(const i of range(6)){const a=i*PI/3+.3;k.pipe(i%2?steel:pipe,[[-.50,.47],[-1.3,.52],[-2.35,.46]].map(([z,r])=>[x+cos(a)*r,sin(a)*r,z]),.024);}
    k.nozzle({shell:burnt,inner:burnt,glow},[x,0,-2.50],.38,.46);
    // Four long struts end in the thrust-vectoring ring.
    for(const i of range(4)){
      const a=i*PI/2+PI/4,p=(r,z)=>[x+cos(a)*r,sin(a)*r,z];
      k.pipe(white,[p(.50,-2.05),p(.50,-4.35)],.050,8);k.block(aged,p(.515,-3.1),[.16,.05,.50],{r:[0,0,a-PI/2]});k.block(gear,p(.50,-4.25),[.14,.13,.26],{r:[0,0,a-PI/2]});
    }
    k.lathe(white,[[.47,-4.50],[.55,-4.50],[.57,-4.40],[.55,-4.16],[.47,-4.16],[.47,-4.50]],[x,0,0],[0,0,1],40);
    k.ring(gear,[x,0,-3.30],[0,0,1],.50,.024,36);
    for(const i of range(8)){const a=i*PI/4;k.block(i%2?gear:aged,[x+cos(a)*.31,sin(a)*.31,-4.33],[.32,.020,.26],{r:[0,0,a]});}
    k.lathe(aged,[[0,-4.46],[.13,-4.44],[.14,-4.2],[0,-4.12]],[x,0,0],[0,0,1],18);
  }
  return k.finish([1,-1].map(s=>({p:[s*2.08,0,-3.3],color:0xff8050,power:1.6,reach:1.6})));
}

function jedi(){
  const k=new Kit({tile:2.8,seed:77}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const red=k.material(0x5b2622,{skin:'painted'}),deep=k.material(0x48201e,{skin:'painted'}),cream=k.material(0xb4ae9c,{skin:'painted'}),aged=k.material(0x837d70,{skin:'worn'});
  const glow=k.material(0xd4ecff,{skin:null,glow:0x5aa8ff,glowPower:2.8});
  // Dagger hull, thin at the edge and swelling along the centre line.
  const body=wedge([[4.35,.05,.02,.03,.03,.012],[4.0,.17,.08,.075,.07,.02],[2.0,.74,.30,.22,.17,.030],[0,1.31,.50,.37,.26,.040],[-1.9,1.86,.62,.46,.32,.050],[-3.1,2.10,.62,.42,.30,.050],[-3.35,1.98,.58,.36,.26,.045]]);
  k.loft(aged,body.rings,{shell:true});
  for(const s of [1,-1]){
    // Cream centre and rim, dark red fields between them.
    k.tiles(body.flank(s),[.02,.30],[-3.05,3.3],1,7,()=>rand()<.3?aged:cream,.016,{flip:s>0});
    k.tiles(body.flank(s),[.32,.80],[-3.05,3.3],2,6,()=>rand()<.4?deep:red,.018,{flip:s>0});
    k.tiles(body.flank(s),[.82,.99],[-3.05,3.5],1,9,()=>rand()<.4?aged:cream,.014,{flip:s>0});
    k.tiles(body.belly(s),[.03,.97],[-3.05,3.3],3,6,i=>i===1?red:rand()<.4?aged:cream,.014,{flip:s<0});
    // Laser pairs recessed into the leading edge.
    for(const d of [0,.15]){const z=.62-d*1.9,x=s*(body.at(z)[1]-.03);k.tube(steel,[x,.015,z-.45],[x,.015,z+.50],.036,.028,10);k.tube(dark,[x,.015,z+.44],[x,.015,z+.60],.040,.040,10);}
    k.block(gear,[s*1.10,.05,.10],[.22,.11,.62]);
    for(const i of range(3))k.block(dark,[s*(.86+i*.2),.36-i*.055,-2.5],[.11,.03,.52]);
  }
  k.tiles(body.top,[.03,.97],[.55,3.95],1,4,j=>rand()<.3?aged:cream,.014,{flip:true});k.tiles(body.top,[.03,.97],[-3.05,-2.05],2,2,()=>rand()<.4?aged:cream,.016,{flip:true});
  k.tiles(body.under,[.03,.97],[-3.05,3.8],2,7,()=>rand()<.4?aged:cream,.014);
  // Cockpit set far aft, faceted canopy and fairing.
  const c=[[.55,.12,.07,.32,.35],[.02,.34,.20,.36,.64],[-.55,.41,.24,.40,.80],[-1.12,.40,.24,.43,.80]],rim=([z,w,t,lo,hi])=>[[-w,lo,z],[w,lo,z],[w*.92,lo+(hi-lo)*.55,z],[t,hi,z],[-t,hi,z],[-w*.92,lo+(hi-lo)*.55,z]];
  k.loft(glass,c.map(rim),{shell:true});k.loft(cream,[[-1.10,.42,.26,.43,.82],[-1.55,.42,.24,.45,.74],[-2.35,.32,.14,.44,.50]].map(rim),{shell:true});
  for(const j of range(6))k.pipe(j<2?aged:cream,c.map(s=>rim(s)[j]),j<2?.028:.019);for(const i of [1,2,3]){const r=rim(c[i]);k.pipe(cream,[...r.slice(1),r[0]],i===3?.030:.017);}
  k.block(red,[0,.70,-1.80],[.20,.06,.62],{r:[-.24,0,0]});
  // Truncated astromech plugged into the port wing.
  k.lathe(gear,[[.235,.20],[.235,.375],[.205,.395],[.20,.33]],[.92,0,-.62],[0,1,0],28);k.ball(cream,[.92,.34,-.62],.185,{cut:PI/2,n:24});
  for(const i of range(6)){const a=i*PI/3;k.block(red,[.92+sin(a)*.150,.435,-.62+cos(a)*.150],[.075,.03,.05],{r:[.7*cos(a),a,0]});}
  k.block(dark,[.92,.46,-.47],[.06,.05,.05]);
  // Stern: two broad drives between armoured fairings.
  k.block(dark,[0,.05,-3.30],[2.7,.36,.16]);
  for(const s of [1,-1]){
    k.nozzle({shell:burnt,inner:burnt,glow},[s*.82,.04,-3.22],.25,.42);k.lathe(aged,[[.29,-3.40],[.31,-3.28],[.30,-2.9]],[s*.82,.04,0],[0,0,1],28);
    k.faceMachinery(parts,[s*1.45,.03,-3.36],[.56,.20],{aft:true,cell:.09,high:.10});
    const fin=(y,z0,z1)=>[[s*1.30-.025,y,z0],[s*1.30+.025,y,z0],[s*1.30+.025,y,z1],[s*1.30-.025,y,z1]];
    k.loft(red,[fin(-.18,-1.85,-3.12),fin(-.62,-2.55,-3.22)]);
  }
  k.faceMachinery(parts,[0,.05,-3.38],[.9,.30],{aft:true,cell:.10,high:.12});
  return k.finish([1,-1].map(s=>({p:[s*.82,.04,-3.95],color:0x62b0ff,power:1.2,reach:1.6})));
}

const ship=(meta,build,points)=>({...meta,build,points});
const point=(id,title,anchor,offset,body)=>({id,title,anchor,offset,body});
export const ships={
  'a-wing':ship({
    id:'a-wing', name:'A-wing',rowLabel:'A-wing',serial:'004',short:'RZ-1 / Endor',type:'Caça interceptador',length:'6,9 m',context:['Afiliação','Aliança Rebelde'],home:[-8.6,8.6,13.2],target:[0,.16,.34],
    official:'https://www.starwars.com/databank/a-wing-fighter',summary:'O interceptador compacto da Aliança combina um casco em ponta de flecha com dois motores de grandes dimensões.',
    story:['Velocidade nos hangares rebeldes',[
      ['01 / Forma','Uma flecha compacta','A silhueta em cunha une a cabine baixa a um conjunto de propulsão que ocupa boa parte da traseira.'],
      ['02 / Episódio VI','Esquadrão Verde','Os caças A-wing do Esquadrão Verde voaram na Batalha de Endor.'],
      ['03 / Legado','Um projeto que evoluiu','O conceito continuou a evoluir e chegou a integrar a frota da Resistência. Este modelo representa a versão rebelde.'],
    ]],
  },aWing,[
    point('cabine-a','Cabine baixa',[0,.90,.20],[-2.5,3.0,4.6],'A cabine é baixa e fica encaixada no centro da cunha. As molduras dividem as superfícies do vidro.'),
    point('motor-a','Motores duplos',[-1.32,.45,-3.40],[-3,2.3,-5],'As naceles traseiras têm anéis independentes e bocais recuados, ladeados pelas aletas do casco.'),
    point('casco-a','Casco em cunha',[-.62,.32,2.20],[-2.4,3.6,4],'O nariz afilado e as placas largas nas laterais formam o perfil em ponta de flecha.'),
  ]),
  'b-wing':ship({
    id:'b-wing',name:'B-wing',rowLabel:'B-wing',serial:'005',short:'B-WING / ENDOR',type:'Caça pesado',length:'16,9 m',context:['Afiliação','Aliança Rebelde'],home:[-10.5,4.2,13.6],target:[0,-.12,.1],
    official:'https://www.starwars.com/databank/b-wing-fighter/',summary:'Um caça assimétrico construído em torno de uma grande asa principal, com cabine cilíndrica em uma ponta e motores no centro.',
    story:['A lâmina da Aliança',[
      ['01 / Forma','Uma asa quase inteira','A asa principal concentra a cabine em uma ponta, os motores no centro e um módulo pesado na base.'],
      ['02 / Cabine','O piloto permanece nivelado','O sistema giroscópico permite orientar a cabine independentemente da inclinação lateral da estrutura.'],
      ['03 / Episódio VI','Na frota rebelde','O B-wing aparece em O Retorno de Jedi entre as naves da Aliança Rebelde.'],
    ]],
  },bWing,[
    point('cabine-b','Cabine giroscópica',[0,3.62,1.40],[-2.8,1.6,5],'A cápsula cilíndrica e o anel ao seu redor destacam a montagem giroscópica no extremo da asa.'),
    point('motor-b','Motores centrais',[-.60,2.05,-1.98],[-3.4,1.8,-5],'Os quatro bocais ficam agrupados no centro, em vez de distribuídos nas extremidades.'),
    point('asas-b','Asas auxiliares',[-2.55,1.06,.20],[-3.2,2.4,4.7],'As duas superfícies laterais projetam-se para fora logo abaixo dos motores.'),
  ]),
  'y-wing':ship({
    id:'y-wing',name:'Y-wing',rowLabel:'Y-wing',serial:'006',short:'Y-WING / REBELDE',type:'Caça-bombardeiro',length:'23,4 m',context:['Afiliação','Aliança Rebelde'],home:[-9.2,8.6,13.2],target:[0,.08,.14],
    official:'https://www.starwars.com/databank/y-wing-starfighter/',summary:'Um veterano da frota rebelde, com cauda em dois braços, motores separados e estrutura central exposta.',
    story:['Uma nave para várias gerações',[
      ['01 / Origem','Das Guerras Clônicas','O Y-wing já voava na época das Guerras Clônicas e continuou em serviço na geração rebelde.'],
      ['02 / Função','Mais que um caça','A nave é usada tanto em combates entre caças quanto em missões de bombardeio.'],
      ['03 / Forma','Estrutura à mostra','Nesta interpretação da versão rebelde, a cabeça conserva o revestimento; a espinha central revela conexões e módulos de serviço.'],
    ]],
  },yWing,[
    point('cabine-y','Cabine dianteira',[0,.72,3.05],[-3,2.6,4.7],'O módulo dianteiro concentra os painéis externos que contrastam com a espinha sem revestimento.'),
    point('estrutura-y','Espinha de serviço',[-.18,.46,.55],[-3,3.6,3.6],'Tubos, nervuras e módulos expostos ligam a seção do piloto à região dos motores.'),
    point('nacela-y','Nacela e suporte',[-2.38,.40,-3.10],[-4,2.5,-4],'A armação prolonga o conjunto de propulsão e deixa um vão ao redor do eixo traseiro.'),
  ]),
  'jedi-starfighter':ship({
    id:'jedi-starfighter',name:'Jedi Starfighter',rowLabel:'Jedi Starfighter',serial:'007',short:'DELTA-7 / ORDEM JEDI',type:'Caça da Ordem Jedi',length:'8 m',context:['Variante','Delta-7'],home:[-8.8,9.4,12.8],target:[0,.1,.3],
    official:'https://www.starwars.com/databank/delta-7-jedi-starfighter',summary:'A versão Delta-7 é uma nave monolugar em forma de cunha, criada para os reflexos dos pilotos Jedi.',
    story:['Uma cunha para os Jedi',[
      ['01 / Origem','Construído para a Ordem','O Delta-7 foi projetado como caça individual para os Jedi, com controles responsivos e sistemas simplificados.'],
      ['02 / Episódio II','Nos anéis de Geonosis','Obi-Wan Kenobi pilotou um Delta-7 enquanto era perseguido por Jango Fett nos anéis do planeta.'],
      ['03 / Forma','Nariz alongado','O formato em cunha ocupa quase toda a nave. A cabine aparece recuada, no trecho mais largo da fuselagem.'],
    ]],
  },jedi,[
    point('cabine-j','Cabine recuada',[0,.84,-.70],[-3,3,4.8],'O cockpit fica na região traseira da cunha, entre o nariz comprido e a linha dos motores.'),
    point('droide-j','Módulo astromecânico',[.92,.56,-.62],[3,3.4,4.2],'O domo lateral fica separado da cabine e é contornado por uma placa de acesso.'),
    point('motor-j','Propulsão traseira',[-.82,.06,-3.66],[-2.6,2,-4.8],'Os dois bocais ficam embutidos sob a base larga do casco.'),
  ]),
};
