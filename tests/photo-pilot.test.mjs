import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
test('photo pilot changes only media for twelve stable lessons and preserves the baseline 26',async()=>{
 const old={window:{}},now={window:{}};
 runInNewContext(execFileSync('git',['show','c1a9d88:street-content.js'],{encoding:'utf8',maxBuffer:8*1024*1024}),old);
 runInNewContext(await readFile(new URL('../street-content.js',import.meta.url),'utf8'),now);
 const pilot=JSON.parse(await readFile(new URL('../content/photo-first-pilot.json',import.meta.url),'utf8'));
 assert.equal(pilot.assets.length,12);assert.equal(now.window.SignKoreanStreet.length,180);
 const perCategory={};
 for(const c of now.window.SignKoreanStreet){
  const before=old.window.SignKoreanStreet.find(b=>b.id===c.id);assert.ok(before);
  for(const field of ['id','ko','category','signText','ttsText','translations','audioStatus','audioPath'])assert.equal(JSON.stringify(c[field]),JSON.stringify(before[field]),c.id+':'+field);
  const asset=pilot.assets.find(a=>a.id===c.id);
  if(!asset){assert.equal(JSON.stringify(c),JSON.stringify(before),c.id+' non-pilot changed');continue;}
  perCategory[c.category]=(perCategory[c.category]||0)+1;
  assert.ok(asset.review.textVerified&&asset.review.sceneVerified&&asset.review.mobileVerified);
  assert.equal(c.imageSourceType,'ai_generated_photo');assert.equal(c.image,asset.image);
  assert.equal(createHash('sha256').update(await readFile(new URL('../'+c.image,import.meta.url))).digest('hex'),asset.sha256);
  assert.ok(asset.prompt.includes(asset.signText));assert.equal(c.imageLicenseUrl,'');
 }
 assert.deepEqual(perCategory,{food:2,places:2,safety:2,shopping:2,stays:2,transport:2});
});
