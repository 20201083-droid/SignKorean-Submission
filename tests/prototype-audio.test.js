const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const clips = Object.fromEntries([['takeout', '포장'], ['open', '영업 중']].map(([id, text]) =>
  [id, {text, src:`assets/audio/eunkyeong/${id}.mp3`}]
));

function harness(options = {}) {
  const events = {}, windowEvents = {}, store = new Map(), audios = [];
  const element = () => {
    const classes = new Set();
    return {innerHTML:'', textContent:'', value:'', style:{}, dataset:{}, attributes:{},
      classList:{add:c=>classes.add(c), remove:c=>classes.delete(c), contains:c=>classes.has(c), toggle(c, on){on?classes.add(c):classes.delete(c);}},
      setAttribute(key, value){this.attributes[key]=value;}, addEventListener(){}, focus(){}, clientWidth:340};
  };
  const app = {...element(), contains(){return true;}, addEventListener(name, handler){events[name]=handler;}};
  let markup = '', listen = null;
  Object.defineProperty(app, 'innerHTML', {
    get(){return markup;},
    set(html){
      markup = html;
      const match = html.match(/data-action="speak" data-id="([^"]+)"/);
      listen = match?{...element(), dataset:{action:'speak', id:match[1]}}:null;
    }
  });
  app.querySelectorAll = () => listen?[listen]:[];
  const toast = element();
  const nodes = {app, 'toast-host':toast, 'swipe-card':element(), 'screen-links':element()};
  class AudioMock {
    constructor(src){this.src=src; this.currentTime=0; this.pauseCalls=0; this.playCalls=0; audios.push(this);}
    play(){this.playCalls++; return options.play?options.play(this):Promise.resolve();}
    pause(){this.pauseCalls++;}
    emit(name){this[`on${name}`]?.();}
  }
  const context = {
    document:{getElementById:id=>nodes[id]||element(), addEventListener(){}},
    window:{Capacitor:options.native?{getPlatform:()=>"android",Plugins:{KoreanTts:options.native}}:undefined, Audio:AudioMock, SignKoreanAudio:{provider:'typecast', voiceName:'은경', source:'api-page', generated_by:'codex', clips:options.clips??clips}, SignKoreanGeminiAudio:{provider:'gemini',voiceName:'Sulafat',clips:options.geminiClips??{}}, addEventListener(name, handler){windowEvents[name]=handler;}},
    navigator:{onLine:true},
    localStorage:{getItem:key=>store.get(key)||null, setItem:(key,value)=>store.set(key,value), removeItem:key=>store.delete(key)},
    performance:{now:()=>0}, setTimeout(fn, delay){if(delay<1000)fn(); return 1;}, clearTimeout(){}, console, Date, URL
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'street-content.js'), 'utf8'), context, {filename:'street-content.js'});
  vm.runInNewContext(source, context, {filename:'app.js'});
  const click = (action, extra = {}) => events.click({target:{closest(){return {dataset:{action,...extra},classList:{contains(){return false;}}};}}, preventDefault(){}});
  for(let i=0;i<4;i++)click('onboard-next');
  click('reveal');
  return {click, app, toast, audios, windowEvents, context, store, get listen(){return listen;}};
}

test('manifest is loaded before the app, without an API key in the browser', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /<script src="assets\/audio\/manifest\.js"><\/script>\s*<script src="assets\/audio\/gemini-manifest\.js"><\/script>\s*<script src="reminders\.js"><\/script>\s*<script src="app\.js">/);
  assert.doesNotMatch(source, /speechSynthesis|SpeechSynthesisUtterance|X-API-KEY|TYPECAST_API_KEY|GEMINI_API_KEY|generativelanguage.googleapis.com/);
});

test('downloaded audio loads, plays, buffers and ends with accessible button states', () => {
  const h = harness();
  assert.match(h.listen.attributes['aria-label'], /포장 · 은경/);
  h.click('speak', {id:'takeout'});
  const audio = h.audios[0];
  assert.equal(audio.src, 'assets/audio/eunkyeong/takeout.mp3');
  assert.equal(audio.playCalls, 1);
  assert.match(h.listen.innerHTML, /Loading/);
  assert.equal(h.listen.attributes['aria-busy'], 'true');
  audio.emit('playing');
  assert.match(h.listen.innerHTML, /Stop/);
  assert.equal(h.listen.attributes['aria-busy'], 'false');
  assert.equal(h.listen.attributes['aria-pressed'], 'true');
  audio.emit('waiting');
  assert.match(h.listen.innerHTML, /Loading/);
  audio.currentTime=1;
  audio.emit('ended');
  assert.match(h.listen.innerHTML, /Listen/);
  assert.equal(h.listen.attributes['aria-pressed'], 'false');
  assert.equal(audio.currentTime, 0);
});

test('missing or mismatched clips never use a different voice', () => {
  for(const manifestClips of [{}, {takeout:{text:'wrong text',src:'assets/audio/eunkyeong/takeout.mp3'}}]){
    const h = harness({clips:manifestClips});
    assert.match(h.listen.attributes['aria-label'], /Audio unavailable/);
    h.click('speak', {id:'takeout'});
    assert.equal(h.audios.length, 0);
    assert.match(h.toast.innerHTML, /은경 audio has not been downloaded/);
  }
});

test('tap to stop and restart never overlaps playback or accepts stale errors', async () => {
  let rejectOld;
  const h = harness({play:audio=>h.audios.length===1?new Promise((resolve,reject)=>{rejectOld=reject;}):Promise.resolve()});
  h.click('speak', {id:'takeout'});
  const first = h.audios[0], oldEnded=first.onended;
  h.click('speak', {id:'takeout'});
  assert.equal(first.pauseCalls, 1);
  assert.equal(first.onended, null);
  h.click('speak', {id:'takeout'});
  const second=h.audios[1];
  second.emit('playing');
  rejectOld(new Error('Aborted previous load'));
  oldEnded();
  await Promise.resolve();
  assert.equal(second.pauseCalls, 0);
  assert.match(h.listen.innerHTML, /Stop/);
  assert.doesNotMatch(h.toast.innerHTML, /play 은경 audio/);
});

test('bookmark renders preserve playback; card changes, undo and pause stop it', () => {
  const h=harness();
  h.click('speak', {id:'takeout'});
  const first=h.audios[0];
  first.emit('playing');
  h.click('save-current');
  assert.equal(first.pauseCalls, 0);
  assert.match(h.listen.innerHTML, /Stop/);
  h.click('continue-review');
  assert.equal(first.pauseCalls, 1);
  h.click('reveal');
  h.click('speak', {id:'open'});
  const second=h.audios[1];
  h.click('undo');
  assert.equal(second.pauseCalls, 1);
  h.click('speak', {id:'takeout'});
  h.click('pause');
  assert.equal(h.audios[2].pauseCalls, 1);
});

test('navigation and leaving the page stop audio, including a pending load', () => {
  const h=harness({play:()=>new Promise(()=>{})});
  h.click('speak', {id:'takeout'});
  h.click('detail', {value:'takeout'});
  assert.equal(h.audios[0].pauseCalls, 1);
  h.click('speak', {id:'takeout'});
  h.click('preferences');
  assert.equal(h.audios[1].pauseCalls, 1);
  h.click('back');
  h.click('speak', {id:'takeout'});
  h.windowEvents.pagehide();
  assert.equal(h.audios[2].pauseCalls, 1);
});

test('browser play rejection resets controls and allows retry', async () => {
  const denied=Object.assign(new Error('blocked'), {name:'NotAllowedError'});
  const h=harness({play:()=>Promise.reject(denied)});
  h.click('speak', {id:'takeout'});
  await Promise.resolve();
  assert.match(h.toast.innerHTML, /Playback was blocked/);
  assert.match(h.listen.innerHTML, /Listen/);
  assert.equal(h.listen.attributes['aria-busy'], 'false');
  h.click('speak', {id:'takeout'});
  assert.equal(h.audios.length, 2);
  await Promise.resolve();
});

test('missing or invalid audio media reports a playback error', () => {
  const h=harness();
  h.click('speak', {id:'takeout'});
  h.audios[0].emit('error');
  assert.match(h.toast.innerHTML, /Couldn&#39;t play 은경 audio/);
  assert.match(h.listen.innerHTML, /Listen/);
  assert.equal(h.audios[0].pauseCalls, 1);
});

test('switching voices stops previous audio and plays only the selected local file', () => {
  const h=harness({geminiClips:{takeout:{text:'포장',src:'assets/audio/gemini-flash/takeout.mp3'}}});
  h.click('speak',{id:'takeout'});
  const typecast=h.audios[0];
  h.click('voice-settings');
  assert.equal(typecast.pauseCalls,1);
  assert.match(h.app.innerHTML,/voice-picker/);
  assert.match(h.app.innerHTML,/Gemini Flash · Sulafat/);
  h.click('set-voice',{value:'gemini'});
  assert.equal(JSON.parse(h.store.get('signkorean-prototype-v1')).audioProvider,'gemini');
  assert.match(h.listen.attributes['aria-label'],/Sulafat/);
  h.click('speak',{id:'takeout'});
  assert.equal(h.audios[1].src,'assets/audio/gemini-flash/takeout.mp3');
  h.click('set-voice',{value:'typecast'});
  assert.equal(h.audios[1].pauseCalls,1);
  h.click('speak',{id:'takeout'});
  assert.equal(h.audios[2].src,'assets/audio/eunkyeong/takeout.mp3');
});

test('unavailable Gemini stays unselected and never silently falls back on a missing clip', () => {
  const h=harness();
  h.click('voice-settings');
  assert.doesNotMatch(h.app.innerHTML,/data-value="gemini"/,'unavailable voice has no user-facing option');
  h.click('set-voice',{value:'gemini'});
  h.click('close-voice');
  assert.match(h.listen.attributes['aria-label'],/은경/);
  const partial=harness({geminiClips:{takeout:{text:'포장',src:'assets/audio/gemini-flash/takeout.mp3'}}});
  partial.click('set-voice',{value:'gemini'});
  partial.click('continue-review');
  partial.click('speak',{id:'open'});
  assert.equal(partial.audios.length,0);
  assert.match(partial.toast.innerHTML,/Sulafat audio has not been downloaded/);
});

test('new real-photo cards without dedicated clips never play a previous or similarly named recording', () => {
  const h=harness();
  h.click('speak',{id:'takeout'});
  const original=h.audios[0];
  for(const id of ['real-oliveyoung','real-daiso','real-coffee-shop','real-seoul-station','real-post-office','real-restroom']){
    h.click('detail',{value:id});
    assert.match(h.listen.attributes['aria-label'],/audio not downloaded|Audio unavailable/);
    h.click('speak',{id});
    assert.equal(h.audios.length,1,'no Audio object may be constructed for missing content');
    assert.match(h.toast.innerHTML,/audio has not been downloaded|Audio unavailable|Android app/);
  }
  assert.equal(original.pauseCalls,1);
});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deviceMock(status={available:true,offline:true,language:'ko-KR'}){
  const calls=[];let resolveSpeech,rejectSpeech;
  return {calls,status:async()=>status,
    speak(options){calls.push(['speak',options]);return new Promise((resolve,reject)=>{resolveSpeech=resolve;rejectSpeech=reject;});},
    stop(){calls.push(['stop']);rejectSpeech?.(new Error('CANCELLED'));return Promise.resolve();},
    openSettings:async()=>calls.push(['settings']),
    finish(){resolveSpeech?.();}};
}
test('native Android TTS speaks Korean brand names, while existing MP3 remains first priority',async()=>{
  const native=deviceMock(),h=harness({native});await tick();
  h.click('speak',{id:'takeout'});assert.equal(h.audios.length,1);assert.equal(native.calls.length,0);
  h.click('detail',{value:'real-daiso'});h.click('speak',{id:'real-daiso'});await tick();
  assert.equal(native.calls.find(c=>c[0]==='speak')[1].text,'다이소');
  assert.match(h.listen.innerHTML,/Stop/);native.finish();await tick();
  assert.match(h.listen.innerHTML,/Listen/);
});
test('native TTS cancels pending status on navigation, avoiding stale speech',async()=>{
  let release;const native=deviceMock();native.status=()=>new Promise(r=>{release=r;});
  const h=harness({native});h.click('detail',{value:'real-daiso'});h.click('speak',{id:'real-daiso'});
  h.click('tab',{value:'home'});release({available:true,offline:true});await tick();
  assert.equal(native.calls.filter(c=>c[0]==='speak').length,0);
  assert.ok(native.calls.some(c=>c[0]==='stop'));
});
test('native TTS stops on repeated tap, language change, Undo and card navigation without overlap',async()=>{
  const native=deviceMock(),h=harness({native});await tick();
  h.click('detail',{value:'real-daiso'});h.click('speak',{id:'real-daiso'});await tick();
  h.click('speak',{id:'real-daiso'});await tick();assert.match(h.listen.innerHTML,/Listen/);
  h.click('speak',{id:'real-daiso'});await tick();h.click('set-language',{value:'ja'});await tick();
  assert.equal(native.calls.filter(c=>c[0]==='speak').length,2);
  assert.ok(native.calls.filter(c=>c[0]==='stop').length>=2);
  assert.equal(h.audios.length,0);
});
test('missing Korean voice data and online-only voices offline show honest errors',async()=>{
  for(const status of [{available:false,reason:'KOREAN_DATA_MISSING'},{available:true,offline:false}]){
    const native=deviceMock(status),h=harness({native});await tick();h.context.navigator.onLine=false;
    h.click('detail',{value:'real-daiso'});h.click('speak',{id:'real-daiso'});await tick();
    assert.equal(native.calls.filter(c=>c[0]==='speak').length,0);
    assert.match(h.toast.innerHTML,/Install a Korean|internet connection/);
    assert.equal(h.listen.attributes['aria-pressed'],'false');
  }
});
test('native synthesis failures restore idle UI and allow retry; no Web Speech API fallback',async()=>{
  const native=deviceMock();native.speak=async()=>{throw Error('SYNTHESIS_FAILED');};
  const h=harness({native});await tick();h.click('detail',{value:'real-daiso'});
  h.click('speak',{id:'real-daiso'});await tick();
  assert.match(h.toast.innerHTML,/Korean pronunciation failed/);assert.equal(h.listen.attributes['aria-pressed'],'false');
  h.click('speak',{id:'real-daiso'});await tick();assert.equal(h.listen.attributes['aria-busy'],'false');
  assert.doesNotMatch(source,/speechSynthesis|SpeechSynthesisUtterance/);
});
test('all 100 active device-TTS cards invoke their own Korean ttsText, never an unrelated MP3',async()=>{
 const native=deviceMock(),h=harness({native});await tick();
 const cards=h.context.window.SignKoreanStreet.filter(c=>c.contentStatus!=='inactive'&&c.audioStatus==='device_tts');
 assert.equal(cards.length,100);
 for(const c of cards){
  h.click('detail',{value:c.id});h.click('speak',{id:c.id});await tick();
  assert.equal(native.calls.filter(x=>x[0]==='speak').at(-1)[1].text,c.ttsText,c.id);
  native.finish();await tick();
 }
 assert.equal(h.audios.length,0);
});
test('rating, Undo and pausing a native-TTS lesson stop device speech',async()=>{
 const native=deviceMock(),h=harness({native});await tick();
 h.click('category',{value:'food'});h.click('study-card',{value:'lesson-food-010'});h.click('replace-session');
 h.click('speak',{id:'lesson-food-010'});await tick();h.click('rate-known');await tick();
 assert.ok(native.calls.some(c=>c[0]==='stop'));h.click('undo');
 h.click('speak',{id:'lesson-food-010'});await tick();const before=native.calls.length;h.click('pause');await tick();
 assert.ok(native.calls.slice(before).some(c=>c[0]==='stop'));
});
