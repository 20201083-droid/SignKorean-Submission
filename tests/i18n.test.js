const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
function harness({preview=false,seed=null,mutate}={}) {
  const handlers={},store=new Map(seed?[['signkorean-prototype-v1',JSON.stringify(seed)]]:[]);
  const node=()=>({innerHTML:'',value:'',style:{},dataset:{},classList:{add(){},remove(){},contains(){return false;}},addEventListener(){},focus(){},setPointerCapture(){},clientWidth:340});
  const app={...node(),contains(){return true;},querySelectorAll(){return[];},addEventListener(k,fn){handlers[k]=fn;}};
  const nodes={app,'toast-host':node(),'swipe-card':node(),'delete-confirm':{...node(),value:'DELETE'}};
  const ctx={window:{location:{hash:preview?'#preview':''},addEventListener(){}},document:{getElementById:id=>nodes[id]||node(),addEventListener(){}},navigator:{onLine:true},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},performance:{now:()=>0},setTimeout(fn,ms){if(ms<1000)fn();return 1;},clearTimeout(){},console,Date,URL};
  vm.runInNewContext(fs.readFileSync(path.join(root,'street-content.js'),'utf8'),ctx);
  vm.runInNewContext(fs.readFileSync(path.join(root,'i18n.js'),'utf8'),ctx);
  mutate?.(ctx.window);
  vm.runInNewContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),ctx);
  const click=(action,value,id)=>handlers.click({target:{closest:()=>({dataset:{action,value,id}})}});
  return {app,ctx,store,click,data:()=>JSON.parse(store.get('signkorean-prototype-v1'))};
}

test('new and existing users select a language without restarting onboarding or erasing state',()=>{
 const h=harness();assert.match(h.app.innerHTML,/data-action="set-language"/);
 h.click('set-language','ja');assert.equal(h.data().language,'ja');assert.match(h.app.innerHTML,/身の回りの看板/);
 h.click('set-language','zh-Hans');assert.match(h.app.innerHTML,/读懂身边的招牌/);
 const seed={onboardDone:true,saved:['takeout'],events:[{id:'open',rating:'known',at:'2026-10-24T00:00:00Z'}],due:{open:'2099-01-01'},language:'ja'};
 const old=harness({seed});assert.match(old.app.innerHTML,/学習を始める/);assert.doesNotMatch(old.app.innerHTML,/data-action="onboard-next"/);
 old.click('set-language','zh-Hans');assert.deepEqual(old.data().saved,seed.saved);assert.deepEqual(old.data().events,seed.events);
 assert.deepEqual(old.data().due,seed.due);
 const relaunched=harness({seed:old.data()});assert.match(relaunched.app.innerHTML,/开始探索/);
 const legacy=harness({seed:{...seed,language:undefined}});assert.match(legacy.app.innerHTML,/Start exploring/);
});
test('all published cards have translations for each existing teaching field, retaining English and media metadata',()=>{
 const h=harness({seed:{onboardDone:true}});
 const src=fs.readFileSync(path.join(root,'app.js'),'utf8');
 // Capture starter metadata without duplicating its contents in the test.
 const start=src.indexOf('  const starterCards = ')+23,end=src.indexOf('\n  ];',start)+4;
 const starters=vm.runInNewContext(src.slice(start,end));
 const fields={en:'meaning',context:'context',gloss:'gloss',note:'note',exampleEn:'example',placeTypeEn:'placeType',placeDescriptionEn:'placeDescription',cultureTipEn:'cultureTip'};
 assert.ok(h.ctx.window.SignKoreanStreet.length>=26);
 for(const raw of h.ctx.window.SignKoreanStreet){
  const base={...starters.find(c=>c.id===raw.id),...raw};
  const tr=h.ctx.window.SignKoreanTranslations[raw.id];assert.ok(tr,raw.id);
  for(const lang of ['ja','zh-Hans','ko']){
   for(const [legacy,key] of Object.entries(fields)){
    if(base[legacy]||base.translations?.en?.[key])assert.ok(tr[lang]?.[key]?.trim(),raw.id+':'+lang+':'+key);
   }
   const resolved=h.ctx.window.SignKoreanLocalize({...base,translations:{...base.translations,...tr}},lang);
   assert.equal(resolved.id,raw.id);assert.equal(resolved.image,raw.image);assert.equal(resolved.imageCredit,raw.imageCredit);
   assert.equal(resolved.imageSourceUrl,raw.imageSourceUrl);assert.equal(resolved.imageLicense,raw.imageLicense);
  }
 }
 assert.equal(h.ctx.window.SignKoreanText('unknown resource','ja'),'unknown resource');
 assert.equal(h.ctx.window.SignKoreanText('Study 9 ready signs','ja'),'9件を学習する');
 assert.equal(h.ctx.window.SignKoreanText('Food &amp; cafés','ja'),'食事・カフェ');
 assert.equal(h.ctx.window.SignKoreanText('10 signs · about 3 min','zh-Hans'),'10个招牌，约3分钟');
});
test('language changes during Meaning preserve session, ratings, Undo, bookmarks and photo credits',()=>{
 const h=harness({seed:{onboardDone:true,saved:['takeout'],events:[],due:{}}});
 h.click('category','food');h.click('study-card','takeout');h.click('reveal');
 const before=h.data().session;
 h.click('set-language','ko');assert.match(h.app.innerHTML,/음식을 매장에서 먹지 않고 가져가는 것/);
 assert.deepEqual(h.data().session,before);assert.equal(h.data().events.length,0);
 h.click('set-language','ja');assert.match(h.app.innerHTML,/持ち帰り/);assert.match(h.app.innerHTML,/どんな意味/);
 assert.deepEqual(h.data().session,before);assert.equal(h.data().events.length,0);
 h.click('set-language','zh-Hans');assert.match(h.app.innerHTML,/外带/);
 h.click('answer-close');h.click('rate-known');h.click('set-language','en');h.click('undo');
 assert.equal(h.data().session.index,0);assert.equal(h.data().events.length,0);assert.deepEqual(h.data().saved,['takeout']);
 h.click('leave-session');h.click('category','transport');h.click('study-card','real-seoul-station');h.click('replace-session');h.click('reveal');
 h.click('set-language','ja');assert.match(h.app.innerHTML,/ソウル駅/);assert.match(h.app.innerHTML,/鉄道駅/);assert.match(h.app.innerHTML,/韓国の暮らしのヒント/);
 assert.match(h.app.innerHTML,/Narubaru7/);assert.match(h.app.innerHTML,/CC BY 4.0/);assert.match(h.app.innerHTML,/https:\/\/commons.wikimedia.org/);
 h.click('set-language','zh-Hans');assert.match(h.app.innerHTML,/首尔站/);assert.match(h.app.innerHTML,/韩国生活文化小贴士/);
});
test('every card renders its selected-language meaning and optional teaching sections without revealing answers first',()=>{
 for(const language of ['ja','zh-Hans','ko']){
  const h=harness({seed:{onboardDone:true,language}});
  for(const card of h.ctx.window.SignKoreanStreet){
   h.click('category',card.category||({takeout:'food',open:'food',self:'food',exit:'transport',transfer:'transport',pharmacy:'places',entrance:'stays',unmanned:'shopping','no-smoking':'safety','no-entry':'safety','sold-out':'shopping'})[card.id]);
   h.click('study-card',card.id);
   if(h.data().session.items[0].id!==card.id)h.click('replace-session');
   assert.doesNotMatch(h.app.innerHTML,/class="meaning-primary"/);
   h.click('reveal');
   const tr=h.ctx.window.SignKoreanTranslations[card.id][language];
   assert.ok(h.app.innerHTML.includes(tr.meaning),card.id+':'+language);
   if(tr.placeDescription)assert.ok(h.app.innerHTML.includes(tr.placeDescription));
   if(tr.cultureTip)assert.ok(h.app.innerHTML.includes(tr.cultureTip));
   assert.equal(h.data().events.length,0);
   h.click('answer-close');h.click('leave-session');
  }
 }
});

test('Korean is opt-in, persists across reload and preserves ratings, reviews and bookmarks in all four languages',()=>{
 const seed={onboardDone:true,saved:['takeout'],events:[{id:'open',rating:'known',at:'2026-10-26T00:00:00Z'}],due:{open:'2099-01-01'},streaks:{open:2}};
 const h=harness({seed});
 assert.match(h.app.innerHTML,/Start exploring/);
 h.click('preferences');h.click('set-language','ko');
 assert.match(h.app.innerHTML,/학습 설정/);assert.equal(h.data().onboardDone,true);
 const re=harness({seed:h.data()});assert.match(re.app.innerHTML,/탐험 시작/);
 for(const lang of ['en','ja','zh-Hans','ko']){
  re.click('set-language',lang);
  for(const key of ['saved','events','due','streaks'])assert.deepEqual(re.data()[key],seed[key]);
 }
 const fresh=harness();fresh.click('set-language','ko');assert.match(fresh.app.innerHTML,/주변의 간판을 읽어 보세요/);
 const dictionary=h.ctx.window.SignKoreanUI;
 for(const [key,value]of Object.entries(dictionary))assert.ok(value.ko?.trim(),'Korean UI: '+key);
 assert.equal(h.ctx.window.SignKoreanText('20 / 26 signs','ko'),'26개 중 20개 음성');
});

test('withdrawing SVGs preserves all records and snapshots mixed sessions before resuming active cards',()=>{
 const retired='lesson-food-010';
 const session={items:[{id:retired,retry:false},{id:'takeout',retry:false},{id:'lesson-food-011',retry:false},{id:'open',retry:false}],index:1,targetIds:[retired,'takeout','lesson-food-011','open'],ratings:{[retired]:'known'},source:'food',startedAt:'2026-10-26T00:00:00Z'};
 const seed={onboardDone:true,language:'ko',session,saved:[retired,'takeout'],events:[{id:retired,rating:'known',retry:false,at:'2026-10-26T00:00:00Z'}],due:{[retired]:'2099-01-01'},streaks:{[retired]:1}};
 const h=harness({seed});
 for(const key of ['saved','events','due','streaks'])assert.deepEqual(h.data()[key],seed[key]);
 assert.equal(h.data().language,'ko');assert.equal(h.data().onboardDone,true);
 assert.deepEqual(h.data().archivedSessions[0].session,session);
 assert.deepEqual(h.data().session.items.map(c=>c.id),['takeout','open']);assert.equal(h.data().session.index,0);
 h.click('resume');assert.match(h.app.innerHTML,/takeout.png/);assert.doesNotMatch(h.app.innerHTML,/lesson-food-/);
 h.click('reveal');h.click('answer-close');h.click('rate-known');h.click('undo');assert.deepEqual(h.data().events,seed.events);
 h.click('leave-session');h.click('saved');assert.match(h.app.innerHTML,/저장한 간판 1개/);h.click('saved-filter','food');assert.match(h.app.innerHTML,/포장/);
 const relaunched=harness({seed:h.data()});assert.equal(relaunched.data()?.archivedSessions?.length??h.data().archivedSessions.length,1);
 const only=harness({seed:{...seed,session:{...session,items:[{id:retired,retry:false}],index:0,targetIds:[retired]}}});
 assert.equal(only.data().session,null);assert.deepEqual(only.data().saved,seed.saved);assert.equal(only.data().archivedSessions.length,1);
 only.click('start');assert.ok(only.data().session.items.every(c=>!c.id.startsWith('lesson-')));
});
