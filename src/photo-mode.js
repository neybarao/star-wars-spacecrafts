import { text } from './localization.js';

const formats={'16:9':[16,9],'1:1':[1,1],'4:5':[4,5],'9:16':[9,16]};
const sizes=[1920,3840];
// Large images are rendered in tiles, so no GPU buffer exceeds this side.
const tileLimit=2048;

export function photoSize(format,longSide){
  const [w,h]=formats[format],unit=longSide/Math.max(w,h);
  return [Math.round(w*unit),Math.round(h*unit)];
}

// Seeded, so the preview and the exported file show the same sky.
function random(seed){
  return ()=>{
    seed=seed+0x6d2b79f5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

function glow(c,x,y,radius,stops){
  const g=c.createRadialGradient(x,y,0,x,y,radius);
  for(const [at,color] of stops)g.addColorStop(at,color);
  c.fillStyle=g;c.fillRect(0,0,c.canvas.width,c.canvas.height);
}

// Fine grain hides the banding that dark 8-bit gradients would show.
function grain(c,w,h){
  const tile=document.createElement('canvas');tile.width=tile.height=256;
  const t=tile.getContext('2d'),data=t.createImageData(256,256),next=random(7);
  for(let i=0;i<data.data.length;i+=4){
    data.data[i]=data.data[i+1]=data.data[i+2]=next()>.5?255:0;
    data.data[i+3]=next()*7;
  }
  t.putImageData(data,0,0);
  c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,w,h);
}

function drawSpace(c,w,h){
  const long=Math.max(w,h),next=random(1977);
  c.fillStyle='#03060a';c.fillRect(0,0,w,h);
  // A diagonal band of faint dust, brighter where stars gather.
  c.save();c.globalCompositeOperation='lighter';
  const spread=()=>(next()+next()+next()-1.5)/1.5;
  for(let i=0;i<46;i++){
    const along=next(),x=along*w,y=h*(.86-along*.72)+spread()*long*.13,r=long*(.05+next()*.15);
    glow(c,x,y,r,[[0,next()>.72?'rgba(120,74,48,.055)':'rgba(48,86,112,.06)'],[1,'rgba(0,0,0,0)']]);
  }
  const tints=['#ffffff','#cfe0ff','#ffe6c8','#a9c8ff'];
  for(let i=0;i<2600;i++){
    const inBand=next()<.55,x=next(),y=inBand?.86-x*.72+spread()*.2*long/h:next();
    const power=next()**7,r=long*(.00022+power*.00085);
    c.globalAlpha=.16+next()*.34+power*.5;c.fillStyle=tints[Math.floor(next()*tints.length)];
    c.beginPath();c.arc(x*w,y*h,r,0,Math.PI*2);c.fill();
  }
  c.restore();
  // Planet limb, lit from the same upper-left side as the ship.
  const r=long*.62,x=w*.5+long*.34,y=h+r*.74;
  c.save();
  glow(c,x,y,r*1.07,[[0,'rgba(92,158,190,0)'],[.93,'rgba(92,158,190,0)'],[.936,'rgba(120,186,214,.30)'],[.955,'rgba(70,132,166,.10)'],[1,'rgba(50,100,130,0)']]);
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
  c.fillStyle='#04080d';c.fillRect(0,0,w,h);
  glow(c,x-r*.32,y-r*.92,r*.9,[[0,'rgba(104,150,170,.62)'],[.3,'rgba(48,84,104,.42)'],[1,'rgba(4,8,13,0)']]);
  glow(c,x,y,r,[[0,'rgba(0,0,0,.5)'],[.9,'rgba(0,0,0,.28)'],[.985,'rgba(120,190,216,.10)'],[1,'rgba(168,220,238,.42)']]);
  c.restore();
}

function drawStudio(c,w,h){
  const long=Math.max(w,h);
  c.fillStyle='#15181b';c.fillRect(0,0,w,h);
  glow(c,w*.46,h*.42,long*.62,[[0,'#596067'],[.38,'#3b4146'],[1,'rgba(21,24,27,0)']]);
}

function drawTerminal(c,w,h){
  const long=Math.max(w,h),step=long/24,line=Math.max(1,long/1920);
  c.fillStyle='#101e2b';c.fillRect(0,0,w,h);
  c.strokeStyle='#1b303e';c.lineWidth=line;c.beginPath();
  for(let x=w/2%step;x<w;x+=step){c.moveTo(x,0);c.lineTo(x,h);}
  for(let y=h/2%step;y<h;y+=step){c.moveTo(0,y);c.lineTo(w,y);}
  c.stroke();
  const inset=long*.025,arm=long*.02;
  c.strokeStyle='#9ad2dc';c.lineWidth=line*1.5;c.beginPath();
  for(const [x,sx] of [[inset,1],[w-inset,-1]])for(const [y,sy] of [[inset,1],[h-inset,-1]]){
    c.moveTo(x+sx*arm,y);c.lineTo(x,y);c.lineTo(x,y+sy*arm);
  }
  c.stroke();
}

const backdrops={
  transparent:{label:text('Transparente','Transparent')},
  space:{label:text('Espaço','Space'),draw:drawSpace},
  studio:{label:text('Estúdio','Studio'),draw:drawStudio},
  terminal:{label:'Terminal',draw:drawTerminal},
};

function drawBackdrop(canvas,id){
  const c=canvas.getContext('2d'),{width:w,height:h}=canvas,draw=backdrops[id].draw;
  c.clearRect(0,0,w,h);
  if(draw){draw(c,w,h);grain(c,w,h);}
}

const slug=name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

function choices(name,legend,options,selected){
  const field=document.createElement('fieldset');field.name=name;
  const caption=document.createElement('legend');
  caption.textContent=legend;field.append(caption);
  for(const [value,label] of options){
    const item=document.createElement('label'),input=document.createElement('input'),face=document.createElement('span');
    input.type='radio';input.name=name;input.value=value;input.checked=value===selected;
    face.textContent=label;item.append(input,face);field.append(item);
  }
  return field;
}

// `viewer` supplies the camera work: enter(), exit(), reframe(), layout() and
// renderTile(width, height, x, y, w, h), which returns the freshly drawn canvas.
export function createPhotoMode({stage,controlsBar,shipName,viewer}){
  const hero=stage.closest('.hero');
  const state={background:'transparent',format:'16:9',size:String(sizes[1])};
  let active=false,busy=false;

  const button=document.createElement('button');
  button.type='button';button.className='photo-toggle';button.textContent=text('Modo foto','Photo mode');
  button.setAttribute('aria-pressed','false');controlsBar.append(button);

  const backdrop=document.createElement('canvas');
  backdrop.className='photo-backdrop';backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');
  stage.prepend(backdrop);

  const panel=document.createElement('form');
  panel.className='photo-panel';panel.hidden=true;panel.setAttribute('aria-labelledby','photo-title');
  const heading=document.createElement('h2');heading.id='photo-title';heading.textContent=text('Modo foto','Photo mode');
  const close=document.createElement('button');
  close.type='button';close.className='part-close';close.textContent='×';close.setAttribute('aria-label',text('Sair do modo foto','Exit photo mode'));
  const save=document.createElement('button');save.type='submit';save.className='photo-save';save.textContent=text('Baixar PNG','Download PNG');
  const note=document.createElement('p');note.className='photo-note';note.setAttribute('role','status');
  panel.append(heading,close,
    choices('background',text('Fundo','Background'),Object.entries(backdrops).map(([id,{label}])=>[id,label]),state.background),
    choices('format',text('Formato','Format'),Object.keys(formats).map(id=>[id,id]),state.format),
    choices('size',text('Tamanho','Size'),sizes.map(side=>[String(side),side+' px']),state.size),
    save,note);
  hero.querySelector('.plate').append(panel);

  const pixels=()=>photoSize(state.format,Number(state.size));
  const describe=()=>{note.textContent=pixels().join(' × ')+' px';};

  // Largest frame of the chosen format in the area the panel leaves free.
  function layout(compact){
    const outer=stage.getBoundingClientRect(),inner=panel.getBoundingClientRect(),bar=controlsBar.getBoundingClientRect();
    const gap=compact?10:24,left=compact?gap:inner.right-outer.left+gap,top=gap;
    const right=compact?outer.width-gap:bar.right-outer.left,bottom=(compact?inner.top:bar.top)-outer.top-gap;
    const [rw,rh]=formats[state.format],scale=Math.max(1,Math.min((right-left)/rw,(bottom-top)/rh));
    const w=Math.round(rw*scale),h=Math.round(rh*scale);
    const place={left:(left+right-w)/2,top:(top+bottom-h)/2,width:w,height:h};
    for(const [key,value] of Object.entries(place))stage.style.setProperty('--photo-'+key,Math.round(value)+'px');
    const ratio=Math.min(devicePixelRatio,2);
    const bw=Math.round(w*ratio),bh=Math.round(h*ratio);
    if(backdrop.width!==bw||backdrop.height!==bh||backdrop.dataset.drawn!==state.background){
      backdrop.width=bw;backdrop.height=bh;backdrop.dataset.drawn=state.background;drawBackdrop(backdrop,state.background);
    }
    return {w,h,aspect:rw/rh};
  }

  function open(){
    if(active)return;
    active=true;hero.classList.add('is-photo');panel.hidden=backdrop.hidden=false;
    button.setAttribute('aria-pressed','true');describe();viewer.enter();
    panel.querySelector('input:checked').focus({preventScroll:true});
  }
  function exit(returnFocus=true){
    if(!active)return;
    active=false;hero.classList.remove('is-photo');panel.hidden=backdrop.hidden=true;
    button.setAttribute('aria-pressed','false');viewer.exit();
    if(returnFocus)button.focus({preventScroll:true});
  }

  async function download(){
    const [width,height]=pixels(),background=state.background;
    const image=document.createElement('canvas');image.width=width;image.height=height;
    const c=image.getContext('2d');
    if(!c)throw new Error('2D canvas unavailable');
    drawBackdrop(image,background);
    const cols=Math.ceil(width/tileLimit),rows=Math.ceil(height/tileLimit),w=width/cols,h=height/rows;
    try{
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        c.drawImage(viewer.renderTile(width,height,col*w,row*h,w,h),col*w,row*h,w,h);
      }
    }finally{viewer.layout();}
    const blob=await new Promise(resolve=>image.toBlob(resolve,'image/png'));
    image.width=image.height=0;
    if(!blob)throw new Error('PNG encoding failed');
    const link=document.createElement('a'),url=URL.createObjectURL(blob);
    link.href=url;link.download=['starship-archive',slug(shipName),slug(backdrops[background].label),width+'x'+height].join('-')+'.png';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }

  button.addEventListener('click',()=>active?exit():open());
  close.addEventListener('click',()=>exit());
  panel.addEventListener('change',e=>{
    state[e.target.name]=e.target.value;describe();
    if(e.target.name==='format')viewer.reframe();
    else if(e.target.name==='background')viewer.layout();
  });
  panel.addEventListener('submit',async e=>{
    e.preventDefault();
    if(busy)return;
    busy=true;save.setAttribute('aria-disabled','true');note.textContent=text('Gerando a imagem…','Rendering the image…');
    // Let the message paint before the render blocks the page.
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve)));
    try{
      await download();
      note.textContent=text('PNG gerado: ','PNG ready: ')+pixels().join(' × ')+' px';
    }catch{
      note.textContent=text('Não foi possível gerar a imagem. Tente o tamanho menor.','Could not create the image. Try the smaller size.');
    }finally{busy=false;save.removeAttribute('aria-disabled');}
  });
  return {get active(){return active;},layout,exit};
}
