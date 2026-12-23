import { localizePoints, text } from './localization.js';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { configureRenderer, lightShip } from './studio.js';
import { createPhotoMode } from './photo-mode.js';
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
  let active=-1, focus=null, standby=null, stageVisible=true, go=null, photo=null;
  const initial=()=>{
    partPanel.classList.remove('is-active');
    closeDetail.hidden=true;
    label.textContent=text('Arquivo / ','Record / ')+(meta?.serial??'001');
    title.textContent=points.length+text(' partes para inspecionar',' parts to inspect');
    copy.textContent=text('Selecione um ponto no modelo ou escolha uma parte na lista.','Select a marker on the model or choose a part from the list.');
    for(const el of [...buttons,...markers])el.setAttribute('aria-pressed','false');
  };
  const choose=(index,trigger)=>{
    photo?.exit(false);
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
    renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:true});
  } catch {
    status.textContent=text('WebGL 2 indisponível. Explore as partes na lista abaixo.','WebGL 2 is unavailable. Explore the parts in the list below.');
    return;
  }
  const screenRatio=()=>Math.min(devicePixelRatio,1.65);
  renderer.setPixelRatio(screenRatio());
  configureRenderer(renderer);
  renderer.domElement.tabIndex=0;
  renderer.domElement.setAttribute('aria-label',text('Visor 3D: ','3D viewer: ')+shipName+text('. Use as setas para girar.','. Use the arrow keys to rotate.'));
  stage.prepend(renderer.domElement);
  const camera=new T.PerspectiveCamera(34,1,.1,100);
  const scene=new T.Scene();
  const mobile=matchMedia('(max-width: 720px)');
  const ship=buildModel();scene.add(ship);
  lightShip(renderer,scene,ship,{compact:mobile.matches||matchMedia('(pointer: coarse)').matches});
  const orbit=new OrbitControls(camera,renderer.domElement);
  orbit.enablePan=false;orbit.minDistance=meta?.id==='death-star'?5:4;orbit.maxDistance=34;
  // Tall photo formats need more distance to fit a long hull.
  const photoDistance=80;
  const homeView=new T.Vector3(...(meta?.home??[-9.4,7.8,13])), homeTarget=new T.Vector3(...(meta?.target??[0,0,.9]));
  const hero=stage.closest('.hero');
  const fullButton=controlsBar.querySelector('[data-view="fullscreen"]');
  // Sampled hull vertices describe the silhouette better than box corners.
  const bounds=[];
  ship.traverse(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.attributes.position,step=Math.max(1,Math.floor(p.count/260));
    for(let i=0;i<p.count;i+=step)bounds.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
  });
  const fittingCamera=new T.PerspectiveCamera(34,1,.1,100);
  // Fill the free area of the stage from a given direction, whatever the ship.
  const frame=(direction,target)=>{
    const compact=mobile.matches,shot=photo?.active?photo.layout(compact):null;
    const w=shot?shot.aspect:Math.max(1,stage.clientWidth),h=shot?1:Math.max(1,stage.clientHeight);
    const vector=direction.clone().setLength(20),centre=target.clone(),v=new T.Vector3(),slope=Math.tan(fittingCamera.fov*Math.PI/360);
    const wide=shot?.82:compact?.90:.60,tall=shot?.78:compact?.56:.74;
    fittingCamera.aspect=w/h;fittingCamera.updateProjectionMatrix();
    for(let i=0;i<7;i++){
      fittingCamera.position.copy(centre).add(vector);fittingCamera.lookAt(centre);fittingCamera.updateMatrixWorld();
      const low=new T.Vector2(9,9),high=new T.Vector2(-9,-9);
      for(const point of bounds){v.copy(point).project(fittingCamera);low.min(v);high.max(v);}
      const distance=vector.length(),x=(low.x+high.x)/2,y=(low.y+high.y)/2;
      centre.add(new T.Vector3(x*slope*distance*w/h,y*slope*distance,0).applyQuaternion(fittingCamera.quaternion));
      vector.setLength(T.MathUtils.clamp(distance*Math.max((high.x-low.x)/2/wide,(high.y-low.y)/2/tall),shot?orbit.minDistance:9,shot?photoDistance:33));
    }
    return [centre.clone().add(vector),centre];
  };
  const home=()=>frame(homeView.clone().sub(homeTarget),homeTarget);
  const [homePosition,homeCentre]=home();
  camera.position.copy(homePosition);orbit.target.copy(homeCentre);orbit.update();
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
    if(action==='reset'){clear();move(...home());}
    if(action==='top'||action==='rear'){
      clear();
      move(...frame(action==='top'?new T.Vector3(-.01,18,-.04):new T.Vector3(-7,5,-14),homeTarget));
    }
  });
  const keyListener=e=>{
    if(e.key==='Escape'&&photo.active){e.preventDefault();photo.exit();return;}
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
  ship.traverse(x=>{if(x.isMesh&&x.userData.occluder)blockers.push(x);});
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
    renderer.render(scene,camera);if(!photo?.active)layoutMarkers();
    if(go)schedule();
  }
  function schedule(){if(!queued&&!lost&&stageVisible)queued=requestAnimationFrame(render);}
  orbit.addEventListener('change',schedule);
  const resize=()=>{
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    if(photo?.active){
      const shot=photo.layout(mobile.matches);
      camera.aspect=shot.aspect;camera.clearViewOffset();
      renderer.setPixelRatio(screenRatio());
      renderer.setSize(shot.w,shot.h,false);schedule();return;
    }
    camera.aspect=w/h;
    camera.setViewOffset(w,h,mobile.matches?0:-Math.round(w*.15),-Math.round(h*(mobile.matches?.043:.015)),w,h);
    renderer.setSize(w,h,false);schedule();
  };
  const refit=()=>move(...frame(camera.position.clone().sub(orbit.target),orbit.target));
  let beforePhoto=null;
  photo=createPhotoMode({stage,controlsBar,shipName,viewer:{
    enter(){
      clear();
      beforePhoto=go?[go.p,go.t]:[camera.position.clone(),orbit.target.clone()];
      orbit.maxDistance=photoDistance;resize();refit();
    },
    exit(){
      go=null;camera.position.copy(beforePhoto[0]);orbit.target.copy(beforePhoto[1]);
      orbit.maxDistance=34;orbit.update();resize();
    },
    reframe(){resize();refit();},
    layout:resize,
    renderTile(width,height,x,y,w,h){
      if(lost)throw new Error('Graphics context lost');
      if(go){camera.position.copy(go.p);orbit.target.copy(go.t);go=null;orbit.update();}
      // layout() restores the screen size and pixel ratio after the last tile.
      renderer.setPixelRatio(1);renderer.setSize(w,h,false);
      camera.setViewOffset(width,height,x,y,w,h);
      renderer.render(scene,camera);
      return renderer.domElement;
    },
  }});
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{stageVisible=entry.isIntersecting;if(stageVisible)schedule();}).observe(stage);
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;photo.exit(false);stage.classList.remove('has-3d');controlsBar.hidden=true;
    status.textContent=text('O visor perdeu a conexão gráfica. Você ainda pode explorar as partes pela lista.','The viewer lost its graphics connection. You can still explore the parts in the list.');
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    lost=false;renderer.shadowMap.needsUpdate=true;stage.classList.add('has-3d');controlsBar.hidden=false;setInstructions();resize();schedule();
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
