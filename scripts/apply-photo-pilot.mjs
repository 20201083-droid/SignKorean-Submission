// Offline application of visually reviewed photo-style assets. No image or audio API.
import {readFile,writeFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..');
const pilot=JSON.parse(await readFile(resolve(root,'content/photo-first-pilot.json'),'utf8'));
const path=resolve(root,'street-content.js'),source=await readFile(path,'utf8');
const ctx={window:{}};runInNewContext(source,ctx);
for(const asset of pilot.assets){
 if(!asset.review?.textVerified||!asset.review?.sceneVerified)throw Error('Unreviewed asset '+asset.id);
 if(!/^assets\/street\/photo-lesson-[a-z0-9-]+\.webp$/.test(asset.image))throw Error('Unsafe asset path');
 const card=ctx.window.SignKoreanStreet.find(c=>c.id===asset.id);
 if(!card||card.ko!==asset.signText)throw Error('Card/text mismatch '+asset.id);
 const bytes=await readFile(resolve(root,asset.image));await stat(resolve(root,asset.image));
 const hash=createHash('sha256').update(bytes).digest('hex');
 if(hash!==asset.sha256)throw Error('Asset changed after review '+asset.id);
 Object.assign(card,{image:asset.image,imageSourceType:'ai_generated_photo',imageWidth:asset.width,imageHeight:asset.height,imageSha256:hash,imageCredit:'SignKorean · built-in image_gen · codex',imageLicense:'AI-generated project asset; no third-party photograph license claimed',imageLicenseUrl:'',imageSourceDocument:'content/photo-first-pilot.json',imageChanges:'AI-generated fictional teaching scene; converted to WebP, no crop. Not a verified business or location.',imageProduction:{tool:'built-in image_gen',generatedBy:'codex',originalFile:asset.originalFile,prompt:asset.prompt},review:{...card.review,photoStyleReviewed:true,textMatch:true,legible:true,placeContext:true,note:asset.review.note}});
}
const marker='// BEGIN GENERATED EDUCATIONAL RECREATIONS';
if(!source.includes(marker))throw Error('Expected generated lesson boundary missing');
const lessons=ctx.window.SignKoreanStreet.filter(c=>c.id.startsWith('lesson-'));
await writeFile(path,source.split(marker)[0]+marker+'\n{const lessons='+JSON.stringify(lessons)+';window.SignKoreanStreet.push(...lessons);window.SignKoreanImageAssets.push(...lessons.map(c=>c.image));}\n');
console.log('Applied '+pilot.assets.length+' reviewed photo-style assets without changing lesson IDs or teaching fields.');
if(source.includes('// BEGIN PHOTO FIRST PUBLICATION POLICY'))await import('./activate-photo120.mjs');
