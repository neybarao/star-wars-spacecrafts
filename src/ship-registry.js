export const archiveGroups=[
  ['Caças e naves icônicas',[
    ['', 'Millennium Falcon','Falcon'],['x-wing','X-wing'],['tie-fighter','TIE Fighter'],
    ['a-wing','A-wing'],['b-wing','B-wing'],['y-wing','Y-wing'],['jedi-starfighter','Jedi Starfighter'],
    ['razor-crest','Razor Crest'],['slave-i','Slave I (classe Firespray)','Slave I'],
    ['ghost','Ghost'],['scimitar','Sith Infiltrator / Scimitar','Scimitar'],
  ]],
  ['Naves capitais e estações',[
    ['star-destroyer','Star Destroyer'],['executor','Super Star Destroyer / Executor','Executor'],
    ['death-star','Death Star','Estrela da Morte'],['tantive-iv','Tantive IV'],
    ['home-one','Home One'],['invisible-hand','Invisible Hand'],
    ['venator','Venator-class Star Destroyer','Venator'],
  ]],
];
const rebel=()=>import('./rebel-models.js'), independent=()=>import('./independent-models.js');
const capital=()=>import('./capital-models.js'), cruiser=()=>import('./cruiser-models.js');
const loaders={
  'a-wing':rebel,'b-wing':rebel,'y-wing':rebel,'jedi-starfighter':rebel,
  'razor-crest':independent,'slave-i':independent,ghost:independent,scimitar:independent,
  'star-destroyer':capital,executor:capital,'death-star':capital,venator:capital,
  'tantive-iv':cruiser,'home-one':cruiser,'invisible-hand':cruiser,
};
export function selectShipFrom(search){
  const id=new URLSearchParams(search).get('nave')??'';
  return archiveGroups.some(([,ships])=>ships.some(([candidate])=>candidate===id))?id:'';
}
export async function loadFleetEntry(id){
  if(!Object.hasOwn(loaders,id))return null;
  const entry=(await loaders[id]()).ships[id];
  if(!entry)throw new Error('Registro de nave ausente: '+id);
  return entry;
}
const schematics={
  'a-wing':'M230 63l55 178-18 25-37-27-37 27-18-25z M230 115l15 58h-30z M183 218l-23 18 11 15 24-10m82-23 23 18-11 15-24-10',
  'b-wing':'M218 54h24v218l-12 36-12-36z M230 166l-96 18-21 26 105-4m12-40 96 18 21 26-105-4 M215 66h30v35h-30z M215 231h30v25h-30z',
  'y-wing':'M202 82l28-16 28 16v54l-18 26v93h-20v-93l-18-26z M220 166l-60-15m80 15 60-15 M135 113h49v136l-9 25h-31l-9-25z M276 113h49v136l-9 25h-31l-9-25z',
  'jedi-starfighter':'M230 61L111 258h238z M230 107l-17 52 17 23 17-23z M192 214l-33 38m109-38 33 38M216 243h28',
  'razor-crest':'M214 62h32l25 40v124l-20 35h-42l-20-35V102z M183 123l-51 25v81h51m94-106 51 25v81h-51 M134 131h32v95h-32zm160 0h32v95h-32z M210 87h40l-5 27h-30z',
  'slave-i':'M218 66h24l15 72 59 49 16 60-28 29H156l-28-29 16-60 59-49z M230 81v75 M153 233h154 M172 211l58-41 58 41-58 33z',
  ghost:'M230 56l72 62 22 94-10 38h-49l-16 27h-38l-16-27h-49l-10-38 22-94z M205 104h50l9 45h-68z M172 166h22v69h-22zm94 0h22v69h-22z M215 184h30v55h-30z',
  scimitar:'M230 53l31 98 67 78-20 28-46-18-19 40h-26l-19-40-46 18-20-28 67-78z M218 141h24v45h-24z M166 230l39-31m89 31-39-31',
  'star-destroyer':'M230 56L101 262h258z M230 102l-43 123h86z M174 244h112 M208 200h44v32h-44z M217 206h26v16h-26z',
  executor:'M230 49l112 216-56 45-56-20-56 20-56-45z M230 82l32 189-32 15-32-15z M181 204h98 M176 234h108',
  'death-star':'M230 64a116 116 0 1 1 0 232 116 116 0 1 1 0-232z M120 174q109 20 220 0 M124 188q104 18 212 0 M273 102a27 27 0 1 1 0 54 27 27 0 1 1 0-54z M251 129h44m-22-22v44',
  'tantive-iv':'M195 81h70v35h-70z M219 116h22v126h-22z M203 146h54v59h-54z M189 223h82v60h-82z M200 257h60m-47-30v52m34-52v52',
  'home-one':'M230 57c37 32 48 72 51 131l-16 74-35 25-35-25-16-74c3-59 14-99 51-131z M203 126q27-30 54 0m-65 66q38 25 76 0m-64 57q25 19 52 0 M230 95v169',
  'invisible-hand':'M230 52l31 34 13 80 31 54-17 52H172l-17-52 31-54 13-80z M219 95h22v130h-22z M185 204h90 M176 245h108',
  venator:'M230 55L111 245l44 34h53l22-25 22 25h53l44-34z M220 101h20v144h-20z M195 230v-28h22v28m26 0v-28h22v28 M179 257h29m44 0h29',
};
export function fallbackPoster(id){
  const path=schematics[id];
  if(!path)return '';
  return '<g fill="none" stroke="#9cb3c1" stroke-width="2.5" stroke-linejoin="round"><path d="'+path+'"/></g><g fill="none" stroke="#638192" stroke-width="1" opacity=".64"><path d="M230 26v308M77 180h306"/><circle cx="230" cy="180" r="145" stroke-dasharray="2 8"/></g>';
}
