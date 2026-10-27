import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=path.resolve(import.meta.dirname,'..');
const source=fs.readFileSync(path.join(root,'tests/i18n.test.js'),'utf8');
const sandbox={fs,path,vm,root,console,Date,URL};
vm.runInNewContext(source.slice(source.indexOf('function harness('),source.indexOf("test('new and existing"))+'\nthis.make=harness;',sandbox);
const make=options=>{const h=sandbox.make(options),read=h.data;h.data=()=>JSON.parse(JSON.stringify(read()));return h;};
const seed={onboardDone:true,level:0,interests:['food','transport','shopping','stays','places','safety'],events:[],due:{},saved:['takeout']};
const ids=h=>h.data().session.targetIds;
const plain=x=>JSON.parse(JSON.stringify(x));
function start(level,extra={}){const h=make({seed:{...seed,level,...extra}});h.click('start');return h;}

test('all 120 active signs have reviewed difficulty; archived lessons and existing assets stay intact',()=>{
 const h=make({seed});const cards=h.ctx.window.SignKoreanStreet;
 const active=cards.filter(c=>c.contentStatus!=='inactive');assert.equal(active.length,120);assert.equal(cards.length,180);
 const counts={beginner:0,intermediate:0,advanced:0};
 for(const c of active){assert.ok(c.difficultyReason?.length>30,c.id);assert.ok(c.difficulty in counts,c.id);counts[c.difficulty]++;}
 assert.ok(Object.values(counts).every(n=>n>10));
 assert.equal(active.filter(c=>c.category==='food'||['takeout','open','self'].includes(c.id)).length,20);
});

test('same learner history, date and interests yield three genuinely different ten-card recommendations',()=>{
 const results=[0,1,2].map(level=>{const h=start(level);assert.equal(ids(h).length,10);return {h,ids:ids(h)};});
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)assert.notDeepEqual(results[i].ids,results[j].ids);
 for(const [i,{h,ids:list}] of results.entries()){
  const cards=h.ctx.window.SignKoreanStreet;
  assert.ok(list.every(id=>cards.find(c=>c.id===id).difficulty===['beginner','intermediate','advanced'][i]));
 }
});

test('due reviews retain priority and dates; interests and category choice still govern recommendations',()=>{
 const extra={events:[{id:'takeout',rating:'known',at:'2026-01-01T00:00:00Z'}],due:{takeout:'2000-01-01'},streaks:{takeout:2}};
 for(const level of [0,1,2]){
  const h=start(level,extra);assert.equal(ids(h)[0],'takeout');assert.deepEqual(h.data().due,extra.due);assert.deepEqual(h.data().events,extra.events);
  const food=start(level,{interests:['food']});
  const groups=new Map(food.ctx.window.SignKoreanStreet.map(c=>[c.id,c.category||'food']));
  assert.ok(ids(food).every(id=>groups.get(id)==='food'));
  const cat=make({seed:{...seed,level}});cat.click('category','transport');cat.click('start-category');
  assert.ok(ids(cat).every(id=>cat.ctx.window.SignKoreanStreet.find(c=>c.id===id).category==='transport'||['exit','transfer'].includes(id)));
 }
});

test('all levels can finish two disjoint ten-card sessions in each category; explicit card selection overrides rank',()=>{
 for(const level of [0,1,2])for(const category of seed.interests){
  const h=make({seed:{...seed,level}});h.click('category',category);h.click('start-category');const first=ids(h);
  for(let i=0;i<10;i++)h.click('rate-known');h.click('summary-close');h.click('category',category);h.click('start-category');const second=ids(h);
  assert.equal(first.length,10);assert.equal(second.length,10);assert.equal(new Set([...first,...second]).size,20,category+level);
  for(let i=0;i<10;i++)h.click('rate-known');assert.equal(new Set(h.data().events.map(e=>e.id)).size,20);
 }
 const h=make({seed});h.click('category','safety');h.click('study-card','lesson-safety-003');assert.equal(ids(h)[0],'lesson-safety-003');
});

test('preferences and onboarding save level without resetting active sessions, Undo, bookmarks or due records',()=>{
 const h=start(0);h.click('rate-known');const session=plain(h.data().session),due=plain(h.data().due),events=plain(h.data().events);
 h.click('preferences');h.click('set-level','2');assert.equal(h.data().level,2);
 assert.deepEqual(h.data().session,session);assert.deepEqual(h.data().events,events);assert.deepEqual(h.data().due,due);assert.deepEqual(h.data().saved,['takeout']);
 h.click('set-language','ko');assert.match(h.app.innerHTML,/다음 학습부터/);h.click('undo');assert.equal(h.data().session.index,0);assert.equal(h.data().events.length,0);
 const reload=make({seed:h.data()});reload.click('preferences');assert.match(reload.app.innerHTML,/data-value="2" aria-pressed="true"/);
 for(const level of [0,1,2]){const fresh=make();fresh.click('onboard-next');fresh.click('set-level',String(level));assert.equal(fresh.data().level,level);}
 for(const lang of ['en','ko','ja','zh-Hans']){h.click('set-language',lang);h.click('preferences');assert.doesNotMatch(h.app.innerHTML,/undefined|null/);}
});
