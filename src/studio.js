import * as T from 'three';

// Reflection set: a dark stage with a few large softboxes, like a miniature
// shoot. It gives metal and glass defined highlights instead of an even glow.
function softboxes(){
  const set=new T.Scene();
  const panel=(color,power,p,w,h)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide}));
    m.position.set(...p);m.lookAt(0,0,0);set.add(m);
  };
  set.add(new T.Mesh(new T.SphereGeometry(30,24,12),new T.MeshBasicMaterial({color:0x141c26,side:T.BackSide})));
  panel(0xfff1dd,9,[-8,13,9],11,6);
  panel(0xbcd8ff,5,[14,5,-7],3,12);
  panel(0xcfe2ff,4,[-13,3,-10],3,12);
  panel(0x6f8ba8,1.5,[0,-14,0],16,16);
  panel(0xffffff,2.2,[4,16,-6],14,5);
  return set;
}

export function configureRenderer(renderer){
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.98;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  // Ship and lights never move, only the camera does. Shadows are drawn once.
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
}

export function lightShip(renderer,scene,ship,{compact=false,keySide=-1}={}){
  const set=softboxes(),pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(set,.03).texture;scene.environmentIntensity=.55;
  set.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});pmrem.dispose();
  const box=new T.Box3().setFromObject(ship),sphere=box.getBoundingSphere(new T.Sphere()),r=sphere.radius;
  ship.traverse(o=>{if(o.isMesh){o.castShadow=!o.material.transparent;o.receiveShadow=true;}});
  const light=(color,power,direction,size,softness)=>{
    const d=new T.DirectionalLight(color,power);
    d.position.set(...direction).normalize().multiplyScalar(r*2.2).add(sphere.center);d.target.position.copy(sphere.center);
    if(size){
      d.castShadow=true;d.shadow.mapSize.set(size,size);d.shadow.radius=softness;
      const c=d.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=r*.8;c.far=r*3.6;
      d.shadow.normalBias=r*2/size*1.4;d.shadow.bias=-.0004;
    }
    scene.add(d,d.target);return d;
  };
  light(0xfff0dc,3.5,[keySide*.62,.95,.62],compact?1024:2048,1.6);
  light(0xb4cff2,1.35,[-keySide*.7,.42,-.9],compact?0:1024,2);
  // Low-power shadowed sky lights approximate ambient occlusion in recesses.
  const sky=compact?[[.35,1,-.25],[-.5,.6,.75]]:[[.8,1,.3],[-.5,1,-.6],[-.2,.45,1]];
  for(const direction of sky)light(0xc4d6ec,1.15/sky.length,direction,compact?512:1024,5);
  light(0xaebccb,2.1,[-.3,-1,.5]);
  scene.add(new T.HemisphereLight(0xa8bdd4,0x55565a,.42));
  for(const {p,color=0x6db8ff,power=6,reach=3} of ship.userData.engines??[]){
    const glow=new T.PointLight(color,power,reach,2);glow.position.set(...p);scene.add(glow);
  }
}
