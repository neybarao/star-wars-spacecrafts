import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxMap, random, skinMaterial } from './hull-finish.js';

const V=a=>a.isVector3?a:new T.Vector3(...a);
const up=new T.Vector3(0,1,0);

// Chamfered fuselage from stations [z, half width, bottom, top, chamfer]. The
// returned surfaces let plates, stripes and hatches follow the same hull.
export function fuselage(stations){
  const at=z=>{
    let i=stations.findIndex(s=>s[0]<=z);if(i<1)i=i===0?1:stations.length-1;
    const a=stations[i-1],b=stations[i],t=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*t);
  };
  const ring=([z,w,lo,hi,c])=>[[-w+c,lo,z],[w-c,lo,z],[w,lo+c,z],[w,hi-c,z],[w-c,hi,z],[-w+c,hi,z],[-w,hi-c,z],[-w,lo+c,z]];
  return {at,ring,rings:stations.map(ring),
    side:s=>(u,z)=>{const [,w,lo,hi,c]=at(z);return [s*w,lo+c+(hi-lo-2*c)*u,z];},
    shoulder:s=>(u,z)=>{const [,w,,hi,c]=at(z);return [s*(w-c*u),hi-c+c*u,z];},
    deck:(u,z)=>{const [,w,,hi,c]=at(z);return [(u*2-1)*(w-c),hi,z];},
    keel:(u,z)=>{const [,w,lo,,c]=at(z);return [(u*2-1)*(w-c),lo,z];}};
}

// Flat hull with sloping flanks, for wedges and daggers. Stations are
// [z, half width, flat half width, top, bottom, edge half thickness].
export function wedge(stations){
  const at=z=>{
    let i=stations.findIndex(s=>s[0]<=z);if(i<1)i=i===0?1:stations.length-1;
    const a=stations[i-1],b=stations[i],t=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*t);
  };
  const ring=([z,w,n,hi,lo,e])=>[[-w,-e,z],[-n,-lo,z],[n,-lo,z],[w,-e,z],[w,e,z],[n,hi,z],[-n,hi,z],[-w,e,z]];
  const slope=(s,up)=>(u,z)=>{const [,w,n,hi,lo,e]=at(z),y=up?hi:lo;return [s*(n+(w-n)*u),(up?1:-1)*(y+(e-y)*u),z];};
  return {at,ring,rings:stations.map(ring),
    top:(u,z)=>{const [,,n,hi]=at(z);return [(u*2-1)*n,hi,z];},
    under:(u,z)=>{const [,,n,,lo]=at(z);return [(u*2-1)*n,-lo,z];},
    flank:s=>slope(s,true),belly:s=>slope(s,false),
    rim:s=>(u,z)=>{const [,w,,,,e]=at(z);return [s*w,(u*2-1)*e,z];}};
}

// Construction kit for the ships. Parts are baked into ship space as they are
// added, then merged per material: a ship with thousands of parts draws in a
// handful of calls. Large shells stay separate so hotspots can test occlusion.
export class Kit{
  constructor({tile=3,seed=1}={}){
    this.tile=tile;this.rand=random(seed);this.batches=new Map();this.shells=new Map();this.frame=new T.Matrix4();
  }
  material(color,{skin='painted',relief=.8,rough=.7,metal=.18,glow=0,glowPower=1.6,tile}={}){
    const material=new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,vertexColors:true});
    if(glow){material.emissive.setHex(glow);material.emissiveIntensity=glowPower;}
    if(skin)skinMaterial(material,skin,relief);
    material.userData.tile=tile;
    return material;
  }
  glass(color=0x0c1319){
    const material=new T.MeshStandardMaterial({color,roughness:.13,metalness:.55,vertexColors:true,envMapIntensity:1.7});
    return material;
  }
  // Runs fn with a local transform; negative scales mirror geometry safely.
  at({p=[0,0,0],r=[0,0,0],s=[1,1,1]},fn){
    const saved=this.frame.clone();
    this.frame.multiply(new T.Matrix4().compose(V(p),new T.Quaternion().setFromEuler(new T.Euler(...r)),V(s)));
    fn();this.frame.copy(saved);
  }
  mirror(fn){for(const side of [1,-1])this.at({s:[side,1,1]},()=>fn(side));}
  add(geometry,material,{matrix,shell=false,tint=.10,turn=0}={}){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    if(g!==geometry)geometry.dispose();
    for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name);
    if(!g.attributes.normal)g.computeVertexNormals();
    const full=matrix?this.frame.clone().multiply(matrix):this.frame;
    g.applyMatrix4(full);
    if(full.determinant()<0)for(const {array} of [g.attributes.position,g.attributes.normal]){
      for(let i=0;i<array.length;i+=9)for(let k=3;k<6;k++){const t=array[i+k];array[i+k]=array[i+k+3];array[i+k+3]=t;}
    }
    boxMap(g,material.userData.tile??this.tile,shell?[0,0]:[this.rand(),this.rand()],turn);
    // Small brightness shifts between parts stand in for replaced plates.
    const v=shell?1:1+(this.rand()-.5)*2*tint;
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(v),3));
    const store=shell?this.shells:this.batches;
    if(!store.has(material))store.set(material,[]);
    store.get(material).push(g);
  }
  // Rings of points joined into a hull. Faceted unless smooth is requested.
  loft(material,rings,{smooth=false,caps=[true,true],closed=true,inside=false,...options}={}){
    const n=rings[0].length,position=[],index=[];
    for(const ring of rings)for(const point of ring)position.push(...(point.isVector3?point.toArray():point));
    const last=closed?n:n-1;
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<last;j++){
      const a=i*n+j,b=i*n+(j+1)%n;index.push(a,b,b+n,a,b+n,a+n);
    }
    const cap=(ring,flip)=>{
      const start=position.length/3,points=rings[ring].map(V),centre=points.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(n);
      position.push(...points.flatMap(p=>p.toArray()),...centre.toArray());
      for(let j=0;j<n;j++){const a=start+j,b=start+(j+1)%n;index.push(...(flip?[start+n,b,a]:[start+n,a,b]));}
    };
    if(caps[0])cap(0,true);
    if(caps[1])cap(rings.length-1,false);
    // Orient faces away from the middle, whatever order the rings came in.
    const middle=new T.Vector3(),corner=i=>new T.Vector3().fromArray(position,index[i]*3);
    for(let i=0;i<position.length;i+=3)middle.add(new T.Vector3().fromArray(position,i));
    middle.divideScalar(position.length/3);
    let outward=0;
    for(let i=0;i<index.length;i+=3){
      const a=corner(i),normal=corner(i+1).sub(a).cross(corner(i+2).sub(a));outward+=normal.dot(a.sub(middle));
    }
    if((outward<0)!==inside)for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setIndex(index);
    if(!smooth){const flat=g.toNonIndexed();g.dispose();g=flat;}
    g.computeVertexNormals();this.add(g,material,options);
  }
  // Block with a chamfered outer face, so its edges catch the light.
  block(material,p,size,{r=[0,0,0],bevel=.18,basis,...options}={}){
    const [w,h,l]=size.map(x=>x/2),c=Math.min(w,l,h*2)*bevel;
    const ring=(x,y,z)=>[[-x,y,-z],[-x,y,z],[x,y,z],[x,y,-z]];
    const m=new T.Matrix4();
    if(basis)m.makeBasis(...basis.map(V)).setPosition(V(p));
    else m.compose(V(p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(1,1,1));
    this.loft(material,[ring(w,-h,l),ring(w,h-c,l),ring(w-c,h,l-c)],{matrix:m,...options});
  }
  tube(material,a,b,r0,r1=r0,n=10,{open=false,...options}={}){
    const A=V(a),B=V(b),d=B.clone().sub(A),l=d.length();
    const m=new T.Matrix4().compose(A.clone().lerp(B,.5),new T.Quaternion().setFromUnitVectors(up,d.divideScalar(l)),new T.Vector3(1,1,1));
    this.add(new T.CylinderGeometry(r1,r0,l,n,1,open),material,{matrix:m,...options});
  }
  pipe(material,points,r,n=7){for(let i=1;i<points.length;i++)this.tube(material,points[i-1],points[i],r,r,n);}
  // Revolved profile [[radius, height], …] around an axis starting at p.
  lathe(material,profile,p=[0,0,0],axis=[0,1,0],n=32,options={}){
    const m=new T.Matrix4().compose(V(p),new T.Quaternion().setFromUnitVectors(up,V(axis).clone().normalize()),new T.Vector3(1,1,1));
    // Each segment owns its vertices: shoulders stay crisp while walls stay round.
    for(let i=0;i<profile.length-1;i++){
      const [a,b]=[profile[i],profile[i+1]];
      if(a[0]===b[0]&&a[1]===b[1])continue;
      this.add(new T.LatheGeometry([new T.Vector2(...a),new T.Vector2(...b)],n),material,{matrix:m,tint:0,...options});
    }
  }
  ring(material,p,axis,r,t,n=32){
    const m=new T.Matrix4().compose(V(p),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),V(axis).clone().normalize()),new T.Vector3(1,1,1));
    this.add(new T.TorusGeometry(r,t,6,n),material,{matrix:m});
  }
  ball(material,p,r,{scale=[1,1,1],cut=Math.PI,n=24,...options}={}){
    const m=new T.Matrix4().compose(V(p),new T.Quaternion(),V(scale));
    this.add(new T.SphereGeometry(r,n,Math.ceil(n*.6),0,Math.PI*2,0,cut),material,{matrix:m,...options});
  }
  // Polygon in X/Z extruded from y0 to y1 with a chamfer on the y1 side.
  slab(material,polygon,y0,y1,{bevel=.02,...options}={}){
    const points=polygon,n=points.length,sign=Math.sign(y1-y0);
    const area=set=>set.reduce((s,[x,z],i)=>{const [a,b]=set[(i+1)%n];return s+x*b-a*z;},0);
    const turn=Math.sign(area(points)),inner=points.map((p,i)=>{
      const a=points[(i+n-1)%n],b=points[(i+1)%n];
      const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);
      const nu=[-u[1]/lu,u[0]/lu],nv=[-v[1]/lv,v[0]/lv],k=turn*bevel/Math.max(.35,1+nu[0]*nv[0]+nu[1]*nv[1]);
      return [p[0]+k*(nu[0]+nv[0]),p[1]+k*(nu[1]+nv[1])];
    });
    const ring=(set,y)=>set.map(([x,z])=>[x,y,z]);
    this.loft(material,[ring(points,y0),ring(points,y1-sign*Math.min(bevel,Math.abs(y1-y0)*.6))],{caps:[true,false],...options});
    this.loft(material,[ring(points,y1-sign*Math.min(bevel,Math.abs(y1-y0)*.6)),ring(inner,y1)],{caps:[false,false],...options});
    const faces=T.ShapeUtils.triangulateShape(inner.map(([x,z])=>new T.Vector2(x,z)),[]),position=[];
    for(const face of faces){
      const [a,b,c]=face.map(i=>inner[i]),cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      // A clockwise X/Z triangle faces +Y in a right-handed frame.
      for(const [x,z] of (cross>0)===(sign>0)?[a,c,b]:[a,b,c])position.push(x,y1,z);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.computeVertexNormals();
    this.add(g,material,options);
  }
  // Raised plate that follows any surface(u, v) -> point. The gap between
  // neighbouring plates is real, so seams cast and receive shadow.
  skinPlate(material,surface,[u0,u1],[v0,v1],height,{nu=4,nv=1,bevel=.4,flip=false,...options}={}){
    const e=1e-3,du=(u1-u0),dv=(v1-v0);
    const lift=(u,v,h)=>{
      const p=V(surface(u,v)),a=V(surface(u+e,v)).sub(p),b=V(surface(u,v+e)).sub(p);
      const normal=a.cross(b).normalize().multiplyScalar(flip?-1:1);return p.addScaledVector(normal,h);
    };
    const p0=V(surface(u0,v0)),wide=p0.distanceTo(V(surface(u1,v0))),deep=p0.distanceTo(V(surface(u0,v1)));
    const iu=Math.min(.3,height*bevel/Math.max(wide,1e-4))*du,iv=Math.min(.3,height*bevel/Math.max(deep,1e-4))*dv;
    const outline=(a,b,c,d,h)=>{
      const out=[];
      for(let i=0;i<nu;i++)out.push(lift(a+(b-a)*i/nu,c,h));
      for(let i=0;i<nv;i++)out.push(lift(b,c+(d-c)*i/nv,h));
      for(let i=0;i<nu;i++)out.push(lift(b-(b-a)*i/nu,d,h));
      for(let i=0;i<nv;i++)out.push(lift(a,d-(d-c)*i/nv,h));
      return out;
    };
    const rings=[outline(u0,u1,v0,v1,-.004),outline(u0,u1,v0,v1,height*(1-bevel)),outline(u0+iu,u1-iu,v0+iv,v1-iv,height)];
    this.loft(material,rings,{caps:[false,false],...options});
    const position=[],quad=(a,b,c,d)=>position.push(...a,...b,...c,...a,...c,...d);
    const g=(i,j)=>lift(u0+iu+(du-2*iu)*i/nu,v0+iv+(dv-2*iv)*j/nv,height).toArray();
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const c=[g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)];quad(...(flip?c.reverse():c));
    }
    const top=new T.BufferGeometry();top.setAttribute('position',new T.Float32BufferAttribute(position,3));top.computeVertexNormals();
    this.add(top,material,options);
  }
  // Covers a surface with staggered plates. choose() returns a material, or
  // null to leave the darker skin below exposed.
  tiles(surface,[u0,u1],[v0,v1],cols,rows,choose,height,{gap=.012,flip=false,stagger=true,...options}={}){
    const dv=(v1-v0)/rows;
    for(let j=0;j<rows;j++){
      const cuts=[0];
      for(let i=1;i<cols;i++)cuts.push(i/cols+(stagger?(this.rand()-.5)*.55/cols:0));
      cuts.push(1);
      for(let i=0;i<cols;i++){
        const material=choose(i,j);if(!material)continue;
        const a=u0+(u1-u0)*cuts[i],b=u0+(u1-u0)*cuts[i+1],c=v0+dv*j,d=v0+dv*(j+1);
        const p=V(surface(a,c)),wide=Math.max(p.distanceTo(V(surface(b,c))),1e-3),deep=Math.max(p.distanceTo(V(surface(a,d))),1e-3);
        const gu=Math.min(.2,gap/2/wide)*(b-a),gv=Math.min(.2,gap/2/deep)*(d-c);
        this.skinPlate(material,surface,[a+gu,b-gu],[c+gv,d-gv],height*(.7+this.rand()*.6),{nu:1,flip,...options});
      }
    }
  }
  // Machinery laid flat on top (+1) or below (-1), or facing fore and aft.
  deckMachinery(materials,p,size,options={}){const s=options.down?-1:1;this.machinery(materials,p,[1,0,0],[0,0,s],size,options);}
  faceMachinery(materials,p,size,options={}){const s=options.aft?1:-1;this.machinery(materials,p,[s,0,0],[0,1,0],size,options);}
  // Engine bell facing aft: outer shell, lip, inner cone and hot core.
  nozzle({shell,inner,glow},[x,y,z],r,l,{n=28,depth=.55,core=.62}={}){
    this.lathe(shell,[[r*.84,z-l],[r*.96,z-l],[r,z-l*.90],[r*.94,z-l*.35],[r*.80,z]],[x,y,0],[0,0,1],n);
    this.lathe(inner,[[r*core*.8,z-l*(1-depth)],[r*.84,z-l]],[x,y,0],[0,0,1],n);
    this.lathe(glow,[[0,z-l*(1-depth)-.002],[r*core,z-l*(1-depth)-.002]],[x,y,0],[0,0,1],n);
  }
  // Kitbash field: packs a rectangle with aligned machinery of mixed heights.
  machinery(materials,origin,U,W,[lu,lw],{cell=.12,high=.06,low=.015,fill=.86,pipes=.16}={}){
    const o=V(origin),u=V(U).clone().normalize(),w=V(W).clone().normalize(),n=w.clone().cross(u).normalize(),rand=this.rand;
    const place=(a,b,da,db)=>{
      if(rand()>fill)return;
      const h=low+(high-low)*rand()**1.7,material=materials[Math.floor(rand()*materials.length)];
      const c=o.clone().addScaledVector(u,a+da/2).addScaledVector(w,b+db/2);
      if(rand()<pipes&&Math.max(da,db)>Math.min(da,db)*1.6){
        const along=da>db?u:w,l=Math.max(da,db)*.46,r=Math.min(da,db,h*2)*.32;
        c.addScaledVector(n,r);
        this.tube(material,c.clone().addScaledVector(along,-l),c.clone().addScaledVector(along,l),r,r,6);
        return;
      }
      if(rand()<.10){
        const r=Math.min(da,db)*.38;this.tube(material,c,c.clone().addScaledVector(n,h),r,r*.86,9);return;
      }
      this.block(material,c.addScaledVector(n,h/2),[da*.88,h,db*.88],{basis:[u,n,w.clone().multiplyScalar(new T.Vector3().crossVectors(u,n).dot(w)<0?-1:1)]});
    };
    const cut=(a,b,da,db)=>{
      const big=Math.max(da,db);
      if(big<cell||(big<cell*2.4&&rand()<.35)){place(a,b,da,db);return;}
      const k=.3+rand()*.4;
      if(da>db){cut(a,b,da*k,db);cut(a+da*k,b,da*(1-k),db);}else{cut(a,b,da,db*k);cut(a,b+db*k,da,db*(1-k));}
    };
    cut(-lu/2,-lw/2,lu,lw);
  }
  // Plates wrapped around a cylinder that runs along Z.
  wrap([x,y],[z0,z1],n,r,height,choose,{gap=.02,...options}={}){
    for(let i=0;i<n;i++)this.skinPlate(choose(i),(a,z)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z],[i*2*Math.PI/n+gap,(i+1)*2*Math.PI/n-gap],[z0,z1],height,{nu:Math.max(1,Math.round(24/n)),...options});
  }
  finish(engines=[]){
    const ship=new T.Group();
    for(const [store,shell] of [[this.shells,true],[this.batches,false]])for(const [material,parts] of store){
      const merged=mergeGeometries(parts);parts.forEach(g=>g.dispose());
      if(!merged)throw new Error('Peças incompatíveis no casco');
      const mesh=new T.Mesh(merged,material);mesh.userData.occluder=shell;ship.add(mesh);
    }
    ship.userData.engines=engines;
    return ship;
  }
}

export const range=n=>Array.from({length:n},(_,i)=>i);
// Bare-metal materials every ship uses for exposed equipment.
export function machine(k){
  const gear=k.material(0x64676a,{skin:'metal',metal:.42}),dark=k.material(0x24272a,{skin:'metal',metal:.35});
  const steel=k.material(0x8d908f,{skin:'metal',metal:.6}),burnt=k.material(0x4c453e,{skin:'metal',metal:.55});
  return {gear,dark,steel,burnt,glass:k.glass(0x0b1014),parts:[gear,gear,dark,steel,burnt]};
}
// Rounded hull from stations [z, half width, height above, height below] with
// a superellipse section. skin(angle, z) places parts anywhere around it.
export function pod(stations,power=1){
  const at=z=>{
    let i=stations.findIndex(s=>s[0]<=z);if(i<1)i=i===0?1:stations.length-1;
    const a=stations[i-1],b=stations[i],t=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*t);
  };
  const bend=v=>Math.sign(v)*Math.abs(v)**power;
  const skin=(a,z)=>{const [,w,hi,lo]=at(z),s=bend(Math.sin(a));return [bend(Math.cos(a))*w,s*(s>0?hi:lo),z];};
  return {at,skin,rings:(n=36)=>stations.map(([z])=>range(n).map(i=>skin(i*2*Math.PI/n,z)))};
}
// Smooths sparse stations so rounded hulls do not show hard bands.
export function ease(stations,steps=4){
  const out=[];
  for(let i=0;i<stations.length-1;i++)for(let j=0;j<steps;j++){
    const p=[stations[Math.max(0,i-1)],stations[i],stations[i+1],stations[Math.min(stations.length-1,i+2)]],t=j/steps;
    out.push(p[1].map((v,k)=>k===0?v+(p[2][0]-v)*t:Math.max(.004,.5*(2*v+(p[2][k]-p[0][k])*t+(2*p[0][k]-5*v+4*p[2][k]-p[3][k])*t*t+(3*v-p[0][k]-3*p[2][k]+p[3][k])*t*t*t))));
  }
  out.push(stations.at(-1));return out;
}
