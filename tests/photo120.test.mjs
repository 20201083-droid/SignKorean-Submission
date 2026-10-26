import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {loadCatalog,validatePublication} from '../scripts/validate-content.mjs';
test('120 active photos / 60 archived IDs, four locales, Korean speech routes and 20 original MP3s',async()=>{
 const all=await loadCatalog(),p=validatePublication(all);assert.equal(p.active,120);assert.equal(p.archived,60);
 assert.deepEqual(p.categories,{food:20,transport:20,shopping:20,stays:20,places:20,safety:20});
 const active=all.filter(c=>c.contentStatus!=='inactive');
 assert.equal(active.filter(c=>c.imageSourceType==='real_photo').length,6);
 assert.equal(active.filter(c=>c.imageSourceType==='ai_generated').length,20);
 assert.equal(active.filter(c=>c.imageSourceType==='ai_generated_photo').length,94);
 assert.equal(active.filter(c=>c.audioStatus==='device_tts').length,100);
 const audio=JSON.parse(await readFile(new URL('../assets/audio/manifest.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(audio.clips).length,20);
 for(const c of active){
  assert.match(c.ttsText,/[가-힣]/);assert.ok(!c.image.endsWith('.svg'));
  for(const lang of ['en','ko','ja','zh-Hans'])assert.ok(c.translations?.[lang]?.meaning||(lang==='en'&&c.en),c.id+lang);
  if(audio.clips[c.id])assert.equal(audio.clips[c.id].text,c.ttsText);
  else {assert.equal(c.audioStatus,'device_tts');assert.ok(!c.audioPath);}
 }
 for(const c of all.filter(c=>!c.id.startsWith('lesson-'))){
  const baseline=execFileSync('git',['show','88a8fba:'+c.image],{maxBuffer:16*1024*1024});
  assert.equal(createHash('sha256').update(baseline).digest('hex'),createHash('sha256').update(await readFile(new URL('../'+c.image,import.meta.url))).digest('hex'));
 }
 const plan=JSON.parse(await readFile(new URL('../content/photo-first-120.json',import.meta.url),'utf8'));assert.equal(plan.assets.length,82);
 for(const job of plan.assets){
  const asset=JSON.parse(await readFile(new URL('../content/photo-generation/'+job.id+'.json',import.meta.url),'utf8'));
  assert.ok(asset.review.textVerified&&asset.review.sceneVerified);assert.equal(asset.signText,active.find(c=>c.id===job.id).ko);
  assert.equal(asset.prompt,job.prompt);assert.equal(asset.sha256,active.find(c=>c.id===job.id).imageSha256);
 }
});
test('Android native bridge is registered, queries installed engines and prefers offline Korean voices',async()=>{
 const read=p=>readFile(new URL('../android/app/src/main/'+p,import.meta.url),'utf8');
 assert.match(await read('java/com/signkorean/app/MainActivity.java'),/registerPlugin\(KoreanTtsPlugin.class\)/);
 const java=await read('java/com/signkorean/app/KoreanTtsPlugin.java');
 for(const pattern of [/extends Plugin/,/@CapacitorPlugin\(name = "KoreanTts"\)/,/Locale.KOREA/,/isLanguageAvailable/,/isNetworkConnectionRequired/,/KEY_FEATURE_NOT_INSTALLED/,/QUEUE_FLUSH/,/engine.shutdown\(\)/,/handleOnPause/,/requestEpoch != epoch/])assert.match(java,pattern);
 assert.match(await read('AndroidManifest.xml'),/android.intent.action.TTS_SERVICE/);
});
