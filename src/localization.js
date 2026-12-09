import { englishDossiers } from './english-dossiers.js';

export const english = new URLSearchParams(globalThis.location?.search).get('lang') === 'en';
export const text = (pt, en) => english ? en : pt;

export function archiveQuery(id, inEnglish = english) {
  const params = new URLSearchParams();
  if (id) params.set('nave', id);
  if (inEnglish) params.set('lang', 'en');
  return params.size ? '?' + params : '';
}

const shell = [
  ['.brand small','Spacecraft archive'],
  ['.archive-nav a[href="#nave"]','Viewer'],
  ['.archive-nav a[href="#chronicle-title"]','History'],
  ['.archive-nav a[href="#indice"]','Index ↗'],
  ['.system-rail > span:first-child','Record 001 / 018'],
  ['.record-note','External record / Falcon'],
  ['label[for="ship-select"]','Choose a spacecraft'],
  ['.ship-picker button','Open'],
  ['.plate-top span:first-child','Hull scanner'],
  ['.plate-top span:last-child','Falcon / Ep. IV'],
  ['.dossier-label .dossier-copy','Flight record'],
  ['.intro .lede',englishDossiers.falcon[0]],
  ['.stats > div:nth-child(1) dt','Class'],
  ['.stats > div:nth-child(2) dt','Length'],
  ['.stats > div:nth-child(2) dd','34.75 m'],
  ['.stats > div:nth-child(3) dt','Origin'],
  ['.intro .reference','View official entry ↗'],
  ['#diagram-title','Top-view schematic of the Millennium Falcon'],
  ['#falcon-status','Loading the 3D viewer…'],
  ['.controls-label','Camera'],
  ['[data-view="reset"]','Reset view'],
  ['[data-view="top"]','Top view'],
  ['[data-view="rear"]','Rear view'],
  ['[data-view="fullscreen"]','Full screen'],
  ['.inspection .section-index','01 / Anatomy'],
  ['#inspection-title','Explore the Falcon'],
  ['.chronicle .section-index','02 / Flight history'],
  ['.chronicle-sources a:first-child','Falcon Databank ↗'],
  ['.catalog .section-index','03 / Spacecraft catalog'],
  ['#catalog-title','Spacecraft index'],
  ['.catalog-note','Explore 18 spacecraft and stations. Each entry includes a 3D model and inspection points.'],
  ['footer span:last-child','An independent, unofficial fan experiment.'],
];

const aria = [
  ['.archive-nav','Archive navigation'],
  ['.system-rail','Record identification'],
  ['.ship-switch','Choose a spacecraft in the archive'],
  ['[data-view="in"]','Zoom in'],
  ['[data-view="out"]','Zoom out'],
  ['.falcon-controls','Scanner controls'],
  ['.part-close','Close inspection'],
  ['.part-list','Millennium Falcon parts'],
];

export function writeStory([heading, rows]) {
  document.querySelector('#chronicle-title').textContent = heading;
  document.querySelectorAll('.chronicle-grid article').forEach((item, i) => {
    const [tag, title, copy] = rows[i];
    item.querySelector('.eyebrow').textContent = tag;
    item.querySelector('h3').textContent = title;
    item.querySelector('p:last-child').textContent = copy;
  });
}

function storyFor(key) {
  const [, heading, rows] = englishDossiers[key];
  return [heading, rows.map(([tag, title, copy], i) => ['0' + (i+1) + ' / ' + tag, title, copy])];
}

export function localizeShell(id) {
  const switcher = document.querySelector('.language-switch');
  for (const link of switcher.querySelectorAll('a')) {
    const inEnglish = link.hreflang === 'en';
    link.href = import.meta.env.BASE_URL + archiveQuery(id, inEnglish) + location.hash;
    if (inEnglish === english) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  if (!english) return;
  document.documentElement.lang = 'en';
  document.title = 'Starship Archive · Spacecraft atlas';
  document.querySelector('meta[name="description"]').content = 'An unofficial visual atlas of Star Wars spacecraft.';
  document.querySelector('.brand').href = import.meta.env.BASE_URL + archiveQuery('');
  for (const [selector, value] of shell) {
    const el = document.querySelector(selector);
    // Keep the scanner status square and decorative navigation arrow.
    if (selector === '.plate-top span:first-child') el.lastChild.textContent = ' ' + value;
    else if (selector === '.archive-nav a[href="#indice"]') el.firstChild.textContent = 'Index ';
    else el.textContent = value;
  }
  for (const [selector, value] of aria) document.querySelector(selector).setAttribute('aria-label', value);
  switcher.setAttribute('aria-label', 'Language');
  writeStory(storyFor('falcon'));
}

export function localizeGroups(groups) {
  if (!english) return groups;
  return groups.map(([, ships], i) => [
    ['Fighters and iconic ships','Capital ships and stations'][i],
    ships.map(row => row[0] === 'slave-i' ? [row[0], 'Slave I (Firespray class)', row[2]]
      : row[0] === 'death-star' ? [row[0], 'Death Star'] : row),
  ]);
}

const names = {'star-destroyer':'Imperial Star Destroyer','death-star':'Death Star'};
const short = {'y-wing':'Y-WING / REBEL','jedi-starfighter':'DELTA-7 / JEDI ORDER','death-star':'DEATH STAR I',venator:'VENATOR CLASS'};
const terms = {
  'Caça interceptador':'Interceptor', 'Caça pesado':'Heavy fighter', 'Caça-bombardeiro':'Fighter-bomber',
  'Caça da Ordem Jedi':'Jedi starfighter', 'Patrulha':'Patrol craft','Infiltrador Sith':'Sith Infiltrator',
  'Classe Imperial':'Imperial class', 'Superdestróier':'Super Star Destroyer','Estação de batalha':'Battle station',
  'Cruzador de ataque':'Attack cruiser','Corveta':'Corvette','Cruzador Mon Calamari':'Mon Calamari cruiser',
  'Capitânia separatista':'Separatist flagship',
  'Afiliação':'Affiliation','Facção':'Faction','Piloto':'Pilot','Origem':'Origin','Variante':'Variant',
  'Aliança Rebelde':'Rebel Alliance','Império Galáctico':'Galactic Empire','República Galáctica':'Galactic Republic',
  'Separatistas':'Separatists','Não informado':'Not listed',
};
export function localizeShip(ship) {
  if (!ship || !english) return ship;
  const {id} = ship;
  const [, number, unit] = /^([\d.,]+) (m|km)$/.exec(ship.length) ?? [];
  const length = number ? new Intl.NumberFormat('en-US', {maximumFractionDigits: 2})
    .format(Number(number.replaceAll('.', '').replace(',', '.'))) + ' ' + unit : terms[ship.length] ?? ship.length;
  return {
    ...ship, name:names[id] ?? ship.name, short:short[id] ?? ship.short, type:terms[ship.type] ?? ship.type, length,
    sizeLabel:ship.sizeLabel === 'Diâmetro' ? 'Diameter' : 'Length',
    context:ship.context.map(value => terms[value] ?? value),
    summary:englishDossiers[id][0], story:storyFor(id),
  };
}

export function localizePoints(id, points) {
  if (!english) return points;
  const translated = englishDossiers[id || 'falcon'][3];
  if (points.length !== translated.length) throw new Error('Inspection translation count mismatch: ' + id);
  return points.map((point, i) => ({...point, title:translated[i][0], body:translated[i][1]}));
}
