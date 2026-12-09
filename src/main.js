import './style.css';
import { applyShip, loadShip, shipLink } from './ship-archive.js';
import { english, localizeGroups, localizeShell, localizeShip, text } from './localization.js';
import { archiveGroups, selectShipFrom } from './ship-registry.js';

const selectedId=selectShipFrom(location.search);
localizeShell(selectedId);
const groups=localizeGroups(archiveGroups);
const catalog=document.querySelector('#catalog-groups');
const picker=document.querySelector('.ship-picker');
const select=picker.querySelector('select');
select.replaceChildren();
picker.action=import.meta.env.BASE_URL;
if(english){
  const input=document.createElement('input');
  input.type='hidden';input.name='lang';input.value='en';picker.append(input);
}
const sequence=groups.flatMap(([,ships])=>ships);
const selectedIndex=sequence.findIndex(([id])=>id===selectedId);
for(const [name,ships] of groups){
  const options=document.createElement('optgroup');options.label=name;
  const group=document.createElement('section');
  const heading=document.createElement('h3');heading.textContent=name;
  const list=document.createElement('ul');
  for(const [id,label,short] of ships){
    const option=new Option(short??label,id,false,id===selectedId);
    options.append(option);
    const item=document.createElement('li');item.className='available-ship';
    const link=document.createElement('a');link.href=shipLink(id);
    const serial=document.createElement('span');serial.className='catalog-id';serial.textContent=String(sequence.findIndex(([key])=>key===id)+1).padStart(3,'0');serial.setAttribute('aria-hidden','true');
    link.append(serial,document.createTextNode(label));
    if(id===selectedId)link.setAttribute('aria-current','page');
    const flag=document.createElement('span');flag.className='catalog-action';flag.textContent=text('Explorar 3D ↗','Explore 3D ↗');flag.setAttribute('aria-hidden','true');
    link.append(flag);item.append(link);list.append(item);
  }
  select.append(options);
  group.append(heading,list);catalog.append(group);
}
for(const [direction,inc] of [['previous',-1],['next',1]]){
  const [id,label]=sequence[(selectedIndex+inc+sequence.length)%sequence.length];
  const link=document.querySelector('[data-ship-step="'+direction+'"]');
  link.href=shipLink(id);
  link.setAttribute('aria-label',(inc<0?text('Nave anterior: ','Previous ship: '):text('Próxima nave: ','Next ship: '))+label);
  link.title=label;
}
const status=document.querySelector('#falcon-status');
if(selectedId){
  document.querySelector('.hero').classList.add('ship-loading');
  document.querySelector('#falcon-title').textContent=sequence[selectedIndex][1];
}
Promise.all([loadShip(selectedId),import('./falcon-viewer.js')])
  .then(([meta,{mountFalcon}])=>{
    const localized=localizeShip(meta);
    applyShip(localized);
    document.querySelector('.hero').classList.remove('ship-loading');
    return mountFalcon(localized);
  })
  .catch(()=>{
    status.textContent=text('Não foi possível carregar o 3D desta nave. Recarregue a página para tentar novamente.','Could not load this ship’s 3D model. Reload the page to try again.');
  });
