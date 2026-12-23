import assert from 'node:assert/strict';
import * as T from 'three';
import { englishDossiers } from '../src/english-dossiers.js';
import { archiveQuery } from '../src/localization.js';
import { archiveGroups, fallbackPoster, loadFleetEntry, selectShipFrom } from '../src/ship-registry.js';
import { photoSize } from '../src/photo-mode.js';
import { buildFalcon, points as falconPoints } from '../src/falcon-model.js';
import { buildXWing, buildTIE, xWingPoints, tiePoints } from '../src/fighter-models.js';
const catalog=archiveGroups.flatMap(([,ships])=>ships);
assert.equal(catalog.length,18);
assert.deepEqual(Object.keys(englishDossiers).sort(),catalog.map(([id])=>id||'falcon').sort());
assert.equal(archiveQuery('',true),'?lang=en');
assert.equal(archiveQuery('razor-crest',true),'?nave=razor-crest&lang=en');
assert.equal(archiveQuery('razor-crest',false),'?nave=razor-crest');
assert.equal(new Set(catalog.map(([id])=>id)).size,18);
assert.equal(selectShipFrom('?nave=constructor'),'');
assert.equal(selectShipFrom('?nave=death-star'),'death-star');
assert.deepEqual(['16:9','1:1','4:5','9:16'].map(format=>photoSize(format,3840)),[[3840,2160],[3840,3840],[3072,3840],[2160,3840]]);
const finiteVector=arr=>Array.isArray(arr)&&arr.length===3&&arr.every(Number.isFinite);
function verify(id,build,points){
  const [summary,heading,story,translatedPoints]=englishDossiers[id==='millennium-falcon'?'falcon':id];
  assert(summary&&heading&&story.length===3&&story.every(row=>row.length===3&&row.every(Boolean)),id+' incomplete English dossier');
  assert.equal(translatedPoints.length,points.length,id+' English inspection count mismatch');
  assert(translatedPoints.every(([title,copy])=>title&&copy),id+' missing English inspection text');
  const model=build();
  const size=new T.Box3().setFromObject(model).getSize(new T.Vector3());
  assert(model.isGroup, id+' group missing');
  assert(size.toArray().every(x=>Number.isFinite(x)&&x>0), id+' invalid bounds');
  assert(Math.max(...size.toArray())<=14, id+' is not normalized for the viewer');
  assert(points.length>=3, id+' insufficient inspection points');
  assert.equal(new Set(points.map(p=>p.id)).size,points.length,id+' duplicate point ID');
  for(const point of points){assert(point.title&&point.body&&finiteVector(point.anchor)&&finiteVector(point.offset),id+' invalid point');}
  let meshes=0,triangles=0;
  model.traverse(o=>{
    if(!o.isMesh)return;
    meshes++;
    const positions=o.geometry?.attributes.position;
    assert(positions?.count&&positions.array.every(Number.isFinite),id+' invalid vertices');
    const normals=o.geometry?.attributes.normal;
    assert(normals?.count===positions.count&&normals.array.every(Number.isFinite),id+' invalid normals');
    const count=o.geometry.index?.count??positions.count;
    assert.equal(count%3,0,id+' invalid triangle topology');
    triangles+=count/3;
  });
  assert(meshes>=4,id+' missing renderable components');
  assert(triangles<=180000,id+' exceeded the triangle budget for one ship');
  console.log(id+': '+meshes+' meshes; '+triangles+' triangles; '+points.length+' inspection points; bounds '+size.toArray().map(x=>x.toFixed(2)).join(' × '));
}
verify('millennium-falcon',buildFalcon,falconPoints);
verify('x-wing',buildXWing,xWingPoints);verify('tie-fighter',buildTIE,tiePoints);
for(const [index,[id,rowLabel]] of catalog.entries()){
  if(index<3)continue;
  const entry=await loadFleetEntry(id);
  assert.equal(entry.id,id);
  assert.equal(entry.rowLabel,rowLabel,id+' row label mismatch');
  assert.equal(entry.serial,String(index+1).padStart(3,'0'),id+' serial mismatch');
  assert(entry.name&&entry.short&&entry.type&&entry.length&&entry.summary&&entry.context.length===2,id+' incomplete reference data');
  assert(new URL(entry.official).hostname==='www.starwars.com',id+' lacks a StarWars.com reference');
  assert(entry.story[0]&&entry.story[1].length===3&&entry.story[1].every(row=>row.length===3&&row.every(Boolean)),id+' missing story');
  assert(finiteVector(entry.home)&&finiteVector(entry.target),id+' invalid camera');
  assert(entry.poster||fallbackPoster(id),id+' fallback missing');
  verify(id,entry.build,entry.points);
}
console.log('18 catalog entries and 18 headless geometry and translation checks.');
