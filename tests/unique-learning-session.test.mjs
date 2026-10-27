import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=path.resolve(import.meta.dirname,'..');
const original=fs.readFileSync(path.join(root,'tests/i18n.test.js'),'utf8');
let code=original.slice(original.indexOf('function harness('),original.indexOf("test('new and existing"));
code=code.replace('const handlers={},store=', 'const pointers={},handlers={},store=').replace("'swipe-card':node()", "'swipe-card':{...node(),addEventListener(k,fn){pointers[k]=fn;}}")
 .replace('return {app,ctx,store,click,','return {swipe(dx){pointers.pointerdown({clientX:150,clientY:100,pointerId:1,target:{closest(){return null;}}});pointers.pointerup({clientX:150+dx,clientY:100,pointerId:1});},app,ctx,store,click,');
const context={fs,path,vm,root,console,Date,URL};vm.runInNewContext(code+'\nthis.make=harness;',context);
const plain=x=>JSON.parse(JSON.stringify(x));
const make=options=>{const h=context.make(options),read=h.data;h.data=()=>plain(read());return h;};
const base={onboardDone:true,language:'en',saved:['takeout'],events:[],due:{},streaks:{}};
const signs=h=>new Map(h.ctx.window.SignKoreanStreet.map(c=>[c.id,c]));
const key=(h,id)=>{const c=signs(h).get(id);return String(c.signText||c.ko||({'takeout':'포장','open':'영업 중','self':'셀프','exit':'출구','transfer':'환승','pharmacy':'약국','entrance':'입구','unmanned':'무인','no-smoking':'금연','no-entry':'출입 금지','sold-out':'매진'})[id]).normalize('NFC').trim().replace(/\s+/gu,' ');};
function unique(h){const s=h.data().session,ids=s.items.map(c=>c.id);assert.ok(ids.length<=10);assert.equal(new Set(ids).size,ids.length);assert.equal(new Set(ids.map(id=>key(h,id))).size,ids.length);assert.deepEqual(s.targetIds,ids);assert.ok(s.items.every(item=>!item.retry));}
function unknown(h){h.click('rate-again');h.click('continue-review');}
function category(h,id='food'){h.click('category',id);h.click('start-category');}

for(const rating of ['known','again'])test(`all ${rating} ratings complete exactly ten distinct IDs and expressions, including coffee-shop once`,()=>{
 const h=make({seed:base});category(h);const seen=[];
 for(let i=0;i<10;i++){unique(h);const s=h.data().session;seen.push(s.items[s.index].id);if(rating==='known')h.click('rate-known');else unknown(h);}
 unique(h);assert.equal(new Set(seen).size,10);assert.equal(seen.filter(id=>id==='real-coffee-shop').length,1);
 assert.equal(h.data().session.index,10);assert.equal(h.data().events.length,10);assert.match(h.app.innerHTML,/You read 10 signs today/);assert.doesNotMatch(h.app.innerHTML,/quick retries|Quick retry/);
 if(rating==='again'){assert.ok(Object.values(h.data().due).every(d=>d>new Date().toISOString().slice(0,10)));assert.equal(Object.keys(h.data().due).length,10);}
});

test('Meaning open and close record nothing; Next sign advances without reinserting the rated sign',()=>{
 const h=make({seed:base});category(h);const first=h.data().session.items[0].id;
 h.click('rate-again');h.click('answer-close');assert.equal(h.data().events.length,0);assert.equal(h.data().session.index,0);
 unknown(h);assert.equal(h.data().session.index,1);assert.notEqual(h.data().session.items[1].id,first);assert.equal(h.data().session.items.filter(x=>x.id===first).length,1);unique(h);
});

test('left and right pointer swipes follow the unique-card policy, and Undo restores the prior rating and due state',()=>{
 const h=make({seed:base});category(h);const before=h.data();h.swipe(-130);assert.match(h.app.innerHTML,/answer-sheet/);assert.equal(h.data().session.index,0);
 h.click('continue-review');assert.equal(h.data().session.index,1);unique(h);h.click('undo');assert.equal(h.data().session.index,0);assert.deepEqual(h.data().events,before.events);assert.deepEqual(h.data().due,before.due);assert.deepEqual(h.data().session,before.session);
 h.swipe(140);assert.equal(h.data().session.index,1);assert.equal(h.data().session.ratings[before.session.items[0].id],'known');unique(h);
});

test('all three reading levels and six categories finish two new sessions with twenty different signs even when all answers are unknown',()=>{
 for(const level of [0,1,2])for(const id of ['food','transport','shopping','stays','places','safety']){
  const h=make({seed:{...base,level}}),seen=new Set();
  for(let batch=0;batch<2;batch++){
   category(h,id);assert.equal(h.data().session.mode,'new');assert.equal(h.data().session.items.length,10);
   for(let n=0;n<10;n++){unique(h);const s=h.data().session,item=s.items[s.index];assert.ok(!seen.has(item.id));seen.add(item.id);unknown(h);}
   assert.equal(h.data().session.index,10);
  }
  assert.equal(seen.size,20);assert.equal(h.data().events.length,20);category(h,id);assert.equal(h.data().session.mode,'review');assert.match(h.app.innerHTML,/Review/);unique(h);
 }
});

test('explicit new learning excludes even overdue learned signs while daily practice keeps due reviews first',()=>{
 const event={id:'takeout',rating:'again',retry:false,at:'2026-01-01T00:00:00Z'},seed={...base,events:[event],due:{takeout:'2000-01-01'}};
 const daily=make({seed});daily.click('start');assert.equal(daily.data().session.items[0].id,'takeout');assert.equal(daily.data().session.mode,'daily');
 const fresh=make({seed});fresh.click('start-new');assert.equal(fresh.data().session.mode,'new');assert.ok(!fresh.data().session.targetIds.includes('takeout'));unique(fresh);
 const cat=make({seed});category(cat);assert.equal(cat.data().session.mode,'new');assert.ok(!cat.data().session.targetIds.includes('takeout'));assert.deepEqual(cat.data().due,seed.due);
});

test('an explicit later review session can revisit unknown cards before their due date, without within-session repetitions',()=>{
 const h=make({seed:base});category(h);const ids=h.data().session.targetIds;
 for(let n=0;n<10;n++)unknown(h);h.click('summary-close');h.click('review-saved');assert.match(h.app.innerHTML,/data-action="start-review"/);h.click('start-review');
 assert.equal(h.data().session.mode,'review');assert.deepEqual([...h.data().session.targetIds].sort(),[...ids].sort());unique(h);assert.deepEqual(h.data().saved,['takeout']);
});

test('completed categories are not repackaged as new; known future-due cards remain individually accessible',()=>{
 const h=make({seed:base});for(let batch=0;batch<2;batch++){category(h);for(let n=0;n<10;n++)h.click('rate-known');}
 h.click('summary-close');h.click('category','food');assert.match(h.app.innerHTML,/All caught up here/);assert.match(h.app.innerHTML,/data-action="start-category" disabled/);
 h.click('study-card','real-coffee-shop');assert.equal(h.data().session.mode,'practice');assert.equal(h.data().session.items[0].id,'real-coffee-shop');unique(h);
});

const alias=w=>{const coffee=w.SignKoreanStreet.find(c=>c.id==='real-coffee-shop');w.SignKoreanStreet.push({...coffee,id:'coffee-alias',signText:'  '+coffee.signText.normalize('NFD')+'  '});};
test('different IDs with the same NFC-normalized visible expression cannot enter a session twice; content stays intact',()=>{
 const h=make({seed:base,mutate:alias});category(h);unique(h);assert.equal(h.ctx.window.SignKoreanStreet.length,181);
 h.click('leave-session');h.click('category','food');h.click('study-card','coffee-alias');h.click('replace-session');assert.equal(h.data().session.items[0].id,'coffee-alias');assert.ok(!h.data().session.targetIds.includes('real-coffee-shop'));unique(h);
 h.click('rate-known');h.click('leave-session');h.click('start-new');h.click('replace-session');assert.ok(!h.data().session.targetIds.includes('real-coffee-shop'));assert.ok(!h.data().session.targetIds.includes('coffee-alias'));
});

test('identity comparison does not strip meaningful punctuation, spaces or Latin letter case',()=>{
 const h=make({seed:base,mutate(w){const c=w.SignKoreanStreet.find(c=>c.id==='real-coffee-shop');for(const [id,signText] of [['space-sign','커 피숍'],['punctuation-sign','커피숍?'],['case-sign','COFFEE']])w.SignKoreanStreet.push({...c,id,signText});}});
 h.click('category','food');assert.match(h.app.innerHTML,/<strong>23<\/strong> ready today/);
});

test('saved duplicate/retry sessions resume at the next unseen sign without changing events, due dates, bookmarks or ratings',()=>{
 const event={id:'real-coffee-shop',rating:'again',retry:false,at:'2026-01-01T00:00:00Z'};
 const session={items:[{id:'real-coffee-shop',retry:false},{id:'real-coffee-shop',retry:true},{id:'open',retry:false},{id:'self',retry:false}],index:1,targetIds:['real-coffee-shop','open','self'],ratings:{'real-coffee-shop':'again'},source:'food',startedAt:'2026-01-01T00:00:00Z'};
 const seed={...base,level:2,language:'ja',events:[event],due:{'real-coffee-shop':'2099-01-01'},session};
 const h=make({seed});h.click('resume');unique(h);const data=h.data();assert.equal(data.session.items[data.session.index].id,'open');assert.equal(data.session.index,1);
 for(const name of ['events','due','saved','level','language'])assert.deepEqual(data[name],seed[name]);assert.deepEqual(data.session.ratings,session.ratings);assert.deepEqual(data.archivedSessions[0].session,session);
 const again=make({seed:data});again.click('resume');assert.deepEqual(again.data().session,data.session);assert.equal(again.data().archivedSessions.length,1);unique(again);
});

test('migration also removes different-ID aliases after a completed prefix and retains the original snapshot',()=>{
 const session={items:[{id:'real-coffee-shop',retry:false},{id:'coffee-alias',retry:false},{id:'takeout',retry:false}],index:1,targetIds:['real-coffee-shop','coffee-alias','takeout'],ratings:{'real-coffee-shop':'known'},source:'food'};
 const h=make({seed:{...base,session},mutate:alias});h.click('resume');unique(h);assert.equal(h.data().session.items[h.data().session.index].id,'takeout');assert.deepEqual(h.data().archivedSessions[0].session,session);
});

test('new valid sessions survive pause, reload and language changes with exact original ordering and progress',()=>{
 const h=make({seed:base});category(h);unknown(h);const before=h.data();h.click('set-language','ko');const reloaded=make({seed:h.data()});reloaded.click('resume');unique(reloaded);assert.deepEqual(reloaded.data().session,before.session);assert.deepEqual(reloaded.data().events,before.events);assert.deepEqual(reloaded.data().saved,before.saved);assert.equal(reloaded.data().language,'ko');
});

test('the active catalog has 120 unique IDs, visible sign phrases and image paths, with one coffee-shop record',()=>{
 const h=make({seed:base});const cards=h.ctx.window.SignKoreanStreet.filter(c=>c.contentStatus!=='inactive');assert.equal(cards.length,120);assert.equal(new Set(cards.map(c=>c.id)).size,120);assert.equal(new Set(cards.map(c=>key(h,c.id))).size,120);assert.equal(new Set(cards.map(c=>c.image)).size,120);assert.equal(cards.filter(c=>c.signText==='커피숍').length,1);
});


test('legacy summary counts visible unique targets while preserving all historical ratings and events',()=>{
 const session={items:[{id:'real-coffee-shop',retry:false},{id:'coffee-alias',retry:false},{id:'open',retry:false}],index:3,targetIds:['real-coffee-shop','coffee-alias','open'],ratings:{'real-coffee-shop':'again','coffee-alias':'known',open:'known'},source:'food'};
 const events=session.items.map((x,i)=>({id:x.id,rating:session.ratings[x.id],retry:false,at:'2026-01-01T00:00:00Z'}));
 const h=make({seed:{...base,session,events},mutate:alias});h.click('resume');unique(h);assert.match(h.app.innerHTML,/You read 2 signs today/);assert.equal(Object.keys(h.data().session.ratings).length,3);assert.deepEqual(h.data().events,events);assert.deepEqual(h.data().archivedSessions[0].session,session);
});

test('oversized stored queues are capped without deleting completed records and the original queue is recoverable',()=>{
 const h=make({seed:base});category(h);const ids=plain(h.ctx.window.SignKoreanStreet.filter(c=>c.contentStatus!=='inactive').slice(0,20).map(c=>c.id));
 const session={items:ids.map(id=>({id,retry:false})),index:2,targetIds:ids,ratings:{[ids[0]]:'known',[ids[1]]:'again'},source:'daily'};
 const events=ids.slice(0,2).map(id=>({id,rating:session.ratings[id],retry:false,at:'2026-01-01T00:00:00Z'}));
 const restored=make({seed:{...base,session,events,due:{[ids[0]]:'2099-01-01',[ids[1]]:'2099-01-01'}}});restored.click('resume');unique(restored);assert.equal(restored.data().session.index,2);assert.deepEqual(restored.data().events,events);assert.deepEqual(restored.data().archivedSessions[0].session,session);
});
