import { fallbackPoster, loadFleetEntry } from './ship-registry.js';

const archive = {
  'x-wing':{
    id:'x-wing', name:'X-wing', serial:'002', short:'X-WING',
    rowLabel:'X-wing', type:'T-65', length:'13,4 m', context:['Facção','Aliança Rebelde'],
    summary:'O caça da Aliança Rebelde que Luke Skywalker pilotou na batalha da primeira Estrela da Morte.',
    official:'https://www.starwars.com/databank/x-wing-starfighter/',
    home:[9,5,15], target:[0,0,.24],
    story:['O caça da Aliança Rebelde',[
      ['01 / Função','Um caça versátil','O X-wing combina velocidade e capacidade de combate. O hiperdrive permite que ele faça viagens de longa distância.'],
      ['02 / Episódio IV','A batalha de Yavin','Luke Skywalker pilotou um X-wing no ataque que destruiu a primeira Estrela da Morte.'],
      ['03 / Curiosidade','Copiloto astromecânico','O caça leva um droide astromecânico além do piloto. R2-D2 acompanhou Luke na batalha.'],
    ]],
    poster:'<g fill="#29333e" stroke="#a9b8c1" stroke-width="2"><path d="M219 102l11-39 11 39 9 49 102 52v27l-104-25-3 70h-30l-3-70-104 25v-27l102-52z"/><path d="M108 196v44m244-44v44M194 167v51m72-51v51" fill="none" stroke="#e4b56a"/><path d="M224 127h12l5 30h-22z" fill="#121a23"/></g>',
  },
  'tie-fighter':{
    id:'tie-fighter',name:'TIE Fighter',serial:'003',short:'TIE FIGHTER',
    rowLabel:'TIE Fighter',type:'TIE/ln',length:'8,99 m',context:['Facção','Império Galáctico'],
    summary:'O caça monoposto da frota imperial, com cabine esférica entre dois painéis hexagonais.',
    official:'https://www.starwars.com/databank/tie-fighter/',
    home:[8.8,4.8,18.7],target:[0,0,0],
    story:['O símbolo da frota imperial',[
      ['01 / Função','Caça de curto alcance','O TIE Fighter foi projetado para combates rápidos e operava a partir de Destróieres Estelares e estações imperiais.'],
      ['02 / Trilogia original','Do outro lado do visor','Visto em Uma Nova Esperança, o caça é a contraparte imperial dos esquadrões rebeldes de X-wings.'],
      ['03 / Curiosidade','Uma família de naves','O modelo deu origem a variantes como o TIE Interceptor, de pontas angulares, e o TIE Bomber, de fuselagem dupla.'],
    ]],
    poster:'<g fill="#202a34" stroke="#a9b8c1" stroke-width="2"><path d="M100 64l27 32v169l-27 30-25-30V96zM360 64l25 32v169l-25 30-27-30V96z"/><path d="M124 170h212v17H124z"/><circle cx="230" cy="179" r="58"/><circle cx="230" cy="179" r="33" fill="#101923"/><path d="M230 145v68m-34-34h68m-58-24 48 48m0-48-48 48" fill="none" stroke="#e4b56a"/></g>',
  },
};

export async function loadShip(id){
  if(!id)return null;
  if(Object.hasOwn(archive,id))return archive[id];
  return loadFleetEntry(id);
}
export function shipLink(id){return import.meta.env.BASE_URL+(id?'?nave='+encodeURIComponent(id):'');}

export function applyShip(ship){
  if(!ship)return;
  const get=s=>document.querySelector(s);
  const write=(s,value)=>{const el=get(s);if(el)el.textContent=value;};
  const head=get('#falcon-title');
  head.replaceChildren(document.createTextNode(ship.name));
  head.classList.toggle('archive-long-title',ship.name.length>13);
  const dot=document.createElement('span');dot.textContent='.';head.append(dot);
  document.title=ship.name+' · Starship Archive';
  get('meta[name="description"]').content=ship.summary;
  write('.system-rail span:first-child','Ficha '+ship.serial+' / 018');
  write('.system-rail .record-note','Registro externo / '+ship.short);
  write('.dossier-label','Arquivo de bordo / '+ship.serial);
  write('.lede',ship.summary);
  write('.stats div:nth-child(1) dd',ship.type);
  write('.stats div:nth-child(2) dt',ship.sizeLabel??'Comprimento');
  write('.stats div:nth-child(2) dd',ship.length);
  write('.stats div:nth-child(3) dt',ship.context[0]);
  write('.stats div:nth-child(3) dd',ship.context[1]);
  get('.reference').href=ship.official;
  write('.plate-top span:last-child',ship.short+' / '+ship.serial);
  write('#inspection-title','Explore: '+ship.name);
  const poster=get('.falcon-poster');
  poster.innerHTML='<title id="diagram-title">Silhueta esquemática: '+ship.name+'</title>'+(ship.poster||fallbackPoster(ship.id));
  const [heading,rows]=ship.story;
  write('#chronicle-title',heading);
  document.querySelectorAll('.chronicle-grid article').forEach((item,i)=>{
    const [tag,title,copy]=rows[i];
    [item.querySelector('.eyebrow'),item.querySelector('h3'),item.querySelector('p:last-child')].forEach((el,j)=>{el.textContent=[tag,title,copy][j];});
  });
  const source=get('.chronicle-sources a:first-child');source.href=ship.official;source.textContent='Databank oficial ↗';
  get('.chronicle-sources a:last-child').remove();
}
