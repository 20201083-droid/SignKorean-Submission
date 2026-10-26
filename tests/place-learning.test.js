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
  mutate?.(ctx.window);
  vm.runInNewContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),ctx);
  const click=(action,value,id)=>handlers.click({target:{closest:()=>({dataset:{action,value,id}})}});
  return {app,ctx,store,click,data:()=>JSON.parse(store.get('signkorean-prototype-v1'))};
}
test('types and six situations select only their own cards and preserve existing history',()=>{
  const seed={onboardDone:true,saved:['takeout'],events:[{id:'open',rating:'known',retry:false,at:new Date().toISOString()}],due:{open:'2099-01-01'}};
  const h=harness({seed});
  h.click('categories'); h.click('explore-mode','type');
  assert.match(h.app.innerHTML,/Everyday signs/);assert.match(h.app.innerHTML,/Shops &amp; brands/);
  h.click('category','type:brand_store');assert.match(h.app.innerHTML,/<strong>2<\/strong> total signs/);
  h.click('category','type:place_culture');h.click('start-category');
  assert.equal(h.data().session.targetIds.length,10);
  assert.match(h.app.innerHTML,/aria-valuemax="10"/);
  assert.doesNotMatch(h.app.innerHTML,/What kind of place is this/);
  h.click('reveal');assert.match(h.app.innerHTML,/What kind of place is this/);
  assert.match(h.app.innerHTML,/Pharmacy/);
  h.click('answer-close');assert.equal(h.data().events.length,1);
  h.click('rate-known');assert.equal(h.data().session.index,1);
  h.click('undo');assert.equal(h.data().session.index,0);
  h.click('reveal');h.click('continue-review');assert.equal(h.data().session.index,1);
  assert.ok(h.data().due.pharmacy);
  h.click('leave-session');h.click('category','safety');h.click('start-category');h.click('replace-session');
  assert.equal(h.data().session.targetIds.length,10);
  assert.ok(h.data().session.targetIds.every(id=>['no-smoking','no-entry'].includes(id)||id.startsWith('lesson-safety-')));
  assert.deepEqual(h.data().saved,['takeout']);assert.ok(h.data().events.some(e=>e.id==='open'));
  h.click('reveal');assert.doesNotMatch(h.app.innerHTML,/What kind of place is this/);
  h.click('answer-close');assert.equal(h.data().session.index,0);
});
test('missing, draft and unverified real photos are excluded; legacy optional metadata defaults safely',()=>{
  const h=harness({seed:{onboardDone:true},mutate(w){
    delete w.SignKoreanStreet[0].signType;
    w.SignKoreanStreet.push({id:'fake',ko:'브랜드',en:'Brand',category:'shopping',image:'assets/street/missing.png',signType:'brand_store'});
    w.SignKoreanStreet.push({...w.SignKoreanStreet[0],id:'draft',contentStatus:'draft'});
    w.SignKoreanStreet.push({...w.SignKoreanStreet[0],id:'unverified',imageSourceType:'real_photo',rightsVerified:false});
  }});
  h.click('categories');h.click('explore-mode','type');h.click('category','type:everyday_sign');h.click('start-category');
  const ids=h.data().session.targetIds;
  assert.ok(ids.includes('takeout'));assert.equal(ids.length,10);
  assert.ok(!ids.some(id=>['fake','draft','unverified'].includes(id)));
});
test('category list hides meanings, separates total from ready counts and opens a chosen sign as a quiz',()=>{
  const history=['takeout','open'].map(id=>({id,rating:'known',retry:false,at:new Date().toISOString()}));
  const h=harness({seed:{onboardDone:true,events:history,due:{takeout:'2099-01-01',open:'2099-01-01'},saved:['takeout']}});
  h.click('category','food');
  assert.match(h.app.innerHTML,/<strong>20<\/strong> total signs/);
  assert.match(h.app.innerHTML,/<strong>18<\/strong> ready today/);
  assert.match(h.app.innerHTML,/Study 10 ready signs/);
  assert.doesNotMatch(h.app.innerHTML,/Takeout \/ to go|Open for business|Knife-cut noodle soup|Restaurant serving/);
  assert.doesNotMatch(h.app.innerHTML,/data-action="detail"/);
  h.click('study-card','open');
  assert.equal(h.data().session.items[0].id,'open');
  assert.ok(h.data().session.targetIds.every(id=>id.startsWith('lesson-food-')||['takeout','open','self','bakery','bindaetteok','noodles','bibimbap','black-pork','real-coffee-shop'].includes(id)));
  assert.doesNotMatch(h.app.innerHTML,/Open for business/);
  assert.equal(h.data().events.length,2);assert.deepEqual(h.data().saved,['takeout']);
  h.click('reveal');assert.match(h.app.innerHTML,/What does it mean\?/);assert.match(h.app.innerHTML,/In real life/);
  assert.match(h.app.innerHTML,/Open for business/);
  h.click('answer-close');assert.equal(h.data().events.length,2);
  h.click('leave-session');h.click('category','safety');h.click('study-card','no-entry');
  assert.match(h.app.innerHTML,/Start a new session/);
  assert.equal(h.data().session.items[0].id,'open');
  h.click('replace-session');assert.equal(h.data().session.items[0].id,'no-entry');
  assert.deepEqual(h.data().saved,['takeout']);assert.equal(h.data().events.length,2);
});
test('food teaching explains restaurant signs without asserting a cooking style or a real location',()=>{
  const h=harness({seed:{onboardDone:true}});
  for(const id of ['noodles','bibimbap','black-pork']) {
    h.click('category','food');h.click('study-card',id);
    if(h.data().session?.items[0].id!==id)h.click('replace-session');
    h.click('reveal');
    assert.match(h.app.innerHTML,/What kind of place is this/);
    assert.match(h.app.innerHTML,/restaurant|Restaurant/);
    assert.doesNotMatch(h.app.innerHTML,/Jeju City|Jeonju Hanok Village|Namdaemun Market/);
    if(id==='black-pork')assert.match(h.app.innerHTML,/does not confirm the cooking style/);
    h.click('answer-close');h.click('leave-session');
  }
});
test('preview clear-data action and ratings never delete or overwrite normal learner storage',()=>{
  const seed={onboardDone:true,saved:['pharmacy'],events:[],due:{}};
  const h=harness({preview:true,seed}),before=[...h.store.entries()];
  h.click('rate-known');h.click('confirm-delete');
  assert.deepEqual([...h.store.entries()],before);
});

test('real brand photos start an unanswered quiz, distinguish the visible sign from the Korean name and preserve progress',()=>{
  const event={id:'takeout',rating:'known',retry:false,at:new Date().toISOString()};
  const h=harness({seed:{onboardDone:true,saved:['takeout'],events:[event],due:{takeout:'2099-01-01'}}});
  h.click('categories');h.click('explore-mode','type');h.click('category','type:brand_store');
  assert.match(h.app.innerHTML,/<strong>2<\/strong> total signs/);
  assert.match(h.app.innerHTML,/OLIVE YOUNG/);
  assert.match(h.app.innerHTML,/daiso/);
  assert.doesNotMatch(h.app.innerHTML,/Household goods store|Health and beauty store|A shop selling/);
  h.click('study-card','real-oliveyoung');
  assert.equal(h.data().session.items[0].id,'real-oliveyoung');
  assert.deepEqual(h.data().session.targetIds,['real-oliveyoung','real-daiso']);
  assert.match(h.app.innerHTML,/aria-valuemax="2"/);
  assert.match(h.app.innerHTML,/object-fit:contain/,'portrait and landscape originals must keep the full sign visible');
  assert.doesNotMatch(h.app.innerHTML,/Health and beauty store|What kind of place is this/);
  h.click('reveal');
  assert.match(h.app.innerHTML,/<h2[^>]*id="revealed-word"[^>]*lang="en"[^>]*>OLIVE YOUNG<\/h2>/);
  assert.match(h.app.innerHTML,/올리브영/);
  assert.match(h.app.innerHTML,/What kind of place is this/);
  h.click('answer-close');
  assert.equal(h.data().events.length,1);assert.equal(h.data().session.index,0);
  h.click('rate-known');assert.equal(h.data().session.index,1);
  h.click('undo');assert.equal(h.data().session.index,0);
  assert.deepEqual(h.data().events,[event]);assert.deepEqual(h.data().saved,['takeout']);
  assert.equal(h.data().due.takeout,'2099-01-01');
  h.click('reveal');h.click('continue-review');
  assert.equal(h.data().session.ratings['real-oliveyoung'],'again');
  assert.ok(h.data().due['real-oliveyoung']);
});

test('real Korean place signs join their own situation and place groups without duplicate data',()=>{
  const groups=[['food','real-coffee-shop','커피숍'],['transport','real-seoul-station','서울역'],['places','real-post-office','우체국']];
  const starterCategories={takeout:'food',open:'food',self:'food',exit:'transport',transfer:'transport',pharmacy:'places'};
  for(const [category,id,text] of groups){
    const h=harness({seed:{onboardDone:true}});
    const catalog=h.ctx.window.SignKoreanStreet;
    h.click('category',category);h.click('study-card',id);
    assert.equal(h.data().session.items[0].id,id);
    assert.ok(h.data().session.targetIds.every(cardId=>(catalog.find(c=>c.id===cardId)?.category||starterCategories[cardId])===category));
    assert.equal(catalog.filter(c=>c.id===id).length,1);
    h.click('reveal');
    assert.match(h.app.innerHTML,new RegExp(`<h2[^>]*id="revealed-word"[^>]*lang="ko"[^>]*>${text}<\\/h2>`));
    assert.match(h.app.innerHTML,/What kind of place is this/);
    assert.doesNotMatch(h.app.innerHTML,/undefined|null<\/p>/);
  }
  const h=harness({seed:{onboardDone:true}});
  h.click('category','type:place_culture');
  const places=h.ctx.window.SignKoreanStreet.filter(c=>c.contentStatus!=='inactive'&&c.signType==='place_culture').length;
  assert.ok(h.app.innerHTML.includes(`<strong>${places}</strong> total signs`));
  assert.match(h.app.innerHTML,/Study 10 ready signs/);
});

test('empty groups stay honest when no verified photos are registered',()=>{
  const h=harness({seed:{onboardDone:true},mutate(w){w.SignKoreanStreet=w.SignKoreanStreet.filter(c=>c.signType!=='brand_store');}});
  h.click('category','type:brand_store');
  assert.match(h.app.innerHTML,/No signs here yet/);
  assert.match(h.app.innerHTML,/data-action="start-category" disabled/);
  h.click('start-category');assert.ok(h.data().session==null);
});

test('localized teaching fields fall back individually to English and legacy values without blank text',()=>{
  const h=harness({seed:{onboardDone:true}}),localize=h.ctx.window.SignKoreanLocalize;
  assert.equal(typeof localize,'function');
  const card={id:'translation-test',ko:'간판',en:'Legacy meaning',context:'Legacy context',note:'Legacy note',exampleEn:'Legacy example',placeTypeEn:'Legacy place',translations:{
    en:{meaning:'English meaning',placeType:'English place',placeDescription:'English description',cultureTip:'English tip',context:'English context',gloss:'English gloss',example:'English example'},
    ja:{meaning:'日本語の意味',placeType:'  ',placeDescription:'日本語の説明',context:''}
  }};
  const original=JSON.stringify(card),ja=localize(card,'ja'),zh=localize(card,'zh-Hans');
  assert.equal(ja.en,'日本語の意味');assert.equal(ja.placeDescriptionEn,'日本語の説明');
  assert.equal(ja.placeTypeEn,'English place');assert.equal(ja.context,'English context');
  assert.equal(ja.cultureTipEn,'English tip');assert.equal(ja.gloss,'English gloss');
  assert.equal(ja.exampleEn,'English example');assert.equal(ja.note,'Legacy note');
  assert.equal(zh.en,'English meaning');assert.equal(zh.placeDescriptionEn,'English description');
  assert.equal(localize({ko:'표지',en:'Legacy meaning',context:'Legacy context'},'ja').en,'Legacy meaning');
  assert.equal(JSON.stringify(card),original,'locale resolution must not mutate published content');
});

test('real-photo attribution and license links are accessible from Meaning, card menu and details',()=>{
  const h=harness({seed:{onboardDone:true}});
  for(const card of h.ctx.window.SignKoreanStreet.filter(c=>c.imageSourceType==='real_photo')){
    const checkCredits=()=>{
      assert.match(h.app.innerHTML,/<details class="photo-source">/);
      assert.match(h.app.innerHTML,/Photo source &amp; license/);
      assert.ok(h.app.innerHTML.includes(card.imageCredit));
      assert.ok(h.app.innerHTML.includes(`href="${new URL(card.imageSourceUrl).href}"`));
      assert.ok(h.app.innerHTML.includes(`href="${new URL(card.imageLicenseUrl).href}"`));
      assert.ok(h.app.innerHTML.includes(card.imageLicense));
      assert.ok(h.app.innerHTML.includes(card.imageChanges));
      assert.match(h.app.innerHTML,/Real photograph/);
    };
    h.click('category',card.category);h.click('study-card',card.id);
    if(h.data().session.items[0].id!==card.id)h.click('replace-session');
    h.click('card-menu');checkCredits();h.click('close-modal');
    h.click('reveal');checkCredits();
    assert.equal(h.data().events.length,0,'viewing attribution must not rate a sign');
    h.click('answer-close');h.click('detail',card.id);checkCredits();
  }
  h.click('detail','takeout');
  assert.doesNotMatch(h.app.innerHTML,/Real photograph/);
  assert.match(h.app.innerHTML,/AI-generated/);
});
test('300-card in-memory scale fixture keeps ten-card sessions and lazy category thumbnails',()=>{
 const h=harness({seed:{onboardDone:true,saved:['takeout']},mutate(w){const base=w.SignKoreanStreet[0];for(let i=0;i<300;i++)w.SignKoreanStreet.push({...base,id:'scale-'+i,ko:'검수용'+i,category:'food'});}});
 h.click('category','food');assert.match(h.app.innerHTML,/<strong>320<\/strong> total signs/);
 assert.match(h.app.innerHTML,/loading="lazy"/);assert.doesNotMatch(h.app.innerHTML,/loading="eager"/);
 h.click('start-category');assert.equal(h.data().session.targetIds.length,10);assert.deepEqual(h.data().saved,['takeout']);
});

test('each 20-card category completes two disjoint ten-card sessions without losing stored history',()=>{
 for(const category of ['food','transport','shopping','stays','places','safety']){
  const h=harness({seed:{onboardDone:true,saved:['takeout'],events:[],due:{},streaks:{}}});
  const seen=new Set();
  for(let batch=0;batch<2;batch++){
   h.click('category',category);h.click('start-category');
   const ids=h.data().session.targetIds;
   assert.equal(ids.length,10,category+' batch '+batch);
   for(const id of ids){assert.ok(!seen.has(id),'previously learned sign repeated '+id);seen.add(id);}
   for(let i=0;i<10;i++)h.click('rate-known');
   assert.match(h.app.innerHTML,/Nice work!/);
   assert.equal(h.data().events.filter(e=>!e.retry).length,(batch+1)*10);
   assert.deepEqual(h.data().saved,['takeout']);
  }
  assert.equal(seen.size,20);h.click('category',category);
  assert.match(h.app.innerHTML,/<strong>0<\/strong> ready today/);
 }
});

test('every recreated lesson opens Meaning, records Next, restores Undo and supports bookmarking',()=>{
 const h=harness({seed:{onboardDone:true,saved:['takeout'],events:[],due:{}}});
 for(const card of h.ctx.window.SignKoreanStreet.filter(c=>c.contentStatus!=='inactive'&&['learning_recreation','ai_generated_photo'].includes(c.imageSourceType))){
  h.click('category',card.category);h.click('study-card',card.id);
  if(h.data().session.items[0].id!==card.id)h.click('replace-session');
  assert.equal(h.data().session.items[0].id,card.id);
  assert.doesNotMatch(h.app.innerHTML,/meaning-primary/);
  assert.match(h.app.innerHTML,card.imageSourceType==='ai_generated_photo'?/AI scene/:/Learning recreation/);
  h.click('save-current');assert.ok(h.data().saved.includes(card.id));
  const before=JSON.stringify(h.data().events);
  h.click('reveal');assert.ok(h.app.innerHTML.includes(card.translations.en.context.replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/"/g,'&quot;')));
  h.click('answer-close');assert.equal(JSON.stringify(h.data().events),before);
  h.click('reveal');h.click('continue-review');
  assert.equal(h.data().session.ratings[card.id],'again');
  h.click('undo');assert.equal(h.data().session.index,0);assert.equal(JSON.stringify(h.data().events),before);
  h.click('rate-known');assert.equal(h.data().session.ratings[card.id],'known');
  h.click('undo');assert.equal(h.data().session.index,0);
  h.click('save-current');assert.ok(!h.data().saved.includes(card.id));
  assert.ok(h.data().saved.includes('takeout'));
  h.click('leave-session');
 }
});
test('archived cards retain bookmarks, ratings, due dates and the untouched original session snapshot',()=>{
 const retired='lesson-food-014',session={category:'food',items:[{id:'takeout',retry:false},{id:retired,retry:false},{id:'open',retry:false}],targetIds:['takeout',retired,'open'],index:1,ratings:{takeout:'known'},startedAt:'2026-10-26'};
 const seed={onboardDone:true,language:'ko',saved:[retired,'takeout'],events:[{id:retired,rating:'again',at:'2026-10-25'}],due:{[retired]:'2026-10-27'},streaks:{[retired]:2},session};
 const h=harness({seed}),after=h.data();
 for(const field of ['saved','events','due','streaks'])assert.deepEqual(after[field],seed[field]);
 assert.deepEqual(after.archivedSessions[0].session,session);
 assert.deepEqual(after.session.targetIds,['takeout','open']);assert.equal(after.session.index,1);
 h.click('saved');assert.doesNotMatch(h.app.innerHTML,/설렁탕/);assert.match(h.app.innerHTML,/포장/);
 const reload=harness({seed:after});assert.equal(reload.data().archivedSessions.length,1);
 for(const lang of ['en','ja','zh-Hans'])reload.click('set-language',lang);
 for(const field of ['saved','events','due','streaks'])assert.deepEqual(reload.data()[field],seed[field]);
 const preview=harness({preview:true,seed}),before=JSON.stringify([...preview.store.entries()]);preview.click('rate-known');
 assert.equal(JSON.stringify([...preview.store.entries()]),before);
});
