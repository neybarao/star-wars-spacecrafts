import * as T from 'three';

// Procedural hull skins. Every skin is a tileable set of colour, normal and
// roughness maps drawn from one panel layout, so seams, relief and wear agree.
// Geometry supplies volume and silhouette; these maps only carry surface detail.
const recipes={
  // Used freighters and rebel craft: uneven panels, soot, chipped paint.
  worn:{seed:11,min:74,stop:.10,contrast:.17,grime:1,chips:260,rivets:.34,vents:.10,rough:.70},
  // Painted fighter skin: larger panels, streaks along the airflow.
  painted:{seed:29,min:104,stop:.18,contrast:.09,grime:.75,chips:190,rivets:.28,vents:.05,rough:.62},
  // Capital ships: very small, regular plating that reads as distance.
  capital:{seed:47,min:26,stop:.05,contrast:.13,grime:.35,chips:0,rivets:0,vents:.12,rough:.72},
  // Bare metal: directional brushing, few seams.
  metal:{seed:83,min:150,stop:.25,contrast:.08,grime:.7,chips:60,rivets:.2,vents:.06,rough:.46},
};
const cache=new Map();

export function random(seed){
  let state=(seed*2654435761)>>>0||1;
  return ()=>{
    state=(state+0x6d2b79f5)>>>0;
    let t=Math.imul(state^(state>>>15),1|state);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}

function split(rect,recipe,rand,out){
  const [x,y,w,h]=rect,long=Math.max(w,h);
  if(long<recipe.min*1.55||(long<recipe.min*3.6&&rand()<recipe.stop)){out.push(rect);return;}
  const at=.32+rand()*.36;
  if(w>h*(.75+rand()*.6)){
    const a=Math.round(w*at);split([x,y,a,h],recipe,rand,out);split([x+a,y,w-a,h],recipe,rand,out);
  }else{
    const a=Math.round(h*at);split([x,y,w,a],recipe,rand,out);split([x,y+a,w,h-a],recipe,rand,out);
  }
}

function normalMap(height,size,strength){
  const source=height.getImageData(0,0,size,size).data;
  const image=height.createImageData(size,size),data=image.data;
  const at=(x,y)=>source[(((y+size)%size)*size+(x+size)%size)*4];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x-1,y)-at(x+1,y))/255*strength,dy=(at(x,y+1)-at(x,y-1))/255*strength;
    const l=1/Math.hypot(dx,dy,1),i=(y*size+x)*4;
    data[i]=(dx*l*.5+.5)*255;data[i+1]=(-dy*l*.5+.5)*255;data[i+2]=(l*.5+.5)*255;data[i+3]=255;
  }
  return image;
}

export function hullSkin(name){
  if(typeof document==='undefined')return null;
  if(cache.has(name))return cache.get(name);
  const recipe=recipes[name],rand=random(recipe.seed);
  const size=globalThis.matchMedia?.('(max-width: 720px)').matches?512:1024,k=size/1024;
  const layer=()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.scale(k,k);return [canvas,ctx];
  };
  const [colorCanvas,color]=layer(),[heightCanvas,height]=layer(),[roughCanvas,rough]=layer();
  if(!color||!height||!rough)return null;
  const gray=(v,a=1)=>'rgba('+Math.round(v)+','+Math.round(v)+','+Math.round(v)+','+a+')';
  const panels=[];split([0,0,1024,1024],recipe,rand,panels);
  height.fillStyle=gray(60);height.fillRect(0,0,1024,1024);
  const seam=recipe.min<40?1:1.5;
  for(const [x,y,w,h] of panels){
    const tone=226+(rand()-.5)*255*recipe.contrast,warm=(rand()-.5)*8;
    color.fillStyle='rgb('+Math.round(tone+warm)+','+Math.round(tone)+','+Math.round(tone-warm)+')';color.fillRect(x,y,w,h);
    height.fillStyle=gray(150+rand()*22);height.fillRect(x+seam,y+seam,w-2*seam,h-2*seam);
    rough.fillStyle=gray(255*(recipe.rough+(rand()-.5)*.16));rough.fillRect(x,y,w,h);
    color.fillStyle=gray(22,.50);
    color.fillRect(x,y,w,seam*.9);color.fillRect(x,y,seam*.9,h);
    // Soot collects against the aft seam, so panels never look freshly cut.
    const dirt=color.createLinearGradient(0,y,0,y+Math.min(h,46));
    dirt.addColorStop(0,'rgba(38,31,24,'+(.24*recipe.grime*rand())+')');dirt.addColorStop(1,'rgba(38,31,24,0)');
    color.fillStyle=dirt;color.fillRect(x,y,w,h);
    if(Math.min(w,h)<recipe.min*.5)continue;
    const pick=rand();
    if(pick<recipe.vents){
      const n=Math.max(3,Math.floor(h/9)),px=x+w*.22,pw=w*.56,top=y+h*.2,step=h*.6/n;
      for(let i=0;i<n;i++){
        height.fillStyle=gray(70);height.fillRect(px,top+i*step,pw,step*.5);
        color.fillStyle=gray(18,.55);color.fillRect(px,top+i*step,pw,step*.5);
      }
    }else if(pick<recipe.vents+.17){
      const a=.18+rand()*.12,ix=x+w*a,iy=y+h*a,iw=w*(1-2*a),ih=h*(1-2*a);
      height.strokeStyle=gray(82);height.lineWidth=1.6;height.strokeRect(ix,iy,iw,ih);
      color.strokeStyle=gray(20,.38);color.lineWidth=1.1;color.strokeRect(ix,iy,iw,ih);
    }
    if(rand()<recipe.rivets)for(let d=9;d<w-6;d+=15){
      for(const yy of [y+6,y+h-6]){
        height.fillStyle=gray(205);height.fillRect(x+d,yy,2.1,2.1);
        color.fillStyle=gray(30,.32);color.fillRect(x+d,yy+1,2.2,2.2);
      }
    }
  }
  for(let i=0;i<46*recipe.grime;i++){
    const x=rand()*1024,y=rand()*1024,r=26+rand()*120;
    const wash=color.createRadialGradient(x,y,0,x,y,r),a=.05+rand()*.12;
    wash.addColorStop(0,'rgba(52,43,33,'+a+')');wash.addColorStop(1,'rgba(52,43,33,0)');
    color.fillStyle=wash;color.fillRect(x-r,y-r,r*2,r*2);
    const matte=rough.createRadialGradient(x,y,0,x,y,r);
    matte.addColorStop(0,gray(245,.35));matte.addColorStop(1,gray(245,0));
    rough.fillStyle=matte;rough.fillRect(x-r,y-r,r*2,r*2);
  }
  // Streaks run along V, which box mapping aligns with the direction of flight.
  for(let i=0;i<230*recipe.grime;i++){
    const x=rand()*1024,y=rand()*1024,l=30+rand()*150,w=.7+rand()*3.6;
    const streak=color.createLinearGradient(0,y,0,y+l),a=.06+rand()*.17;
    streak.addColorStop(0,'rgba(36,29,23,'+a+')');streak.addColorStop(1,'rgba(36,29,23,0)');
    color.fillStyle=streak;color.fillRect(x,y,w,l);
  }
  for(let i=0;i<recipe.chips;i++){
    const [x,y,w,h]=panels[Math.floor(rand()*panels.length)],edge=rand()<.5;
    const cx=edge?x+rand()*w:x+rand()*3,cy=edge?y+rand()*3:y+rand()*h,l=1+rand()*6;
    color.fillStyle=rand()<.55?'rgba(58,54,50,.62)':'rgba(255,252,240,.55)';
    color.fillRect(cx,cy,edge?l:1.2+rand()*2,edge?1.2+rand()*2:l);
    rough.fillStyle=gray(95,.7);rough.fillRect(cx,cy,l,2);
  }
  const grain=color.getImageData(0,0,size,size);
  for(let i=0;i<grain.data.length;i+=4){
    const n=(rand()-.5)*11;grain.data[i]+=n;grain.data[i+1]+=n;grain.data[i+2]+=n;
  }
  color.putImageData(grain,0,0);
  const relief=normalMap(height,size,recipe.min<40?1.5:2.1);
  height.setTransform(1,0,0,1,0,0);height.putImageData(relief,0,0);
  const texture=(canvas,space)=>{
    const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
    if(space)map.colorSpace=space;return map;
  };
  const skin={map:texture(colorCanvas,T.SRGBColorSpace),normalMap:texture(heightCanvas),roughnessMap:texture(roughCanvas)};
  cache.set(name,skin);return skin;
}

// Planar mapping per triangle in ship space. V follows Z, the direction of
// flight, so panels share one scale and streaks point aft on every part.
export function boxMap(geometry,tile,offset=[0,0],turn=0){
  const tc=Math.cos(turn),ts=Math.sin(turn);
  const p=geometry.attributes.position.array,count=geometry.attributes.position.count;
  const uv=new Float32Array(count*2);
  for(let i=0;i<count;i+=3){
    const a=i*3,b=a+3,c=a+6;
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const nx=Math.abs(uy*vz-uz*vy),ny=Math.abs(uz*vx-ux*vz),nz=Math.abs(ux*vy-uy*vx);
    const [s,t]=ny>=nx&&ny>=nz?[0,2]:nx>=nz?[1,2]:[0,1];
    for(let j=0;j<3;j++){
      const q=(i+j)*3,a=p[q+s],b=p[q+t];
      uv[(i+j)*2]=(a*tc-b*ts)/tile+offset[0];uv[(i+j)*2+1]=(a*ts+b*tc)/tile+offset[1];
    }
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  return geometry;
}

export function skinMaterial(material,name,relief=.8){
  const skin=hullSkin(name);
  if(skin){
    Object.assign(material,skin);material.bumpMap=null;material.normalScale.set(relief,relief);
    material.roughness=1;
  }
  return material;
}
