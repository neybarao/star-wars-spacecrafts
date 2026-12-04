import './style.css';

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
    item.textContent = ship;
    if (ship === 'Millennium Falcon') {
      const flag = document.createElement('span');
      flag.textContent = 'Nave piloto';
      item.append(flag);
    }
    list.append(item);
  }
  group.append(heading, list);
  catalog.append(group);
}

const status = document.querySelector('#falcon-status');
import('./falcon-viewer.js')
  .then(({ mountFalcon }) => mountFalcon())
  .catch(() => {
    status.textContent = 'Não foi possível carregar o 3D. A ilustração continua disponível.';
  });
