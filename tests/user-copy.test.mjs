import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=path.resolve(import.meta.dirname,'..');
const src=fs.readFileSync(path.join(root,'tests/i18n.test.js'),'utf8');
const harnessSource=src.slice(src.indexOf('function harness('),src.indexOf("test('new and existing"));
const sandbox={fs,path,vm,root,console,Date,URL};
vm.runInNewContext(harnessSource+'\nthis.makeHarness=harness;',sandbox);
const make=sandbox.makeHarness;
const development=/prototype|demo|preview version|demo mode|시제품|프로토타입|데모|시연용|試作品|プロトタイプ|デモ|演示|原型/i;
const hiddenActions=/data-action="(?:login|notifications|downloads|toggle-download|toggle-reminders|toggle-analytics|demo-social|send-report|open-report|menu-report|privacy-info)"/;

test('four languages present only available service features and truthful local storage copy',()=>{
 for(const language of ['en','ko','ja','zh-Hans']){
  const h=make({seed:{onboardDone:true,language,account:'Demo legacy account',saved:['takeout'],events:[],due:{},reports:[]}});
  for(const action of ['profile','preferences','privacy','help','categories']){
   h.click(action);
   assert.doesNotMatch(h.app.innerHTML,development,language+action);
   assert.doesNotMatch(h.app.innerHTML,hiddenActions,language+action);
   assert.doesNotMatch(h.app.innerHTML,/Demo legacy account|data-value="gemini"/);
   if(language!=='en')assert.doesNotMatch(h.app.innerHTML,/Clear learning data|ON THIS DEVICE|Your progress is saved on this device|Available Korean pronunciation/);
  }
  h.click('category','food');assert.doesNotMatch(h.app.innerHTML,development);assert.doesNotMatch(h.app.innerHTML,hiddenActions);
  h.click('start-category');h.click('card-menu');assert.doesNotMatch(h.app.innerHTML,hiddenActions);
  h.click('close-modal');h.click('rate-again');
  assert.doesNotMatch(h.app.innerHTML,development);
  assert.match(h.app.innerHTML,/data-action="continue-review"/);
  h.click('answer-close');
  for(let i=0;i<10;i++)h.click('rate-known');
  assert.equal(h.data().session.index,10);
  assert.doesNotMatch(h.app.innerHTML,development);
  assert.doesNotMatch(h.app.innerHTML,/data-action="login"/);
 }
});

test('hidden legacy actions cannot create fake accounts, alerts, downloads or sent reports; records persist',()=>{
 const seed={onboardDone:true,language:'en',account:'Demo old account',saved:['takeout'],events:[{id:'open',rating:'known',at:'2026-10-27T12:00:00Z'}],due:{open:'2099-01-01'},reports:[],reminders:true,analytics:false,downloads:['starter']};
 const h=make({seed});
 for(const action of ['demo-social','complete-login','send-demo-link','toggle-reminders','toggle-analytics','toggle-download','confirm-remove-pack','send-report'])h.click(action,'food');
 // Persist through an ordinary language change, then compare every existing record.
 h.click('set-language','ko');
 const actual=JSON.parse(JSON.stringify(h.data()));
 for(const key of ['account','saved','events','due','reports','reminders','analytics','downloads'])assert.deepEqual(actual[key],seed[key],key);
 const reloaded=make({seed:h.data()});reloaded.click('profile');
 assert.doesNotMatch(reloaded.app.innerHTML,/Demo old account/);assert.equal(reloaded.data().language,'ko');
});

test('onboarding retains four steps, product copy and the original storage key',()=>{
 for(const language of ['en','ko','ja','zh-Hans']){
  const h=make({seed:{onboardDone:false,language}});
  for(let step=0;step<4;step++){
   assert.doesNotMatch(h.app.innerHTML,development);
   if(language!=='en')assert.doesNotMatch(h.app.innerHTML,/Choose what you can read comfortably/);
   h.click('onboard-next');
  }
  assert.equal(h.data().onboardDone,true);assert.equal(h.data().session.targetIds.length,10);
  assert.equal(h.data().level,0);
 }
 assert.match(fs.readFileSync(path.join(root,'app.js'),'utf8'),/const STORAGE_KEY = "signkorean-prototype-v1"/);
 assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/class="inspector" hidden/);
});
