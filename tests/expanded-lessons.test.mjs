import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCatalog,validateCards} from '../scripts/validate-content.mjs';
test('26 approved lessons stay active while 154 recreated lessons remain archive-only',async()=>{
 const cards=await loadCatalog();
 assert.equal(cards.length,26);
 assert.deepEqual(await validateCards(cards),{food:9,transport:3,shopping:7,stays:1,places:4,safety:2});
 assert.equal(cards.filter(c=>c.imageSourceType==='real_photo').length,6);
 assert.equal(cards.filter(c=>c.imageSourceType==='ai_generated').length,20);
 assert.equal(cards.filter(c=>c.imageSourceType==='learning_recreation').length,0);
 const {cards:fresh}=JSON.parse(await readFile(new URL('../content/archived-recreations.json',import.meta.url),'utf8'));assert.equal(fresh.length,154);
 const manifest=JSON.parse(await readFile(new URL('../assets/audio/manifest.json',import.meta.url),'utf8'));
 let totalBytes=0;
 for(const c of fresh){
  assert.equal(c.contentStatus,'archived');assert.ok(!cards.some(active=>active.id===c.id));
  for(const lang of ['en','ko','ja','zh-Hans']){
   const t=c.translations[lang];assert.ok(t.meaning.trim()&&t.context.trim(),c.id+lang);
   if(c.signType==='place_culture')assert.ok(t.placeType&&t.placeDescription);
  }
  assert.equal(c.audioStatus,'unavailable');assert.ok(!c.audioPath&&!manifest.clips[c.id]);
  assert.equal(c.ttsText,c.signText);
  const svg=await readFile(new URL('../'+c.image,import.meta.url),'utf8');
  totalBytes+=Buffer.byteLength(svg);
  assert.ok(svg.includes('>'+c.ko+'</text>'));
  const size=Number(svg.match(/font-size="(\d+)"/)[1]);assert.ok(size>=40,'small source lettering '+c.id);
  assert.ok(size*c.ko.length<=650,'lettering exceeds sign bounds '+c.id);
  assert.ok(!/<image|<script|<foreignObject/.test(svg));
 }
 assert.ok(totalBytes<1024*1024,'vector assets should be small');
});
