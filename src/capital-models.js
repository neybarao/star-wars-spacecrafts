import * as T from 'three';
import { Kit, machine, range, wedge } from './hull-kit.js';

const {sin,cos,PI}=Math;

function navy(seed,colors=[0x8c9194,0x959a9d,0x7f8589]){
  const k=new Kit({tile:1.05,seed}),metal=machine(k),rand=k.rand;
  const [hull,pale,shade]=colors.map(c=>k.material(c,{skin:'capital',relief:.6}));
  const city=k.material(0x6f757b,{skin:'capital',tile:.8}),trench=k.material(0x3b4046,{skin:'capital',tile:.8});
  const lamp=k.material(0xffe9c0,{skin:null,glow:0xffd48a,glowPower:1.9});
  const paint=()=>{const q=rand();return q<.26?shade:q<.62?hull:pale;};
  const blocks=[city,city,shade,trench,hull];
  // Sparse window lights are what make these hulls read as kilometres long.
  const windows=(surface,[u0,u1],[v0,v1],count,size=.010)=>{
    for(const _ of range(count)){const p=surface(u0+(u1-u0)*rand(),v0+(v1-v0)*rand());k.block(lamp,p,[size,size,size]);}
  };
  // Terrace that follows the dagger plan, with a chamfered edge and equipment.
  const terrace=([z0,w0],[z1,w1],y0,y1,material=hull)=>{
    k.slab(material,[[-w0,z0],[w0,z0],[w1,z1+.18],[w1-.10,z1],[-w1+.10,z1],[-w1,z1+.18]],y0,y1,{bevel:.045,shell:true,tint:0});
    for(const s of [1,-1]){
      const wall=(u,v)=>[s*(w0+(w1-w0)*u+.004),y0+(y1-y0)*v,z0+(z1+.18-z0)*u];windows(wall,[.04,.98],[.25,.75],34);
      for(const i of range(64)){const p=wall(.02+i*.0152,.12+rand()*.62);k.block(blocks[i%5],p,[.025+rand()*.03,(y1-y0)*(.06+rand()*.24),.018+rand()*.05]);}
    }
  };
  return {k,rand,hull,pale,shade,city,trench,lamp,paint,blocks,windows,terrace,...metal};
}
const plated=(y,surface,s,up,cols,rows,range_)=>{y.k.tiles(surface(s),[.01,.985],range_,cols,rows,()=>y.rand()<.16?null:y.paint(),.005,{gap:.006,flip:up?s>0:s<0});};
// Edge trench: recessed wall, dense equipment and a line of lights.
function trenchLine(y,hull,z0,z1,count){
  const {k,rand,blocks}=y;
  for(const s of [1,-1])for(const i of range(count)){
    const z=z0+(z1-z0)*(i+.5)/count,w=hull.at(z)[1],lean=Math.atan2(hull.at(z-.05)[1]-hull.at(z+.05)[1],.1);
    k.block(blocks[i%5],[s*(w-.01),(rand()-.5)*.03,z],[.05+rand()*.04,.05+rand()*.06,Math.abs(z1-z0)/count*(.5+rand()*.4)],{r:[0,-s*lean,0]});
  }
  y.windows((u,z)=>{const w=hull.at(z)[1];return [(rand()<.5?-1:1)*(w+.018),(u-.5)*.07,z];},[0,1],[z1,z0],150,.009);
}

function imperial(){
  const y=navy(131),{k,rand,hull,pale,shade,city,trench,lamp,blocks,windows,terrace,steel,dark,burnt}=y;
  const glow=k.material(0xe3f3ff,{skin:null,glow:0x8cc6ff,glowPower:3});
  const h=wedge([[4.55,.015,.01,.03,.03,.012],[4.2,.13,.02,.075,.07,.030],[1.5,1.12,.10,.33,.29,.040],[-1.5,2.16,.20,.60,.50,.050],[-3.90,2.86,.30,.80,.64,.055]]);
  k.loft(shade,h.rings,{shell:true});
  for(const s of [1,-1]){plated(y,h.flank,s,true,15,46,[-3.85,4.3]);plated(y,h.belly,s,false,11,34,[-3.85,4.3]);
    windows((u,z)=>h.flank(s)(u,z).map((v,j)=>j===1?v+.008:v),[.05,.95],[-3.8,3.4],120);}
  trenchLine(y,h,3.9,-3.85,60);
  // Superstructure: long, narrow terraces, not a pyramid.
  terrace([1.35,.16],[-3.62,1.42],.30,.94,hull);terrace([.35,.22],[-3.56,1.12],.90,1.12,pale);terrace([-.72,.26],[-3.50,.84],1.10,1.30,hull);terrace([-1.72,.30],[-3.40,.60],1.28,1.47,pale);
  for(const [z,w,l,level] of [[-2.4,.72,1.7,.945],[-2.5,.18,1.3,1.125]])for(const s of [1,-1])k.deckMachinery(blocks,[s*(level<1?1.18:.92),level,z],[w*.35,l],{cell:.09,high:.09,low:.015});
  k.deckMachinery(blocks,[0,1.12,-.28],[.34,.8],{cell:.08,high:.08});k.deckMachinery(blocks,[0,.94,.65],[.24,.9],{cell:.07,high:.07});
  // Heavy turrets along both flanks of the superstructure.
  for(const s of [1,-1])for(const i of range(4)){
    const z=-1.95-i*.42,x=s*(1.36+i*.115),base=h.flank(s)((Math.abs(x)-h.at(z)[2])/(h.at(z)[1]-h.at(z)[2]),z)[1];
    k.lathe(city,[[.13,base-.03],[.13,base+.07],[.10,base+.11],[0,base+.12]],[x,0,z],[0,1,0],16);for(const d of [-.03,.03])k.tube(steel,[x,base+.09,z+d],[x+s*.24,base+.12,z+d],.011,.008,6);
  }
  // Command tower: tapered neck, broad bridge and two deflector domes.
  k.loft(hull,[[[-.44,1.44,-2.30],[.44,1.44,-2.30],[.50,1.44,-3.36],[-.50,1.44,-3.36]],[[-.24,1.98,-2.62],[.24,1.98,-2.62],[.28,1.98,-3.20],[-.28,1.98,-3.20]]],{shell:true});
  k.faceMachinery(blocks,[0,1.72,-2.45],[.34,.36],{cell:.06,high:.05});for(const s of [1,-1])k.machinery(blocks,[s*.37,1.70,-2.90],[0,1,0],[0,0,-s],[.36,.55],{cell:.07,high:.06});
  k.slab(pale,[[-.42,-2.42],[.42,-2.42],[.84,-2.72],[.84,-3.05],[.50,-3.24],[-.50,-3.24],[-.84,-3.05],[-.84,-2.72]],1.96,2.21,{bevel:.05,shell:true,tint:0});
  k.slab(hull,[[-.34,-2.50],[.34,-2.50],[.60,-2.74],[.60,-3.02],[-.60,-3.02],[-.60,-2.74]],2.20,2.27,{bevel:.03});
  windows((u,v)=>[-.40+.80*u,2.05+.08*v,-2.415],[0,1],[0,1],46,.013);k.block(lamp,[0,2.10,-2.424],[.42,.016,.008]);
  for(const s of [1,-1]){
    windows((u,v)=>[s*(.42+.42*u),2.05+.08*v,-2.415-.30*u],[0,1],[0,1],26,.012);
    k.tube(city,[s*.56,2.24,-2.92],[s*.56,2.34,-2.92],.085,.060,14);k.ball(pale,[s*.56,2.45,-2.92],.155,{n:24});
    for(const i of range(6)){const a=i*PI/6;k.add(new T.TorusGeometry(.157,.006,5,28),shade,{matrix:new T.Matrix4().makeRotationY(a).setPosition(s*.56,2.45,-2.92)});}
  }
  k.block(city,[0,2.33,-2.92],[.12,.12,.16]);k.tube(steel,[0,2.36,-2.92],[0,2.62,-2.96],.012,.006,6);for(const x of [-.05,.05])k.block(steel,[x,2.52,-2.95],[.025,.13,.03]);
  // Stern wall, three main engines and four auxiliaries.
  k.loft(trench,[h.ring([-3.90,2.80,.30,.77,.61,.06]),h.ring([-4.02,2.62,.30,.70,.55,.06])],{shell:true});
  k.faceMachinery(blocks,[0,.04,-4.02],[4.0,.48],{aft:true,cell:.13,high:.11,low:.02});
  for(const x of [-1,0,1]){k.nozzle({shell:burnt,inner:burnt,glow},[x*.98,x?0:.10,-3.98],.33,.42,{n:32});k.ring(steel,[x*.98,x?0:.10,-4.10],[0,0,1],.345,.020,32);}
  for(const [x,v] of [[-.48,-.20],[.48,-.20],[-1.55,.04],[1.55,.04]])k.nozzle({shell:city,inner:burnt,glow},[x,v,-3.98],.135,.26,{n:20});
  // Main hangar and forward bay, cut as framed recesses in the keel.
  k.block(dark,[0,-.36,.10],[.86,.10,1.06]);k.block(lamp,[0,-.420,.10],[.70,.012,.03]);
  for(const s of [1,-1]){k.block(pale,[s*.45,-.40,.10],[.07,.12,1.14]);k.block(pale,[0,-.40,.10+s*.55],[.96,.12,.07]);windows((u,v)=>[s*(.30+.09*u),-.418,-.35+.9*v],[0,1],[0,1],16,.014);}
  k.block(dark,[0,-.29,1.42],[.34,.10,.44]);k.lathe(city,[[0,-.98],[.20,-.93],[.34,-.76],[.36,-.52]],[0,0,-1.75],[0,1,0],26);
  return k.finish([{p:[0,.05,-4.75],color:0x90c8ff,power:3.2,reach:2.6}]);
}

function executor(){
  const y=navy(142,[0x7d868f,0x868f97,0x707983]),{k,rand,hull,pale,shade,city,trench,lamp,blocks,windows,steel,dark,burnt}=y;
  const glow=k.material(0xffd6c4,{skin:null,glow:0xff5a3c,glowPower:2.8});
  // Far slimmer than a Star Destroyer, with a clipped, swept stern.
  const h=wedge([[4.85,.012,.01,.018,.016,.008],[4.3,.13,.03,.05,.045,.018],[1.0,.92,.20,.17,.15,.026],[-1.8,1.52,.36,.25,.22,.030],[-3.0,1.60,.40,.27,.24,.032],[-3.9,1.02,.40,.25,.23,.032],[-4.45,.62,.34,.21,.19,.030]]);
  k.loft(shade,h.rings,{shell:true});
  for(const s of [1,-1]){plated(y,h.flank,s,true,11,54,[-4.4,4.5]);plated(y,h.belly,s,false,8,34,[-4.4,4.5]);
    windows((u,z)=>h.flank(s)(u,z).map((v,j)=>j===1?v+.006:v),[.02,.95],[-4.2,3.8],190,.007);windows((u,z)=>h.belly(s)(u,z).map((v,j)=>j===1?v-.006:v),[.02,.95],[-4.2,3.8],60,.007);}
  k.tiles(h.top,[.02,.98],[-4.4,4.4],2,26,y.paint,.006,{gap:.008,flip:true});k.tiles(h.under,[.02,.98],[-4.4,4.4],2,20,y.paint,.006,{gap:.008});
  trenchLine(y,h,4.2,-4.4,84);
  // The island: a dense, stepped city along the spine.
  const wide=z=>z>2.6?0:z>-.6?.07+(2.6-z)*.128:z>-2.6?.48+(-.6-z)*.055:.59-(-2.6-z)*.20,rise=z=>.10+.36*Math.exp(-(((z+1.9)/1.7)**2));
  for(let z=2.5;z>-3.95;z-=.16){
    const w=wide(z),top=h.at(z)[3],r=rise(z);if(w<=.03)continue;
    // Districts step inward and upward; every block has its own footprint.
    for(const [reach,base,height,n] of [[1,0,.34,5],[.70,.30,.34,4],[.40,.58,.36,3]])for(const i of range(n)){
      const x0=-w*reach+2*w*reach*i/n,bw=2*w*reach/n,high=r*height*(.62+rand()*.55);
      k.block(rand()<.42?city:rand()<.5?hull:rand()<.5?pale:shade,[x0+bw*(.5+(rand()-.5)*.12),top+r*base*.88+high/2-.01,z+(rand()-.5)*.04],[bw*(.70+rand()*.28),high+.02,.09+rand()*.075]);
    }
    for(const s of [1,-1]){
      k.deckMachinery(blocks,[s*w*.85,top+r*.27,z],[w*.28,.15],{cell:.036,high:.05+r*.14,low:.01,fill:.9});k.deckMachinery(blocks,[s*w*.52,top+r*.54,z],[w*.30,.14],{cell:.036,high:.04+r*.13,low:.01,fill:.9});
      windows((u,v)=>[s*(w*1.004),top+r*.30*v,z-.08+.16*u],[0,1],[.1,.95],6,.007);windows((u,v)=>[s*(w*.715),top+r*(.30+.28*v),z-.08+.16*u],[0,1],[0,1],5,.007);
    }
  }
  // Command tower at the aft end of the island.
  const top=.27+rise(-2.5)*.9;
  k.loft(hull,[[[-.17,top-.1,-2.28],[.17,top-.1,-2.28],[.20,top-.1,-2.78],[-.20,top-.1,-2.78]],[[-.10,top+.24,-2.42],[.10,top+.24,-2.42],[.12,top+.24,-2.72],[-.12,top+.24,-2.72]]],{shell:true});
  k.slab(pale,[[-.17,-2.32],[.17,-2.32],[.34,-2.46],[.34,-2.60],[.20,-2.70],[-.20,-2.70],[-.34,-2.60],[-.34,-2.46]],top+.23,top+.34,{bevel:.022,shell:true,tint:0});k.block(lamp,[0,top+.29,-2.317],[.24,.009,.006]);
  for(const s of [1,-1]){k.tube(city,[s*.22,top+.33,-2.54],[s*.22,top+.38,-2.54],.036,.026,10);k.ball(pale,[s*.22,top+.425,-2.54],.064,{n:18});}
  // Keel machinery and thirteen drives in stepped groups.
  for(let z=1.6;z>-3.6;z-=.30)k.deckMachinery(blocks,[0,-h.at(z)[4],z],[wide(z)*1.1+.06,.28],{down:true,cell:.07,high:.09,low:.015});
  k.block(trench,[0,0,-4.45],[1.14,.32,.14]);k.faceMachinery(blocks,[0,0,-4.52],[1.08,.28],{aft:true,cell:.07,high:.06});
  const engines=[...range(5).map(i=>[(i-2)*.215,.055,-4.50]),...range(4).map(i=>[(i-1.5)*.215,-.075,-4.50]),[-.70,.02,-4.18],[.70,.02,-4.18],[-.89,.02,-3.98],[.89,.02,-3.98]];
  for(const p of engines)k.nozzle({shell:burnt,inner:burnt,glow},p,.076,.17,{n:18});
  return k.finish([{p:[0,0,-4.95],color:0xff6a4a,power:1.8,reach:1.7}]);
}

function station(){
  const y=navy(153,[0x80868a,0x898f92,0x757b7f]),{k,rand,hull,pale,shade,city,trench,lamp,blocks,dark}=y,R=4.12;
  const point=(a,t,r=R)=>[cos(t)*sin(a)*r,sin(t)*r,cos(t)*cos(a)*r];
  const aim=new T.Vector3(-.34,.52,.785).normalize(),cap=.285,inside=(a,t,m=0)=>new T.Vector3(...point(a,t,1)).angleTo(aim)<cap+m;
  // Two hemispheres on either side of a real equatorial trench.
  const gap=.030,cols=192,rows=70,position=[],normal=[];
  for(const s of [1,-1])for(const j of range(rows))for(const i of range(cols)){
    const t0=s*(gap+(PI/2-gap)*j/rows),t1=s*(gap+(PI/2-gap)*(j+1)/rows),a0=i*2*PI/cols,a1=(i+1)*2*PI/cols;
    const q=[[a0,t0],[a1,t0],[a1,t1],[a0,t1]];if(q.every(([a,t])=>inside(a,t)))continue;
    for(const n of s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){position.push(...point(...q[n]));normal.push(...point(...q[n],1));}
  }
  const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(position,3));shell.setAttribute('normal',new T.Float32BufferAttribute(normal,3));k.add(shell,hull,{shell:true});
  // Latitude bands of plates and blocks; density varies like city districts.
  for(const s of [1,-1])for(const j of range(19)){
    const t0=gap+.012+j*.079,t1=t0+.072;if(t1>1.52)break;
    const n=Math.max(6,Math.round(58*cos((t0+t1)/2)));
    for(const i of range(n)){
      if(rand()<.42)continue;
      const a0=(i+rand()*.2)*2*PI/n,a1=a0+(.45+rand()*.42)*2*PI/n,b0=t0+rand()*.022,b1=t1-rand()*.022;
      if([[a0,b0],[a1,b0],[a0,b1],[a1,b1]].some(([a,t])=>inside(a,s*t,.05)))continue;
      k.skinPlate(rand()<.30?shade:rand()<.5?pale:hull,(a,t)=>point(a,s*t),[a0,a1],[b0,b1],.008+rand()*.012,{nu:2,nv:1,flip:s<0});
    }
  }
  for(const _ of range(620)){const a=rand()*2*PI,t=Math.asin(rand()*1.96-.98);if(Math.abs(t)<.05||inside(a,t,.04))continue;const p=new T.Vector3(...point(a,t,R+.004));k.block(rand()<.55?lamp:city,p,rand()<.5?[.012,.012,.012]:[.05,.03,.04],{basis:[p.clone().cross(new T.Vector3(0,1,0)).normalize(),p.clone().normalize(),p.clone().normalize().cross(p.clone().cross(new T.Vector3(0,1,0)).normalize())]});}
  // Trench floor, walls, docking bays and lights.
  const wall=sin(gap)*R;
  k.lathe(trench,[[R-.20,-wall],[R-.20,wall]],[0,0,0],[0,1,0],160,{shell:true});k.lathe(shade,[[R-.20,wall],[R*cos(gap),wall]],[0,0,0],[0,1,0],160);k.lathe(shade,[[R*cos(gap),-wall],[R-.20,-wall]],[0,0,0],[0,1,0],160);
  for(const i of range(300)){const a=i*2*PI/300,r=R-.20;if(i%2)k.block(lamp,[sin(a)*(r+.17),(rand()-.5)*wall*1.6,cos(a)*(r+.17)],[.016,.012,.012],{r:[0,a,0]});k.block(blocks[i%5],[sin(a)*r,(rand()-.5)*wall*1.1,cos(a)*r],[.045+rand()*.03,.05+rand()*.12,.05+rand()*.15],{r:[0,a,0]});}
  for(const s of [1,-1])k.lathe(pale,[[R+.012,s*wall],[R+.012,s*(wall+.035)],[R-.004,s*(wall+.05)]].slice()[s>0?'slice':'reverse'](),[0,0,0],[0,1,0],160);
  // Superlaser dish: stepped rim, concave floor, eight tributary emitters.
  const c=aim.clone().multiplyScalar(R*cos(cap)),rim=R*sin(cap),d=[aim.x,aim.y,aim.z];
  const bowl=r=>-.40*(1-(r/rim)**2);
  k.lathe(pale,[[rim+.13,-.04],[rim+.115,.035],[rim+.02,.050],[rim-.015,.02],[rim-.02,-.03]],c.toArray(),d,96);
  k.lathe(shade,range(15).map(i=>{const r=(rim-.015)*(1-i/14);return [r,bowl(r)];}),c.toArray(),d,96,{shell:true});
  const u=new T.Vector3(0,1,0).cross(aim).normalize(),v=aim.clone().cross(u),local=(r,a,h)=>c.clone().addScaledVector(u,cos(a)*r).addScaledVector(v,sin(a)*r).addScaledVector(aim,h);
  for(const r of [.30,.58,.84,1.06])k.ring(r<.5?pale:city,local(0,0,bowl(r)+.008),d,r,.012,72);
  for(const i of range(48)){const a=i*PI/24;k.tube(city,local(i%6?.60:.32,a,bowl(i%6?.60:.32)+.004),local(rim-.03,a,bowl(rim-.03)+.004),.007,.007,4);}
  for(const i of range(8)){const a=i*PI/4+PI/8;k.tube(pale,local(.90,a,bowl(.90)-.01),local(.90,a,bowl(.90)+.055),.055,.045,16);k.tube(dark,local(.90,a,bowl(.90)+.050),local(.90,a,bowl(.90)+.060),.026,.026,12);}
  k.tube(pale,local(0,0,bowl(0)-.02),local(0,0,bowl(0)+.05),.20,.17,32);k.tube(dark,local(0,0,bowl(0)+.045),local(0,0,bowl(0)+.056),.115,.115,28);k.tube(pale,local(0,0,bowl(0)+.04),local(0,0,bowl(0)+.075),.05,.03,16);
  return k.finish();
}

function venator(){
  const y=navy(164,[0x999a96,0xa2a39e,0x8a8b87]),{k,rand,hull,pale,shade,city,trench,lamp,blocks,windows,terrace,steel,dark,burnt}=y;
  const red=k.material(0x5e2b26,{skin:'capital'}),glow=k.material(0xdcf0ff,{skin:null,glow:0x72baff,glowPower:3});
  const h=wedge([[4.50,.06,.03,.05,.05,.020],[4.1,.20,.10,.11,.10,.035],[1.4,1.02,.30,.30,.26,.045],[-1.4,1.84,.42,.46,.38,.055],[-2.55,2.20,.48,.52,.43,.055],[-3.15,2.06,.48,.52,.43,.055],[-3.55,1.40,.48,.50,.42,.055],[-4.0,1.12,.46,.46,.38,.050]]);
  k.loft(shade,h.rings,{shell:true});
  for(const s of [1,-1]){
    k.tiles(h.flank(s),[.01,.985],[-3.95,4.2],12,42,(i,j)=>i===0&&j>8||(i>6&&i<9&&j>12&&j<22)||(i===9&&j<13&&j>6)?red:y.paint(),.006,{gap:.007,flip:s>0});plated(y,h.belly,s,false,9,32,[-3.95,4.2]);
    windows((u,z)=>h.flank(s)(u,z).map((v,j)=>j===1?v+.009:v),[.15,.95],[-3.8,3.4],110);
    // Dual turbolaser batteries beside the superstructure.
    for(const i of range(4)){
      const z=-.55-i*.48,x=s*(.84+i*.10),n=h.at(z),base=h.flank(s)((Math.abs(x)-n[2])/(n[1]-n[2]),z)[1];
      k.lathe(city,[[.145,base-.04],[.145,base+.05],[.11,base+.08],[0,base+.09]],[x,0,z],[0,1,0],18);k.block(hull,[x,base+.12,z],[.15,.11,.17]);for(const d of [-.042,.042]){k.tube(steel,[x+s*.05,base+.13,z+d],[x+s*.34,base+.16,z+d+.04],.018,.013,8);}
    }
  }
  trenchLine(y,h,3.9,-3.4,58);
  // Dorsal flight deck: long split doors between raised rails.
  k.tiles(h.top,[.30,.70],[-.35,3.65],2,14,()=>rand()<.4?shade:city,.018,{flip:true,stagger:false});k.tiles(h.top,[.02,.28],[-.35,3.9],1,16,()=>red,.014,{flip:true});k.tiles(h.top,[.72,.98],[-.35,3.9],1,16,()=>red,.014,{flip:true});
  for(const s of [1,-1])k.pipe(pale,[3.7,2.4,1.1,-.3].map(z=>[s*h.at(z)[2]*.42,h.at(z)[3]+.022,z]),.020);k.pipe(dark,[3.65,2.4,1.1,-.3].map(z=>[0,h.at(z)[3]+.020,z]),.010);
  k.tiles(h.under,[.03,.97],[-3.9,4.1],2,16,y.paint,.008);k.block(dark,[0,-.36,-.7],[.46,.08,.95]);k.block(lamp,[0,-.405,-.7],[.36,.010,.02]);
  // Stepped superstructure carrying two separate bridge towers.
  terrace([-.42,.40],[-3.62,.98],.42,.72,hull);terrace([-.95,.38],[-3.52,.76],.70,.92,pale);terrace([-1.60,.36],[-3.35,.60],.90,1.06,hull);
  k.slab(red,[[-.14,-1.02],[.14,-1.02],[.14,-1.52],[-.14,-1.52]],.92,.935,{bevel:.004});k.deckMachinery(blocks,[0,1.06,-2.45],[.34,1.5],{cell:.08,high:.11});
  for(const s of [1,-1]){
    k.deckMachinery(blocks,[s*.62,.92,-2.7],[.20,1.2],{cell:.08,high:.10});
    const x=s*.36;
    k.loft(hull,[[[x-.17,1.04,-2.20],[x+.17,1.04,-2.20],[x+.19,1.04,-2.86],[x-.19,1.04,-2.86]],[[x-.10,1.50,-2.36],[x+.10,1.50,-2.36],[x+.12,1.50,-2.78],[x-.12,1.50,-2.78]]],{shell:true});
    k.machinery(blocks,[x+s*.15,1.28,-2.58],[0,1,0],[0,0,-s],[.32,.42],{cell:.06,high:.05});k.block(red,[x,1.30,-2.255],[.08,.34,.03],{r:[-.34,0,0]});
    k.slab(pale,[[x-.18,-2.24],[x+.18,-2.24],[x+.27,-2.40],[x+.27,-2.74],[x+.17,-2.86],[x-.17,-2.86],[x-.27,-2.74],[x-.27,-2.40]],1.49,1.65,{bevel:.035,shell:true,tint:0});
    k.slab(s>0?hull:red,[[x-.13,-2.34],[x+.13,-2.34],[x+.16,-2.70],[x-.16,-2.70]],1.64,1.70,{bevel:.02});
    k.block(lamp,[x,1.575,-2.236],[.27,.024,.010]);windows((u,v)=>[x+s*.272,1.53+.08*v,-2.42-.3*u],[0,1],[0,1],14,.011);k.tube(steel,[x,1.70,-2.62],[x,1.94,-2.66],.010,.006,6);k.block(city,[x,1.72,-2.56],[.10,.06,.14]);
  }
  // Drives in two groups on the clipped stern.
  k.block(trench,[0,.02,-4.0],[1.96,.66,.16]);k.faceMachinery(blocks,[0,.02,-4.08],[1.9,.60],{aft:true,cell:.10,high:.09});
  for(const s of [1,-1]){k.nozzle({shell:burnt,inner:burnt,glow},[s*.34,.05,-4.0],.27,.44,{n:32});k.nozzle({shell:burnt,inner:burnt,glow},[s*.84,.03,-3.92],.20,.36,{n:28});for(const v of [-.20,.24])k.nozzle({shell:city,inner:burnt,glow},[s*.61,v,-3.98],.085,.20,{n:16});}
  return k.finish([{p:[0,.03,-4.75],color:0x80c4ff,power:3,reach:2.4}]);
}

const P=(id,title,anchor,offset,body)=>({id,title,anchor,offset,body});
const daggerPoster=(accent='#81939c',extra='')=>'<g fill="#202a34" stroke="#a9b8c1" stroke-width="2"><path d="M230 51l134 237-25 10H121l-25-10z"/><path d="M230 57v226m-110 3h220" fill="none" stroke="'+accent+'"/><path d="M203 212h54v53h-54zM211 187h38v66h-38z" fill="#101923"/>'+extra+'</g>';
const deathPoster='<g fill="#202a34" stroke="#a9b8c1" stroke-width="2"><circle cx="230" cy="180" r="124"/><ellipse cx="230" cy="180" rx="124" ry="28" fill="none"/><ellipse cx="230" cy="180" rx="67" ry="124" fill="none" opacity=".4"/><circle cx="275" cy="123" r="36" fill="#0d1822"/><circle cx="275" cy="123" r="24" fill="none" stroke="#e4b56a"/></g>';

export const ships={
  'star-destroyer':{
    id:'star-destroyer',name:'Destróier Estelar',rowLabel:'Star Destroyer',serial:'012',short:'IMPERIAL',
    type:'Classe Imperial',length:'1.600 m',context:['Facção','Império Galáctico'],summary:'A silhueta em cunha que anuncia a presença da frota imperial.',
    official:'https://www.starwars.com/databank/imperial-star-destroyer',home:[-9.4,7.4,13],target:[0,.3,-.2],
    story:['O símbolo da frota imperial',[
      ['01 / Forma','Uma cunha em escala monumental','A proa estreita e a popa larga definem a forma do Destróier Estelar imperial.'],
      ['02 / Episódio IV','Na perseguição à Tantive IV','A abertura de Uma Nova Esperança põe um Destróier Estelar atrás da corveta de Leia, estabelecendo a diferença de escala entre as duas naves.'],
      ['03 / Operação','Mais do que uma nave de linha','O hangar ventral pode lançar caças TIE e outras embarcações menores. A ponte se eleva acima dos terraços da superestrutura.'],
    ]],
    poster:daggerPoster(),build:imperial,points:[
      P('ponte','Ponte de comando',[0,2.16,-2.40],[-2.6,1.6,4],'A torre destaca a ponte acima da superestrutura em terraços. Dois domos sobressaem no topo.'),
      P('hangar','Hangar ventral',[0,-.47,.10],[-2,-4,4],'A abertura no ventre do casco serve a naves menores; as bordas iluminadas ajudam a identificar a entrada.'),
      P('popa','Bocal de propulsão',[0,.10,-4.42],[-2.6,1.6,-5],'Os bocais principais ficam entre os menores. Placas e aros dão profundidade ao conjunto visto pela popa.'),
    ],
  },
  executor:{
    id:'executor',name:'Executor',rowLabel:'Super Star Destroyer / Executor',serial:'013',short:'EXECUTOR',
    type:'Superdestróier',length:'19.000 m',context:['Facção','Império Galáctico'],summary:'A nave-capitânia de Darth Vader, reconhecível pela longa ponta de flecha e pela superestrutura que parece uma cidade.',
    official:'https://www.starwars.com/databank/executor/',home:[-9.6,6.6,12.6],target:[0,.1,-.1],
    story:['A capitânia de Darth Vader',[
      ['01 / Configuração','Uma ilha no dorso','A superestrutura densamente recortada contrasta com a placa contínua do casco em ponta de flecha.'],
      ['02 / Episódio V','O Esquadrão da Morte','A Executor liderou a força imperial no ataque a Hoth e perseguiu a Millennium Falcon até Bespin.'],
      ['03 / Episódio VI','O fim em Endor','Na batalha de Endor, a capitânia perdeu o controle e atingiu a segunda Estrela da Morte.'],
    ]],
    poster:daggerPoster('#ad8177','<path d="M216 122h28v149h-28z" fill="none" stroke="#c29b80"/>'),build:executor,points:[
      P('ilha','Ilha da superestrutura',[-.22,.74,-1.70],[-3,3,3.4],'Volumes de altura desigual agrupam-se no centro. Vistos de perto, lembram quadras e avenidas de uma cidade.'),
      P('ponte','Torre da capitânia',[0,1.05,-2.34],[-2.2,1.3,3.6],'A ponte trapezoidal fica perto da popa da ilha; os dois domos ajudam a distinguir sua silhueta.'),
      P('propulsao','Conjunto de treze motores',[0,.06,-4.70],[-1.6,.9,-5],'Treze propulsores, agrupados em níveis, compõem a assinatura vermelha da popa.'),
    ],
  },
  'death-star':{
    id:'death-star',name:'Estrela da Morte',rowLabel:'Death Star',serial:'014',short:'ESTRELA DA MORTE I',
    type:'Estação de batalha',length:'160 km',sizeLabel:'Diâmetro',context:['Facção','Império Galáctico'],summary:'A primeira estação de batalha imperial, com dimensões de uma pequena lua.',
    official:'https://www.starwars.com/databank/death-star',home:[-7,5,19.7],target:[0,0,0],
    story:['Uma estação do tamanho de uma lua',[
      ['01 / Variante','A primeira Estrela da Morte','Este modelo representa a estação completa de Uma Nova Esperança, não a segunda estação, ainda em construção em O Retorno de Jedi.'],
      ['02 / Construção','Um projeto imperial secreto','O projeto começou durante as Guerras Clônicas, com a participação dos geonosianos. Tarkin supervisionou a etapa posterior da construção.'],
      ['03 / Escala','160 quilômetros','A largura no equador é de 160 km. A escala e a silhueta esférica explicam por que a estação é confundida com uma lua.'],
    ]],poster:deathPoster,build:station,points:[
      P('prato','Depressão circular',[-1.30,2.02,3.04],[-1.6,1.6,5],'O grande rebaixo circular quebra a curvatura regular da estação. Anéis concêntricos e relevos dão profundidade ao prato.'),
      P('trincheira','Trincheira equatorial',[1.40,.02,3.86],[1.6,.65,5],'Uma faixa rebaixada percorre o equador. É uma divisão visível entre os hemisférios, não apenas uma linha de pintura.'),
      P('placas','Malha de placas externas',[1.76,2.08,3.12],[2,2.6,5],'A superfície é composta por muitas placas, juntas e pontos de luz. A escala desses pequenos detalhes ajuda a ler a escala da esfera.'),
    ],
  },
  venator:{
    id:'venator',name:'Venator',rowLabel:'Venator-class Star Destroyer',serial:'018',short:'CLASSE VENATOR',
    type:'Cruzador de ataque',length:'1.155 m',context:['Facção','República Galáctica'],summary:'O cruzador da República, com duas pontes, listras vermelhas e um longo convés de voo dorsal.',
    official:'https://www.starwars.com/databank/republic-attack-cruiser',home:[-9.2,8,13],target:[0,.1,-.21],
    story:['O cruzador da República',[
      ['01 / Variante','As cores das Guerras Clônicas','Esta versão retrata o cruzador de ataque republicano, com faixas vermelhas sobre o casco cinza.'],
      ['02 / Operação','Proa e convés de voo','A metade dianteira da espinha dorsal abriga um convés para operação de caças. Portas compridas abrem acesso pela parte superior.'],
      ['03 / Episódio III','A frota sobre Coruscant','Cruzadores deste tipo aparecem em A Vingança dos Sith e em The Clone Wars, onde servem à República Galáctica.'],
    ]],
    poster:daggerPoster('#ac5c50','<path d="M230 80v108m-31 34h62m-56-16v27m50-27v27" fill="none" stroke="#ad6457" stroke-width="5"/>'),build:venator,points:[
      P('conves','Convés de voo dorsal',[0,.34,1.70],[-2.2,3.4,4.4],'A faixa comprida no dorso marca a área do convés de voo. O acesso superior distingue o Venator dos Destróieres Estelares imperiais.'),
      P('pontes','Torres gêmeas',[-.36,1.66,-2.30],[-2.4,1.8,4],'As duas estruturas de comando lado a lado formam uma das silhuetas mais reconhecíveis da classe.'),
      P('motores','Propulsão de popa',[-.34,.05,-4.46],[-2,1.4,-5],'Campânulas de tamanhos diferentes formam os dois conjuntos de propulsão.'),
    ],
  },
};
