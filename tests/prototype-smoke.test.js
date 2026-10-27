const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const handlers = {};
const store = new Map();
const inertElement = () => ({innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){},contains(){return false;}},addEventListener(){},focus(){},get clientWidth(){return 340;}});
const app = {...inertElement(),contains(){return true;},querySelectorAll(){return [];},addEventListener(name,handler){handlers[name]=handler;}};
const toast = inertElement();
const screenLinks = inertElement();
const pointerHandlers = {};
const swipeCard = {...inertElement(),addEventListener(name,handler){pointerHandlers[name]=handler;},setPointerCapture(){}};
const nodes = {'app':app,'toast-host':toast,'screen-links':screenLinks,'swipe-card':swipeCard,'revealed-word':inertElement(),'report-note':inertElement()};
const documentHandlers = {};
const document = {getElementById(id){return nodes[id]||inertElement();},addEventListener(name,handler){documentHandlers[name]=handler;}};
const context = {
  document,window:{SignKoreanAudio:{clips:{}},addEventListener(){}},navigator:{onLine:true},
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  performance:{now:()=>0},setTimeout(fn){fn();return 1;},clearTimeout(){},
  console,Date,URL
};
const source = fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const streetSource = fs.readFileSync(path.join(__dirname,'..','street-content.js'),'utf8');
vm.runInNewContext(streetSource,context,{filename:'street-content.js'});
vm.runInNewContext(source,context,{filename:'app.js'});

function click(action,extras={}) {
  const element = {dataset:{action,...extras},classList:{contains(){return false;}}};
  handlers.click({target:{closest(){return element;}},preventDefault(){}});
}
function saved() { return JSON.parse(store.get('signkorean-prototype-v1')); }

assert.match(app.innerHTML,/Read the signs around you/);
for(let i=0;i<4;i++) click('onboard-next');
assert.match(app.innerHTML,/I don't know/);
assert.doesNotMatch(app.innerHTML,/Takeout \/ to go/,'quiz must not leak the answer');
assert.match(app.innerHTML,/photo-first/);
assert.match(app.innerHTML,/class="photo-header"/);
assert.match(app.innerHTML,/class="photo-controls"/);
assert.match(app.innerHTML,/object-fit:contain;object-position:50% 50%/,'default framing must preserve the complete sign photo');
assert.doesNotMatch(app.innerHTML,/photo-ambient/,'blurred duplicate must not be rendered');
assert.doesNotMatch(app.innerHTML,/immersive-caption|class="bottom-tabs"|What does this sign mean/,'photo stage must not contain teaching overlays or bottom navigation');
click('card-menu');
assert.match(app.innerHTML,/Pronunciation voice/,'voice choice stays accessible in More options');
click('voice-settings');
assert.match(app.innerHTML,/Choose your voice/);
click('close-voice');
assert.match(app.innerHTML,/More options/);
click('close-modal');
assert.match(app.innerHTML,/deck-back depth-1/);
assert.match(app.innerHTML,/assets\/street\/open.png/,'next card must contain the actual next photo');
assert.match(app.innerHTML,/deck-back depth-2/);
assert.doesNotMatch(app.innerHTML,/sign-lettering/,'physical photos must not receive artificial sign text');
assert.equal(saved().session.targetIds.length,10);
function swipe(dx) {
  pointerHandlers.pointerdown({clientX:100,clientY:100,pointerId:1,target:{closest(){return null;}}});
  pointerHandlers.pointerup({clientX:100+dx,clientY:100,pointerId:1});
}
swipe(-130);
assert.match(app.innerHTML,/Takeout \/ to go/);
assert.match(app.innerHTML,/answer-sheet/);
assert.match(app.innerHTML,/class="meaning-content"/);
assert.match(app.innerHTML,/class="meaning-footer"/,'Next sign sits outside scrolling context');
assert.match(app.innerHTML,/<details class="answer-more">/,'context and example must be collapsed by default');
assert.doesNotMatch(app.innerHTML,/<details[^>]*\bopen\b/);
assert.equal(saved().session.index,0,'left swipe must open the answer without advancing');
documentHandlers.keydown({key:'ArrowRight',target:{closest(){return null;}},preventDefault(){}});
assert.equal(saved().session.index,0,'an open explanation must block background keyboard ratings');
documentHandlers.keydown({key:'Escape'});
assert.doesNotMatch(app.innerHTML,/answer-sheet/,'Escape dismisses the explanation');
assert.doesNotMatch(app.innerHTML,/Takeout \/ to go/);
swipe(-130);
click('answer-close');
assert.doesNotMatch(app.innerHTML,/Takeout \/ to go/);
assert.equal(saved().events.length,0,'closing the answer must not create a rating');
swipe(130);
assert.equal(saved().session.index,1,'right swipe must advance directly without revealing');
assert.equal(saved().session.ratings.takeout,'known');
click('undo');
assert.equal(saved().session.index,0);
assert.doesNotMatch(app.innerHTML,/Takeout \/ to go/,'undo returns an unanswered quiz');
swipe(-130);
click('continue-review');
assert.equal(saved().session.index,1);
assert.equal(saved().due.takeout!==undefined,true);
assert.equal(saved().session.items.length,10,'Unknown signs remain in future review, not in this session');
assert.equal(saved().session.items.some(item=>item.retry),false);
click('undo');
assert.equal(saved().session.index,0);
assert.equal(saved().due.takeout,undefined);
assert.equal(saved().session.items.length,10);
click('rate-known');
assert.equal(saved().session.index,1);
click('save-current');
assert.deepEqual(saved().saved,['open']);
let guard=0;
while(saved().session && saved().session.index<saved().session.items.length && guard++<20){
  click('rate-known');
}
assert.ok(guard<20,'session must finish');
assert.match(app.innerHTML,/Nice work!/);
assert.equal(saved().events.filter(e=>!e.retry).length,10);
click('summary-close');
assert.match(app.innerHTML,/Your daily practice/);
assert.match(app.innerHTML,/class="daily-practice"/);
assert.equal((app.innerHTML.match(/class="home-category"/g)||[]).length,6);
assert.equal((app.innerHTML.match(/class="home-action"/g)||[]).length,4);
assert.match(app.innerHTML,/SignKorean/);
assert.equal((app.innerHTML.match(/class="home-category"/g)||[]).length,6,'compact home shows all six categories');
assert.doesNotMatch(app.innerHTML,/Jeonju Hanok Village/,'generated image must not claim a verified shooting location');
click('categories');
assert.equal((app.innerHTML.match(/class="category-tile"/g)||[]).length,6,'See all retains all six categories');
assert.match(app.innerHTML,/Real photographs and AI-generated scenes/);
click('back');
click('tab',{value:'profile'});
assert.match(app.innerHTML,/city-profile/);
assert.match(app.innerHTML,/profile-brand/);
assert.match(app.innerHTML,/ON THIS DEVICE/);
assert.match(app.innerHTML,/Your progress is saved on this device/);
assert.doesNotMatch(app.innerHTML,/data-action="login"|data-action="downloads"/);
click('preferences');
assert.match(app.innerHTML,/city-preferences/);
assert.match(app.innerHTML,/Language/);
assert.match(app.innerHTML,/Pronunciation voice/);
assert.match(app.innerHTML,/Show romanization/);
click('back');
assert.match(app.innerHTML,/city-profile/);
click('saved');
assert.match(app.innerHTML,/영업 중/);
assert.match(app.innerHTML,/city-saved/);
assert.match(app.innerHTML,/data-action="detail-listen"/,'saved signs retain a pronunciation entry');
click('saved-filter',{value:'safety'});
assert.match(app.innerHTML,/empty-icon/,'filtered empty state keeps a compact visual invitation');
click('saved-filter',{value:'all'});
assert.match(app.innerHTML,/영업 중/);
click('detail',{value:'open'});
assert.match(app.innerHTML,/Open for business/);
assert.doesNotMatch(app.innerHTML,/data-action="open-report"/);
click('open-report',{id:'open'});
assert.match(app.innerHTML,/This feature is not available yet/);
click('send-report');
assert.equal(saved().reports.length,0);
// Design preview must be interactive without replacing the learner's saved session.
const previousStorage = [...store.entries()];
vm.runInNewContext(source, {...context,window:{SignKoreanStreet:context.window.SignKoreanStreet,location:{hash:'#preview'},addEventListener(){}}},{filename:'app.js'});
assert.match(app.innerHTML,/immersive-learn is-guessing/);
assert.match(app.innerHTML,/aria-valuemax="10"/,'preview uses the same ten-unique-sign session policy');
assert.doesNotMatch(app.innerHTML,/Takeout \/ to go/);
click('rate-known');
assert.match(app.innerHTML,/I don't know/);
assert.deepEqual([...store.entries()],previousStorage,'preview must not change saved learning data');
// Framing metadata remains configurable without modifying any image asset.
const framingCards=context.window.SignKoreanStreet.map(card=>card.id==='takeout'?{...card,imageFit:'cover',focus:'35% 40%'}:card);
vm.runInNewContext(source,{...context,window:{SignKoreanStreet:framingCards,location:{hash:'#preview'},addEventListener(){}}},{filename:'app.js'});
assert.match(app.innerHTML,/object-fit:contain;object-position:35% 40%/,'foreground must never crop the original sign');
assert.deepEqual([...store.entries()],previousStorage);
console.log('Prototype smoke test passed: onboarding, reveal, rating, undo, save, summary, detail, report, isolated design preview.');
