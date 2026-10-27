import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=path.resolve(import.meta.dirname,'..');
const source=fs.readFileSync(path.join(root,'reminders.js'),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function nativeMock({permission='granted',answer='granted',channelBlocked=false}={}){
 const calls=[],pending=new Map(),listeners={};
 const plugin={
  async checkPermissions(){calls.push(['check']);return {display:permission};},
  async requestPermissions(){calls.push(['request']);permission=answer;return {display:permission};},
  async createChannel(value){calls.push(['channel',plain(value)]);},
  async listChannels(){return {channels:[{id:'signkorean-study',importance:channelBlocked?0:3}]};},
  async areEnabled(){return {value:permission==='granted'};},
  async getPending(){calls.push(['pending']);return {notifications:[...pending.values()]};},
  async cancel({notifications}){calls.push(['cancel',plain(notifications)]);for(const {id} of notifications)pending.delete(id);},
  async schedule({notifications}){calls.push(['schedule',plain(notifications)]);for(const n of notifications)pending.set(n.id,plain(n));return {notifications:notifications.map(({id})=>({id}))};},
  async addListener(name,fn){listeners[name]=fn;return {remove:async()=>delete listeners[name]};}
 };
 return {plugin,calls,pending,listeners,setPermission:p=>permission=p};
}
function setup(seed={},options={}){
 const mock=nativeMock(options),ctx={window:{},console,Date,Intl};vm.runInNewContext(source,ctx);
 const data={language:'en',reminders:false,remindTime:'20:00',saved:['takeout'],events:[{id:'open'}],due:{open:'2099-01-01'},...seed};
 let saves=0,opened=0,zone='Asia/Seoul';
 const controller=ctx.window.SignKoreanReminders.create({getData:()=>data,save:()=>saves++,translate:k=>k==='Ready to learn 10 Korean signs today?'?({en:k,ko:'오늘도 한국어 간판 10개를 배워볼까요?',ja:'今日も韓国語の看板を10枚学びませんか？','zh-Hans':'今天也来学习10块韩语招牌吧！'})[data.language]:k,onOpen:()=>opened++,platform:options.platform||'android',plugin:mock.plugin,zone:()=>zone});
 return {...mock,data,controller,api:ctx.window.SignKoreanReminders,saves:()=>saves,opened:()=>opened,setZone:v=>zone=v};
}

test('OFF by default and legacy demo consent never requests permission or schedules an alarm',async()=>{
 for(const seed of [{},{reminders:true,remindTime:'19:00'},{reminders:false,remindersVersion:1}]){
  const h=setup(seed,{permission:'prompt'});await h.controller.init();assert.equal(h.saves(),0);assert.equal(h.pending.size,0);
  assert.equal(h.controller.time(),'20:00');assert.equal(h.controller.status.scheduled,false);
  assert.ok(!h.calls.some(([name])=>['request','schedule'].includes(name)));
 }
});

test('ON requests permission on explicit activation, schedules inexact local-time daily alarm, confirms pending and persists',async()=>{
 const h=setup({}, {permission:'prompt'});await h.controller.init();assert.ok(await h.controller.setEnabled(true));
 assert.equal(h.calls.filter(c=>c[0]==='request').length,1);assert.equal(h.data.reminders,true);assert.equal(h.data.remindersVersion,1);
 const n=h.pending.get(h.api.DAILY_ID);assert.deepEqual(n.schedule,{on:{hour:20,minute:0},repeats:true,allowWhileIdle:false});assert.equal(n.isExactNotification,false);assert.equal(n.title,'SignKorean');
 assert.deepEqual(h.data.saved,['takeout']);assert.deepEqual(h.data.due,{open:'2099-01-01'});
});

test('denied app or channel permission never reports ON or leaves a repeating alarm',async()=>{
 for(const options of [{permission:'prompt',answer:'denied'},{channelBlocked:true}]){
  const h=setup({},options);assert.equal(await h.controller.setEnabled(true),false);
  assert.equal(h.pending.size,0);assert.equal(h.data.reminders,false);assert.equal(h.controller.status.scheduled,false);assert.equal(h.controller.status.error,'denied');
 }
});

test('time change replaces one daily ID; OFF cancels both owned IDs but leaves unrelated alarms alone',async()=>{
 const h=setup();await h.controller.setEnabled(true);await h.controller.setTime('08:35');
 assert.equal(h.pending.size,1);assert.equal(h.data.remindTime,'08:35');assert.equal(h.pending.get(h.api.DAILY_ID).schedule.on.hour,8);
 assert.equal(await h.controller.setTime('25:00'),false);assert.equal(h.data.remindTime,'08:35');
 h.pending.set(55,{id:55});await h.controller.test();assert.equal(h.pending.size,3);await h.controller.setEnabled(false);
 assert.deepEqual([...h.pending.keys()],[55]);assert.equal(h.data.reminders,false);
});

test('test notification has a separate ID and actual 12-second schedule without changing daily settings',async()=>{
 const h=setup();await h.controller.init();const before=plain(h.data),now=Date.now();await h.controller.test();
 const n=h.pending.get(h.api.TEST_ID);assert.ok(Date.parse(n.schedule.at)>=now+11900);assert.ok(Date.parse(n.schedule.at)<=Date.now()+12000);assert.equal(n.isExactNotification,false);
 assert.deepEqual(h.data,before);await h.controller.refresh();assert.ok(h.pending.has(h.api.TEST_ID),'a focus refresh must not cancel an independent test');
 await h.controller.setEnabled(true);const daily=plain(h.pending.get(h.api.DAILY_ID));await h.controller.test();assert.deepEqual(h.pending.get(h.api.DAILY_ID),daily);
 const denied=setup({}, {permission:'prompt'});assert.equal(await denied.controller.test(),false);assert.ok(!denied.calls.some(c=>c[0]==='request'));
});

test('relaunch reconciles missing schedules without permission prompt and avoids duplicate unchanged schedules',async()=>{
 const h=setup({reminders:true,remindersVersion:1,remindTime:'21:40'});await h.controller.init();assert.equal(h.pending.size,1);assert.equal(h.controller.time(),'21:40');
 const schedules=()=>h.calls.filter(c=>c[0]==='schedule').length;
 assert.equal(schedules(),1);await h.controller.refresh();assert.equal(schedules(),1);
 h.pending.clear();await h.controller.refresh();assert.equal(schedules(),2);assert.ok(!h.calls.some(c=>c[0]==='request'));
 h.setPermission('denied');await h.controller.refresh();assert.equal(h.controller.status.scheduled,false);assert.equal(h.pending.size,0);assert.equal(h.data.reminders,true,'retain the explicit user preference so restoration can reconcile');
 h.setPermission('granted');await h.controller.refresh();assert.equal(h.pending.size,1);
});

test('language and time zone changes replace the current OS schedule and localize all four message bodies',async()=>{
 const h=setup();await h.controller.setEnabled(true);
 for(const language of ['en','ko','ja','zh-Hans']){
  h.data.language=language;await h.controller.refresh();const n=h.pending.get(h.api.DAILY_ID);assert.ok(n.body);assert.equal(JSON.parse(n.extra.config).language,language);
  if(language!=='en')assert.doesNotMatch(n.body,/Ready to learn/);
 }
 h.setZone('Europe/Paris');await h.controller.refresh();const n=h.pending.get(h.api.DAILY_ID);assert.equal(JSON.parse(n.extra.config).zone,'Europe/Paris');assert.deepEqual(n.schedule.on,{hour:20,minute:0});
});

test('OS schedule failures do not produce a false success; queued actions do not duplicate alarms',async()=>{
 const h=setup();h.plugin.schedule=async()=>{throw Error('OS rejected');};assert.equal(await h.controller.setEnabled(true),false);assert.equal(h.data.reminders,false);assert.equal(h.controller.status.scheduled,false);assert.equal(h.controller.status.error,'failed');
 const missing=setup();missing.plugin.schedule=async()=>({notifications:[]});assert.equal(await missing.controller.setEnabled(true),false);assert.equal(missing.data.reminders,false);
 const queue=setup();await Promise.all([queue.controller.setEnabled(true),queue.controller.setTime('09:00'),queue.controller.setTime('10:00')]);
 assert.equal(queue.pending.size,1);assert.equal(queue.pending.get(queue.api.DAILY_ID).schedule.on.hour,10);
});

test('browser reports unsupported without notification permission, storage mutation or false test success',async()=>{
 const h=setup({}, {platform:'web'}),before=plain(h.data);await h.controller.init();assert.equal(await h.controller.setEnabled(true),false);assert.equal(await h.controller.test(),false);
 assert.equal(h.controller.status.supported,false);assert.equal(h.controller.status.error,'unsupported');assert.deepEqual(h.data,before);assert.equal(h.calls.length,0);
});

test('retained notification tap listener routes only this app study IDs and can be removed',async()=>{
 const h=setup();await h.controller.init();const fn=h.listeners.localNotificationActionPerformed;
 fn({notification:{id:h.api.DAILY_ID,extra:{kind:'signkorean-study'}}});fn({notification:{id:h.api.TEST_ID,extra:{kind:'signkorean-study'}}});
 fn({notification:{id:8,extra:{kind:'signkorean-study'}}});assert.equal(h.opened(),2);await h.controller.dispose();assert.equal(h.listeners.localNotificationActionPerformed,undefined);
});

const appHarnessSource=fs.readFileSync(path.join(root,'tests/i18n.test.js'),'utf8');
const harnessCtx={fs,path,vm,root,console,Date,URL};
vm.runInNewContext(appHarnessSource.slice(appHarnessSource.indexOf('function harness('),appHarnessSource.indexOf("test('new and existing")).replace('return {app,ctx,store,click', 'return {change:value=>handlers.change({target:{id:"remind-time",value}}),app,ctx,store,click')+'\nthis.make=harness;',harnessCtx);

test('actual app integrates reminder ON, time change, language update, tap-to-home and data-preserving onboarding',async()=>{
 for(const onboardDone of [true,false]){
  const native=nativeMock();
  const h=harnessCtx.make({seed:{onboardDone,language:'en',level:2,saved:['takeout'],events:[],due:{}},mutate:w=>{
   w.Capacitor={getPlatform:()=> 'android',Plugins:{LocalNotifications:native.plugin}};
   vm.runInNewContext(source,{window:w,Date,Intl,console});
  }});
  await tick();h.click('notifications');await tick();h.click('toggle-reminders');await tick();
  assert.equal(h.data().reminders,true);assert.match(h.app.innerHTML,/aria-checked="true"/);
  h.change('08:15');await tick();assert.equal(h.data().remindTime,'08:15');assert.deepEqual(native.pending.get(730001).schedule.on,{hour:8,minute:15});
  h.click('start');const session=plain(h.data().session);h.click('set-language','ko');await tick();
  assert.match(native.pending.get(730001).body,/한국어/);
  native.listeners.localNotificationActionPerformed({notification:{id:730001,extra:{kind:'signkorean-study'}}});
  assert.deepEqual(plain(h.data().session),session);assert.deepEqual(plain(h.data().saved),['takeout']);
  if(onboardDone)assert.match(h.app.innerHTML,/오늘의 학습/);else assert.match(h.app.innerHTML,/data-action="onboard-next"/);
 }
});

test('Android manifest removes exact-alarm permission and restores after update, reboot and clock changes',()=>{
 const manifest=fs.readFileSync(path.join(root,'android/app/src/main/AndroidManifest.xml'),'utf8');
 assert.match(manifest,/SCHEDULE_EXACT_ALARM" tools:node="remove"/);assert.match(manifest,/USE_EXACT_ALARM" tools:node="remove"/);
 for(const action of ['MY_PACKAGE_REPLACED','TIMEZONE_CHANGED','TIME_SET'])assert.ok(manifest.includes(action));
 assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/<symbol id="i-bell"/);
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json')));assert.equal(pkg.dependencies['@capacitor/local-notifications'],'8.3.1');
});


test('a revoked permission is shown as blocked, with an explicit way to disable the saved reminder',async()=>{
 const native=nativeMock();const h=harnessCtx.make({seed:{onboardDone:true,reminders:true,remindersVersion:1,remindTime:'20:00'},mutate:w=>{
  w.Capacitor={getPlatform:()=> 'android',Plugins:{LocalNotifications:native.plugin}};
  vm.runInNewContext(source,{window:w,Date,Intl,console});
 }});await tick();native.setPermission('denied');h.click('notifications');await tick();
 assert.match(h.app.innerHTML,/aria-checked="false"/);assert.match(h.app.innerHTML,/Notifications are blocked/);assert.match(h.app.innerHTML,/data-action="disable-reminders"/);
 h.click('disable-reminders');await tick();assert.equal(h.data().reminders,false);assert.equal(native.pending.size,0);
});

test('preview never requests or schedules native alerts, even with an Android bridge',async()=>{
 const native=nativeMock();const h=harnessCtx.make({preview:true,mutate:w=>{
  w.Capacitor={getPlatform:()=> 'android',Plugins:{LocalNotifications:native.plugin}};
  vm.runInNewContext(source,{window:w,Date,Intl,console});
 }});await tick();h.click('notifications');h.click('toggle-reminders');h.click('test-reminder');await tick();
 assert.equal(native.calls.length,0);assert.equal(h.store.size,0);assert.match(h.app.innerHTML,/available in the Android app/);
});

test('explicit local-data deletion cancels native reminders first; no scheduled alerts survive a cleared profile',async()=>{
 const native=nativeMock();const h=harnessCtx.make({seed:{onboardDone:true,saved:['takeout']},mutate:w=>{
  w.Capacitor={getPlatform:()=> 'android',Plugins:{LocalNotifications:native.plugin}};
  vm.runInNewContext(source,{window:w,Date,Intl,console});
 }});await tick();h.click('notifications');h.click('toggle-reminders');await tick();h.click('test-reminder');await tick();assert.equal(native.pending.size,2);
 h.click('confirm-delete');await tick();assert.equal(native.pending.size,0);assert.match(h.app.innerHTML,/data-action="onboard-next"/);assert.equal(h.store.size,0);
});
