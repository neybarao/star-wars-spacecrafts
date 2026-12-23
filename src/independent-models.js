import { ease, fuselage, Kit, machine, pod, range, wedge } from './hull-kit.js';

const {sin,cos,PI}=Math;

export function buildRazor(){
  const k=new Kit({tile:2.8,seed:81}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const bare=k.material(0x8e9294,{skin:'metal',metal:.62}),plate=k.material(0xa0a29f,{skin:'metal',metal:.52}),worn=k.material(0x74777a,{skin:'worn',metal:.5});
  const ochre=k.material(0x75654a,{skin:'worn',metal:.2}),glow=k.material(0xffe0c4,{skin:null,glow:0xff8a48,glowPower:2.6});
  const paint=()=>{const q=rand();return q<.025?ochre:q<.30?worn:q<.62?plate:bare;};
  // Heavy fuselage: sloped nose, raised flight deck, long belly, tapered stern.
  const f=fuselage([[4.05,.34,-.46,-.10,.10],[3.75,.60,-.62,.06,.16],[2.95,.86,-.74,.42,.22],[2.1,.98,-.80,.80,.26],[.9,1.04,-.84,.98,.30],[-1.6,1.02,-.82,.96,.30],[-2.9,.86,-.68,.84,.26],[-3.85,.62,-.46,.66,.20],[-4.15,.54,-.38,.58,.16]]);
  k.loft(worn,f.rings,{shell:true});
  for(const s of [1,-1]){
    k.tiles(f.side(s),[.03,.97],[-3.95,3.7],3,9,paint,.026,{flip:s<0});k.tiles(f.shoulder(s),[.05,.95],[-3.95,1.75],1,7,paint,.024,{flip:s<0});
    // Nose cannons in their long side fairings.
    k.block(plate,[s*.80,-.46,3.10],[.30,.32,1.20]);k.tube(steel,[s*.80,-.46,3.65],[s*.80,-.46,4.52],.062,.050,12);k.tube(dark,[s*.80,-.46,4.44],[s*.80,-.46,4.66],.074,.066,12);
    k.machinery(parts,[s*.955,-.46,3.05],[0,1,0],[0,0,-s],[.20,.90],{cell:.09,high:.05});
    // Side hatches and exposed service trays.
    k.block(dark,[s*1.045,-.30,.35],[.05,.86,.80]);k.block(plate,[s*1.07,-.30,.35],[.05,.74,.66]);k.block(gear,[s*1.10,-.20,.35],[.04,.07,.44]);
    k.machinery(parts,[s*1.03,-.40,-1.45],[0,1,0],[0,0,-s],[.42,1.6],{cell:.11,high:.09});
  }
  k.tiles(f.deck,[.04,.96],[-3.95,.80],3,8,paint,.024,{flip:true});k.tiles(f.keel,[.04,.96],[-3.9,3.7],3,8,paint,.020);
  k.tiles(f.deck,[.05,.95],[3.0,3.95],2,1,()=>plate,.022,{flip:true});
  k.deckMachinery(parts,[0,1.0,-1.0],[.62,2.2],{cell:.13,high:.10,low:.02});
  // Wraparound flight deck at the top of the brow.
  const c=[[3.02,.50,.40,.40,.46],[2.52,.66,.44,.58,.96],[1.95,.74,.50,.76,1.20],[1.45,.76,.50,.88,1.24]],rim=([z,w,t,lo,hi])=>[[-w,lo,z],[w,lo,z],[w*.97,lo+(hi-lo)*.55,z],[t,hi,z],[-t,hi,z],[-w*.97,lo+(hi-lo)*.55,z]];
  k.loft(glass,c.map(rim),{shell:true});k.loft(plate,[[1.48,.78,.52,.88,1.26],[.95,.80,.52,.92,1.22],[.1,.60,.36,.96,1.06]].map(rim),{shell:true});
  for(const j of range(6))k.pipe(worn,c.map(s=>rim(s)[j]),j<2?.042:.030);for(const i of range(4)){const r=rim(c[i]);k.pipe(worn,[...r.slice(1),r[0]],i===3?.044:.028);}
  for(const t of [.33,.67])k.pipe(worn,c.map(s=>{const r=rim(s);return r[3].map((v,j)=>v+(r[4][j]-v)*t);}),.022);
  // Twin nacelles: polished intakes, plated drums and long exhaust cones.
  for(const s of [1,-1]){
    const x=s*2.12,y=.62;
    k.loft(worn,[[[s*.92,.10,.95],[s*.92,.56,.95],[s*.92,.56,-1.75],[s*.92,.10,-1.75]],[[s*1.70,.30,.72],[s*1.70,.72,.72],[s*1.70,.72,-1.55],[s*1.70,.30,-1.55]]],{tint:0});
    k.machinery(parts,[s*1.30,.66,-.4],[1,0,0],[0,0,1],[.62,2.0],{cell:.12,high:.10});
    k.lathe(plate,[[.62,-1.85],[.80,-1.45],[.86,-.50],[.86,1.20],[.82,1.58],[.76,1.72],[.69,1.70],[.64,1.46],[.62,.95]],[x,y,0],[0,0,1],48,{shell:true});
    k.lathe(dark,[[.63,.98],[0,.98]],[x,y,0],[0,0,1],36);k.lathe(steel,[[.21,.98],[.20,1.20],[.10,1.42],[0,1.46]],[x,y,0],[0,0,1],24);
    for(const i of range(22)){const a=i*PI/11,p=(r,b,z)=>[x+cos(b)*r,y+sin(b)*r,z];k.loft(gear,[[p(.19,a,1.02),p(.19,a+.14,1.10),p(.19,a+.15,1.09),p(.19,a+.01,1.01)],[p(.61,a+.03,1.02),p(.61,a+.17,1.12),p(.61,a+.175,1.11),p(.61,a+.035,1.01)]]);}
    k.wrap([x,y],[.55,1.18],10,.86,.026,paint);k.wrap([x,y],[-.12,.49],8,.86,.030,()=>rand()<.18?ochre:paint());k.wrap([x,y],[-.80,-.18],11,.855,.026,paint);
    for(const z of [.52,-.15,-.83,1.22])k.ring(z>1?steel:gear,[x,y,z],[0,0,1],.866,.022,48);
    const cone=(a,z)=>{const r=.86-(-.86-z)*.14;return [x+cos(a)*r,y+sin(a)*r,z];};
    for(const i of range(12))k.skinPlate(paint(),cone,[i*PI/6+.03,(i+1)*PI/6-.03],[-1.42,-.87],.024,{nu:3});
    k.nozzle({shell:burnt,inner:burnt,glow},[x,y,-1.72],.66,1.05,{n:40,depth:.45});
    for(const i of range(20)){const a=i*PI/10;k.block(i%2?gear:steel,[x+cos(a)*.64,y+sin(a)*.64,-2.22],[.07,.05,.72],{r:[0,0,a-PI/2]});}
    for(const i of range(6)){const a=i*PI/3+.5;k.machinery(parts,[x+cos(a)*.875,y+sin(a)*.875,-.45],[-sin(a),cos(a),0],[0,0,-1],[.22,.44],{cell:.09,high:.06});}
  }
  // Stern: ribbed cargo door framed by structural beams.
  k.block(dark,[0,.08,-4.17],[.86,.78,.06]);for(const i of range(7))k.block(i%2?gear:plate,[0,-.22+i*.10,-4.215],[.76,.055,.05]);
  for(const s of [1,-1])k.block(worn,[s*.48,.08,-4.17],[.10,.92,.16]);
  k.tube(steel,[.30,1.0,-2.2],[.30,1.62,-2.42],.018,.010,6);k.tube(steel,[.22,1.0,-2.5],[.22,1.40,-2.62],.014,.010,6);
  return k.finish([1,-1].map(s=>({p:[s*2.12,.62,-3.1],color:0xff9a58,power:2,reach:2.2})));
}

export function buildSlave(){
  const k=new Kit({tile:2.6,seed:92}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const green=k.material(0x4f5648,{skin:'worn'}),sage=k.material(0x646a5b,{skin:'worn'}),maroon=k.material(0x54281f,{skin:'worn'}),brick=k.material(0x67382a,{skin:'worn'});
  const gray=k.material(0x7d8078,{skin:'worn'}),tan=k.material(0x7d7760,{skin:'worn'}),glow=k.material(0xffe2c8,{skin:null,glow:0xff8c50,glowPower:2.6});
  // Flight attitude: the oval engine deck faces aft and the cockpit rides
  // high on the forward face of the tapering body.
  const half=y=>y<-.7?Math.sqrt(Math.max(0,1-((y+.7)/2.75)**2))*2.62:2.62-(y+.7)**1.35*.36;
  const outline=f=>{
    const right=range(25).map(i=>{const t=i/24,y=-3.42+5.85*t;return [Math.max(.03,half(y))*f,(y+.4)*f-.4];});
    return [...right,...right.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
  };
  const layer=(f,z)=>outline(f).map(([x,y])=>[x,y,z]);
  k.loft(gray,[[.80,-1.42],[.90,-1.30],[.93,-.98]].map(a=>layer(...a)),{shell:true});
  k.loft(maroon,[[.97,-1.0],[1,-.90],[1,-.42],[.975,-.30]].map(a=>layer(...a)),{shell:true});
  k.loft(gray,[[.93,-.32],[.92,-.16],[.84,-.02]].map(a=>layer(...a)),{shell:true});
  const edge=outline(1);
  for(const i of range(edge.length)){
    const [x0,y0]=edge[i],[x1,y1]=edge[(i+1)%edge.length];if(Math.hypot(x1-x0,y1-y0)<.10)continue;
    const skirt=(u,z)=>[x0+(x1-x0)*u,y0+(y1-y0)*u,z];
    k.skinPlate(rand()<.06?tan:rand()<.5?brick:maroon,skirt,[.03,.97],[-.87,-.45],.024,{nu:1,flip:false});
    if(i%2===0)k.block(parts[i%5],[(x0+x1)*.485,(y0+y1)*.485-.012,-.22],[.10,.10,.14]);
  }
  // Main body: a swelling keel under the cockpit, drawn out to a blunt crest.
  const body=ease([[-3.02,.62,.62,.2],[-2.5,1.18,1.12,.2],[-1.4,1.52,1.62,.2],[-.2,1.42,1.78,.2],[1.0,1.20,1.62,.2],[2.2,.98,1.26,.2],[3.1,.78,.90,.2],[3.62,.56,.60,.2],[3.80,.30,.36,.2]].reverse(),4);
  const b=pod(body,.86),stand=([x,d,y])=>[x,y,d-.12],skin=(a,y)=>stand(b.skin(a,y));
  k.loft(green,b.rings(40).map(r=>r.map(stand)),{smooth:true,shell:true});
  const rows=[-2.7,-2.0,-1.25,-.45,.45,1.30,2.05,2.75,3.40];
  for(let j=0;j<rows.length-1;j++)for(const i of range(8)){
    const a0=.10+i*(PI-.2)/8,a1=.10+(i+1)*(PI-.2)/8,mid=(a0+a1)/2,y=(rows[j]+rows[j+1])/2;
    if(Math.abs(mid-PI/2)<.62&&y>.30&&y<2.4)continue;
    k.skinPlate(rand()<.03?tan:rand()<.42?sage:green,skin,[a0+.012,a1-.012],[rows[j]+.012,rows[j+1]-.012],.022,{nu:3,nv:3,flip:true});
  }
  // Tall canopy laid into the slope, with a central frame and cross ribs.
  const pane=(a,y)=>{const [x,yy,z]=skin(a,y);return [x,yy,z+.035];},A=y=>.50-.14*Math.abs(y-1.2);
  const mesh=range(13).map(j=>{const y=.42+j*.158;return range(11).map(i=>pane(PI/2+A(y)-2*A(y)*i/10,y));});
  k.loft(glass,mesh,{closed:false,caps:[false,false],smooth:true,shell:true,tint:0,inside:false});
  for(const i of [0,3,7,10])k.pipe(i%10?gear:sage,mesh.map(r=>r[i]),i%10?.018:.040);for(const j of [0,3,6,9,12])k.pipe(j%12?gear:sage,mesh[j],j%12?.018:.045);
  // Exposed machinery between body and skirt.
  for(const s of [1,-1]){
    k.machinery(parts,[s*1.72,-1.6,-.03],[-1,0,0],[0,1,0],[.62,1.5],{cell:.13,high:.13});k.machinery(parts,[s*1.45,.55,-.03],[-1,0,0],[0,1,0],[.42,1.5],{cell:.12,high:.11});
    k.pipe(steel,[[s*1.62,-2.2,.02],[s*1.92,-1.2,.05],[s*1.78,-.2,.05],[s*1.42,1.1,.03]],.035);
    // Stabilisers stay level on circular pivots.
    k.tube(gray,[s*1.35,-.10,.10],[s*2.34,-.10,.10],.44,.40,26,{shell:true});k.ring(steel,[s*2.10,-.10,.10],[1,0,0],.415,.030,30);k.lathe(dark,[[.36,0],[.30,.06],[0,.06]],[s*2.34,-.10,.10],[s,0,0],24);
    const wing=(v)=>(x,t)=>[s*x,-.10+v*(.12-.05*(x-2.3)/1.3),(.62-.16*(x-2.3))-(1.10-.30*(x-2.3))*t];
    k.loft(gray,[2.30,3.62].map(x=>{const h=.115-.05*(x-2.3)/1.3,z0=.62-.16*(x-2.3),z1=z0-(1.10-.30*(x-2.3));return [[s*x,-.10-h,z0-.05],[s*x,-.10,z0],[s*x,-.10+h,z0-.05],[s*x,-.10+h,z1],[s*x,-.10-h,z1]];}),{shell:true});
    for(const v of [1,-1])k.tiles(wing(v),[2.42,3.58],[.06,.96],3,2,()=>rand()<.25?tan:rand()<.5?sage:gray,.018,{flip:s*v<0});
    k.block(gear,[s*3.64,-.10,.02],[.07,.14,.80]);
  }
  // Twin blasters below the bow, on a rotating mount.
  k.block(gear,[0,-2.55,.86],[1.0,.40,.42]);k.faceMachinery(parts,[0,-2.55,1.08],[.9,.34],{cell:.10,high:.08});
  for(const s of [1,-1]){k.tube(gray,[s*.58,-2.62,.60],[s*.58,-2.62,1.40],.125,.10,14);k.tube(steel,[s*.58,-2.62,1.40],[s*.58,-2.62,2.06],.050,.042,10);k.tube(dark,[s*.58,-2.62,1.98],[s*.58,-2.62,2.20],.068,.060,12);}
  // Engine deck.
  k.block(dark,[0,-1.0,-1.42],[2.7,2.7,.10]);k.faceMachinery(parts,[0,-.95,-1.48],[2.4,2.3],{aft:true,cell:.20,high:.17,low:.03});
  for(const s of [1,-1]){
    k.nozzle({shell:burnt,inner:burnt,glow},[s*.78,-2.05,-1.35],.56,.62,{n:36});k.nozzle({shell:gray,inner:burnt,glow},[s*.62,-.70,-1.38],.32,.46);k.nozzle({shell:gray,inner:burnt,glow},[s*.50,.35,-1.38],.22,.36);
    for(const i of range(12)){const a=i*PI/6;k.block(gear,[s*.78+cos(a)*.555,-2.05+sin(a)*.555,-1.60],[.06,.05,.36],{r:[0,0,a-PI/2]});}
  }
  return k.finish([{p:[0,-1.9,-2.5],color:0xffa060,power:2.2,reach:2.4}]);
}

export function buildGhost(){
  const k=new Kit({tile:2.7,seed:103}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const hull=k.material(0x9d9b90,{skin:'worn'}),pale=k.material(0xb3b0a2,{skin:'worn'}),slate=k.material(0x5f686c,{skin:'worn'}),orange=k.material(0x75452a,{skin:'worn'}),yellow=k.material(0x857045,{skin:'worn'});
  const glow=k.material(0xd8f0ff,{skin:null,glow:0x66b8ff,glowPower:2.8});
  const paint=()=>{const q=rand();return q<.05?orange:q<.09?yellow:q<.32?slate:q<.68?hull:pale;};
  // Faceted diamond freighter with broad shoulders and a clipped stern.
  const h=wedge([[3.72,.62,.42,.30,.36,.16],[3.30,1.12,.66,.46,.52,.20],[1.70,2.42,1.02,.78,.70,.24],[-.40,3.42,1.24,.98,.80,.26],[-1.50,3.36,1.24,.98,.80,.26],[-3.00,2.42,1.14,.84,.70,.24],[-3.35,2.20,1.06,.72,.60,.22]]);
  k.loft(slate,h.rings,{shell:true});
  for(const s of [1,-1]){
    k.tiles(h.flank(s),[.04,.96],[-3.1,3.25],3,7,(i,j)=>i===1&&(j===2||j===5)?orange:paint(),.032,{flip:s>0});k.tiles(h.belly(s),[.04,.96],[-3.1,3.25],3,7,paint,.026,{flip:s<0});
    // Deep edge trench with machinery all the way round.
    for(const i of range(26)){const z=3.0-i*.235,w=h.at(z)[1];k.block(parts[i%5],[s*(w+.01),0,z],[.10,.18+rand()*.16,.18]);}
    k.block(hull,[s*3.36,0,-.95],[.30,.52,1.0]);k.block(dark,[s*3.52,0,-.95],[.05,.36,.74]);k.block(gear,[s*3.55,0,-.95],[.05,.26,.10]);
    // Forward shoulder blocks framing the bow.
    k.slab(pale,[[s*.78,3.10],[s*1.22,2.98],[s*2.02,1.75],[s*1.86,1.15],[s*1.02,1.15]],.40,.84,{bevel:.06});k.slab(orange,[[s*.98,2.72],[s*1.20,2.66],[s*1.70,1.84],[s*1.30,1.84]],.83,.865,{bevel:.012});
    k.deckMachinery(parts,[s*2.15,.70,-.95],[.55,.9],{cell:.12,high:.12});
  }
  k.tiles(h.top,[.03,.97],[-3.1,1.9],5,8,paint,.030,{flip:true});k.tiles(h.under,[.03,.97],[-3.1,3.3],4,8,paint,.024);
  // Bow: glazed bridge above a ball turret.
  const c=[[4.06,.34,.26,.12,.32],[3.70,.52,.38,.18,.66],[3.05,.62,.46,.36,.94],[2.55,.64,.48,.48,1.00]],rim=([z,w,t,lo,hi])=>[[-w,lo,z],[w,lo,z],[w*.96,lo+(hi-lo)*.55,z],[t,hi,z],[-t,hi,z],[-w*.96,lo+(hi-lo)*.55,z]];
  k.loft(glass,c.map(rim),{shell:true});k.loft(pale,[[2.60,.67,.50,.48,1.03],[1.9,.68,.50,.62,1.08],[1.2,.52,.34,.76,.94]].map(rim),{shell:true});
  for(const j of range(6))k.pipe(hull,c.map(s=>rim(s)[j]),j<2?.040:.028);for(const i of range(4)){const r=rim(c[i]);k.pipe(hull,[...r.slice(1),r[0]],i===3?.042:.026);}
  for(const t of [.5])k.pipe(hull,c.map(s=>{const r=rim(s);return r[3].map((v,j)=>v+(r[4][j]-v)*t);}),.020);
  k.lathe(gear,[[.36,3.62],[.36,3.80],[.30,3.86]],[0,-.20,0],[0,0,1],28);k.ball(glass,[0,-.20,3.80],.29,{n:24});
  for(const i of range(6)){const a=i*PI/3;k.tube(hull,[cos(a)*.29,-.20+sin(a)*.29,3.82],[cos(a)*.06,-.20+sin(a)*.06,4.09],.016,.014,6);}
  for(const x of [-.07,.07]){k.tube(steel,[x,-.22,4.0],[x,-.22,4.56],.026,.022,8);k.tube(dark,[x,-.22,4.50],[x,-.22,4.64],.034,.034,8);}
  // Dorsal gun turret.
  k.lathe(hull,[[.62,.95],[.62,1.10],[.54,1.18],[.44,1.20]],[0,0,.15],[0,1,0],36);k.ball(glass,[0,1.18,.15],.40,{cut:PI/2,n:28});
  for(const i of range(8)){const a=i*PI/4;k.pipe(hull,range(6).map(j=>{const t=j*PI/12;return [sin(a)*cos(t)*.405,1.18+sin(t)*.405,.15+cos(a)*cos(t)*.405];}),.018);}
  k.block(gear,[0,1.30,.52],[.30,.18,.24]);for(const x of [-.08,.08]){k.tube(steel,[x,1.31,.60],[x,1.36,1.32],.028,.022,8);k.tube(dark,[x,1.355,1.24],[x,1.366,1.40],.036,.036,8);}
  // Docked shuttle sits in the stern cradle.
  k.block(dark,[0,.90,-2.55],[1.30,.16,1.60]);
  const p=wedge([[-1.62,.20,.12,.20,.10,.05],[-2.00,.42,.26,.34,.16,.08],[-2.75,.56,.36,.38,.18,.10],[-3.55,.48,.32,.30,.16,.09]]);
  k.at({p:[0,1.12,0]},()=>{k.loft(hull,p.rings,{shell:true});for(const s of [1,-1])k.tiles(p.flank(s),[.05,.95],[-3.5,-2.05],1,3,()=>rand()<.4?yellow:pale,.02,{flip:s>0});k.tiles(p.top,[.05,.95],[-3.5,-2.3],1,3,()=>pale,.02,{flip:true});k.tiles(p.top,[.06,.94],[-2.26,-1.72],2,1,()=>glass,.02,{flip:true});for(const s of [1,-1])k.nozzle({shell:gear,inner:burnt,glow},[s*.20,.08,-3.45],.12,.24,{n:18});});
  // Stern drives: two large housings with stacked slots and round cores.
  for(const s of [1,-1]){
    k.block(hull,[s*1.55,.02,-3.25],[1.15,1.06,1.30],{shell:true,tint:0});k.machinery(parts,[s*1.55,.56,-3.25],[1,0,0],[0,0,1],[.9,1.0],{cell:.13,high:.10});
    k.nozzle({shell:pale,inner:burnt,glow},[s*1.55,.02,-3.70],.50,.62,{n:36});k.ring(gear,[s*1.55,.02,-3.92],[0,0,1],.52,.035,36);
    for(const i of range(8)){const a=i*PI/4+.2;k.block(gear,[s*1.55+cos(a)*.52,.02+sin(a)*.52,-4.02],[.10,.06,.40],{r:[0,0,a-PI/2]});}
  }
  k.block(dark,[0,0,-3.42],[1.8,.80,.16]);k.faceMachinery(parts,[0,0,-3.50],[1.7,.72],{aft:true,cell:.13,high:.14});
  return k.finish([1,-1].map(s=>({p:[s*1.55,0,-4.75],color:0x70c0ff,power:1.8,reach:2})));
}

export function buildScimitar(){
  const k=new Kit({tile:2.6,seed:114}),{gear,dark,steel,burnt,glass,parts}=machine(k),rand=k.rand;
  const hull=k.material(0x4a4b4c,{skin:'painted',metal:.34}),lift=k.material(0x5d5d5b,{skin:'painted',metal:.3}),shade=k.material(0x35373a,{skin:'painted',metal:.38}),bronze=k.material(0x5c4a36,{skin:'metal',metal:.5});
  const cell=k.material(0x202226,{skin:null,rough:.5,metal:.4}),glow=k.material(0xffc4b0,{skin:null,glow:0xff4a30,glowPower:2.4});
  const paint=()=>rand()<.10?bronze:rand()<.35?lift:rand()<.5?shade:hull;
  // Long lance of a nose behind which the round cabin rises.
  const f=wedge([[4.70,.07,.03,.03,.04,.02],[4.30,.18,.10,.08,.08,.03],[2.0,.50,.26,.24,.20,.07],[.2,.86,.44,.42,.32,.12],[-1.2,1.14,.62,.54,.42,.16],[-2.6,1.10,.60,.50,.42,.16],[-3.45,.80,.46,.38,.34,.13]]);
  k.loft(shade,f.rings,{shell:true});
  for(const s of [1,-1]){
    k.tiles(f.flank(s),[.05,.95],[-3.3,4.25],2,11,paint,.020,{flip:s>0});k.tiles(f.belly(s),[.05,.95],[-3.3,4.25],2,9,paint,.016,{flip:s<0});
    for(const i of range(20)){const z=3.7-i*.26,w=f.at(z)[1];k.block(parts[i%5],[s*(w+.004),0,z],[.05,.07+.05*rand(),.17]);}
    // Laser cannons beside the nose.
    k.block(hull,[s*.78,-.05,.95],[.20,.20,.80]);k.tube(steel,[s*.80,-.05,1.25],[s*.80,-.05,2.15],.046,.036,10);k.tube(dark,[s*.80,-.05,2.08],[s*.80,-.05,2.28],.052,.050,10);
  }
  k.tiles(f.top,[.04,.96],[.65,4.2],1,8,paint,.018,{flip:true});k.tiles(f.under,[.04,.96],[-3.3,4.2],2,10,paint,.014);
  k.pipe(bronze,[[.05,.30,1.9],[.07,.42,.5]],.018);k.pipe(bronze,[[-.05,.30,1.9],[-.07,.42,.5]],.018);
  // Spherical cabin with a banded viewport, set into an armoured collar.
  k.lathe(hull,[[1.06,.40],[1.06,.60],[.98,.72],[.90,.74]],[0,0,-1.25],[0,1,0],44);
  k.ball(shade,[0,.55,-1.25],.90,{n:44,shell:true});
  const dome=(a,t)=>[cos(t)*sin(a)*.90,.55+sin(t)*.90,-1.25+cos(t)*cos(a)*.90];
  for(const i of range(16)){
    const a0=i*PI/8+.02,a1=(i+1)*PI/8-.02,front=cos((a0+a1)/2)>.30;
    k.skinPlate(front?glass:paint(),dome,[a0,a1],[.30,.72],front?.010:.026,{nu:3,nv:3,flip:false});k.skinPlate(paint(),dome,[a0,a1],[.75,1.16],.024,{nu:3,nv:3,flip:false});
  }
  k.lathe(lift,[[.36,1.37],[.34,1.45],[.20,1.50],[0,1.51]],[0,0,-1.25],[0,1,0],30);k.deckMachinery(parts,[0,1.50,-1.25],[.28,.28],{cell:.08,high:.06});
  k.deckMachinery(parts,[0,.50,-2.75],[.90,1.1],{cell:.13,high:.22,low:.03,pipes:.3});
  // Folding wings: angular radiator panels on articulated arms.
  for(const s of [1,-1]){
    k.at({p:[s*1.05,.10,-1.85],r:[0,0,s*.42]},()=>{
      k.tube(gear,[0,0,-.55],[0,0,.60],.17,.17,16);for(const z of [-.45,0,.45])k.ring(steel,[0,0,z],[0,0,1],.18,.020,20);
      k.block(hull,[s*.45,0,0],[.95,.15,.80],{shell:true,tint:0});k.machinery(parts,[s*.45,.075,0],[1,0,0],[0,0,1],[.8,.62],{cell:.11,high:.08});
    });
    k.at({p:[s*1.92,.52,-1.85],r:[0,0,-s*.20],s:[s,1,1]},()=>{
      const shape=[[1.30,0],[.92,1.02],[.10,1.62],[-1.00,1.42],[-1.55,.42],[-1.40,-.62],[-.62,-1.08],[.72,-.82]],at=(f,x)=>shape.map(([z,y])=>[x,y*f+.05,z*f-.10]);
      k.loft(shade,[at(.97,-.05),at(.97,.05)],{shell:true,tint:0});
      for(const face of [1,-1]){
        shape.forEach(([z0,y0],i)=>{const [z1,y1]=shape[(i+1)%8],q=(f,t,x)=>[x,(y0+(y1-y0)*t)*f+.05,(z0+(z1-z0)*t)*f-.10];
          for(const j of range(8)){const a=.30+j*.078,b=a+.062,x=face*.052;k.loft(cell,[[q(a,.07,x),q(a,.93,x),q(b,.95,x),q(b,.05,x)],[q(a,.07,x+face*.018),q(a,.93,x+face*.018),q(b,.95,x+face*.018),q(b,.05,x+face*.018)]],{tint:.25});}
          k.tube(hull,q(.24,0,face*.06),q(.95,0,face*.06),.042,.032,6);});
        k.loft(lift,[at(.27,face*.05),at(.21,face*.15)]);k.lathe(gear,[[.17,0],[.17,.06],[.11,.09],[0,.09]],[face*.15,.05,-.10],[face,0,0],20);
      }
      shape.forEach(([z0,y0],i)=>{const [z1,y1]=shape[(i+1)%8],sect=(z,y)=>[[-.085,.97],[-.06,1.02],[.06,1.02],[.085,.97],[.085,.925],[-.085,.925]].map(([x,f])=>[x,y*f+.05,z*f-.10]);k.loft(hull,[sect(z0,y0),sect(z1,y1)],{caps:[false,false],tint:.06});});
    });
  }
  // Ion drives recessed in the stern.
  k.block(dark,[0,.02,-3.46],[1.36,.52,.12]);k.faceMachinery(parts,[0,.05,-3.52],[.40,.44],{aft:true,cell:.09,high:.12});
  for(const s of [1,-1]){k.lathe(hull,[[.36,-3.72],[.38,-3.60],[.36,-2.9]],[s*.52,.02,0],[0,0,1],30);k.nozzle({shell:burnt,inner:burnt,glow},[s*.52,.02,-3.42],.33,.46);k.nozzle({shell:gear,inner:burnt,glow},[s*.98,.02,-3.12],.15,.40,{n:20});}
  return k.finish([1,-1].map(s=>({p:[s*.52,0,-4.3],color:0xff5a40,power:1.2,reach:1.6})));
}

export const ships={
  'razor-crest':{
    id:'razor-crest',serial:'008',name:'Razor Crest',rowLabel:'Razor Crest',short:'RAZOR CREST',
    type:'Patrulha',length:'Não informado',context:['Piloto','Din Djarin'],
    summary:'Antiga nave militar que serviu de transporte e moradia para Din Djarin e Grogu.',
    official:'https://www.starwars.com/databank/razor-crest',home:[-9.4,6.4,14.2],target:[0,.2,0],
    poster:'<g fill="#2c363e" stroke="#aeb7bc" stroke-width="2"><path d="M198 72l32-19 32 19 23 84 21 48-21 76-28 29h-54l-28-29-21-76 21-48z"/><path d="M121 92h35l13 27v125l-11 25h-41l-10-25V120zM304 92h35l14 28v124l-10 25h-41l-11-25V119z"/><path d="M170 161h18m84 0h19M164 227h26m79 0h22M204 111l26-16 26 16-4 34h-44z" stroke="#e4b56a"/></g>',
    story:['A casa do Mandaloriano',[
      ['01 / Origem','Antes do Império','A Razor Crest foi uma nave militar de patrulha antes de se tornar o transporte de Din Djarin.'],
      ['02 / The Mandalorian','Vida a bordo','Além de levar o Mandaloriano e Grogu de mundo em mundo, a nave serviu de alojamento para os dois.'],
      ['03 / Contexto','Em movimento','Manter-se em trânsito ajudava a dupla a ficar fora do alcance dos remanescentes imperiais.'],
    ]],
    build:buildRazor,points:[
      {id:'rc-cabine',title:'Cabine dianteira',anchor:[-.20,1.05,2.45],offset:[-3,2.6,5],body:'Painéis escuros facetados e montantes dividem a janela no alto da proa.'},
      {id:'rc-motores',title:'Naceles gêmeas',anchor:[-2.45,1.48,.10],offset:[-4.6,3.2,3],body:'Os cilindros de propulsão ficam elevados ao lado da fuselagem, com a estrutura de fixação visível.'},
      {id:'rc-porão',title:'Porta do porão',anchor:[0,.12,-4.28],offset:[-1.4,.6,-5],body:'A placa estriada na traseira está encaixada entre o casco central e os motores.'},
    ],
  },
  'slave-i':{
    id:'slave-i',serial:'009',name:'Slave I',rowLabel:'Slave I (classe Firespray)',short:'SLAVE I',
    type:'Firespray-31',length:'Não informado',context:['Piloto','Boba Fett'],
    summary:'A nave de perseguição pilotada por Jango Fett e herdada por Boba Fett. Aqui, está na posição vertical de voo.',
    official:'https://www.starwars.com/databank/boba-fetts-starship',home:[-9.0,3.4,17.0],target:[0,.25,0],
    poster:'<g fill="#3b4940" stroke="#b3a89a" stroke-width="2"><path d="M207 66q31-25 48 4l26 140 35 30-10 50-40 22h-73l-45-26-5-40 41-41z"/><path d="M145 242l-45-8-16-31 70 4 20 24m110 11 70-39 23 26-29 15-34 24" fill="#293745"/><path d="M195 262h72l35 22-35 20h-73l-38-25z" fill="#64413a"/><path d="M220 114q24-6 32 6l12 48-51 1z" fill="#202a35" stroke="#e4b56a"/></g>',
    story:['De Jango a Boba Fett',[
      ['01 / Origem','Um Firespray modificado','Este modelo de patrulha e perseguição pertenceu a Jango Fett nos últimos anos da República.'],
      ['02 / Legado','Herança de caçador','Após a morte de Jango, Boba herdou a nave e mais tarde a recuperou de Hondo Ohnaka.'],
      ['03 / Episódio V','Saída de Cloud City','Boba deixou Cloud City a bordo da nave com Han Solo congelado em carbonita, rumo a Tatooine.'],
    ]],
    build:buildSlave,points:[
      {id:'si-cabine',title:'Cabine alongada',anchor:[-.10,1.35,1.52],offset:[-3,1.6,5],body:'O vidro acompanha a inclinação do corpo. Esta vista mostra a cabine na posição vertical de voo.'},
      {id:'si-estabilizador',title:'Estabilizador lateral',anchor:[-3.15,.02,.15],offset:[-3.6,2.8,4],body:'O apêndice lateral encaixa em um pivô circular, distinto do casco principal.'},
      {id:'si-saia',title:'Saia do casco',anchor:[-1.30,-3.02,-.50],offset:[-3,-1.6,4.6],body:'O conjunto inferior arredondado concentra placas em vinho desbotado e detalhes de montagem.'},
      {id:'si-propulsao',title:'Propulsão traseira',anchor:[-.78,-2.05,-2.02],offset:[-1.6,-.6,-5.4],body:'A vista por trás destaca dois conjuntos circulares rebaixados na borda inferior.'},
    ],
  },
  ghost:{
    id:'ghost',serial:'010',name:'Ghost',rowLabel:'Ghost',short:'GHOST',
    type:'VCX-100',length:'Não informado',context:['Piloto','Hera Syndulla'],
    summary:'Cargueiro personalizado de Hera Syndulla, usado como base móvel por sua tripulação rebelde.',
    official:'https://www.starwars.com/databank/ghost',home:[-9.0,8.4,14.2],target:[0,0,.1],
    poster:'<g fill="#344046" stroke="#bdb8a4" stroke-width="2"><path d="M229 48l38 23 27 49 66 38 29 110-37 36H108l-38-36 29-110 66-38 27-49z"/><path d="M202 84h55l-9 37h-36zM213 250h34l12 46h-58z" fill="#19242d"/><path d="M155 151l-43 46-14 58 28-3 37-85m142-16 43 46 14 58-28-3-37-85" stroke="#d0a56e"/><circle cx="230" cy="169" r="27"/></g>',
    story:['A base móvel da tripulação rebelde',[
      ['01 / Origem','Cargueiro personalizado','A Ghost é um cargueiro leve VCX-100 modificado e pilotado por Hera Syndulla.'],
      ['02 / Rebels','Um posto avançado a bordo','Durante o Império, a nave levava a tripulação rebelde de Hera e servia de base para suas operações de apoio a Lothal.'],
      ['03 / Curiosidade','Phantom e Phantom II','Após a perda do ônibus auxiliar Phantom, a tripulação passou a operar com a Phantom II, uma nave reaproveitada.'],
    ]],
    build:buildGhost,points:[
      {id:'gh-proa',title:'Cabine da proa',anchor:[0,.78,3.55],offset:[-2.7,2.4,5],body:'O posto de pilotagem fica na ponta da fuselagem, à frente dos volumes mais largos do cargueiro.'},
      {id:'gh-dorsal',title:'Módulo dorsal',anchor:[0,1.62,.15],offset:[-2.6,3.4,4.4],body:'O módulo circular fica no alto da fuselagem, entre a cabine e o berço traseiro.'},
      {id:'gh-doca',title:'Berço da nave auxiliar',anchor:[0,1.56,-2.75],offset:[-2.4,3.4,-4.8],body:'O encaixe traseiro recebe a nave auxiliar destacável. A tripulação operou a Phantom e depois a Phantom II.'},
      {id:'gh-motores',title:'Módulos de propulsão',anchor:[-1.55,.10,-4.36],offset:[-2.6,1.8,-5],body:'Painéis rebaixados e aberturas horizontais marcam os dois conjuntos na popa.'},
    ],
  },
  scimitar:{
    id:'scimitar',serial:'011',name:'Scimitar',rowLabel:'Sith Infiltrator / Scimitar',short:'SCIMITAR',
    type:'Infiltrador Sith',length:'26,5 m',context:['Piloto','Darth Maul'],
    summary:'A nave pessoal de Darth Maul, usada como base durante a busca pela rainha Amidala em Tatooine.',
    official:'https://www.starwars.com/databank/sith-infiltrator',home:[-9.6,6.8,14.0],target:[0,.15,0],
    poster:'<g fill="#2d3942" stroke="#aeb5bc" stroke-width="2"><path d="M230 41l18 67 22 88 73 29 13 66-53 28-47-34h-52l-47 34-53-28 13-66 73-29 22-88z"/><path d="M198 211q32-29 64 0v47h-64z" fill="#1b2632" stroke="#e4b56a"/><path d="M117 260l62-33m-54 58 62-40m156 15-62-33m54 58-62-40" fill="none"/></g>',
    story:['A nave de Darth Maul',[
      ['01 / Função','Deslocamento discreto','Maul usava a nave pessoal para se deslocar em missões a mando de Darth Sidious.'],
      ['02 / Episódio I','A busca em Tatooine','A nave pousou em Tatooine e tornou-se a base de operações de Maul enquanto ele procurava Amidala.'],
      ['03 / Curiosidade','Busca à distância','A partir da nave, Maul lançou três droides-sonda para encontrar a rainha e seus protetores Jedi.'],
    ]],
    build:buildScimitar,points:[
      {id:'sc-cabine',title:'Cabine elevada',anchor:[0,1.06,-.48],offset:[-2.6,2.6,4.6],body:'A cabine se eleva junto à parte traseira da nave. As faixas estreitas dividem o vidro sobre o casco.'},
      {id:'sc-proa',title:'Proa alongada',anchor:[0,.20,3.10],offset:[-3,3,4.6],body:'O nariz estreito avança muito à frente da cabine. Placas e juntas diminuem de tamanho até a ponta.'},
      {id:'sc-painel',title:'Painéis laterais',anchor:[-2.28,1.05,-1.80],offset:[-4.6,2,3],body:'Os painéis angulados envolvem a região traseira e são montados sobre articulações laterais.'},
      {id:'sc-motor',title:'Conjunto traseiro',anchor:[-.52,.05,-3.92],offset:[-2,1.6,-5],body:'As aberturas circulares de propulsão ficam rebaixadas na extremidade oposta à proa.'},
    ],
  },
};
