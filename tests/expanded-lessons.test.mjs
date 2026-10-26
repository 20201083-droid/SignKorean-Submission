import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCatalog,validateCards} from '../scripts/validate-content.mjs';
test('180 stored lessons retain translations and assets, including 94 photo replacements and 60 archived recreations',async()=>{
 const cards=await loadCatalog();
 assert.equal(cards.length,180);
 assert.deepEqual(await validateCards(cards),{food:30,transport:30,shopping:30,stays:30,places:30,safety:30});
 assert.equal(cards.filter(c=>c.imageSourceType==='real_photo').length,6);
 assert.equal(cards.filter(c=>c.imageSourceType==='ai_generated').length,20);
 const fresh=cards.filter(c=>['learning_recreation','ai_generated_photo'].includes(c.imageSourceType));assert.equal(fresh.length,154);
 assert.equal(fresh.filter(c=>c.imageSourceType==='ai_generated_photo').length,94);
 assert.equal(fresh.filter(c=>c.imageSourceType==='learning_recreation').length,60);
 const manifest=JSON.parse(await readFile(new URL('../assets/audio/manifest.json',import.meta.url),'utf8'));
 let totalBytes=0;
 for(const c of fresh){
  for(const lang of ['en','ko','ja','zh-Hans']){
   const t=c.translations[lang];assert.ok(t.meaning.trim()&&t.context.trim(),c.id+lang);
   if(c.signType==='place_culture')assert.ok(t.placeType&&t.placeDescription);
  }
  assert.equal(c.audioStatus,c.contentStatus==='inactive'?'unavailable':'device_tts');assert.ok(!c.audioPath&&!manifest.clips[c.id]);
  assert.equal(c.ttsText,c.ko==='PC방'?'피시방':c.signText);
  if(c.imageSourceType==='ai_generated_photo'){
   const photo=await readFile(new URL('../'+c.image,import.meta.url));
   assert.equal(photo.subarray(0,4).toString(),'RIFF');assert.equal(photo.subarray(8,12).toString(),'WEBP');
   assert.ok(c.review.photoStyleReviewed);continue;
  }
  const svg=await readFile(new URL('../'+c.image,import.meta.url),'utf8');
  totalBytes+=Buffer.byteLength(svg);
  assert.ok(svg.includes('>'+c.ko+'</text>'));
  const size=Number(svg.match(/font-size="(\d+)"/)[1]);assert.ok(size>=40,'small source lettering '+c.id);
  assert.ok(size*c.ko.length<=650,'lettering exceeds sign bounds '+c.id);
  assert.ok(!/<image|<script|<foreignObject/.test(svg));
 }
 assert.ok(totalBytes<1024*1024,'vector assets should be small');
});
