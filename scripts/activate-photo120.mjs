// Offline publication compiler: retain all 180 stable IDs, expose 120 reviewed photos.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {loadCatalog} from './validate-content.mjs';
const root=resolve(import.meta.dirname,'..');
const read=name=>readFile(resolve(root,name),'utf8');
const plan=JSON.parse(await read('content/photo-first-120.json'));
const pilot=JSON.parse(await read('content/photo-first-pilot.json'));
const original=await read('street-content.js'),ctx={window:{}};
runInNewContext(original,ctx);
const all=ctx.window.SignKoreanStreet;
const editorial=await loadCatalog();
if(all.length!==180)throw Error('Expected all 180 stable lesson IDs');
const selected=new Set([...all.filter(c=>!c.id.startsWith('lesson-')).map(c=>c.id),...pilot.assets.map(a=>a.id),...plan.assets.map(a=>a.id)]);
if(selected.size!==120)throw Error('Invalid selection size');
for(const category of ['food','transport','shopping','stays','places','safety'])
 if(editorial.filter(c=>selected.has(c.id)&&c.category===category).length!==20)throw Error('Unbalanced '+category);
for(const job of plan.assets){
 const asset=JSON.parse(await read('content/photo-generation/'+job.id+'.json'));
 if(!asset.review?.textVerified||!asset.review?.sceneVerified)throw Error('Review required '+job.id);
 const card=all.find(c=>c.id===job.id);
 if(!card||card.ko!==asset.signText||asset.prompt!==job.prompt)throw Error('Text/prompt mismatch '+job.id);
 if(asset.image!==`assets/street/photo-${card.id}.webp`)throw Error('Unexpected asset path');
 const hash=createHash('sha256').update(await readFile(resolve(root,asset.image))).digest('hex');
 if(hash!==asset.sha256)throw Error('Image changed since review '+job.id);
 Object.assign(card,{image:asset.image,imageWidth:asset.width,imageHeight:asset.height,imageSha256:hash,imageSourceType:'ai_generated_photo',imageCredit:'SignKorean · built-in image_gen · codex',imageLicense:'AI-generated project asset; no third-party photograph license claimed',imageLicenseUrl:'',imageSourceDocument:'content/photo-generation/'+card.id+'.json',imageChanges:'AI-generated fictional teaching scene; converted to WebP, no crop. Not a verified business or location.',imageProduction:{tool:'built-in image_gen',generatedBy:'codex',originalFile:asset.originalFile,prompt:asset.prompt},review:{...card.review,photoStyleReviewed:true,textMatch:true,legible:true,placeContext:true,note:asset.review.note||'Korean sign and scene visually reviewed against learning target.'}});
}
const boundary='// BEGIN GENERATED EDUCATIONAL RECREATIONS';
const policy=`\n// BEGIN PHOTO FIRST PUBLICATION POLICY\n{const active=new Set(${JSON.stringify([...selected])});for(const card of window.SignKoreanStreet){card.contentStatus=active.has(card.id)?'published':'inactive';card.ttsText=${JSON.stringify(Object.fromEntries(editorial.map(c=>[c.id,c.ko==='PC방'?'피시방':c.ttsText||c.ko])))}[card.id];if(!card.audioPath&&!${JSON.stringify(Object.keys(JSON.parse(await read('assets/audio/manifest.json')).clips))}.includes(card.id))card.audioStatus=active.has(card.id)?'device_tts':'unavailable';}}\n`;
// Publication flags are derived below, never serialized back into archived source lessons.
const lessons=all.filter(c=>c.id.startsWith('lesson-')).map(c=>{
 const lesson={...c,audioStatus:'unavailable',ttsText:c.ko};delete lesson.contentStatus;return lesson;
});
await writeFile(resolve(root,'street-content.js'),original.split(boundary)[0]+boundary+'\n{const lessons='+JSON.stringify(lessons)+';window.SignKoreanStreet.push(...lessons);window.SignKoreanImageAssets.push(...lessons.map(c=>c.image));}\n'+policy);
console.log('Published 120 photo-centered cards; preserved 60 inactive records and all 180 IDs.');
