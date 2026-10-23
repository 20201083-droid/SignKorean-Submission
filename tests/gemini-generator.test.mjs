import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { buildRequest, inspectWav, extractAudio, createSynthesizer, encodeWavToMp3, isMp3,
  generateGeminiAudio, safeGeminiError, validateSettings } from '../scripts/generate-gemini-audio.mjs';

const config = JSON.parse(await readFile(new URL('../gemini-audio.config.json',import.meta.url),'utf8'));
const clips = [{id:'takeout',text:'포장'},{id:'open',text:'영업 중'}];
function wav(seed=0) {
  const data=Buffer.alloc(2400,seed), header=Buffer.alloc(44);
  header.write('RIFF');header.writeUInt32LE(36+data.length,4);header.write('WAVE',8);
  header.write('fmt ',12);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);
  header.writeUInt16LE(1,22);header.writeUInt32LE(24000,24);header.writeUInt32LE(48000,28);
  header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);
  header.writeUInt32LE(data.length,40);return Buffer.concat([header,data]);
}
async function temporaryRoot(t) {
  const root=await mkdtemp(join(tmpdir(),'signkorean-gemini-test-'));
  t.after(async()=>{
    assert.ok(resolve(root).startsWith(`${resolve(tmpdir())}${sep}signkorean-gemini-test-`));
    await rm(root,{recursive:true,force:true});
  });return root;
}
const silent=()=>{};

test('Gemini request recites exact Korean text with separate style and no streaming',async()=>{
  validateSettings(config,clips);
  const request=buildRequest(config,'포장');
  assert.equal(request.input[0].content[0].text,'포장');
  assert.equal(request.input[0].content[0].annotations[0].style,config.style);
  assert.equal(request.generation_config.speech_config[0].voice,'Sulafat');
  assert.equal(request.response_format.mime_type,'audio/wav');
  assert.equal(request.stream,undefined);
  let call;
  const synthesize=createSynthesizer('fixture-private-key',async(url,options)=>{
    call={url,options};return {ok:true,json:async()=>({status:'completed',steps:[{
      type:'model_output',content:[{type:'audio',mime_type:'audio/wav',data:wav().toString('base64')}]
    }]})};
  });
  assert.deepEqual(await synthesize(request),wav());
  assert.equal(call.url,'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.equal(call.options.headers['x-goog-api-key'],'fixture-private-key');
  assert.ok(!call.url.includes('fixture-private-key'));
  assert.equal(JSON.parse(call.options.body).model,config.model);
});

test('invalid or incomplete audio is rejected and valid PCM is encoded to real MP3',()=>{
  assert.equal(inspectWav(wav()).durationSeconds,.05);
  const mp3=encodeWavToMp3(wav());
  assert.equal(isMp3(mp3),true);
  assert.notEqual(mp3.toString('ascii',0,4),'RIFF');
  for(const bytes of [Buffer.from('<html>error</html>'),wav().subarray(0,45),Buffer.alloc(50)]){
    assert.throws(()=>inspectWav(bytes));
  }
  assert.throws(()=>extractAudio({status:'failed',steps:[]}));
  assert.throws(()=>extractAudio({steps:[{type:'model_output',content:[{type:'text',text:'no audio'}]}]}));
  assert.throws(()=>extractAudio({steps:[{type:'model_output',content:[{type:'audio',mime_type:'audio/wav',data:Buffer.from('not WAV').toString('base64')}]}]}));
  for(const changed of [{model:'gemini-chat'}, {voiceName:'../escape'}, {sampleRate:0}]){
    assert.throws(()=>validateSettings({...config,...changed},clips));
  }
  assert.throws(()=>validateSettings(config,[{id:'../escape',text:'포장'}]));
  assert.throws(()=>validateSettings(config,[clips[0],clips[0]]));
});

test('downloads complete files with provenance and reuses verified cached clips',async t=>{
  const root=await temporaryRoot(t);let calls=0;
  const args={root,config,clips,log:silent,synthesize:async()=>wav(++calls)};
  const first=await generateGeminiAudio(args);
  assert.equal(calls,2);
  assert.equal(first.clips.takeout.src,'assets/audio/gemini-flash/takeout.mp3');
  assert.equal(first.voiceName,'Sulafat');
  const script=await readFile(join(root,'assets/audio/gemini-manifest.js'),'utf8');
  assert.match(script,/window.SignKoreanGeminiAudio/);
  const bytes=await readFile(join(root,first.clips.takeout.src));
  assert.equal(isMp3(bytes),true);
  assert.equal(bytes.length,first.clips.takeout.bytes);
  await generateGeminiAudio(args);
  assert.equal(calls,2,'unchanged files must not trigger more paid synthesis');
  await generateGeminiAudio({...args,config:{...config,voiceName:'Kore'}});
  assert.equal(calls,4,'a voice change must regenerate both clips');
});

test('partial failures are resumable and never modify Typecast assets',async t=>{
  const root=await temporaryRoot(t);let calls=0;
  const args={root,config,clips,log:silent,synthesize:async()=>{if(++calls===2)throw {status:429};return wav();}};
  await assert.rejects(generateGeminiAudio(args));
  const partial=JSON.parse(await readFile(join(root,'assets/audio/gemini-manifest.json'),'utf8'));
  assert.deepEqual(Object.keys(partial.clips),['takeout']);
  const next=[];
  await generateGeminiAudio({...args,synthesize:async request=>{next.push(request.input[0].content[0].text);return wav();}});
  assert.deepEqual(next,['영업 중']);
  await assert.rejects(readFile(join(root,'assets/audio/manifest.js')),{code:'ENOENT'});
  await writeFile(join(root,'assets/audio/gemini-flash/takeout.mp3'),'corrupt');
  const repaired=[];
  await generateGeminiAudio({...args,synthesize:async request=>{repaired.push(request.input[0].content[0].text);return wav();}});
  assert.deepEqual(repaired,['포장']);
});

test('HTTP errors never expose keys or raw response content',async()=>{
  const key='fixture-private-key';
  const synthesize=createSynthesizer(key,async()=>({ok:false,status:403,json:async()=>({error:key})}));
  await assert.rejects(synthesize(buildRequest(config,'포장')),error=>{
    assert.equal(error.status,403);
    assert.ok(!safeGeminiError(error).includes(key));return true;
  });
  for(const status of [400,401,403,404,429,500,503,undefined]){
    assert.ok(!safeGeminiError({status,message:key,headers:{'x-goog-api-key':key}}).includes(key));
  }
});
