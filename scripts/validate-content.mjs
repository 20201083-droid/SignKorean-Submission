import {readFile,stat} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=resolve(import.meta.dirname,'..');
export const categories=['food','transport','shopping','stays','places','safety'];
const normalize=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase();
export async function loadCatalog(){
 const ctx={window:{}};
 for(const f of ['street-content.js','i18n.js'])runInNewContext(await readFile(resolve(root,f),'utf8'),ctx);
 const src=await readFile(resolve(root,'app.js'),'utf8'),start=src.indexOf('  const starterCards = ')+23;
 const starters=runInNewContext(src.slice(start,src.indexOf('\n  ];',start)+4));
 return ctx.window.SignKoreanStreet.filter(c=>c.contentStatus!=='draft').map(c=>{
  const base={...starters.find(s=>s.id===c.id),...c};
  return {...base,translations:{...base.translations,...Object.fromEntries(['ja','zh-Hans','ko'].map(l=>[l,{...base.translations?.[l],...ctx.window.SignKoreanTranslations?.[c.id]?.[l]}]))}};
 });
}
export async function validateCards(cards){
 const baseline=JSON.parse(await readFile(resolve(root,'content/baseline-25.json'),'utf8'));
 const legacy=new Map(baseline.map(c=>[c.id,c]));const ids=new Set(),texts=new Set(),photos=new Map();
 const audio=JSON.parse(await readFile(resolve(root,'assets/audio/manifest.json'),'utf8'));
 const fields={meaning:'en',context:'context',gloss:'gloss',note:'note',example:'exampleEn',placeType:'placeTypeEn',placeDescription:'placeDescriptionEn',cultureTip:'cultureTipEn'};
 const fail=(c,s)=>{throw Error(c.id+': '+s);};
 for(const c of cards){
  if(!/^[a-z0-9-]+$/.test(c.id)||ids.has(c.id))fail(c,'duplicate or unsafe ID');ids.add(c.id);
  if(!categories.includes(c.category))fail(c,'invalid category');
  if(!['everyday_sign','place_culture','brand_store'].includes(c.signType))fail(c,'invalid sign type');
  const key=normalize(c.ko||c.signText||'');if(!key||texts.has(key))fail(c,'duplicate learning text');texts.add(key);
  const file=resolve(root,c.image||'');if(!/^assets\/street\/[a-z0-9-]+\.(png|jpe?g|webp|svg)$/.test(c.image||'')||!file.startsWith(root+sep))fail(c,'unsafe image path');
  if(!(await stat(file)).isFile())fail(c,'missing image');
  const hash=createHash('sha256').update(await readFile(file)).digest('hex');
  if(photos.has(hash)&&(!c.review?.distinctTarget||!c.review?.textMatch))fail(c,'same photo reused without distinct-target review');photos.set(hash,c.id);
  if(c.imageSourceType==='real_photo'&&(!c.rightsVerified||!c.imageCredit||!c.imageLicenseUrl||!c.imageSourceUrl?.startsWith('https://')||hash!==c.imageSha256))fail(c,'photo provenance/hash');
  for(const [field,old] of Object.entries(fields)){
   const en=c.translations?.en?.[field]||c[old];if(!en)continue;
   for(const l of ['ja','zh-Hans','ko'])if(!c.translations?.[l]?.[field]?.trim())fail(c,'missing '+l+' '+field);
  }
  if(!legacy.has(c.id)){
   if(!c.signText||!c.review?.textMatch||!c.review?.legible||!c.review?.placeContext)fail(c,'editorial evidence required');
   for(const l of ['en','ja','zh-Hans','ko']){
    if(!c.translations?.[l]?.meaning||!c.translations?.[l]?.context)fail(c,'new content translations incomplete');
    if(c.signType!=='everyday_sign'&&(!c.translations?.[l]?.placeType||!c.translations?.[l]?.placeDescription))fail(c,'place description missing '+l);
   }
   if(!c.audioPath&&!['unavailable','device_tts'].includes(c.audioStatus))fail(c,'explicit audio state required');
  }else{const b=legacy.get(c.id);if(c.category!==b.category||c.image!==b.image)fail(c,'legacy identity changed');}
  if(c.audioPath){if(!/^assets\/audio\/[a-z0-9/-]+\.mp3$/.test(c.audioPath))fail(c,'unsafe audio path');if(audio.clips[c.id]?.src!==c.audioPath||audio.clips[c.id]?.text!==c.ko)fail(c,'audio must match ID and Korean text');await stat(resolve(root,c.audioPath));}
  if(c.imageSourceType==='learning_recreation'){
   if(!c.image.endsWith('.svg')||hash!==c.imageSha256||!c.imageCredit||!c.imageLicenseUrl||!c.imageSourceDocument||c.ttsText!==c.signText)fail(c,'recreation provenance');
   const svg=await readFile(file,'utf8');
   if(/<script|<foreignObject|https?:|href=|onload=/i.test(svg.replace('http://www.w3.org/2000/svg',''))||!svg.includes('>'+c.signText+'</text>'))fail(c,'unsafe or mismatched SVG');
  }
  if(c.imageSourceType==='ai_generated_photo'&&(!c.image.endsWith('.webp')||hash!==c.imageSha256||c.imageProduction?.tool!=='built-in image_gen'||!c.imageProduction?.prompt||!c.review?.photoStyleReviewed))fail(c,'generated photo provenance/review');
 }
 for(const id of legacy.keys())if(!ids.has(id))throw Error('Missing original ID: '+id);
 for(const[id,clip]of Object.entries(audio.clips)){const c=cards.find(c=>c.id===id);if(!c||clip.text!==c.ko)throw Error('Audio text mismatch '+id);const b=await readFile(resolve(root,clip.src));if(createHash('sha256').update(b).digest('hex')!==clip.sha256)throw Error('Audio hash mismatch '+id);}
 return Object.fromEntries(categories.map(cat=>[cat,cards.filter(c=>c.category===cat).length]));
}
export function validatePublication(cards){
 const active=cards.filter(c=>c.contentStatus!=='inactive'),archived=cards.filter(c=>c.contentStatus==='inactive');
 if(cards.length!==180||active.length!==120||archived.length!==60)throw Error('Publication must preserve 180 IDs, 120 active / 60 archived');
 for(const category of categories)if(active.filter(c=>c.category===category).length!==20)throw Error('Publication count '+category);
 for(const card of active){
  if(card.image.endsWith('.svg')||!['ai_generated','ai_generated_photo','real_photo'].includes(card.imageSourceType))throw Error('Active lesson must be photo-centered '+card.id);
  if(!/[가-힣]/.test(card.ttsText||''))throw Error('Korean ttsText required '+card.id);
  if(!card.audioPath&&card.audioStatus!=='device_tts'&&!['ai_generated'].includes(card.imageSourceType))throw Error('Missing native TTS route '+card.id);
 }
 return {active:active.length,archived:archived.length,categories:Object.fromEntries(categories.map(c=>[c,active.filter(x=>x.category===c).length]))};
}
export async function validateCandidates(cards){
 const {candidates}=JSON.parse(await readFile(resolve(root,'content/candidates.json'),'utf8'));
 const ids=new Set(),texts=new Set();for(const c of candidates){if(ids.has(c.id)||texts.has(normalize(c.signText)))throw Error('Duplicate candidate '+c.id);ids.add(c.id);texts.add(normalize(c.signText));if(!categories.includes(c.category))throw Error('Candidate category');if(c.status==='registered'&&!cards.some(p=>p.id===c.publishedId&&p.category===c.category))throw Error('Unpublished candidate counted '+c.id);if(c.status==='candidate'&&!c.registrationBlockers.length)throw Error('Missing blocker '+c.id);}
 const counts=Object.fromEntries(categories.map(cat=>[cat,candidates.filter(c=>c.category===cat).length]));if(Object.values(counts).some(n=>n<50))throw Error('Candidate goal not met');return {counts,total:candidates.length,pending:candidates.filter(c=>c.status==='candidate').length};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const cards=await loadCatalog();console.log(JSON.stringify({stored:await validateCards(cards),publication:validatePublication(cards),candidates:await validateCandidates(cards)},null,2));}
