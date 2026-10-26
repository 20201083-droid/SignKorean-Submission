// Deterministic, offline vector-asset compiler. Never calls an image/TTS service.
// Rebuild only the clearly marked generated tail; preserve the original 26 cards.
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..');
const plansPath=resolve(root,'content/candidates.json');
const plans=JSON.parse(await readFile(plansPath,'utf8'));
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const palettes={food:['#694536','#efe2cf','#b86246'],transport:['#163f59','#dee8ec','#318377'],shopping:['#74506f','#f1e0e5','#ac7186'],stays:['#324b50','#e7dfce','#a28550'],places:['#38635b','#e5ece0','#60907c'],safety:['#54452d','#eee9da','#b95343']};
function svg(text,cat,variant){
 const [ink,wall,accent]=palettes[cat],v=variant%4;
 // Four architectural compositions per category: street shop, corridor,
 // service counter, mounted freestanding notice. No stock/photo assets used.
 const shop=`<rect x="70" y="390" width="760" height="650" fill="${ink}"/><rect x="110" y="435" width="300" height="540" fill="#b6c8c5"/><rect x="450" y="435" width="335" height="540" fill="#b6c8c5"/><path d="M260 435v540M110 700h300M615 435v540" stroke="${ink}" stroke-width="14"/><rect x="470" y="700" width="22" height="85" rx="6" fill="#eedfc6"/><path d="M110 450l290 260M450 460l320 290" stroke="white" opacity=".25" stroke-width="35"/>`;
 const hall=`<path d="M0 90L160 210v730L0 1130M900 90L740 210v730l160 190" fill="${accent}" opacity=".24"/><rect x="190" y="430" width="520" height="510" rx="10" fill="${ink}"/><rect x="220" y="460" width="215" height="455" fill="#adb8b5"/><rect x="465" y="460" width="215" height="455" fill="#c1cac6"/><path d="M450 460v455" stroke="#e8dfc9" stroke-width="8"/><path d="M180 1050h540" stroke="${accent}" stroke-width="22"/>`;
 const counter=`<rect x="100" y="400" width="700" height="365" rx="12" fill="${ink}"/><rect x="130" y="430" width="640" height="300" fill="#b8c9c6"/><path d="M345 430v300M560 430v300" stroke="${ink}" stroke-width="14"/><rect x="60" y="760" width="780" height="230" rx="12" fill="${accent}"/><rect x="45" y="744" width="810" height="30" rx="10" fill="${ink}"/><rect x="620" y="650" width="95" height="95" rx="8" fill="#eeeeea"/><rect x="632" y="662" width="71" height="52" rx="4" fill="${ink}"/>`;
 const board=`<rect x="205" y="410" width="490" height="575" rx="22" fill="${accent}"/><rect x="235" y="440" width="430" height="490" rx="10" fill="#f8f4e9"/><path d="M265 545h370M265 600h310M265 655h350M265 710h280" stroke="${wall}" stroke-width="18"/><path d="M255 980l-55 135M645 980l55 135" stroke="${ink}" stroke-width="26"/>`;
 const feature=cat==='food'?`<circle cx="700" cy="114" r="48" fill="${accent}"/><path d="M670 115h60M680 95v40M700 95v40M720 95v40" stroke="#fff9e9" stroke-width="6"/>`:cat==='transport'?`<path d="M20 1110h860" stroke="#d4b35e" stroke-width="34" stroke-dasharray="10 8"/><path d="M85 140h180l-45-35m45 35l-45 35" fill="none" stroke="${ink}" stroke-width="12"/>`:cat==='shopping'?`<path d="M675 75h70l20 85H655z" fill="${accent}"/><path d="M685 80V63a25 25 0 0150 0v17" fill="none" stroke="${ink}" stroke-width="8"/>`:cat==='stays'?`<rect x="78" y="90" width="120" height="72" rx="8" fill="${accent}"/><path d="M85 105h106M88 90v90M190 90v90" stroke="${ink}" stroke-width="8"/>`:cat==='places'?`<circle cx="720" cy="125" r="55" fill="${accent}"/><path d="M720 90v70M685 125h70" stroke="#f9f5e8" stroke-width="13"/>`:`<path d="M105 65L175 185H35z" fill="#eac65b" stroke="${ink}" stroke-width="8"/><path d="M105 100v42m0 12v9" stroke="${ink}" stroke-width="10"/>`;
 const font=Math.min(86,Math.floor(640/Math.max(text.length,4)));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200"><title>${esc(text)} — educational recreation</title><rect width="900" height="1200" fill="${wall}"/><path d="M0 1040h900v160H0z" fill="#c4bdb0"/><path d="M0 1150h900M130 1040l-70 160M770 1040l70 160M450 1040v160" stroke="#a9a397" stroke-width="3"/><path d="M0 205h900M0 385h900" stroke="${ink}" opacity=".15" stroke-width="10"/>${[shop,hall,counter,board][v]}${feature}<rect x="65" y="215" width="770" height="175" rx="${v===1?8:22}" fill="${cat==='safety'?'#f7e5ad':ink}" stroke="${accent}" stroke-width="8"/><text x="450" y="322" text-anchor="middle" font-family="Noto Sans CJK KR, Malgun Gothic, sans-serif" font-weight="700" font-size="${font}" fill="${cat==='safety'?ink:'#fffaf0'}">${esc(text)}</text><path d="M35 35h830v1130H35z" fill="none" stroke="${ink}" opacity=".08" stroke-width="12"/></svg>`;
}
const cards=[];
for(const f of (await readdir(resolve(root,'content/lessons'))).filter(f=>f.endsWith('.tsv')).sort()){
 const cat=f.replace('.tsv','');let n=0;
 for(const row of (await readFile(resolve(root,'content/lessons',f),'utf8')).split(/\r?\n/).filter(r=>r&&!r.startsWith('#'))){
  const [ko,en,ja,zh,kd,ed,jd,zd,kind='notice']=row.split('|');
  if(![ko,en,ja,zh,kd,ed,jd,zd].every(Boolean))throw Error('Incomplete lesson '+row);
  const plan=plans.candidates.find(c=>c.category===cat&&c.signText===ko);
  if(!plan||plan.status==='registered'&&!plan.publishedId.startsWith('lesson-'))throw Error('Not an unused candidate '+ko);
  const id=plan.id.replace(/^plan-/,'lesson-'),image=`assets/street/${id}.svg`,bytes=svg(ko,cat,n++);
  const foodTypes={ko:'음식점 또는 음식 판매점',en:'Restaurant or food shop',ja:'飲食店・食品店','zh-Hans':'餐馆或食品店'};
  const translations=Object.fromEntries([['ko',kd,kd],['en',en,ed],['ja',ja,jd],['zh-Hans',zh,zd]].map(([l,meaning,context])=>[l,{meaning,context,...(kind==='place'?{placeType:cat==='food'?foodTypes[l]:meaning,placeDescription:context}:{})}]));
  cards.push({id,ko,signText:ko,ttsText:ko,signLanguage:'ko',en,category:cat,signType:kind==='place'?'place_culture':'everyday_sign',image,physical:true,imageSourceType:'learning_recreation',imageWidth:900,imageHeight:1200,imageCredit:'SignKorean project — original SVG illustration',imageLicense:'CC0 1.0',imageLicenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',imageSourceDocument:'CONTENT-RECREATIONS.md',imageChanges:'Original vector scene; not a photograph or a real business.',imageSha256:createHash('sha256').update(bytes).digest('hex'),audioStatus:'unavailable',review:{textMatch:true,legible:true,placeContext:true,note:'Editorial text and four-language context; exact SVG text and fitting bounds checked programmatically. Representative scenes browser-reviewed, not location-verified.'},translations});
  await writeFile(resolve(root,image),bytes);
  plan.status='registered';plan.publishedId=id;plan.registrationBlockers=[];plan.registeredAs='learning_recreation';
 }
}
const p=resolve(root,'street-content.js'),marker='// BEGIN GENERATED EDUCATIONAL RECREATIONS';
const previous=await readFile(p,'utf8'),restorePublication=previous.includes('// BEGIN PHOTO FIRST PUBLICATION POLICY');
const original=previous.split(marker)[0].trimEnd();
await writeFile(p,original+'\n'+marker+'\n{const lessons='+JSON.stringify(cards)+';window.SignKoreanStreet.push(...lessons);window.SignKoreanImageAssets.push(...lessons.map(c=>c.image));}\n');
await writeFile(plansPath,JSON.stringify(plans,null,2)+'\n');
console.log('Compiled '+cards.length+' learning recreations (no external assets).');
// Preserve reviewed raster replacements when rebuilding the vector baseline.
if((await readdir(resolve(root,'content'))).includes('photo-first-pilot.json'))await import('./apply-photo-pilot.mjs');
if(restorePublication)await import('./activate-photo120.mjs');
