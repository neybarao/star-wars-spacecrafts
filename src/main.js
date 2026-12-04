import './style.css';
import { applyShip, availableShips, currentShip, shipLink } from './ship-archive.js';
applyShip(currentShip);
for(const link of document.querySelectorAll('.ship-switch a')){
  link.href=shipLink(link.dataset.shipId);
  if(link.dataset.shipId===(currentShip?.id??''))link.setAttribute('aria-current','page');
}

const groups = [
  ['Caças e naves icônicas', [
    'Millennium Falcon', 'X-wing', 'TIE Fighter', 'A-wing', 'B-wing', 'Y-wing', 'Jedi Starfighter',
    'Razor Crest', 'Slave I (classe Firespray)', 'Ghost', 'Sith Infiltrator / Scimitar',
  ]],
  ['Naves capitais e estações', [
    'Star Destroyer', 'Super Star Destroyer / Executor', 'Death Star', 'Tantive IV', 'Home One',
    'Invisible Hand', 'Venator-class Star Destroyer',
  ]],
];
const catalog = document.querySelector('#catalog-groups');
for (const [title, ships] of groups) {
  const group = document.createElement('section');
  const heading = document.createElement('h3');
  const list = document.createElement('ul');
  heading.textContent = title;
  for (const ship of ships) {
    const item = document.createElement('li');
    if (availableShips.has(ship)) {
      const id=availableShips.get(ship);
      const link=document.createElement('a');
      link.href=shipLink(id);link.textContent=ship;
      if ((currentShip?.id??'')===id)link.setAttribute('aria-current','page');
      const flag=document.createElement('span');flag.textContent='Explorar 3D ↗';
      item.classList.add('available-ship');item.append(link,flag);
    } else item.textContent=ship;
    list.append(item);
  }
  group.append(heading, list);
  catalog.append(group);
}

const status = document.querySelector('#falcon-status');
import('./falcon-viewer.js')
  .then(({ mountFalcon }) => mountFalcon(currentShip))
  .catch(() => {
    status.textContent = 'Não foi possível carregar o 3D. A ilustração continua disponível.';
  });
