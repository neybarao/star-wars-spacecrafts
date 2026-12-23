import { fuselage, Kit } from './hull-kit.js';

const {sin,cos,PI}=Math;

export const xWingPoints=[
  {id:'cabine-x',title:'Cabine do piloto',anchor:[0,.84,1.35],offset:[-3,2.8,4.6],body:'O vidro escuro cobre a cabine baixa, encaixada entre o nariz comprido e o conjunto de asas.'},
  {id:'asa-x',title:'Asas em X',anchor:[-3.05,.94,-1.35],offset:[-3.4,3.8,4],body:'Neste modelo, as quatro asas estão abertas. Vistas de frente, formam o X que distingue a silhueta do caça.'},
  {id:'motor-x',title:'Conjunto de motores',anchor:[-1.08,.68,-3.38],offset:[-2.8,2,-4.8],body:'Quatro naceles, duas de cada lado, envolvem a parte traseira da fuselagem.'},
  {id:'droide-x',title:'Encaixe do droide',anchor:[0,.80,.18],offset:[-1.4,3.6,3.4],body:'O encaixe do astromecânico fica logo atrás da cabine. A cúpula se destaca sobre a fuselagem.'},
];

export function buildXWing(){
  const k=new Kit({tile:3.1,seed:21}),rand=k.rand;
  const white=k.material(0xb4b0a4,{skin:'painted'}),pale=k.material(0xc2beb1,{skin:'painted'}),aged=k.material(0x9b968a,{skin:'worn'});
  const red=k.material(0x62261c,{skin:'painted'}),dark=k.material(0x26292b,{skin:'metal',metal:.35}),gear=k.material(0x686a67,{skin:'metal',metal:.42});
  const steel=k.material(0x8f918e,{skin:'metal',metal:.62}),burnt=k.material(0x4b4540,{skin:'metal',metal:.55}),yellow=k.material(0x8d7540,{skin:'painted'});
  const blue=k.material(0x2c4770,{skin:'painted'}),glass=k.glass(0x0d1216),glow=k.material(0xffc4b0,{skin:null,glow:0xff5a3c,glowPower:2.6});
  const parts=[gear,gear,dark,steel,aged,burnt];

  // Fuselage: long tapered nose growing into a chamfered box around the cockpit.
  const stations=[[5.22,.10,-.115,.02,.04],[5.08,.175,-.165,.065,.06],[4.5,.225,-.205,.115,.07],[3.2,.315,-.275,.215,.09],[2.2,.385,-.335,.315,.11],[1.2,.455,-.395,.42,.13],[.2,.495,-.425,.475,.14],[-1.2,.505,-.43,.48,.14],[-2.7,.485,-.41,.455,.14]];
  const {at,ring,rings,side,deck,keel,shoulder}=fuselage(stations);
  k.loft(white,rings,{shell:true});
  // Sensor cap, separated from the nose by a dark gasket.
  k.loft(dark,[ring([4.53,.232,-.212,.120,.07]),ring([4.49,.236,-.215,.123,.07])]);
  k.loft(aged,[ring([5.225,.104,-.119,.024,.04]),ring([5.085,.180,-.170,.070,.06]),ring([4.56,.229,-.209,.117,.07])],{caps:[true,false]});

  // Surface plates follow the hull; the side flashes are painted plates.
  for(const s of [1,-1]){
    k.skinPlate(red,side(s),[.42,.78],[2.55,4.38],.010,{nv:3,flip:s<0});
    for(const [z0,z1] of [[2.55,3.42],[3.46,4.36]])k.skinPlate(pale,side(s),[.03,.38],[z0,z1],.009,{nv:2,flip:s<0});
    for(const [z0,z1] of [[-2.55,-1.75],[-1.70,-.75],[-.70,.10],[.15,.95],[1.0,1.75],[1.80,2.48]]){
      k.skinPlate(rand()<.5?white:pale,side(s),[.52,.96],[z0,z1],.012,{flip:s<0});
      k.skinPlate(rand()<.4?aged:white,side(s),[.04,.48],[z0,z1],.012,{flip:s<0});
      k.skinPlate(rand()<.25?aged:pale,shoulder(s),[.06,.94],[z0,z1],.009,{flip:s<0});
    }
    // Service hatches, vents and handholds along the cockpit side.
    for(let i=0;i<5;i++)k.block(i===2?gear:dark,[s*(at(1.15+i*.13)[1]+.013),-.08,1.15+i*.13],[.016,.17,.055]);
    k.block(gear,[s*(at(2.1)[1]+.012),.02,2.1],[.018,.09,.20]);k.block(yellow,[s*(at(.72)[1]+.014),.16,.72],[.014,.07,.12]);
    k.pipe(gear,[[s*.40,-.40,1.9],[s*.46,-.44,.4],[s*.46,-.44,-1.2]],.016);
    k.tube(steel,[s*.17,.10,4.62],[s*.17,.11,4.95],.014,.010,6);
  }
  for(const [z0,z1] of [[2.55,3.3],[3.35,3.95],[4.0,4.42]]){
    k.skinPlate(rand()<.4?aged:white,deck,[.04,.485],[z0,z1],.011,{flip:true});k.skinPlate(pale,deck,[.515,.96],[z0,z1],.011,{flip:true});
  }
  for(const [z0,z1] of [[-2.5,-1.4],[-1.35,-.2],[-.15,1.1],[1.15,2.3],[2.35,3.4],[3.45,4.4]])k.skinPlate(rand()<.5?aged:white,keel,[.05,.95],[z0,z1],.013);
  k.block(dark,[0,-.44,-.4],[.34,.05,1.1]);k.machinery(parts,[0,-.45,-.4],[1,0,0],[0,0,-1],[.30,1.0],{cell:.08,high:.045});
  // Torpedo tubes low on the flanks.
  for(const s of [1,-1]){k.tube(aged,[s*.44,-.30,.35],[s*.42,-.29,1.30],.075,.060,14);k.tube(dark,[s*.42,-.29,1.29],[s*.42,-.29,1.31],.046,.046,14);}

  // Canopy: narrow windscreen, sloped side lights and a heavy metal frame.
  const c=[[2.42,.10,.10,.315,.318],[1.78,.255,.135,.345,.60],[1.18,.285,.165,.415,.745],[.66,.285,.175,.455,.745],[.50,.285,.19,.46,.68]];
  const rim=([z,w,t,lo,hi])=>[[-w,lo,z],[w,lo,z],[t,hi,z],[-t,hi,z]];
  k.loft(glass,c.slice(0,4).map(rim),{shell:true});
  k.loft(white,c.slice(3).map(([z,w,t,lo,hi])=>rim([z,w+.012,t+.012,lo,hi+.012])));
  for(const corner of [2,3])k.pipe(gear,c.slice(0,4).map(s=>rim(s)[corner]),.018);
  for(const corner of [0,1])k.pipe(aged,c.slice(0,4).map(s=>rim(s)[corner]),.026);
  for(const row of [1,2,3]){const [a,b,p,q]=rim(c[row]);k.pipe(gear,[a,q,p,b],row===3?.026:.015);}
  const middle=rim([1.48,.27,.15,.38,.675]);k.pipe(gear,[middle[0],middle[3]],.011);k.pipe(gear,[middle[1],middle[2]],.011);
  k.loft(aged,[ring([.52,.30,.44,.60,.05]),ring([-.02,.33,.44,.545,.05])]);

  // Astromech in its socket: cylinder head, dome, panels and photoreceptor.
  k.lathe(gear,[[.215,.45],[.215,.555],[.19,.565],[.185,.50]],[0,0,.19],[0,1,0],28);
  k.tube(steel,[0,.50,.19],[0,.60,.19],.160,.160,28);
  k.ball(pale,[0,.60,.19],.160,{cut:PI/2,n:28,tint:0});
  for(let i=0;i<8;i++){
    const a=i*PI/4+.2;k.block(blue,[sin(a)*.136,.672,.19+cos(a)*.136],[.055,.012,.055],{r:[.88*cos(a),a,-.0]});
    k.block(blue,[sin(a)*.160,.565,.19+cos(a)*.160],[.060,.045,.012],{r:[0,a,0]});
  }
  k.block(blue,[0,.685,.305],[.07,.055,.05]);k.ball(dark,[0,.688,.325],.024,{n:12});
  // Dorsal machinery between the astromech and the stern.
  k.block(gear,[0,.49,-1.30],[.52,.05,2.30]);
  k.machinery(parts,[0,.51,-.95],[1,0,0],[0,0,1],[.46,1.30],{cell:.085,high:.11,low:.02,pipes:.3});
  k.loft(white,[ring([-1.66,.30,.46,.60,.06]),ring([-2.66,.27,.44,.57,.06])]);
  for(let i=0;i<5;i++)k.block(dark,[0,.60-.006*i,-1.80-i*.15],[.36,.03,.06]);
  k.block(dark,[0,.02,-2.71],[.80,.72,.05]);
  k.machinery(parts,[0,.02,-2.735],[1,0,0],[0,1,0],[.76,.68],{cell:.10,high:.12,low:.02});
  k.ring(steel,[0,.04,-2.86],[0,0,1],.15,.022,24);

  // One S-foil, mirrored into all four positions.
  const lead=x=>.12-(x-.3)*.245,trail=x=>-2.52+(x-.3)*.050;
  const foil=(sideSign,vertical)=>{
    k.slab(white,[[.28,lead(.28)],[3.70,lead(3.70)],[3.70,trail(3.70)],[.28,trail(.28)]],-.036,.036,{bevel:.016,shell:true});
    k.loft(aged,[[[.3,-.036,lead(.3)],[.3,.036,lead(.3)],[.3,0,lead(.3)+.065]],[[3.7,-.03,lead(3.7)],[3.7,.03,lead(3.7)],[3.7,0,lead(3.7)+.045]]],{tint:0});
    const chord=(x,t)=>lead(x)+(trail(x)-lead(x))*t;
    const outer=(x,t)=>[x,.036,chord(x,t)],inner=(x,t)=>[x,-.036,chord(x,t)];
    const spans=[1.34,1.92,2.52,3.02,3.66],rows=[.03,.34,.66,.97];
    for(let i=0;i<spans.length-1;i++)for(let j=0;j<3;j++){
      const a=[spans[i]+.012,spans[i+1]-.012],b=[rows[j]+.006,rows[j+1]-.006];
      const paint=i===2?red:rand()<.22?aged:rand()<.5?pale:white;
      k.skinPlate(i===1&&j===1?yellow:paint,outer,a,b,.012+rand()*.006,{nu:1,flip:false});
      k.skinPlate(rand()<.35?aged:white,inner,a,b,.011,{nu:1,flip:true});
    }
    // Thin squadron bars, hinge line and exposed actuators.
    for(const x of [2.43,3.11])k.block(red,[x,.050,chord(x,.5)],[.045,.008,1.30]);
    for(let i=0;i<9;i++)k.block(parts[i%parts.length],[1.40+i*.265,.052,trail(1.4+i*.265)+.10],[.12,.045,.10]);
    k.pipe(steel,[[1.30,.062,-1.95],[2.3,.058,-1.94],[3.45,.055,-1.88]],.012);k.pipe(burnt,[[1.30,-.060,-1.55],[2.6,-.056,-1.6],[3.5,-.052,-1.62]],.014);
    for(const [x,z] of [[1.72,-.75],[2.25,-1.6],[3.34,-1.25]])k.machinery(parts,[x,.054,z],[1,0,0],[0,0,1],[.20,.26],{cell:.07,high:.038,low:.01});
    k.machinery(parts,[.52,-.036,-1.25],[1,0,0],[0,0,-1],[.34,1.9],{cell:.10,high:.10,low:.02});

    // Engine: wide intake, stepped nacelle and a long, narrower exhaust.
    const x=.90,y=.345;
    k.lathe(white,[[.335,-1.42],[.372,-1.30],[.372,.06],[.352,.17],[.318,.20],[.292,.17],[.285,-.12]],[x,y,0],[0,0,1],40,{shell:true});
    k.lathe(dark,[[.285,-.10],[0,-.10]],[x,y,0],[0,0,1],32);
    k.lathe(steel,[[.09,-.09],[.085,.0],[.045,.065],[0,.08]],[x,y,0],[0,0,1],20);
    for(let i=0;i<16;i++){
      const a=i*PI/8,p=(r,b,z)=>[x+cos(b)*r,y+sin(b)*r,z];
      k.loft(gear,[[p(.08,a-.08,-.06),p(.08,a+.12,-.02),p(.08,a+.13,-.03),p(.08,a-.07,-.07)],[p(.282,a+.02,-.06),p(.282,a+.17,-.01),p(.282,a+.175,-.02),p(.282,a+.03,-.07)]]);
    }
    for(let i=0;i<4;i++){const a=i*PI/2+.4;k.block(steel,[x+cos(a)*.19,y+sin(a)*.19,.05],[.022,.030,.20],{r:[0,0,a]});}
    k.wrap([x,y],[-.50,.03],9,.372,.014,i=>i%4===1?red:i%3?white:pale);k.wrap([x,y],[-1.24,-.56],7,.372,.017,i=>i%3===2?aged:white);
    k.ring(gear,[x,y,-.53],[0,0,1],.376,.016,40);k.ring(steel,[x,y,.165],[0,0,1],.334,.017,40);
    k.lathe(gear,[[.225,-2.45],[.262,-2.30],[.275,-1.62],[.335,-1.42]],[x,y,0],[0,0,1],32,{shell:true});
    for(let i=0;i<14;i++){
      const a=i*PI/7;k.block(parts[i%parts.length],[x+cos(a)*.275,y+sin(a)*.275,-1.92+(i%3)*.05],[.075,.055,.34],{r:[0,0,a-PI/2]});
    }
    for(let i=0;i<7;i++){const a=i*2*PI/7+.2;k.pipe(i%2?steel:burnt,[[x+cos(a)*.345,y+sin(a)*.345,-1.36],[x+cos(a)*.298,y+sin(a)*.298,-1.66],[x+cos(a)*.252,y+sin(a)*.252,-2.42]],.014);}
    k.lathe(burnt,[[.10,-2.75],[.172,-3.30],[.196,-3.36],[.218,-3.34],[.236,-3.20],[.236,-2.72],[.205,-2.62],[.205,-2.45]],[x,y,0],[0,0,1],32);
    k.lathe(dark,[[0,-3.02],[.15,-3.02]],[x,y,0],[0,0,1],24);k.lathe(glow,[[0,-3.05],[.105,-3.05]],[x,y,0],[0,0,1],24);
    for(const z of [-2.55,-2.80,-3.02,-3.20])k.ring(z<-3?steel:gear,[x,y,z],[0,0,1],.232,.014,32);
    for(let i=0;i<12;i++){const a=i*PI/6;k.block(gear,[x+cos(a)*.238,y+sin(a)*.238,-2.92],[.03,.026,.36],{r:[0,0,a-PI/2]});}
    // Saddle joining nacelle and wing, with the S-foil actuator.
    k.block(aged,[x,.11,-.95],[.50,.20,1.70],{tint:0});k.machinery(parts,[1.20,.05,-1.0],[1,0,0],[0,0,1],[.16,1.5],{cell:.09,high:.09});
    k.tube(steel,[.30,.06,-1.75],[.74,.20,-1.75],.035,.035,10);k.tube(gear,[.30,.06,-1.75],[.52,.13,-1.75],.058,.058,10);

    // Laser cannon: breech, cooling sleeve, long barrel and flash suppressor.
    const cx=3.80;
    k.block(gear,[3.74,0,-1.52],[.16,.17,1.46]);k.machinery(parts,[3.74,.085,-1.52],[1,0,0],[0,0,1],[.13,1.3],{cell:.08,high:.045});
    k.tube(aged,[cx,0,-2.46],[cx,0,-.72],.098,.098,16);k.tube(dark,[cx,0,-2.58],[cx,0,-2.46],.060,.082,14);
    k.tube(steel,[cx,0,-.72],[cx,0,-.52],.098,.058,16);k.tube(white,[cx,0,-.52],[cx,0,.72],.052,.048,14);
    for(let i=0;i<6;i++)k.ring(gear,[cx,0,-.34+i*.15],[0,0,1],.052,.010,16);
    k.tube(gear,[cx,0,.72],[cx,0,.86],.062,.040,14);k.tube(steel,[cx,0,.86],[cx,0,2.55],.026,.022,10);
    k.tube(dark,[cx,0,2.55],[cx,0,3.02],.034,.030,12);k.lathe(aged,[[.030,2.50],[.098,2.60],[.094,2.615],[.03,2.56]],[cx,0,0],[0,0,1],24);
    k.tube(steel,[cx,0,3.02],[cx,0,3.10],.012,.010,8);
  };
  for(const s of [1,-1])for(const v of [1,-1])k.at({p:[s*.20,v*.085,0],r:[0,0,s*v*.235],s:[s,v,1]},()=>foil(s,v));
  // Pivot housing that carries both foils on each flank.
  for(const s of [1,-1]){
    k.block(gear,[s*.52,.02,-1.35],[.16,.46,2.0]);k.machinery(parts,[s*.60,.02,-1.35],[0,0,s],[0,1,0],[1.9,.22],{cell:.10,high:.07});
    k.tube(steel,[s*.56,.02,.02],[s*.56,.02,-2.55],.050,.050,12);
  }
  const engines=[];
  for(const s of [1,-1])for(const v of [1,-1])engines.push({p:[s*1.0,v*.66,-3.5],color:0xff6a48,power:.9,reach:1.3});
  return k.finish(engines);
}
