import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCatalog,validateCards,validateCandidates} from '../scripts/validate-content.mjs';
test('301 distinct plans remain separate from 26 published cards; each category has 50 plans',async()=>{
 const cards=await loadCatalog();assert.equal(cards.length,26);
 const actual=await validateCards(cards);assert.deepEqual(actual,{food:9,transport:3,shopping:7,stays:1,places:4,safety:2});
 const plans=await validateCandidates(cards);assert.equal(plans.total,301);assert.equal(plans.pending,275);
 assert.ok(Object.values(plans.counts).every(n=>n>=50));
 const card=cards.find(c=>c.id==='real-restroom');assert.equal(card.audioStatus,'unavailable');
 assert.equal(card.translations.en.meaning,'Restroom');assert.equal(card.translations.ja.meaning,'トイレ');assert.equal(card.translations['zh-Hans'].meaning,'洗手间');
});
test('publication validation rejects duplicate IDs/text, missing images, translations and review evidence',async()=>{
 const good=await loadCatalog();
 await assert.rejects(()=>validateCards([...good,good[0]]),/duplicate/);
 for(const mutate of [c=>{c.ko='포장';},c=>{c.image='assets/street/missing.png';},c=>{delete c.translations.ja.meaning;},c=>{c.review.legible=false;}]){
  const cards=structuredClone(good);mutate(cards.find(c=>c.id==='real-restroom'));await assert.rejects(()=>validateCards(cards));
 }
});
