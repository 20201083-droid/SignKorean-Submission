import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p));
const source=p=>read(p).toString('utf8');
const pngSize=p=>{const b=read(p);assert.equal(b.subarray(1,4).toString(),'PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)];};

test('reviewed hanok artwork has complete adaptive and legacy launcher resources',()=>{
 assert.deepEqual(pngSize('branding/SignKorean_app_icon_reference02_1024.png'),[1024,1024]);
 const approved=JSON.parse(source('branding/android-icon-reference02-manifest.json'));
 assert.equal(approved.brandText,'SignKorean');
 assert.equal(approved.outputs.length,17);
 for(const output of approved.outputs){
  assert.deepEqual(pngSize(output.path),output.size);
  assert.equal(createHash('sha256').update(read(output.path)).digest('hex'),output.sha256,output.path);
 }
 assert.equal(approved.adaptiveCanvas,432);
 assert.equal(approved.safeRadius,132);
 for(const [x,y]of approved.protectedSignPoints)assert.ok(Math.hypot(x-216,y-216)<132,'whole sign stays inside safe circle');
 for(const [density,size,foreground] of [['mdpi',48,108],['hdpi',72,162],['xhdpi',96,216],['xxhdpi',144,324],['xxxhdpi',192,432]]){
  const dir='android/app/src/main/res/mipmap-'+density+'/';
  for(const name of ['ic_launcher','ic_launcher_round'])assert.deepEqual(pngSize(dir+name+'.png'),[size,size]);
  assert.deepEqual(pngSize(dir+'ic_launcher_foreground.png'),[foreground,foreground]);
 }
 for(const name of ['ic_launcher','ic_launcher_round']){
  const xml=source('android/app/src/main/res/mipmap-anydpi-v26/'+name+'.xml');
  assert.match(xml,/@drawable\/ic_launcher_blush_background/);assert.match(xml,/@mipmap\/ic_launcher_foreground/);
 }
 assert.match(source('android/app/src/main/res/drawable/ic_launcher_blush_background.xml'),/<gradient/);
 assert.match(source('android/app/src/main/AndroidManifest.xml'),/android:roundIcon="@mipmap\/ic_launcher_round"/);
 const appAttributes=source('android/app/src/main/AndroidManifest.xml').match(/<application\b([^>]+)>/s)[1].match(/\bandroid:\w+(?=\s*=)/g);
 assert.equal(new Set(appAttributes).size,appAttributes.length,'manifest application attributes must be unique');
 assert.ok(existsSync(resolve(root,'assets/branding/launch-art.webp')));
});

test('Android launch theme uses platform splash assets without delays or package changes',()=>{
 const styles=source('android/app/src/main/res/values/styles.xml');
 assert.match(styles,/windowSplashScreenBackground.*@color\/brand_splash/);
 assert.match(styles,/windowSplashScreenAnimatedIcon.*@drawable\/brand_splash_logo/);
 assert.match(styles,/postSplashScreenTheme.*@style\/AppTheme.NoActionBar/);
 assert.deepEqual(pngSize('android/app/src/main/res/drawable-nodpi/brand_splash_logo.png'),[432,432]);
 const config=JSON.parse(source('capacitor.config.json'));
 assert.equal(config.appId,'com.signkorean.app');
 assert.equal(config.plugins.SystemBars.insetsHandling,'css');
 assert.doesNotMatch(source('app.js'),/launch-brand|splashDelay|setKeepOnScreenCondition/);
 assert.match(source('index.html'),/class="launch-brand"/);
});

function harness(seed){
 const handlers={},store=new Map([['signkorean-prototype-v1',JSON.stringify(seed)]]);
 const node=()=>({innerHTML:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},focus(){},setPointerCapture(){},clientWidth:340});
 const app={...node(),contains(){return true;},querySelectorAll(){return[];},addEventListener(k,f){handlers[k]=f;}};
 const ctx={window:{location:{hash:''},addEventListener(){}},document:{getElementById:id=>id==='app'?app:node(),addEventListener(){}},navigator:{onLine:true},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},setTimeout(f,ms){if(ms<1000)f();return 1;},clearTimeout(){},performance:{now:()=>0},Date,URL,console};
 for(const f of ['street-content.js','i18n.js','app.js'])runInNewContext(source(f),ctx);
 return {app,click:(action,value)=>handlers.click({target:{closest:()=>({dataset:{action,value}})}}),data:()=>JSON.parse(store.get('signkorean-prototype-v1'))};
}

test('compact home uses six live counts, four existing destinations and truthful daily progress in every locale',()=>{
 const seed={onboardDone:true,saved:['takeout'],events:[{id:'open',retry:false,rating:'known',at:new Date().toISOString()},{id:'open',retry:true,rating:'again',at:new Date().toISOString()}],due:{open:'2099-01-01'}};
 for(const locale of ['en','ko','ja','zh-Hans']){
  const h=harness({...seed,language:locale});
  assert.equal((h.app.innerHTML.match(/class="home-category"/g)||[]).length,6);
  assert.equal((h.app.innerHTML.match(/class="home-action"/g)||[]).length,4);
  assert.match(h.app.innerHTML,/aria-valuemax="10" aria-valuenow="1"/);
  assert.doesNotMatch(h.app.innerHTML,/class="city-hero"|undefined|null/);
  h.click('review-saved');assert.match(h.app.innerHTML,/data-action="saved-tab" data-value="practice"/);
  h.click('profile');assert.match(h.app.innerHTML,/profile-brand/);
  h.click('preferences');assert.match(h.app.innerHTML,/data-action="set-language"/);
  h.click('set-language','en');
  assert.deepEqual(h.data().saved,seed.saved);assert.deepEqual(h.data().events,seed.events);assert.deepEqual(h.data().due,seed.due);
 }
});


test('home, profile and favicon share the approved reference-02 web icon, not the legacy single-letter artwork',()=>{
 const icon='assets/branding/icon-square.png';
 assert.deepEqual(pngSize(icon),[256,256]);
 // Pin the reviewed derivative artwork, not just an existing filename or dimensions.
 assert.equal(createHash('sha256').update(read(icon)).digest('hex'),'a4e3fa4c9996d0942ef80f996fff5d8a697d7bc346a3cf1899da5c2b249fe57d');
 assert.match(source('index.html'),/<link rel="icon" type="image\/png" href="assets\/branding\/icon-square.png">/);
 const h=harness({onboardDone:true,level:2,saved:['takeout'],events:[],due:{}});
 assert.match(h.app.innerHTML,/<img class="brand-symbol" src="assets\/branding\/icon-square.png"/);
 h.click('profile');
 assert.match(h.app.innerHTML,/<img class="profile-brand" src="assets\/branding\/icon-square.png"/);
 assert.doesNotMatch(source('app.js'),/assets\/branding\/icon-foreground.png/);
 assert.equal(h.data().level,2);assert.deepEqual(h.data().saved,['takeout']);
});
