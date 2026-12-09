import { localizePoints, text } from './localization.js';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildFalcon, points as falconPoints } from './falcon-model.js';

export async function mountFalcon(meta=null) {
  let buildModel=buildFalcon,points=falconPoints;
  if(meta?.build){
    buildModel=meta.build;points=meta.points;
  }else if(meta){
    const fighters=await import('./fighter-models.js');
    [buildModel,points]=meta.id==='x-wing'?[fighters.buildXWing,fighters.xWingPoints]:[fighters.buildTIE,fighters.tiePoints];
  }
  points=localizePoints(meta?.id,points);
  const shipName=meta?.name??'Millennium Falcon';
  const stage=document.querySelector('[data-falcon-stage]'), overlay=stage.querySelector('.falcon-markers');
  const status=document.querySelector('#falcon-status'), controlsBar=document.querySelector('.falcon-controls');
  const list=document.querySelector('.part-list'), partPanel=document.querySelector('.part-panel');
  const title=document.querySelector('#part-title'), copy=document.querySelector('#part-copy'), label=document.querySelector('#part-label');
  const closeDetail=partPanel.querySelector('.part-close');
  let lastTrigger=null;
  list.setAttribute('aria-label',text('Partes: ','Parts: ')+shipName);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const markers=[], buttons=[];
  let active=-1, focus=null, standby=null, stageVisible=true, go=null;
  const initial=()=>{
    partPanel.classList.remove('is-active');
    closeDetail.hidden=true;
    label.textContent=text('Arquivo / ','Record / ')+(meta?.serial??'001');
    title.textContent=points.length+text(' partes para inspecionar',' parts to inspect');
    copy.textContent=text('Selecione um ponto no modelo ou escolha uma parte na lista.','Select a marker on the model or choose a part from the list.');
    for(const el of [...buttons,...markers])el.setAttribute('aria-pressed','false');
  };
  const choose=(index,trigger)=>{
    if(active===index){clear(true);return;}
    if(active===-1 && standby)standby();
    active=index;lastTrigger=trigger;
    const data=points[index];
    label.textContent=String(index+1).padStart(2,'0')+' / '+String(points.length).padStart(2,'0');
    partPanel.classList.add('is-active');
    closeDetail.hidden=false;
    title.textContent=data.title;
    copy.textContent=data.body;
    buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    markers.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    if(focus)focus(index);
  };
  let restore=null;
  function clear(returnToPrevious=false){
    if(active===-1)return;
    active=-1;initial();if(returnToPrevious&&restore)restore();
  }
  closeDetail.addEventListener('click',()=>{
    const target=lastTrigger&&!lastTrigger.hidden?lastTrigger:(stage.querySelector('canvas')??buttons[active]);
    clear(true);target?.focus({preventScroll:true});
  });
  points.forEach((p,i)=>{
    const el=document.createElement('button');el.type='button';el.textContent=p.title;
    el.setAttribute('aria-controls',partPanel.id='falcon-part-details');
    el.addEventListener('click',()=>choose(i,el));buttons.push(el);list.append(el);
  });
  initial();
  let renderer;
  try {
    renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:true,preserveDrawingBuffer:true});
  } catch {
    status.textContent=text('WebGL 2 indisponível. Explore as partes na lista abaixo.','WebGL 2 is unavailable. Explore the parts in the list below.');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.07;
  renderer.domElement.tabIndex=0;
  renderer.domElement.setAttribute('aria-label',text('Visor 3D: ','3D viewer: ')+shipName+text('. Use as setas para girar.','. Use the arrow keys to rotate.'));
  stage.prepend(renderer.domElement);
  const camera=new T.PerspectiveCamera(34,1,.1,100);
  const scene=new T.Scene();
  // Pre-filtered studio reflection for glass/metal, without a visible HDRI background.
  const room=new RoomEnvironment(), pmrem=new T.PMREMGenerator(renderer);
  const studio=pmrem.fromScene(room,.045);
  scene.environment=studio.texture;scene.environmentIntensity=.33;
  room.dispose();pmrem.dispose();
  const ship=buildModel();scene.add(ship);
  scene.add(new T.HemisphereLight(0xbfd6f2,0x4e4844,1.28));
  const key=new T.DirectionalLight(0xeaf3ff,2.50);key.position.set(3,8,5);scene.add(key);
  const rim=new T.DirectionalLight(0xffe5cb,1.55);rim.position.set(-5,3,-5);scene.add(rim);
  const fill=new T.DirectionalLight(0x8dbaff,.80);fill.position.set(2,-5,-3);scene.add(fill);
  const engineLight=new T.PointLight(0x50aaff,13,4.2,2);engineLight.position.set(0,-.13,-3.81);scene.add(engineLight);
  const orbit=new OrbitControls(camera,renderer.domElement);
  orbit.enablePan=false;orbit.minDistance=meta?.id==='death-star'?5:4;orbit.maxDistance=34;
  const homeView=new T.Vector3(...(meta?.home??[10,9,13])), homeTarget=new T.Vector3(...(meta?.target??[.18,0,.52]));
  const mobile=matchMedia('(max-width: 720px)');
  const hero=stage.closest('.hero');
  const fullButton=controlsBar.querySelector('[data-view="fullscreen"]');
  const box=new T.Box3().setFromObject(ship);
  const bounds=[];
  if(meta?.id==='death-star'){
    // A bounding cube overestimates the projection of a spherical station.
    const center=box.getCenter(new T.Vector3()),radius=box.getSize(new T.Vector3()).x*.50;
    for(let row=0;row<=14;row++)for(let col=0;col<24;col++){
      bounds.push(new T.Vector3().setFromSphericalCoords(radius,Math.PI*row/14,Math.PI*2*col/24).add(center));
    }
  }else{
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])bounds.push(new T.Vector3(x,y,z));
  }
  const fittingCamera=new T.PerspectiveCamera(34,1,.1,100);
  const fit=(position,target)=>{
    if(!meta?.build)return position;
    const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
    const vector=position.clone().sub(target);
    fittingCamera.aspect=w/h;
    fittingCamera.setViewOffset(w,h,mobile.matches?0:-Math.round(w*.15),-Math.round(h*(mobile.matches?.043:.015)),w,h);
    const center=new T.Vector3(),v=new T.Vector3();
    for(let i=0;i<4;i++){
      fittingCamera.position.copy(target).add(vector);fittingCamera.lookAt(target);
      fittingCamera.updateMatrixWorld();
      center.copy(target).project(fittingCamera);
      let factor=1;
      for(const point of bounds){
        v.copy(point).project(fittingCamera);
        factor=Math.max(factor,Math.abs(v.x-center.x)/(mobile.matches?.85:.61),Math.abs(v.y-center.y)/(mobile.matches?.62:.76));
      }
      if(factor<=1.02)break;
      vector.multiplyScalar(Math.min(factor*1.01,1.45));
    }
    return vector.clampLength(11,32).add(target);
  };
  const home=()=>fit(homeView.clone().sub(homeTarget).multiplyScalar(mobile.matches?Math.max(1.16,Math.min(1.55,.84/Math.max(.5,stage.clientWidth/stage.clientHeight))):.77).add(homeTarget),homeTarget);
  camera.position.copy(home());orbit.target.copy(homeTarget);orbit.update();
  // Intercept before OrbitControls sees any wheel event without cancelling
  // the browser default: wheel and trackpad scroll must move the page.
  stage.addEventListener('wheel',e=>e.stopPropagation(),{capture:true,passive:true});
  renderer.domElement.style.touchAction='pan-y';
  orbit.addEventListener('start',()=>{go=null;});
  const anchorVectors=points.map(p=>new T.Vector3(...p.anchor));
  points.forEach((p,i)=>{
    const el=document.createElement('button');el.type='button';el.className='hotspot';
    el.textContent=String(i+1).padStart(2,'0');el.title=p.title;
    el.setAttribute('aria-label',p.title);el.setAttribute('aria-pressed','false');
    el.addEventListener('click',()=>choose(i,el));overlay.append(el);markers.push(el);
    el.addEventListener('blur',()=>schedule());
  });
  const move=(p,t)=>{
    if(reduced.matches){go=null;camera.position.copy(p);orbit.target.copy(t);orbit.update();}
    else go={from:camera.position.clone(),targetFrom:orbit.target.clone(),p,t,start:performance.now()};
    schedule();
  };
  focus=i=>{
    const a=anchorVectors[i];
    const offset=new T.Vector3(...points[i].offset).multiplyScalar(mobile.matches?1.3:1.08);
    move(a.clone().add(offset),a.clone().multiplyScalar(.84));
  };
  let prior=null;
  standby=()=>{prior=[camera.position.clone(),orbit.target.clone()];};
  restore=()=>{if(prior)move(...prior);};
  const zoom=factor=>{
    const direction=camera.position.clone().sub(orbit.target);
    direction.setLength(T.MathUtils.clamp(direction.length()*factor,orbit.minDistance,orbit.maxDistance));
    move(orbit.target.clone().add(direction),orbit.target.clone());
  };
  controlsBar.addEventListener('click',e=>{
    const action=e.target.closest('[data-view]')?.dataset.view;
    if(action==='fullscreen'){
      const op=document.fullscreenElement?document.exitFullscreen?.():hero.requestFullscreen?.();
      op?.catch(()=>{status.textContent=text('O navegador não abriu a tela cheia. O visor continua disponível nesta página.','Full screen did not open. The 3D viewer is still available on this page.');});
    }
    if(action==='in')zoom(.83);
    if(action==='out')zoom(1.2);
    if(action==='reset'){clear();move(home(),homeTarget.clone());}
    if(action==='top'||action==='rear'){
      clear();
      const target=homeTarget.clone();
      const pos=action==='top'?new T.Vector3(.01,18,-.04):new T.Vector3(7,5,-14);
      if(mobile.matches)pos.multiplyScalar(1.18);
      move(fit(pos,target),target);
    }
  });
  const keyListener=e=>{
    if(e.key==='Escape'&&active!==-1){e.preventDefault();clear(true);return;}
    if(e.target!==renderer.domElement)return;
    const steps={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]};
    if(!steps[e.key])return;
    e.preventDefault();
    const [theta,phi]=steps[e.key], dir=camera.position.clone().sub(orbit.target);
    const s=new T.Spherical().setFromVector3(dir);
    s.theta+=theta;s.phi+=phi;s.makeSafe();
    move(orbit.target.clone().add(new T.Vector3().setFromSpherical(s)),orbit.target.clone());
  };
  stage.closest('main').addEventListener('keydown',keyListener);
  const ray=new T.Raycaster(), dir=new T.Vector3(), projected=new T.Vector3();
  // Test visibility only against substantial hull pieces, not tiny detailing.
  const blockers=[];
  ship.traverse(x=>{if(x.isMesh&&(x.userData.occluder||x.userData.occludesHotspots||['LatheGeometry','ExtrudeGeometry','SphereGeometry'].includes(x.geometry.type)))blockers.push(x);});
  scene.updateMatrixWorld(true);
  function layoutMarkers(){
    const w=stage.clientWidth,h=stage.clientHeight;
    markers.forEach((el,i)=>{
      const p=anchorVectors[i],distance=dir.copy(p).sub(camera.position).length();
      ray.set(camera.position,dir.normalize());
      const hit=ray.intersectObjects(blockers,false)[0];
      projected.copy(p).project(camera);
      const clipped=projected.z>1||projected.z<-1||Math.abs(projected.x)>.92||Math.abs(projected.y)>.89;
      const hidden=clipped||Boolean(hit&&hit.distance<distance-.19);
      el.hidden=hidden&&el!==document.activeElement;
      el.style.left=((projected.x*.5+.5)*w)+'px';
      el.style.top=((.5-projected.y*.5)*h)+'px';
    });
  }
  let queued=0,lost=false;
  function render(time){
    queued=0;if(lost||!stageVisible)return;
    if(go){
      const progress=Math.min(1,(time-go.start)/360), eased=1-Math.pow(1-Math.max(0,progress),3);
      camera.position.lerpVectors(go.from,go.p,eased);
      orbit.target.lerpVectors(go.targetFrom,go.t,eased);orbit.update();
      if(progress>=1)go=null;
    }
    renderer.render(scene,camera);layoutMarkers();
    if(go)schedule();
  }
  function schedule(){if(!queued&&!lost&&stageVisible)queued=requestAnimationFrame(render);}
  orbit.addEventListener('change',schedule);
  const resize=()=>{
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;
    camera.setViewOffset(w,h,mobile.matches?0:-Math.round(w*.15),-Math.round(h*(mobile.matches?.043:.015)),w,h);
    renderer.setSize(w,h,false);schedule();
  };
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{stageVisible=entry.isIntersecting;if(stageVisible)schedule();}).observe(stage);
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;stage.classList.remove('has-3d');controlsBar.hidden=true;
    status.textContent=text('O visor perdeu a conexão gráfica. Você ainda pode explorar as partes pela lista.','The viewer lost its graphics connection. You can still explore the parts in the list.');
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    lost=false;stage.classList.add('has-3d');controlsBar.hidden=false;setInstructions();resize();schedule();
  });
  function setInstructions(){status.textContent=text('Arraste para girar · Use + e − para zoom · Selecione um ponto para inspecionar','Drag to rotate · Use + or − to zoom · Select a marker to inspect');}
  fullButton.hidden=!document.fullscreenEnabled||typeof hero.requestFullscreen!=='function';
  document.addEventListener('fullscreenchange',()=>{
    const isFull=document.fullscreenElement===hero;
    fullButton.textContent=isFull?text('Sair da tela cheia','Exit full screen'):text('Tela cheia','Full screen');
    fullButton.setAttribute('aria-pressed',String(isFull));
    renderer.domElement.style.touchAction=isFull?'none':'pan-y';resize();
  });
  stage.classList.add('has-3d');controlsBar.hidden=false;setInstructions();resize();schedule();
}
