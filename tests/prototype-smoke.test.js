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
  console,Date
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
assert.equal(saved().session.items.length,11,'Learn again schedules one quick retry');
assert.equal(saved().session.items[4].retry,true);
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
assert.match(app.innerHTML,/Ready to read/);
click('saved');
assert.match(app.innerHTML,/영업 중/);
click('detail',{value:'open'});
assert.match(app.innerHTML,/Open for business/);
click('open-report',{id:'open'});
click('report-type',{value:'Image'});
click('send-report');
assert.equal(saved().reports.length,1);
assert.match(app.innerHTML,/Thanks for helping us improve/);
// Design preview must be interactive without replacing the learner's saved session.
const previousStorage = [...store.entries()];
vm.runInNewContext(source, {...context,window:{SignKoreanStreet:context.window.SignKoreanStreet,location:{hash:'#preview'},addEventListener(){}}},{filename:'app.js'});
assert.match(app.innerHTML,/immersive-learn is-guessing/);
assert.match(app.innerHTML,/aria-valuemax="20"/,'design preview should include all 20 signs');
assert.doesNotMatch(app.innerHTML,/Takeout \/ to go/);
click('rate-known');
assert.match(app.innerHTML,/I don't know/);
assert.deepEqual([...store.entries()],previousStorage,'preview must not change saved learning data');
console.log('Prototype smoke test passed: onboarding, reveal, rating, undo, save, summary, detail, report, isolated design preview.');
