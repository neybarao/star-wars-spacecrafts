import { Kit } from './hull-kit.js';
export { buildXWing, xWingPoints } from './xwing-model.js';

const {sin,cos,PI}=Math;

export const tiePoints=[
  {id:'cabine-tie',title:'Janela frontal',anchor:[0,.05,1.46],offset:[-2,1.6,5],body:'A janela circular fica no centro da cabine esférica. As nervuras dividem o vidro escuro em setores.'},
  {id:'painel-tie',title:'Painel solar',anchor:[-3.02,2.1,.62],offset:[-5,2.4,3],body:'Os painéis escuros emoldurados dos dois lados formam a silhueta hexagonal do TIE Fighter.'},
  {id:'braco-tie',title:'Braço de ligação',anchor:[-1.80,.46,.30],offset:[1.4,3,5.2],body:'O braço liga a cabine a um painel lateral. Anéis e nervuras destacam a estrutura no vão entre os volumes.'},
];

export function buildTIE(){
  const k=new Kit({tile:2.6,seed:33}),rand=k.rand;
  const hull=k.material(0x838a92,{skin:'painted'}),pale=k.material(0x959ba1,{skin:'painted'}),shade=k.material(0x666d76,{skin:'painted'});
  const dark=k.material(0x1c2024,{skin:'metal',metal:.4}),gear=k.material(0x555b62,{skin:'metal',metal:.42}),steel=k.material(0x7f868c,{skin:'metal',metal:.55});
  const cell=k.material(0x23282f,{skin:null,rough:.48,metal:.35}),glass=k.glass(0x090d11),red=k.material(0xff9a80,{skin:null,glow:0xff4326,glowPower:2.4});
  const parts=[gear,gear,dark,steel,shade];

  // Pressure sphere with separate plates, open where collars attach.
  k.ball(shade,[0,0,0],1.20,{n:48,shell:true});
  const globe=(a,b)=>[cos(b)*sin(a)*1.20,sin(b)*1.20,cos(b)*cos(a)*1.20];
  for(const [b0,b1,n] of [[-1.22,-.80,10],[-.78,-.28,16],[-.26,.26,16],[.28,.78,16],[.80,1.22,10]])for(let i=0;i<n;i++){
    const a0=i*2*PI/n+.012,a1=(i+1)*2*PI/n-.012,p=globe((a0+a1)/2,(b0+b1)/2);
    if(p[2]>.78||Math.hypot(p[1],p[2])<.60)continue;
    k.skinPlate(rand()<.22?pale:rand()<.2?shade:hull,globe,[a0,a1],[b0,b1],.018,{nu:4,nv:3,turn:0});
  }
  // Viewport: stepped collar, dark glass, inner ring and eight spokes.
  k.at({p:[0,0,.10]},()=>{
    k.lathe(hull,[[.98,.68],[.98,.98],[.93,1.07],[.83,1.12],[.80,1.09],[.80,.96]],[0,0,0],[0,0,1],48,{shell:true});
    k.lathe(glass,[[.80,1.02],[.45,1.12],[0,1.15]],[0,0,0],[0,0,1],40);
    k.lathe(pale,[[.30,1.13],[.30,1.19],[.25,1.20],[.24,1.14]],[0,0,0],[0,0,1],32);
    for(let i=0;i<8;i++){
      const a=i*PI/4+PI/8;k.tube(pale,[cos(a)*.27,sin(a)*.27,1.165],[cos(a)*.83,sin(a)*.83,1.06],.030,.036,6);
    }
    for(let i=0;i<24;i++){const a=i*PI/12;k.block(i%6===0?dark:gear,[cos(a)*.985,sin(a)*.985,.90],[.05,.05,.10],{r:[0,0,a]});}
    k.ring(steel,[0,0,1.105],[0,0,1],.865,.014,48);
  });
  // Roof hatch.
  k.lathe(pale,[[.52,1.07],[.52,1.17],[.46,1.22],[.36,1.24],[.34,1.21],[0,1.21]],[0,0,0],[0,1,0],36);
  k.block(gear,[0,1.23,-.05],[.30,.06,.12]);for(const x of [-.2,.2])k.tube(steel,[x,1.21,.14],[x,1.25,.14],.045,.045,10);
  // Chin cannons and belly sensors.
  for(const s of [1,-1]){
    k.block(gear,[s*.24,-.92,.72],[.20,.22,.34],{r:[.3,0,0]});k.tube(steel,[s*.24,-.93,.80],[s*.24,-.93,1.18],.050,.034,12);k.tube(dark,[s*.24,-.93,1.14],[s*.24,-.93,1.26],.022,.022,8);
  }
  k.block(dark,[0,-1.17,0],[.55,.14,.55]);k.machinery(parts,[0,-1.23,0],[1,0,0],[0,0,-1],[.5,.5],{cell:.10,high:.07});
  // Twin ion engines set in the rear access hatch.
  k.lathe(shade,[[.10,-1.16],[.60,-1.14],[.72,-1.06],[.74,-.92]],[0,0,0],[0,0,1],36);
  for(const s of [1,-1]){
    k.lathe(dark,[[.08,-1.16],[.115,-1.27],[.15,-1.26],[.17,-1.12]],[s*.34,-.02,0],[0,0,1],6);k.lathe(red,[[0,-1.19],[.085,-1.19]],[s*.34,-.02,0],[0,0,1],6);
  }
  k.machinery(parts,[0,.30,-1.13],[1,0,0],[0,1,0],[.60,.22],{cell:.08,high:.07});k.machinery(parts,[0,-.36,-1.13],[1,0,0],[0,1,0],[.60,.22],{cell:.08,high:.07});

  // Wing outline in Z/Y, solar cells on both faces.
  const X=2.86,outline=[[1.34,3.55],[2.92,0],[1.34,-3.55],[-1.34,-3.55],[-2.92,0],[-1.34,3.55]];
  k.mirror(side=>{
    // Tapered pylon, wedge braces and docking collars.
    k.tube(hull,[1.02,0,0],[1.52,0,0],.70,.50,32,{shell:true});k.tube(shade,[1.52,0,0],[2.62,0,0],.40,.40,28,{shell:true});
    for(const x of [1.20,1.54,2.44])k.ring(x<1.5?pale:steel,[x,0,0],[1,0,0],x<1.3?.63:x<1.6?.49:.42,.028,36);
    for(let i=0;i<10;i++){
      const a=i*PI/5+.31;k.block(i%3?hull:pale,[1.98,sin(a)*.42,cos(a)*.42],[.74,.18,.045],{basis:[[1,0,0],[0,sin(a),cos(a)],[0,-cos(a),sin(a)]]});
    }
    for(const s of [1,-1]){k.loft(hull,[[[1.42,s*.44,-.17],[1.42,s*.44,.17],[1.42,s*.62,.12],[1.42,s*.62,-.12]],[[2.66,s*.36,-.30],[2.66,s*.36,.30],[2.66,s*.86,.22],[2.66,s*.86,-.22]]]);}
    k.pipe(steel,[[1.10,.52,.42],[1.62,.36,.36],[2.62,.38,.40]],.026);k.pipe(gear,[[1.10,-.50,.44],[1.62,-.35,.36],[2.62,-.38,.40]],.026);
    const grow=(f,x)=>outline.map(([z,y])=>[x,y*f,z*f]);
    // Solid core, then cells, spokes and frame standing clear on both faces.
    k.loft(dark,[grow(.965,X-.035),grow(.965,X+.035)],{shell:true,tint:0});
    for(const face of [1,-1]){
      const x=X+face*.036;
      outline.forEach(([z0,y0],i)=>{
        const [z1,y1]=outline[(i+1)%6],lerp=(f,t)=>[x,(y0+(y1-y0)*t)*f,(z0+(z1-z0)*t)*f];
        // Each sector is a stack of narrow collector strips.
        for(let j=0;j<15;j++){
          const f0=.24+j*.0472,f1=f0+.040,t=.075/f0*.5+.012;
          k.loft(cell,[[lerp(f0,t),lerp(f0,1-t),lerp(f1,1-t),lerp(f1,t)],[lerp(f0,t),lerp(f0,1-t),lerp(f1,1-t),lerp(f1,t)].map(([a,b,c])=>[a+face*.018,b,c])],{tint:.25});
        }
        k.tube(shade,[x+face*.02,y0*.20,z0*.20],[x+face*.02,y0*.96,z0*.96],.060,.048,6);
        k.pipe(steel,[[x+face*.075,y0*.24,z0*.24],[x+face*.065,y0*.92,z0*.92]],.012);
      });
      k.loft(shade,[outline.map(([z,y])=>[x,y*.20,z*.27]),outline.map(([z,y])=>[x+face*.09,y*.16,z*.22])]);
      k.lathe(hull,[[.44,0],[.44,.10],[.36,.16],[.26,.16],[.24,.11],[0,.11]],[x,0,0],[face,0,0],32);
      for(let i=0;i<6;i++){const a=i*PI/3;k.tube(steel,[x+face*.10,sin(a)*.31,cos(a)*.31],[x+face*.185,sin(a)*.31,cos(a)*.31],.026,.026,8);}
    }
    outline.forEach(([z0,y0],i)=>{
      const [z1,y1]=outline[(i+1)%6],a=[z0,y0],b=[z1,y1],n=[[X-.115,0],[X-.085,.030],[X+.085,.030],[X+.115,0],[X+.115,-.11],[X-.115,-.11]];
      const sect=([z,y])=>n.map(([x,d])=>{const f=1+d/3.1;return [x,y*f,z*f];});
      k.loft(hull,[sect(a),sect(b)],{caps:[false,false],tint:.06});
      for(const t of [.25,.5,.75])k.block(gear,[X,(y0+(y1-y0)*t)*1.012,(z0+(z1-z0)*t)*1.012],[.10,.05,.24],{r:[Math.atan2(-(y1-y0),z1-z0),0,0]});
      k.block(pale,[X,y0*.985,z0*.985],[.25,.16,.16]);
    });
  });
  return k.finish([{p:[0,-.02,-1.5],color:0xff5a38,power:.6,reach:1.3}]);
}
