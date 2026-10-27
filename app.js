/* SignKorean interactive design prototype. All learning data stays in localStorage. */
(() => {
  "use strict";
  const STORAGE_KEY = "signkorean-prototype-v1";
  const DESIGN_PREVIEW = window.location?.hash === "#preview";
  const app = document.getElementById("app");
  const toastHost = document.getElementById("toast-host");
  const categories = [
    {id:"food",name:"Food & cafés",short:"Food",icon:"☕",hint:"Menus, takeout, ordering",color:"#fff0e8"},
    {id:"transport",name:"Transport",short:"Transport",icon:"↗",hint:"Exits, transfers, platforms",color:"#eee8ff"},
    {id:"shopping",name:"Shopping & payment",short:"Shopping",icon:"◈",hint:"Stores, prices, payment",color:"#ffe6ee"},
    {id:"stays",name:"Stays & buildings",short:"Stays",icon:"⌂",hint:"Entrances and shared spaces",color:"#f1eaff"},
    {id:"places",name:"Everyday places",short:"Places",icon:"✚",hint:"Pharmacies and services",color:"#e8f3ed"},
    {id:"safety",name:"Safety & notices",short:"Safety",icon:"!",hint:"Rules and warnings",color:"#fff0de"}
  ];
  const starterCards = [
    {id:"takeout",ko:"포장",roman:"pojang",en:"Takeout / to go",category:"food",scene:"cafe",image:"assets/street/takeout.png",context:"At a café or restaurant, this means you can take your order away instead of eating inside.",gloss:"포장 literally means wrapping or packing.",note:"You may also see 포장 가능 — takeout available.",exampleKo:"포장해 주세요.",exampleEn:"Please make it to go."},
    {id:"open",ko:"영업 중",roman:"yeongeop jung",en:"Open for business",category:"food",scene:"cafe",image:"assets/street/takeout.png",context:"A shop or restaurant is currently open and serving customers.",gloss:"영업 means business operation; 중 means in progress.",note:"The opposite sign is 영업 종료, meaning closed.",exampleKo:"지금 영업 중이에요.",exampleEn:"It's open now."},
    {id:"self",ko:"셀프",roman:"selpeu",en:"Self-service",category:"food",scene:"cafe",image:"assets/street/takeout.png",context:"At a café or restaurant, you may need to pick up water, utensils, or your order yourself.",gloss:"A Korean loanword from English “self”.",note:"Look nearby for a self-service station.",exampleKo:"물은 셀프입니다.",exampleEn:"Water is self-service."},
    {id:"exit",ko:"출구",roman:"chulgu",en:"Exit",category:"transport",scene:"metro",image:"assets/street/exit.png",context:"Follow this sign to leave a subway station or building.",gloss:"출 means going out; 구 means opening or entranceway.",note:"Subway exits usually also have a number.",exampleKo:"2번 출구로 가세요.",exampleEn:"Go to exit 2."},
    {id:"transfer",ko:"환승",roman:"hwanseung",en:"Transfer",category:"transport",scene:"metro",image:"assets/street/exit.png",context:"Follow this sign when changing to another subway line or bus.",gloss:"환 means change; 승 refers to riding.",note:"Station signs often show a line color beside this word.",exampleKo:"여기에서 환승하세요.",exampleEn:"Transfer here."},
    {id:"pharmacy",ko:"약국",roman:"yakguk",en:"Pharmacy",category:"places",scene:"pharmacy",image:"assets/street/pharmacy.png",context:"A place to buy medicine and ask a pharmacist for help.",gloss:"약 means medicine; 국 indicates a place or office.",note:"Over-the-counter medicine is commonly sold here.",exampleKo:"근처에 약국이 있어요?",exampleEn:"Is there a pharmacy nearby?"},
    {id:"entrance",ko:"입구",roman:"ipgu",en:"Entrance",category:"stays",scene:"notice",image:"assets/street/entrance.png",context:"This marks the way into a building, hotel, shop, or public facility.",gloss:"입 means enter; 구 means opening or doorway.",note:"The opposite is 출구 — exit.",exampleKo:"입구는 저쪽이에요.",exampleEn:"The entrance is over there."},
    {id:"unmanned",ko:"무인",roman:"muin",en:"Unstaffed",category:"shopping",scene:"notice",image:"assets/street/entrance.png",context:"This shop, counter, or machine operates without an employee present.",gloss:"무 means none; 인 means person.",note:"Check the instructions nearby for payment or entry.",exampleKo:"무인 매장입니다.",exampleEn:"This is an unstaffed store."},
    {id:"no-smoking",ko:"금연",roman:"geumyeon",en:"No smoking",category:"safety",scene:"notice",image:"assets/street/entrance.png",context:"Smoking is not allowed in this area.",gloss:"금 means prohibit; 연 means smoke.",note:"You will see this in buildings, stations, and many public places.",exampleKo:"이곳은 금연 구역입니다.",exampleEn:"This is a no-smoking area."},
    {id:"no-entry",ko:"출입 금지",roman:"churip geumji",en:"No entry",category:"safety",scene:"notice",image:"assets/street/entrance.png",context:"Do not enter the room or area beyond this sign.",gloss:"출입 means entering and leaving; 금지 means prohibition.",note:"Often used for staff-only or unsafe spaces.",exampleKo:"여기는 출입 금지입니다.",exampleEn:"Entry is prohibited here."},
    {id:"sold-out",ko:"매진",roman:"maejin",en:"Sold out",category:"shopping",scene:"notice",image:"assets/street/entrance.png",context:"Tickets, items, or a menu item are no longer available.",gloss:"매 means sell; 진 means exhausted or used up.",note:"For food, you might also see 재료 소진 — ingredients have run out.",exampleKo:"오늘 표는 매진됐어요.",exampleEn:"Today's tickets are sold out."}
  ];
  const cards = (window.SignKoreanStreet || starterCards).map(card=>({signType:"everyday_sign",imageSourceType:"ai_generated",...starterCards.find(item=>item.id===card.id),...card})).map(card=>window.SignKoreanLocalize?window.SignKoreanLocalize(card,"en"):card).filter(card=>!["draft","inactive"].includes(card.contentStatus)&&(!window.SignKoreanImageAssets||window.SignKoreanImageAssets.includes(card.image))&&(card.imageSourceType!=="real_photo"||(card.rightsVerified===true&&card.imageCredit&&card.imageLicense&&/^https:\/\//.test(card.imageSourceUrl||""))));
  const byId = Object.fromEntries(cards.map(c => [c.id,c]));
  function signKey(id){const c=byId[id];return String(c?.signText||c?.ko||id).normalize("NFC").trim().replace(/\s+/gu," ");}
  function uniqueSignIds(ids){const seenIds=new Set(),seenSigns=new Set();return ids.filter(id=>{if(!byId[id]||seenIds.has(id)||seenSigns.has(signKey(id)))return false;seenIds.add(id);seenSigns.add(signKey(id));return true;});}
  function normalizedSession(previous){
    const seenIds=new Set(),seenSigns=new Set(),items=[];
    let index=0;
    const oldIndex=Math.max(0,Math.min(previous.items.length,Number(previous.index)||0));
    for(let i=0;i<previous.items.length;i++){
      const item=previous.items[i],id=item.id;
      if(!byId[id]||seenIds.has(id)||seenSigns.has(signKey(id))||items.length>=10)continue;
      seenIds.add(id);seenSigns.add(signKey(id));items.push({...item,retry:false});
      if(i<oldIndex)index++;
    }
    return {...previous,items,index,targetIds:items.map(item=>item.id),ratings:{...previous.ratings},mode:previous.mode||"daily",policyVersion:2};
  }
  const catById = Object.fromEntries(categories.map(c => [c.id,c]));
  const fresh = () => ({language:"en",audioProvider:"typecast",onboardDone:false,level:0,interests:categories.map(c=>c.id),romanization:true,haptics:true,analytics:false,reminders:false,remindTime:"20:00",saved:[],events:[],due:{},streaks:{},downloads:["starter"],reports:[],account:null,session:null});
  let data = fresh();
  try { const stored=DESIGN_PREVIEW?null:JSON.parse(localStorage.getItem(STORAGE_KEY)||"null"); if(stored && typeof stored==="object") data={...data,...stored}; } catch (_) {}
  // Retire presentation cards without deleting any bookmarks or learning history.
  if(data.session?.items?.some(item=>!byId[item.id])){
    const previous=JSON.parse(JSON.stringify(data.session));
    data.archivedSessions=[...(Array.isArray(data.archivedSessions)?data.archivedSessions:[]),{reason:"photo-first-120",session:previous}];
    const items=previous.items.filter(item=>byId[item.id]);
    data.session=items.length?{...previous,items,index:previous.items.slice(0,previous.index).filter(item=>byId[item.id]).length,targetIds:previous.targetIds.filter(id=>byId[id]),ratings:Object.fromEntries(Object.entries(previous.ratings||{}).filter(([id])=>byId[id]))}:null;
    persist();
  }
  if(data.session?.items){
    const previous=data.session,next=normalizedSession(previous);
    const repaired=JSON.stringify(previous.items)!==JSON.stringify(next.items)||previous.index!==next.index||JSON.stringify(previous.targetIds)!==JSON.stringify(next.targetIds);
    if(repaired)data.archivedSessions=[...(Array.isArray(data.archivedSessions)?data.archivedSessions:[]),{reason:"unique-sign-session-v2",session:JSON.parse(JSON.stringify(previous))}];
    if(JSON.stringify(previous)!==JSON.stringify(next)){data.session=next;persist();}
  }
  const state = {screen:data.onboardDone?"home":"onboarding",stack:[],onboardStep:0,tab:"learn",categoryId:"food",exploreMode:"situation",savedTab:"bookmarked",savedFilter:"all",detailCardId:"takeout",detailOrigin:"home",reportCardId:"takeout",reportType:"",reportNote:"",email:"",emailError:"",loginStage:"choose",modal:null,lastUndo:null,offlineDemo:false,toastTimer:null};
  const languageNames=window.SignKoreanLanguages||{en:"English",ja:"日本語","zh-Hans":"简体中文"};
  const englishCards=cards.map(card=>({...card,translations:{...card.translations,...Object.fromEntries(Object.entries(window.SignKoreanTranslations?.[card.id]||{}).map(([locale,fields])=>[locale,{...card.translations?.[locale],...fields}]))}}));
  if(!Object.hasOwn(languageNames,data.language))data.language="en";
  function text(message){return window.SignKoreanText?window.SignKoreanText(message,data.language):message;}
  function markup(html){return window.SignKoreanMarkup?window.SignKoreanMarkup(html,data.language):html;}
  function refreshLanguage(){cards.forEach((card,i)=>Object.assign(card,window.SignKoreanLocalize?window.SignKoreanLocalize(englishCards[i],data.language):englishCards[i]));document.documentElement?.setAttribute("lang",data.language);}
  function languagePicker(){return `<section class="language-picker"><h3>${text("Language")}</h3><div role="group" aria-label="${text("Language")}">${Object.entries(languageNames).map(([id,name])=>`<button type="button" data-action="set-language" data-value="${id}" lang="${id}" aria-pressed="${data.language===id}" class="${data.language===id?"selected":""}">${name}</button>`).join("")}</div></section>`;}
  refreshLanguage();
  const pronunciation = {audio:null,native:false,token:0,id:null,context:null,phase:"idle"};
  function persist(){if(DESIGN_PREVIEW)return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}catch(_){}}
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));}
  function signLabel(card){return card.signText||card.ko;}
  function signLanguage(card){return card.signLanguage==="en"?"en":"ko";}
  function koreanName(card){return card.signText&&card.signText!==card.ko?`<p class="korean-brand-name">Korean brand name: <span lang="ko">${esc(card.ko)}</span></p>`:"";}
  function safeSourceUrl(value){try{const url=new URL(value);return url.protocol==="https:"?esc(url.href):"";}catch(_){return "";}}
  function photoCredits(card){
    if(card.imageSourceType==="learning_recreation")return '<p class="photo-origin-note">Learning recreation · not a photograph of a real business.</p><p class="photo-origin-note">SignKorean · CC0 1.0</p>';
    if(card.imageSourceType!=="real_photo")return '<p class="photo-origin-note">AI-generated scene · not a verified business photo.</p>';
    const source=safeSourceUrl(card.imageSourceUrl),license=safeSourceUrl(card.imageLicenseUrl);
    return `<details class="photo-source"><summary>Photo source &amp; license ${icon("arrow-right",14)}</summary><div class="photo-source-body"><strong>Real photograph</strong><p>${esc(card.imageTitle)} · ${esc(card.imageCredit)}</p><div class="photo-source-links">${source?`<a href="${source}" target="_blank" rel="noopener noreferrer">Original photo</a>`:""}${license?`<a href="${license}" target="_blank" rel="noopener noreferrer">${esc(card.imageLicense)}</a>`:esc(card.imageLicense)}</div><p>Photo date: ${esc(card.imageCapturedAt)}<br>${esc(card.imageChanges)}</p></div></details>`;
  }
  function icon(name,size=20){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;}
  function button(label,action,kind="primary",extra=""){const disabled=action==="send-report"&&!state.reportType?" disabled aria-disabled=\"true\"":"";return `<button type="button" class="btn ${kind} ${extra}" data-action="${action}"${disabled}>${label}</button>`;}
  function iconButton(name,action,label,extra=""){return `<button type="button" class="icon-btn ${extra}" data-action="${action}" aria-label="${esc(label)}"${name==="bookmark"?` aria-pressed="${extra.split(" ").includes("active")}"`:""}>${icon(name,20)}</button>`;}
  function topbar(title,back="back",right=""){const closing=["close","pause","summary-close"].includes(back);return `<header class="topbar"><div class="edge">${iconButton(closing?"x":"arrow-left",back,closing?"Close":"Back")}</div><h2>${esc(title)}</h2><div class="edge right">${right}</div></header>`;}
  function tabs(active){return `<nav class="bottom-tabs" aria-label="Main navigation">${[["home","Learn","home"],["saved","Saved","bookmark"],["profile","Profile","user"]].map(([a,l,i])=>`<button type="button" class="tab ${active===a?"active":""}" data-action="tab" data-value="${a}" aria-current="${active===a?"page":"false"}">${icon(i,20)}<span>${l}</span></button>`).join("")}</nav>`;}
  function statusbar(){return `<div class="statusbar"><span>9:41</span><span class="status-icons"><i></i><i></i><i></i></span></div>`;}
  function offline(){return state.offlineDemo || !navigator.onLine;}
  function offlineBanner(){return offline()?`<div class="offline-banner">${icon("wifi-off",16)}<span>Offline. Your progress is saved on this device.</span></div>`:"";}
  function localDate(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
  function dueIds(){const today=localDate();return cards.filter(c=>data.due[c.id] && data.due[c.id]<=today).map(c=>c.id);}
  function learnedIds(){return new Set(data.events.filter(e=>!e.retry).map(e=>e.id));}
  function newIds(){const learned=learnedIds(),signs=new Set([...learned].filter(id=>byId[id]).map(signKey));return cards.filter(c=>!learned.has(c.id)&&!signs.has(signKey(c.id))).map(c=>c.id);}
  const signTypes=[
    {id:"type:everyday_sign",name:"Everyday signs",icon:"↗",hint:"Everyday words and notices.",color:"#fff0e8"},
    {id:"type:brand_store",name:"Shops & brands",icon:"◈",hint:"Brand names and the types of shops behind them.",color:"#ffe6ee"},
    {id:"type:place_culture",name:"Places & culture",icon:"⌂",hint:"Places, services and life in Korea.",color:"#f1eaff"}
  ];
  function groupInfo(id){return catById[id]||signTypes.find(type=>type.id===id);}
  function matchesGroup(card,id){return id?.startsWith("type:")?card.signType===id.slice(5):card.category===id;}
  function placeLearning(card){return `${card.placeTypeEn||card.placeDescriptionEn?`<section class="place-learning"><h4>What kind of place is this?</h4>${card.placeTypeEn?`<strong>${esc(card.placeTypeEn)}</strong>`:""}${card.placeDescriptionEn?`<p>${esc(card.placeDescriptionEn)}</p>`:""}</section>`:""}${card.cultureTipEn?`<section class="place-learning"><h4>Korean culture tip</h4><p>${esc(card.cultureTipEn)}</p></section>`:""}`;}
  function availableIds(category,mode="daily"){
    // Due reviews retain their existing order and always precede new recommendations.
    const level=[0,1,2].includes(data.level)?data.level:0;
    const freshIds=[];
    for(const interested of [true,false]){
      const pool=newIds().filter(id=>data.interests.includes(byId[id].category)===interested);
      const bucket=name=>pool.filter(id=>(byId[id].difficulty||"beginner")===name);
      const beginner=bucket("beginner"),intermediate=bucket("intermediate"),advanced=bucket("advanced");
      if(level===0)freshIds.push(...beginner,...intermediate,...advanced);
      else if(level===2)freshIds.push(...advanced,...intermediate,...beginner);
      else {
        freshIds.push(...intermediate);
        for(let i=0;i<Math.max(beginner.length,advanced.length);i++){
          if(beginner[i])freshIds.push(beginner[i]);
          if(advanced[i])freshIds.push(advanced[i]);
        }
      }
    }
    const ids=mode==="new"?freshIds:mode==="review"?[...dueIds(),...needsPracticeIds()]:[...dueIds(),...freshIds];
    return uniqueSignIds(ids.filter(id=>!category||matchesGroup(byId[id],category)));
  }
  function levelHint(){return ["Start with familiar, everyday Korean signs.","Practice useful signs for everyday situations.","Try longer signs and more complex notices."][data.level]||"Start with familiar, everyday Korean signs.";}
  function futureDate(days){const d=new Date();d.setDate(d.getDate()+days);return localDate(d);}
  function showToast(message,actionLabel,callback){clearTimeout(state.toastTimer);toastHost.innerHTML=`<div class="toast"><span>${esc(text(message))}</span>${actionLabel?`<button type="button" id="toast-action">${esc(text(actionLabel))}</button>`:""}</div>`;if(callback){document.getElementById("toast-action").onclick=()=>{callback();toastHost.innerHTML="";};}state.toastTimer=setTimeout(()=>toastHost.innerHTML="",4000);}
  function go(screen,opts={}){if(state.screen!==screen)state.stack.push(state.screen);Object.assign(state,opts);state.screen=screen;state.modal=null;render();}
  function back(){if(state.modal){state.modal=null;render();return;}if(state.stack.length){state.screen=state.stack.pop();render();}else{state.screen="home";render();}}
  function tab(screen){state.stack=[];state.screen=screen;state.tab=screen;state.modal=null;render();}
  function demoNav(screen){if(screen==="learn" && !data.session)startSession();else if(screen==="summary" && !data.session){showToast("Finish a session to see your summary.");return;}else if(screen==="detail"){state.detailCardId=data.session?.items[data.session.index]?.id||"takeout";go("detail");}else if(screen==="category"){state.categoryId="food";go("category");}else if(screen==="report"){state.reportCardId=data.session?.items[data.session.index]?.id||"takeout";go("report");}else if(["home","saved","profile"].includes(screen))tab(screen);else go(screen);}
  function signFrame(card,extra="",zoom=false){const real=card.imageSourceType==="real_photo",recreated=card.imageSourceType==="learning_recreation",immersive=extra.includes("immersive-photo");const framing=immersive||real||recreated?`object-fit:contain;object-position:${esc(card.focus||"50% 50%")}`:`object-position:${esc(card.focus||"center 28%")}`;const ratio=card.imageWidth>0&&card.imageHeight>0?card.imageWidth/card.imageHeight:2/3;return `<div class="sign-frame scene-${card.scene||"street"} ${card.physical?"street-photo":""} ${real?"real-photo":card.imageSourceType==="ai_generated_photo"?"generated-photo":""} ${extra}" style="--source-ratio:${ratio}" ${zoom?`data-action="photo" data-id="${card.id}" role="button" tabindex="0" aria-label="Open enlarged sign photo"`:""}><div class="sign-canvas"><img src="${card.image}" alt="${card.physical?esc(recreated?text("Learning recreation"):real?"Photograph of a street sign in Korea":"AI-generated Korean street sign"):""}" style="${framing}" loading="${extra.includes("compact")?"lazy":"eager"}" decoding="async" draggable="false">${card.physical?"":`<span class="sign-lettering" lang="ko" aria-hidden="true">${esc(card.ko)}</span>`}</div>${zoom?`<button type="button" class="zoom-btn" data-action="photo" data-id="${card.id}" aria-label="Enlarge sign photo">${icon("expand",17)}</button>`:""}</div>`;}
  function categoryChip(cat,selected=false){const photo=state.screen==="onboarding"&&state.onboardStep===2?cards.find(c=>c.category===cat.id):null;return `<button type="button" class="chip ${selected?"selected":""} ${photo?"interest-photo":""}" data-action="onboard-category" data-value="${cat.id}" aria-pressed="${selected}">${photo?`<img src="${photo.image}" alt="" loading="lazy">`:""}<span>${esc(cat.name)}</span>${photo&&selected?icon("check",16):""}</button>`;}
  function renderOnboarding(){const step=state.onboardStep;let body="";if(step===0){body=`<div class="onboard-art"><img src="assets/street/takeout.png" alt="A Korean neighborhood café storefront"><div class="floating">포장 <span style="color:#678474">→ takeout</span></div></div>${languagePicker()}<div class="onboard-copy"><span class="tiny-label">A little Korean, everywhere</span><h2>Read the signs around you.</h2><p>Learn the Korean you will actually spot in cafés, stations, shops, and everyday streets.</p></div>`;}if(step===1){body=`<div class="onboard-stack" aria-hidden="true"><img src="${byId.takeout.image}" alt=""><img src="${(byId.bakery||cards[0]).image}" alt=""></div><div class="onboard-copy"><span class="tiny-label">Your starting point</span><h2>How much Korean can you read?</h2><p>Choose what you can read comfortably.</p><div class="choice-list">${["I can sound out Hangul","I know common words","I can read short phrases"].map((v,i)=>`<button type="button" class="choice ${data.level===i?"selected":""}" data-action="set-level" data-value="${i}" aria-pressed="${data.level===i}"><span>${v}</span>${data.level===i?icon("check",18):""}</button>`).join("")}</div></div>`;}if(step===2){body=`<div class="onboard-copy"><span class="tiny-label">Make it yours</span><h2>What do you want to spot first?</h2><p>Pick one or more. You can change this later.</p><div class="chips">${categories.map(c=>categoryChip(c,data.interests.includes(c.id))).join("")}</div></div>`;}if(step===3){body=`<div class="onboard-copy"><span class="tiny-label">One quick practice</span><h2>Take a look, then choose.</h2><p>Read the sign. Swipe left for help, or right if you know it. You can also use the buttons.</p><div class="tutorial-card" id="tutorial-card"><div class="mini-photo"><img src="assets/street/exit.png" alt="Blank yellow sign in a subway"></div><p>${state.tutorialRated?"Nice! In a real session, this choice shapes your review.":state.tutorialRevealed?"출구 means Exit. Swipe or choose below.":"What do you think this sign means?"}</p>${state.tutorialRevealed?`<div class="tutorial-hints"><button type="button" data-action="tutorial-again">← Learn again</button><button type="button" data-action="tutorial-known">I know this →</button></div>`:`<div class="tutorial-hints"><button type="button" data-action="tutorial-reveal">← I don’t know</button><button type="button" data-action="tutorial-known">I know this →</button></div>`}</div></div>`;}return `<div class="screen onboard">${topbar(`${step+1} of 4`,step===0?"onboard-back":"onboard-back",`<button type="button" class="text-btn" data-action="onboard-skip">Skip</button>`)}<div class="step-dots">${[0,1,2,3].map(i=>`<i class="${i===step?"active":""}"></i>`).join("")}</div><div class="scroll">${body}</div><div class="fixed-actions">${button(step===3?"Start learning":"Continue","onboard-next","lime","full")}</div></div>`;}
  function renderHome(){const avail=availableIds().length,resume=!!data.session&&data.session.index<data.session.items.length,today=new Set(data.events.filter(e=>!e.retry&&localDate(new Date(e.at))===localDate()).map(e=>e.id)).size,done=Math.min(10,today);return `<div class="screen city-home compact-home"><div class="scroll">${offlineBanner()}<header class="home-head"><div class="brand-row"><img class="brand-symbol" src="assets/branding/icon-square.png" alt=""><span class="brand-name">SignKorean</span></div>${iconButton("gear","preferences","Learning preferences","pale")}</header><div class="home-greeting"><section class="daily-practice"><div><span class="tiny-label">Your daily practice</span><h2>10 signs, a little closer.</h2>${button(resume?"Resume session":avail?"Start exploring":"Explore categories",resume?"resume":avail?"start":"categories","primary","small")}</div><div class="daily-ring" style="--daily-progress:${done*10}%" role="progressbar" aria-label="Signs completed" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${done}"><span><strong>${done}</strong> / 10</span></div></section><div class="home-actions">${[["grid","New sign practice","Study something new.","start-new"],["undo","Learn again","Review what you learned.","review-saved"],["bookmark","Saved signs","Keep your discoveries close.","saved"],["spark","Learning stats","Your learning at a glance.","profile"]].map(([i,title,sub,a])=>`<button type="button" class="home-action" data-action="${a}"><span class="home-action-icon">${icon(i,25)}</span><span class="grow"><strong>${title}</strong><small>${sub}</small></span>${icon("arrow-right",17)}</button>`).join("")}</div><div class="section-head"><h3>Explore by situation</h3><button type="button" class="text-btn" data-action="categories">See all ${icon("arrow-right",14)}</button></div><div class="home-category-list">${categories.map(c=>{const photo=cards.find(card=>card.category===c.id);return `<button type="button" class="home-category" data-action="category" data-value="${c.id}"><img src="${photo.image}" alt="" loading="lazy" decoding="async"><span><strong>${esc(c.short)}</strong><small>${cards.filter(card=>card.category===c.id).length} total signs</small></span></button>`;}).join("")}</div></div></div>${tabs("home")}</div>`;}
  function practiceDays(){return new Set(data.events.map(e=>e.at.slice(0,10))).size;}
  function sessionModeLabel(mode){return {new:"New signs",review:"Review",practice:"Selected sign",daily:"Daily practice"}[mode]||"Daily practice";}
  function startSession(category=null,firstId=null,mode="daily"){
    const available=availableIds(category,mode),selected=firstId&&byId[firstId]&&(!category||matchesGroup(byId[firstId],category))?firstId:null;
    const ids=uniqueSignIds(selected?[selected,...available]:available).slice(0,10);
    if(!ids.length){showToast(mode==="new"?"No new signs are ready. Choose review or explore your collection.":"No signs are ready here yet.");return;}
    data.session={items:ids.map(id=>({id,retry:false})),index:0,targetIds:ids,ratings:{},source:category||"daily",mode,policyVersion:2,startedAt:new Date().toISOString()};
    state.lastUndo=null;state.revealed=false;persist();state.screen="learn";state.stack=[];render();
  }
  function requestSession(category=null,firstId=null,mode="daily"){
    state.pendingCategoryId=category;state.pendingCardId=firstId;state.pendingMode=mode;
    if(!firstId&&!availableIds(category,mode).length){showToast(mode==="new"?"No new signs are ready. Choose review or explore your collection.":"No signs are ready here yet.");return;}
    if(data.session&&data.session.index<data.session.items.length){state.modal="session-conflict";render();}else startSession(category,firstId,mode);
  }

  function renderLearn(){
    if(!data.session)return renderHome();
    const s=data.session,item=s.items[s.index];
    if(!item)return renderSummary();
    const card=byId[item.id];
    const primaryDone=s.index;
    const position=`${primaryDone+1} of ${s.targetIds.length}`;
    const steps=s.targetIds.map((id,i)=>`<span class="${i<primaryDone?"complete":i===primaryDone?"current":""}"></span>`).join("");
    const upcoming=s.items.slice(s.index+1,s.index+3).map((next,i)=>({card:byId[next.id],depth:i+1})).reverse();
    const cardKey=`${s.startedAt}:${s.index}:${card.id}`,entering=state.photoCardKey!==cardKey;
    state.photoCardKey=cardKey;
    return `<div class="screen immersive-learn ${state.revealed?"is-revealed":"is-guessing"} photo-first ${card.imageWidth>card.imageHeight?"landscape-photo":""}">
      <header class="photo-header">
        ${iconButton("x","pause","Pause session")}
        <div class="photo-heading"><span class="photo-wordmark">SignKorean</span><h2 class="photo-position">${position}</h2><small class="photo-origin">${text(sessionModeLabel(s.mode))} · ${card.imageSourceType==="real_photo"?"Real photo":card.imageSourceType==="learning_recreation"?"Learning recreation":"AI scene"}</small></div>
        <div class="photo-header-tools">${iconButton("bookmark","save-current",data.saved.includes(card.id)?"Unsave sign":"Save sign",data.saved.includes(card.id)?"active":"")}${iconButton("more","card-menu","More options")}</div>
        <div class="learn-progress" role="progressbar" aria-label="Signs completed" aria-valuemin="0" aria-valuemax="${s.targetIds.length}" aria-valuenow="${primaryDone}">${steps}</div>
      </header>
      <div class="photo-deck ${card.imageSourceType==="real_photo"?"real-photo-deck":""} ${entering?"card-entering":""}" style="--photo-ratio:${card.imageWidth>0&&card.imageHeight>0?card.imageWidth/card.imageHeight:2/3}">
      <div class="swipe-underlay" aria-hidden="true"></div>
      ${upcoming.map(({card:next,depth})=>`<div class="immersive-card deck-back depth-${depth}" aria-hidden="true">${signFrame(next,"immersive-photo")}<div class="deck-tint"></div></div>`).join("")}
      <article class="swipe-card immersive-card" id="swipe-card" aria-label="Korean sign quiz. Swipe left if you don't know it to see the meaning, or right if you know it.">
        ${signFrame(card,"immersive-photo",true)}
        <div class="swipe-hint left" aria-hidden="true">${icon("arrow-left",22)} SHOW MEANING</div>
        <div class="swipe-hint right" aria-hidden="true">I KNOW THIS ${icon("check",22)}</div>
      </article>
      </div>
      <footer class="photo-controls" aria-label="Learning controls">
        <button type="button" class="photo-utility" data-action="undo" aria-label="Undo last choice" ${state.lastUndo?"":"disabled"}>${icon("undo",20)}</button>
        <button type="button" class="photo-meaning" data-action="rate-again" aria-label="I don't know — show meaning">${icon("arrow-left",18)}<span>Meaning</span></button>
        <button type="button" class="photo-known" data-action="rate-known">${icon("check",18)}<span>I know this</span></button>
        <button type="button" class="audio-btn photo-utility" data-action="speak" data-id="${card.id}" aria-label="Listen to pronunciation">${icon("volume",20)}<span>Listen</span></button>
      </footer>
    </div>`;
  }
  function ratingCounts(){const s=data.session,values=(s?.targetIds||[]).map(id=>s.ratings[id]);return {known:values.filter(x=>x==="known").length,again:values.filter(x=>x==="again").length};}
  function renderSummary(){const s=data.session;if(!s)return renderHome();const counts=ratingCounts();const completed=s.targetIds.filter(id=>["known","again"].includes(s.ratings[id])).length;const extra=s.items.length-s.targetIds.length;return `<div class="screen">${topbar("Session complete","summary-close")}<div class="scroll pad">${offlineBanner()}<div class="summary-hero"><div class="summary-burst">${icon("spark",36)}</div><h2>Nice work!</h2><p>You read ${completed} sign${completed===1?"":"s"} today.</p></div><div class="summary-stats"><div class="summary-stat"><strong>${completed}</strong><span>Signs seen</span></div><div class="summary-stat"><strong>${counts.known}</strong><span>I know this</span></div><div class="summary-stat"><strong>${counts.again}</strong><span>Learn again</span></div></div>${extra?`<p class="helper" style="text-align:center;margin:-3px 0 13px">${s.items.length} card views including quick retries</p>`:""}<div class="review-note">${icon("clock",20)}<span>${counts.again?`${counts.again} sign${counts.again===1?"":"s"} to review tomorrow`:`You're all caught up for today`}</span></div><div class="section-head"><h3>Signs you saw</h3></div><div class="learned-list">${s.targetIds.slice(0,5).map(id=>{const c=byId[id];return `<button type="button" class="list-row" data-action="detail" data-value="${id}"><span class="thumb">${signFrame(c,"compact")}</span><span class="grow"><strong lang="${signLanguage(c)}">${esc(signLabel(c))}</strong><small>${esc(c.en)}</small></span><span class="row-arrow">${icon("arrow-right",17)}</span></button>`;}).join("")}</div><div class="line-note" style="margin-top:16px">Your progress is saved on this device.</div></div><div class="fixed-actions">${button("Back to Learn","summary-close","primary","full")}<div style="text-align:center;margin-top:9px"><button type="button" class="text-btn" data-action="saved">Review saved signs</button>${state.lastUndo?` · <button type="button" class="text-btn" data-action="undo">Undo last rating</button>`:""}</div></div></div>`;}
  function renderCategories(){return `<div class="screen city-categories">${topbar("Explore by situation")}<div class="explore-tabs" role="group" aria-label="Explore signs by"><button type="button" data-action="explore-mode" data-value="situation" aria-pressed="${state.exploreMode==="situation"}">By situation</button><button type="button" data-action="explore-mode" data-value="type" aria-pressed="${state.exploreMode==="type"}">By sign type</button></div><div class="scroll pad">${offlineBanner()}<p class="category-intro">Little signs for every part of your day.</p><div class="category-grid city-category-grid">${(state.exploreMode==="type"?signTypes:categories).map(c=>{const photo=cards.find(x=>matchesGroup(x,c.id)),n=cards.filter(x=>matchesGroup(x,c.id)).length,learned=cards.filter(x=>matchesGroup(x,c.id)&&learnedIds().has(x.id)).length;return `<button type="button" class="category-tile" data-action="category" data-value="${c.id}">${photo?`<img src="${photo.image}" alt="" loading="lazy" decoding="async">`:`<div class="empty-category-art" aria-hidden="true">${icon("bookmark",28)}</div>`}<span class="cat-icon" aria-hidden="true">${c.icon}</span><strong>${esc(c.name)}</strong><small>${n?`${learned}/${n} signs learned`:"No verified content yet"}</small></button>`;}).join("")}</div><p class="category-source">Real photographs and AI-generated scenes. Photo sources are available in each sign’s details.</p></div>${tabs("home")}</div>`;}
  function renderCategory(){const c=groupInfo(state.categoryId);if(!c)return renderCategories();const group=cards.filter(x=>matchesGroup(x,c.id)),available=availableIds(c.id).length,ready=new Set(availableIds(c.id)),mode=availableIds(c.id,"new").length?"new":"review",sessionCount=availableIds(c.id,mode).length;return `<div class="screen category-study">${topbar(c.name)}<div class="scroll pad"><p class="category-intro">${esc(c.hint)}</p><div class="category-counts"><span><strong>${group.length}</strong> total signs</span><span><strong>${available}</strong> ready today</span></div><p class="category-count-note">Ready today includes new signs and reviews due. Other signs stay in your collection and can be practiced anytime.</p><p class="category-count-note">New sessions show unlearned signs only. Review sessions revisit learned signs.</p><div class="learned-list">${group.length?group.map(card=>`<button type="button" class="list-row" data-action="study-card" data-value="${card.id}"><span class="thumb">${signFrame(card,"compact")}</span><span class="grow"><strong lang="${signLanguage(card)}">${esc(signLabel(card))}</strong><small>${ready.has(card.id)?"Ready to study":"Not due · practice anytime"}</small></span>${icon("arrow-right",16)}</button>`).join(""):`<div class="empty"><h3>No signs here yet</h3><p>Verified photos and learning content will appear here when ready.</p></div>`}</div></div><div class="fixed-actions"><button type="button" class="btn primary full" data-action="start-category" ${sessionCount?"":"disabled"}>${sessionCount?`${text(mode==="new"?"Study new signs":"Review signs")} · ${Math.min(10,sessionCount)}`:group.length?"All caught up here":"No content to study"}</button></div></div>`;}
  function needsPracticeIds(){const due=new Set(dueIds());return cards.filter(c=>{const ratings=data.events.filter(e=>e.id===c.id).slice(-5).map(e=>e.rating);return due.has(c.id)||ratings.at(-1)==="again"||ratings.filter(r=>r==="again").length>=2;}).map(c=>c.id);}
  function renderSaved(){let ids=state.savedTab==="bookmarked"?data.saved.filter(id=>byId[id]):needsPracticeIds();if(state.savedFilter!=="all")ids=ids.filter(id=>byId[id].category===state.savedFilter);return `<div class="screen"><div class="topbar" style="justify-content:flex-start"><h2>Saved signs</h2></div><div class="segmented"><button type="button" class="${state.savedTab==="bookmarked"?"selected":""}" data-action="saved-tab" data-value="bookmarked">Bookmarked</button><button type="button" class="${state.savedTab==="practice"?"selected":""}" data-action="saved-tab" data-value="practice">Needs practice</button></div><div class="filter-strip"><button type="button" class="chip ${state.savedFilter==="all"?"selected":""}" data-action="saved-filter" data-value="all">All categories</button>${categories.map(c=>`<button type="button" class="chip ${state.savedFilter===c.id?"selected":""}" data-action="saved-filter" data-value="${c.id}">${esc(c.short)}</button>`).join("")}</div><div class="scroll pad" style="padding-top:0">${offlineBanner()}${state.savedTab==="practice"&&ids.length?`<button type="button" class="btn primary full" data-action="start-review">${text("Review signs")} · ${Math.min(10,availableIds(state.savedFilter==="all"?null:state.savedFilter,"review").length)}</button>`:""}${ids.length?`<div class="learned-list">${ids.map(id=>{const c=byId[id];return `<div class="list-row"><button type="button" data-action="detail" data-value="${id}" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;border:0;background:none;text-align:left;color:inherit;padding:0"><span class="thumb">${signFrame(c,"compact")}</span><span class="grow"><strong lang="${signLanguage(c)}">${esc(signLabel(c))}</strong><small>${esc(c.en)} · ${esc(catById[c.category].short)}</small></span></button><button type="button" class="icon-btn tiny" data-action="detail-listen" data-value="${id}" aria-label="Listen to pronunciation">${icon("volume",17)}</button>${state.savedTab==="bookmarked"?`<button type="button" class="icon-btn active tiny" data-action="unsave" data-id="${id}" aria-label="Remove saved sign">${icon("bookmark",17)}</button>`:icon("arrow-right",17)}</div>`;}).join("")}</div>`:`<div class="empty"><div class="empty-icon">${icon("bookmark",30)}</div><h3>${state.savedTab==="bookmarked"?"No saved signs yet":"Nothing needs extra practice right now"}</h3><p>${state.savedTab==="bookmarked"?"Tap the bookmark on any sign to keep it here.":"Keep learning to build your review list."}</p>${button("Start learning","start","primary")}</div>`}</div>${tabs("saved")}</div>`;}
  function renderDetail(){const c=byId[state.detailCardId]||cards[0];return `<div class="screen">${topbar("Sign details","back",`${iconButton("bookmark","save-detail","Save sign",data.saved.includes(c.id)?"active":"")}`)}<div class="scroll">${signFrame(c,"detail-photo",true)}<div class="detail-block"><div class="detail-header"><div><div class="hangul" lang="${signLanguage(c)}">${esc(signLabel(c))}</div>${data.romanization&&c.roman?`<div class="roman">${esc(c.roman)}</div>`:""}<div class="meaning">${esc(c.brandNameEn||c.en||c.ko)}</div></div><button type="button" class="audio-btn" data-action="speak" data-id="${c.id}">${icon("volume",17)} Listen</button></div></div><div class="detail-block">${koreanName(c)}<h3>Where you'll see it</h3><p>${esc(c.context)}</p></div>${placeLearning(c)}${c.gloss?`<div class="detail-block"><h3>Word by word</h3><p>${esc(c.gloss)}</p></div>`:""}${c.note?`<div class="detail-block"><h3>Good to know</h3><p>${esc(c.note)}</p></div>`:""}${c.exampleKo||c.exampleEn?`<div class="detail-block"><h3>Try saying it</h3>${c.exampleKo?`<p lang="ko" style="font-weight:800;color:var(--ink)">${esc(c.exampleKo)}</p>`:""}${c.exampleEn?`<p>${esc(c.exampleEn)}</p>`:""}</div>`:""}<div class="detail-block">${photoCredits(c)}</div></div></div>`;}
  function renderProfile(){return `<div class="screen"><div class="topbar" style="justify-content:flex-start"><h2>Profile</h2></div><div class="scroll pad">${offlineBanner()}<div class="profile-card"><span class="tiny-label" style="color:#a6c6ad">ON THIS DEVICE</span><h3 style="margin-top:8px">Your little Korea journal.</h3><p>Your progress is saved on this device.</p></div><div class="stat-strip"><div><strong>${data.saved.filter(id=>byId[id]).length}</strong><span>Saved signs</span></div><div><strong>${learnedIds().size}</strong><span>Signs learned</span></div><div><strong>${practiceDays()}</strong><span>Days practiced</span></div><div><strong>${dueIds().length}</strong><span>Reviews due</span></div></div><div class="section-head"><h3>Settings</h3></div><div class="settings-list">${[["gear","Learning preferences","preferences"],["bell","Study reminders","notifications"],["bookmark","Privacy & data","privacy"],["flag","Help","help"]].map(([i,l,a])=>`<button type="button" data-action="${a}">${icon(i,19)}<span>${l}</span>${icon("arrow-right",16)}</button>`).join("")}</div></div>${tabs("profile")}</div>`;}
  function renderPreferences(){return `<div class="screen">${topbar("Learning preferences")}<div class="scroll pad">${languagePicker()}<div class="section-head"><h3>Korean reading level</h3></div><div class="choice-list" style="margin-top:0">${["I can sound out Hangul","I know common words","I can read short phrases"].map((v,i)=>`<button type="button" class="choice ${data.level===i?"selected":""}" data-action="set-level" data-value="${i}" aria-pressed="${data.level===i}"><span>${v}</span>${data.level===i?icon("check",17):""}</button>`).join("")}</div><p class="helper">${text(levelHint())}</p><p class="helper">Changes apply to your next session. Every sign remains available.</p><div class="section-head"><h3>Interests</h3></div><p class="helper">Choose at least one. Changes shape your next session.</p><div class="chips">${categories.map(c=>categoryChip(c,data.interests.includes(c.id))).join("")}</div>${renderVoiceSettings()}<div class="section-head"><h3>Reading aids</h3></div><div class="settings-list"><div class="setting-row"><span>${icon("bookmark",18)}</span><span><strong>Show romanization</strong><small class="meta" style="display:block">Show Korean pronunciation in Latin letters</small></span><button type="button" class="switch ${data.romanization?"on":""}" data-action="toggle-roman" role="switch" aria-checked="${data.romanization}" aria-label="Show romanization"><i></i></button></div><div class="setting-row"><span>${icon("spark",18)}</span><span><strong>Haptic feedback</strong><small class="meta" style="display:block">A gentle tap when you rate a sign</small></span><button type="button" class="switch ${data.haptics?"on":""}" data-action="toggle-haptics" role="switch" aria-checked="${data.haptics}" aria-label="Haptic feedback"><i></i></button></div></div></div></div>`;}
  function reminderMessage(){
    if(!reminders?.status.supported)return "Study reminders are available in the Android app.";
    if(reminders.status.busy)return "Checking reminder settings…";
    if(reminders.status.error==="denied")return "Notifications are blocked. Allow SignKorean notifications in Android Settings, then return here.";
    if(reminders.status.error)return "Could not update reminders. Check permissions and try again.";
    return reminders.status.scheduled?"Daily reminder scheduled.":"Study reminders are off.";
  }
  function renderNotifications(){const supported=!!reminders?.status.supported,busy=!!reminders?.status.busy,enabled=!!reminders?.status.scheduled;return `<div class="screen study-reminders">${topbar("Study reminders")}<div class="scroll pad"><p class="helper">A daily moment for Korean signs.</p><div class="settings-list"><div class="setting-row"><span>${icon("bell",19)}</span><span class="grow"><strong>Daily study reminder</strong><small class="meta" style="display:block">Choose when you want to learn.</small></span><button type="button" class="reminder-toggle" data-action="toggle-reminders" role="switch" aria-checked="${enabled}" aria-label="Daily study reminder" ${!supported||busy?"disabled":""}><span class="switch ${enabled?"on":""}"><i></i></span></button></div><label class="setting-row" for="remind-time"><span class="grow">Reminder time</span><input id="remind-time" type="time" value="${esc(reminders?.time()||"20:00")}" ${!supported||busy?"disabled":""}></label></div><p class="line-note" role="status">${text(reminderMessage())}</p>${supported&&reminders?.desired()&&!enabled?`<button type="button" class="text-btn" data-action="disable-reminders" ${busy?"disabled":""}>Turn off reminders</button>`:""}<p class="helper">Reminders follow your device’s local time. Android battery settings may delay delivery.</p><div class="settings-list"><div class="setting-row"><span class="grow">Notification permission</span><strong>${text(!supported?"Android only":reminders?.status.permission==="granted"?"Allowed":reminders?.status.permission==="denied"?"Blocked":"Not requested")}</strong></div></div><button type="button" class="btn secondary full" data-action="test-reminder" ${!supported||busy||reminders?.status.permission!=="granted"?"disabled":""}>Send test notification</button><p class="helper">The test is scheduled in about 12 seconds. Android may deliver it later.</p><button type="button" class="text-btn" data-action="refresh-reminders" ${!supported||busy?"disabled":""}>Check reminder status</button></div></div>`;}

  function renderDownloads(){return `<div class="screen">${topbar("Offline learning")}<div class="scroll pad"><p class="line-note">The sign images and saved MP3 recordings are included in the app.</p><p class="helper" style="margin-top:16px">Other pronunciation uses Android Korean TTS. Depending on the installed voice, an internet connection may be required.</p></div></div>`;}
  function renderPrivacy(){return `<div class="screen">${topbar("Privacy & data")}<div class="scroll pad"><div class="section-head"><h3>About your data</h3></div><div class="line-note">Learning records, saved signs and preferences are stored on this device. No account or cloud sync is used.</div><div class="section-head"><h3>Clear learning data</h3></div><p class="helper" style="margin-bottom:12px">Your learning records, saved signs and preferences will be removed from this device. This cannot be undone.</p>${button("Clear this device\'s learning data","delete-prompt","warn","full")}</div></div>`;}
  function renderHelp(){return `<div class="screen">${topbar("Help")}<div class="scroll pad"><div class="section-head"><h3>How swiping works</h3></div><div class="line-note"><p>Look at the sign first. Swipe left to see its meaning, or right if you know it.</p><p style="margin-top:12px">Next sign saves it for review. Closing the meaning leaves your answer unchanged. Undo restores your last choice.</p></div><div class="section-head"><h3>Offline learning</h3></div><div class="line-note"><p>The sign images and saved MP3 recordings are included in the app.</p><p style="margin-top:12px">Other pronunciation uses Android Korean TTS. Depending on the installed voice, an internet connection may be required.</p></div></div></div>`;}
  function renderLogin(){return `<div class="screen">${topbar("Sign in")}<div class="scroll pad"><p class="line-note">This feature is not available yet.</p></div></div>`;}
  function renderReport(){return `<div class="screen">${topbar("Report a problem")}<div class="scroll pad"><p class="line-note">This feature is not available yet.</p></div></div>`;}
  function renderModal(){if(!state.modal)return "";if(state.modal==="photo"){const c=byId[state.photoCardId]||cards[0];return `<div class="photo-modal">${iconButton("x","close-modal","Close image")} ${signFrame(c,"")}<p lang="${signLanguage(c)}">${esc(signLabel(c))}</p></div>`;}let title="",body="",actions="";if(state.modal==="pause"){title="Pause your session?";body="Your completed choices are saved. Come back whenever you like.";actions=`${button("Keep learning","close-modal","secondary")}${button("Save and leave","leave-session","primary")}`;}if(state.modal==="card-menu"||state.modal==="detail-menu"){const id=state.modal==="card-menu"?data.session?.items[data.session.index]?.id:state.detailCardId;title="More options";body="Pronunciation options";actions=`${state.modal==="card-menu"&&state.revealed?button("View full details","menu-detail","secondary","full"):""}${button("Pronunciation options","voice-settings","outline","full")}`;state.menuCardId=id;}if(state.modal==="remove-pack"){title="Remove offline pack?";body="Your learning progress will stay saved.";actions=`${button("Cancel","close-modal","secondary")}${button("Remove pack","confirm-remove-pack","warn")}`;}if(state.modal==="delete"){title="Clear learning data?";body="Your learning records, saved signs and preferences will be removed from this device. This cannot be undone.";actions=`<div class="field"><label for="delete-confirm">Type DELETE to confirm</label><input id="delete-confirm" autocomplete="off" placeholder="DELETE"></div>${button("Cancel","close-modal","secondary")}${button("Clear data","confirm-delete","warn")}`;}if(state.modal==="report-done"){title="More options";body="This feature is not available yet.";actions=button("Close","close-modal","primary","full");}if(state.modal==="session-conflict"){title="Start a new session?";body="Completed choices stay saved. Unfinished cards in your current session will be replaced.";actions=`${button("Keep current","resume","secondary")}${button("Start new","replace-session","primary")}`;}if(state.modal==="privacy-info"){title="About your data";body="Learning records, saved signs and preferences are stored on this device. No account or cloud sync is used.";actions=button("Close","close-modal","primary","full");}return `<div class="modal-wrap" data-action="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div style="width:42px;height:4px;background:#d8dfd5;border-radius:5px;margin:-8px auto 20px"></div><h3>${esc(title)}</h3><p>${esc(body)}</p><div class="btn-row" style="flex-wrap:wrap">${actions}</div></div></div>`;}
  function renderCitySaved(){return renderSaved().replace('class="screen"','class="screen city-saved"');}
  function renderCityProfile(){return renderProfile().replace('class="screen"','class="screen city-profile"').replace('<div class="profile-card">','<div class="profile-card"><img class="profile-brand" src="assets/branding/icon-square.png" alt="">');}
  function renderCityPreferences(){return renderPreferences().replace('class="screen"','class="screen city-preferences"');}
  function renderPhotoMenu(){state.menuCardId=currentCard()?.id;return `<div class="modal-wrap meaning-wrap"><section class="modal meaning-sheet photo-menu" role="dialog" aria-modal="true" aria-label="More options"><div class="sheet-handle" aria-hidden="true"></div><div class="sheet-heading"><h3>More options</h3>${iconButton("x","close-modal","Close options")}</div><button type="button" class="photo-menu-row" data-action="voice-settings">${icon("volume",20)}<span>Pronunciation voice<small>${esc(voiceInfo().label)}</small></span>${icon("arrow-right",16)}</button>${languagePicker()}${currentCard()?photoCredits(currentCard()):""}</section></div>`;}
  function render(){if((pronunciation.audio||pronunciation.native)&&pronunciation.context!==audioContext())stopAudio();const view={onboarding:renderOnboarding,home:renderHome,learn:renderLearn,summary:renderSummary,categories:renderCategories,category:renderCategory,saved:renderCitySaved,detail:renderDetail,profile:renderCityProfile,preferences:renderCityPreferences,notifications:renderNotifications,downloads:renderDownloads,privacy:renderPrivacy,help:renderHelp,login:renderLogin,report:renderReport}[state.screen]||renderHome;app.innerHTML=markup(statusbar()+view()+(state.modal==="answer"?renderAnswerSheet():state.modal==="voices"?renderVoicePicker():state.modal==="card-menu"?renderPhotoMenu():renderModal()));updateAudioButtons();updateInspector();if(state.screen==="learn")bindSwipe();if(state.screen==="onboarding"&&state.onboardStep===3)bindTutorialSwipe();}
  function updateInspector(){const links=document.getElementById("screen-links");if(!links)return;const items=[["onboarding","Onboarding"],["home","Learn home"],["learn","Sign card"],["summary","Session summary"],["categories","Categories"],["saved","Saved signs"],["detail","Sign details"],["profile","Profile"],["preferences","Preferences"],["login","Sign in"],["report","Report"]];links.innerHTML=items.map(([s,l],i)=>`<button type="button" class="screen-link ${state.screen===s?"active":""}" data-screen="${s}"><b>${String(i+1).padStart(2,"0")}</b>${l}</button>`).join("");}
  function renderAnswerSheet(){const c=currentCard();if(!c)return "";return `<div class="modal-wrap answer-wrap meaning-wrap"><section class="modal answer-sheet meaning-sheet" role="dialog" aria-modal="true" aria-labelledby="revealed-word"><div class="sheet-handle" aria-hidden="true"></div><div class="sheet-heading"><span class="meaning-eyebrow">THE SIGN SAYS</span>${iconButton("x","answer-close","Close meaning and return to this quiz")}</div><div class="meaning-primary"><h2 class="hangul" id="revealed-word" lang="${signLanguage(c)}" tabindex="-1">${esc(signLabel(c))}</h2><h3 class="meaning">${esc(c.brandNameEn||c.en||c.ko)}</h3><button type="button" class="audio-btn meaning-listen" data-action="speak" data-id="${c.id}">${icon("volume",20)} Listen</button></div><div class="meaning-content"><details class="answer-more"><summary>Context & example ${icon("arrow-right",16)}</summary><div class="answer-extra">${koreanName(c)}${data.romanization&&c.roman?`<div class="roman">[ ${esc(c.roman)} ]</div>`:""}<section class="sign-meaning-explainer"><h4>What does it mean?</h4><p>${esc(c.gloss||c.en)}</p></section>${placeLearning(c)}${c.context||c.exampleKo||c.exampleEn?`<section class="real-life-explainer"><h4>In real life</h4>${c.context?`<p class="sheet-context">${esc(c.context)}</p>`:""}${c.note?`<p>${esc(c.note)}</p>`:""}${c.exampleKo||c.exampleEn?`<div class="example-bubble">${c.exampleKo?`<p lang="ko">${esc(c.exampleKo)}</p>`:""}${c.exampleEn?`<small>${esc(c.exampleEn)}</small>`:""}</div>`:""}</section>`:""}</div></details>${photoCredits(c)}</div><div class="meaning-footer">${button(`Next sign ${icon("arrow-right",18)}`,"continue-review","primary","full")}</div></section></div>`;}
  function closeAnswer(){state.modal=null;state.revealed=false;render();app.querySelector?.('[data-action="rate-again"]')?.focus();}
  function currentCard(){return byId[data.session?.items[data.session.index]?.id];}
  function reveal(){if(state.screen!=="learn"||state.modal||state.swipeLock)return;state.revealed=true;state.modal="answer";render();document.getElementById("revealed-word")?.focus();}
  function doRate(rating){if(state.screen!=="learn"||!data.session)return;if(!state.revealed){reveal();return;}const s=data.session,item=s.items[s.index];if(!item)return;state.lastUndo={session:JSON.parse(JSON.stringify(s)),events:JSON.parse(JSON.stringify(data.events)),due:{...data.due},streaks:{...data.streaks}};data.events.push({id:item.id,rating,retry:item.retry,at:new Date().toISOString()});s.ratings[item.id]=rating;if(!item.retry){if(rating==="again"){data.streaks[item.id]=0;data.due[item.id]=futureDate(1);}else{const streak=(data.streaks[item.id]||0)+1;data.streaks[item.id]=streak;data.due[item.id]=futureDate(streak===1?1:streak===2?3:streak===3?7:Math.min(60,7*Math.pow(2,streak-3)));}}s.index+=1;state.revealed=false;state.screen=s.index>=s.items.length?"summary":"learn";persist();if(data.haptics&&navigator.vibrate)navigator.vibrate(12);render();}
  function animateRate(rating){const card=document.getElementById("swipe-card");if(!card||state.swipeLock)return;if(rating==="again"&&!state.revealed){reveal();return;}state.swipeLock=true;app.querySelector?.(".answer-wrap")?.classList.add("leaving");stopAudio();state.modal=null;state.revealed=true;card.classList.add(rating==="known"?"go-right":"go-left");setTimeout(()=>{state.swipeLock=false;doRate(rating);},260);}
  function undo(){if(!state.lastUndo)return;stopAudio();data.session=state.lastUndo.session;data.events=state.lastUndo.events;data.due=state.lastUndo.due;data.streaks=state.lastUndo.streaks;state.lastUndo=null;state.revealed=false;state.modal=null;state.screen="learn";persist();render();showToast("Last choice undone.");}
  function toggleSave(id){if(!id)return;const exists=data.saved.includes(id);data.saved=exists?data.saved.filter(x=>x!==id):[id,...data.saved];persist();render();showToast(exists?"Removed from saved signs.":"Saved for later.",exists?"Undo":null,exists?()=>{data.saved.unshift(id);persist();render();}:null);}
  function openReport(id){state.reportCardId=id||currentCard()?.id||"takeout";state.reportType="";state.reportNote="";go("report");}
  function audioContext(){
    if(state.modal==="pause")return null;
    if(state.screen==="learn"&&currentCard())return `learn:${data.session.index}:${currentCard().id}`;
    if(state.screen==="detail")return `detail:${state.detailCardId}`;
    return null;
  }
  function audioClip(id){
    const clip=audioManifest()?.clips?.[id];
    return clip&&clip.text===byId[id]?.ko&&typeof clip.src==="string"&&clip.src?clip:null;
  }
  function audioManifest(provider=data.audioProvider){return provider==="gemini"?window.SignKoreanGeminiAudio:window.SignKoreanAudio;}
  function voiceInfo(provider=data.audioProvider){const gemini=provider==="gemini",name=gemini?(window.SignKoreanGeminiAudio?.voiceName||"Sulafat"):"은경";return {id:gemini?"gemini":"typecast",name,label:gemini?`Gemini Flash · ${name}`:"Typecast · 은경"};}
  function readyClips(provider){const clips=audioManifest(provider)?.clips||{};return cards.filter(c=>clips[c.id]?.text===c.ko&&clips[c.id]?.src).length;}
  function voiceOptions(){return ["typecast","gemini"].filter(provider=>readyClips(provider)>0).map(provider=>{const v=voiceInfo(provider),count=readyClips(provider),selected=(data.audioProvider||"typecast")===provider;return `<button type="button" class="voice-option ${selected?"selected":""}" data-action="set-voice" data-value="${provider}" role="radio" aria-checked="${selected}" ${count?"":"disabled"}><span class="voice-option-icon">${icon("volume",20)}</span><span class="grow"><strong>${esc(v.label)}</strong><small>${count?`${count} / ${cards.length} signs · downloaded audio`:"Not downloaded yet"}</small></span>${selected?icon("check",19):""}</button>`;}).join("");}
  function renderVoiceSettings(){return `<div class="section-head"><h3>Pronunciation voice</h3></div><p class="helper">Available Korean pronunciation</p><div class="voice-options" role="radiogroup" aria-label="Pronunciation voice">${voiceOptions()}</div>${deviceVoiceSettings()}`;}
  function renderVoicePicker(){return `<div class="modal-wrap voice-wrap"><section class="modal voice-picker" role="dialog" aria-modal="true" aria-labelledby="voice-title"><div class="sheet-handle" aria-hidden="true"></div><div class="sheet-heading"><h3 id="voice-title" tabindex="-1">Choose your voice</h3>${iconButton("x","close-voice","Close voice selection")}</div><p>Available Korean pronunciation</p><div class="voice-options" role="radiogroup" aria-label="Pronunciation voice">${voiceOptions()}</div><div class="voice-local-note">${icon("download",15)} Included pronunciation</div>${button("Done","close-voice","primary","full")}</section></div>`;}
  function closeVoicePicker(){state.modal=state.voiceReturnModal||null;state.voiceReturnModal=null;render();app.querySelector?.('[data-action="voice-settings"]')?.focus();}
  const nativeTts=window.Capacitor?.getPlatform?.()==="android"?window.Capacitor.Plugins?.KoreanTts:null;
  let nativeVoiceState=null;
  function nativeMessage(status){return !nativeTts?"Device pronunciation is available in the Android app.":!status?"Checking Korean voice…":!status.available?"Install a Korean TTS engine and Korean voice data in Android settings.":status.offline?"Korean device voice ready · works offline.":"Korean device voice requires an internet connection.";}
  async function checkNativeVoice(){
    if(!nativeTts)return null;
    try{nativeVoiceState=await nativeTts.status();}catch(_){nativeVoiceState={available:false,reason:"ENGINE_UNAVAILABLE"};}
    updateAudioButtons();
    const statusLine=app.querySelector?.('.device-voice p');if(statusLine)statusLine.textContent=text(nativeMessage(nativeVoiceState));
    return nativeVoiceState;
  }
  function deviceVoiceSettings(){return `<section class="device-voice"><h4>${text("Android Korean pronunciation")}</h4><p>${text(nativeMessage(nativeVoiceState))}</p>${nativeTts?`<button type="button" class="text-btn" data-action="tts-settings">${text("Open Android voice settings")}</button>`:""}</section>`;}
  function updateAudioButtons(){
    app.querySelectorAll('[data-action="speak"]').forEach(el=>{
      const id=el.dataset.id,active=pronunciation.id===id&&!!(pronunciation.audio||pronunciation.native);
      const loading=active&&pronunciation.phase==="loading",device=!audioClip(id),available=!!audioClip(id)||!!(nativeTts&&nativeVoiceState?.available);
      const label=text(loading?"Loading…":active?"Stop":available?"Listen":"Audio unavailable");
      const voice=device?{name:text("Android device voice"),label:text("Android Korean pronunciation")}:voiceInfo();
      el.innerHTML=el.classList.contains("photo-utility")?`${icon("volume",20)}<span class="photo-sr-only">${label}</span>`:el.classList.contains("listen-practice")?`${icon("volume",20)}<span>${label}<small>${active?esc(voice.name):"듣기 연습"}</small></span>`:`${icon("volume",17)} ${label}`;
      el.classList.toggle("speaking",active);
      el.setAttribute("aria-busy",String(loading));
      el.setAttribute("aria-pressed",String(active));
      el.setAttribute("aria-label",text(`${available?(active?"Stop":"Listen to"):"Audio unavailable for"} ${byId[id]?.ko||"Korean pronunciation"} · ${voice.name}${available?"":" · audio not downloaded"}`));
      el.title=device?text(nativeMessage(nativeVoiceState)):voice.label;
      if(device)el.setAttribute("aria-label",`${text(active?"Stop":available?"Listen":"Audio unavailable")} · ${byId[id]?.ko||""} · ${text(nativeMessage(nativeVoiceState))}`);
    });
  }
  function stopAudio(){
    const audio=pronunciation.audio,wasNative=pronunciation.native;
    pronunciation.token++;
    Object.assign(pronunciation,{audio:null,native:false,id:null,context:null,phase:"idle"});
    if(wasNative&&nativeTts)nativeTts.stop().catch(()=>{});
    if(audio){
      audio.onplaying=audio.onwaiting=audio.onended=audio.onerror=null;
      audio.pause();
      try{audio.currentTime=0;}catch(_){}
    }
    updateAudioButtons();
  }
  async function speakDevice(id){
    const token=pronunciation.token;
    Object.assign(pronunciation,{native:true,id,context:audioContext(),phase:"loading"});updateAudioButtons();
    const status=await checkNativeVoice();
    if(token!==pronunciation.token)return;
    if(!status?.available){stopAudio();showToast(nativeMessage(status));return;}
    if(!status.offline&&!navigator.onLine){stopAudio();showToast("Korean device voice requires an internet connection.");return;}
    pronunciation.phase="playing";updateAudioButtons();
    try{await nativeTts.speak({text:byId[id].ttsText||byId[id].ko,requestId:`sign-${token}`});if(token===pronunciation.token)stopAudio();}
    catch(error){if(token!==pronunciation.token)return;stopAudio();if(error?.message!=="CANCELLED")showToast("Korean pronunciation failed. Check Android voice settings and try again.");}
  }
  function speak(id){
    if(!byId[id])return;
    if((pronunciation.audio||pronunciation.native)&&pronunciation.id===id){stopAudio();return;}
    stopAudio();
    const clip=audioClip(id);
    const voice=voiceInfo();
    if(!clip){if(nativeTts)speakDevice(id);else showToast(byId[id].audioStatus==="device_tts"?nativeMessage(null):`${voice.name} audio has not been downloaded for this sign yet.`);return;}
    if(typeof window.Audio!=="function"){showToast("Audio playback isn't available in this browser.");return;}
    let audio;
    try{audio=new window.Audio(clip.src);}catch(_){showToast(`Couldn't load ${voice.name} audio. Please try again.`);return;}
    Object.assign(pronunciation,{audio,id,context:audioContext(),phase:"loading"});
    audio.preload="auto";
    const current=()=>pronunciation.audio===audio;
    const fail=error=>{
      if(!current())return;
      stopAudio();
      showToast(error?.name==="NotAllowedError"?"Playback was blocked. Tap Listen to try again.":`Couldn't play ${voice.name} audio. Check that the downloaded audio files are available, then try again.`);
    };
    audio.onplaying=()=>{if(current()){pronunciation.phase="playing";updateAudioButtons();}};
    audio.onwaiting=()=>{if(current()){pronunciation.phase="loading";updateAudioButtons();}};
    audio.onended=()=>{if(current())stopAudio();};
    audio.onerror=()=>fail();
    updateAudioButtons();
    try{
      const playResult=audio.play();
      if(playResult&&typeof playResult.catch==="function")playResult.catch(fail);
    }catch(error){fail(error);}
  }
  function bindSwipe(){const el=document.getElementById("swipe-card");if(!el||state.modal)return;let start=null;el.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;start={x:e.clientX,y:e.clientY,t:performance.now(),pointer:e.pointerId};try{el.setPointerCapture(e.pointerId);}catch(_){};});el.addEventListener("pointermove",e=>{if(!start||start.pointer!==e.pointerId)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dy)>Math.abs(dx)*1.4&&Math.abs(dy)>12)return;el.classList.add("dragging");el.style.transform=`translateX(${Math.max(-135,Math.min(135,dx))}px) rotate(${dx/30}deg)`;el.dataset.dir=dx<-18?"left":dx>18?"right":"";});const end=e=>{if(!start||start.pointer!==e.pointerId)return;const dx=e.clientX-start.x,dy=e.clientY-start.y,elapsed=Math.max(1,performance.now()-start.t);start=null;el.classList.remove("dragging");el.style.transform="";el.dataset.dir="";if(Math.abs(dy)>Math.abs(dx)*1.4)return;if(Math.abs(dx)>el.clientWidth*.25||Math.abs(dx)/elapsed>.5&&Math.abs(dx)>30){state.ignoreClickUntil=Date.now()+400;if(dx<0)reveal();else animateRate("known");}};el.addEventListener("pointerup",end);el.addEventListener("pointercancel",e=>{start=null;el.style.transform="";el.dataset.dir="";el.classList.remove("dragging");});}
  function bindTutorialSwipe(){const el=document.getElementById("tutorial-card");if(!el)return;let start=null;el.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;start={x:e.clientX,y:e.clientY,pointer:e.pointerId};try{el.setPointerCapture(e.pointerId);}catch(_){};});el.addEventListener("pointerup",e=>{if(!start||start.pointer!==e.pointerId)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx))return;if(dx<0)state.tutorialRevealed=true;else state.tutorialRated="known";render();});}
  function handleAction(action,el,event){const value=el.dataset.value,id=el.dataset.id;switch(action){
    case "back":back();break;
    case "tab":tab(value);break;
    case "onboard-back":if(state.onboardStep>0){state.onboardStep--;render();}break;
    case "onboard-skip":data.onboardDone=true;persist();tab("home");break;
    case "onboard-next":if(state.onboardStep<3){state.onboardStep++;render();}else{data.onboardDone=true;persist();startSession();}break;
    case "tutorial-reveal":state.tutorialRevealed=true;render();break;
    case "tutorial-again":state.tutorialRated="again";render();break;
    case "tutorial-known":state.tutorialRated="known";render();break;
    case "set-language":if(Object.hasOwn(languageNames,value)){stopAudio();data.language=value;refreshLanguage();persist();render();reminders?.refresh();}break;
    case "set-level":if(["0","1","2"].includes(value)){data.level=Number(value);persist();render();}break;
    case "onboard-category":if(data.interests.includes(value)){if(data.interests.length===1){showToast("Choose at least one interest.");break;}data.interests=data.interests.filter(x=>x!==value);}else data.interests.push(value);persist();render();break;
    case "start-new":requestSession(null,null,"new");break;
    case "start-review":requestSession(state.savedFilter==="all"?null:state.savedFilter,null,"review");break;
    case "start":if(data.session&&data.session.index<data.session.items.length){state.screen="learn";render();}else startSession();break;
    case "resume":state.modal=null;state.screen="learn";render();break;
    case "pause":state.modal="pause";render();break;
    case "leave-session":state.modal=null;state.screen="home";state.stack=[];persist();render();break;
    case "summary-close":data.session=null;state.lastUndo=null;persist();tab("home");break;
    case "categories":go("categories");break;
    case "explore-mode":if(["situation","type"].includes(value)){state.exploreMode=value;render();}break;
    case "category":state.categoryId=value;go("category");break;
    case "start-category":requestSession(state.categoryId,null,availableIds(state.categoryId,"new").length?"new":"review");break;
    case "study-card":if(byId[value]&&matchesGroup(byId[value],state.categoryId))requestSession(state.categoryId,value,"practice");break;
    case "replace-session":state.modal=null;startSession(state.pendingCategoryId||null,state.pendingCardId||null,state.pendingMode||"daily");break;
    case "saved":tab("saved");break;
    case "review-saved":state.savedTab="practice";tab("saved");break;
    case "profile":tab("profile");break;
    case "detail-listen":state.detailCardId=value;go("detail");speak(value);break;
    case "saved-tab":state.savedTab=value;render();break;
    case "saved-filter":state.savedFilter=value;render();break;
    case "detail":state.detailCardId=value;go("detail");break;
    case "save-current":toggleSave(currentCard()?.id);break;
    case "save-detail":toggleSave(state.detailCardId);break;
    case "unsave":toggleSave(id);break;
    case "photo":if(Date.now()<state.ignoreClickUntil)break;state.photoCardId=id;state.modal="photo";render();break;
    case "reveal":reveal();break;
    case "rate-again":reveal();break;
    case "continue-review":if(state.modal==="answer")animateRate("again");break;
    case "answer-close":closeAnswer();break;
    case "rate-known":animateRate("known");break;
    case "undo":undo();break;
    case "speak":speak(id);break;
    case "voice-settings":state.voiceReturnModal=state.modal;state.modal="voices";stopAudio();render();document.getElementById("voice-title")?.focus();break;
    case "tts-settings":if(nativeTts)nativeTts.openSettings().catch(()=>showToast("Could not open Android voice settings."));break;
    case "close-voice":closeVoicePicker();break;
    case "set-voice":if(!["typecast","gemini"].includes(value)||!readyClips(value)){showToast("This voice hasn't been downloaded yet.");break;}stopAudio();data.audioProvider=value;persist();if(state.modal==="voices"){state.modal=state.voiceReturnModal||null;state.voiceReturnModal=null;}render();showToast(`Voice selected: ${voiceInfo().label}`);break;
    case "card-menu":state.modal="card-menu";render();break;
    case "detail-menu":state.modal="detail-menu";render();break;
    case "menu-detail":state.modal=null;state.detailCardId=state.menuCardId;go("detail");break;
    case "menu-report":{const target=state.menuCardId;state.modal=null;openReport(target);break;}
    case "open-report":openReport(id);break;
    case "report-type":showToast("This feature is not available yet.");break;
    case "send-report":showToast("This feature is not available yet.");break;
    case "report-done":state.modal=null;back();break;
    case "close-modal":state.modal=null;render();break;
    case "modal-backdrop":if(event.target===el){state.modal=null;render();}break;
    case "preferences":go("preferences");break;
    case "notifications":go("notifications");reminders?.refresh();break;
    case "downloads":go("downloads");break;
    case "privacy":go("privacy");break;
    case "help":go("help");break;
    case "toggle-roman":data.romanization=!data.romanization;persist();render();break;
    case "toggle-haptics":data.haptics=!data.haptics;persist();render();break;
    case "toggle-reminders":reminders?.setEnabled(!reminders.status.scheduled);break;
    case "disable-reminders":reminders?.setEnabled(false);break;
    case "test-reminder":reminders?.test().then(ok=>{if(ok)showToast("Test notification scheduled. Android may delay delivery.");});break;
    case "refresh-reminders":reminders?.refresh();break;
    case "toggle-analytics":showToast("This feature is not available yet.");break;
    case "toggle-download":showToast("This feature is not available yet.");break;
    case "confirm-remove-pack":showToast("This feature is not available yet.");break;
    case "privacy-info":state.modal="privacy-info";render();break;
    case "delete-prompt":state.modal="delete";render();break;
    case "confirm-delete":if(document.getElementById("delete-confirm")?.value!=="DELETE"){showToast("Type DELETE to confirm.");break;}const clear=()=>{if(!DESIGN_PREVIEW)localStorage.removeItem(STORAGE_KEY);data=fresh();state.modal=null;state.onboardStep=0;state.stack=[];state.screen="onboarding";render();showToast("Learning data cleared.");};if(reminders?.status.supported)reminders.clear().then(ok=>{if(ok)clear();else showToast("Could not update reminders. Check permissions and try again.");});else clear();break;
    case "login":state.loginStage="choose";go("login");break;
    case "email-stage":showToast("This feature is not available yet.");break;
    case "send-demo-link":showToast("This feature is not available yet.");break;
    case "complete-login":showToast("This feature is not available yet.");break;
    case "demo-social":showToast("This feature is not available yet.");break;
    case "login-done":tab("profile");break;
  }}
  app.addEventListener("click",e=>{const el=e.target.closest("[data-action]");if(!el||!app.contains(el))return;handleAction(el.dataset.action,el,e);});
  app.addEventListener("input",e=>{if(e.target.id==="report-note"){state.reportNote=e.target.value;const count=document.getElementById("report-count");if(count)count.textContent=String(state.reportNote.length);}if(e.target.id==="email-input")state.email=e.target.value;});
  app.addEventListener("change",e=>{if(e.target.id==="remind-time")reminders?.setTime(e.target.value);});
  app.addEventListener("keydown",e=>{if(e.target.closest("input,textarea,select"))return;if(e.target.matches('.sign-frame[role="button"]')&&(e.key==="Enter"||e.key===" ")){e.preventDefault();handleAction("photo",e.target,e);}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(state.modal==="voices"){closeVoicePicker();}else if(state.modal==="answer"){closeAnswer();}else if(state.modal){state.modal=null;state.revealed=false;render();}else if(state.screen!=="home")back();return;}if(["answer","voices"].includes(state.modal)&&e.key==="Tab"){const dialog=app.querySelector?.(state.modal==="voices"?".voice-picker":".answer-sheet");const focusable=dialog?.querySelectorAll("button:not(:disabled),[tabindex='0']");if(focusable?.length){const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&(document.activeElement===first||["revealed-word","voice-title"].includes(document.activeElement?.id))){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}return;}if(state.modal)return;if(state.screen==="learn"&&!e.target.closest("input,textarea,select")&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();if(e.key==="ArrowLeft")reveal();else animateRate("known");}});
  document.getElementById("screen-links")?.addEventListener("click",e=>{const el=e.target.closest("[data-screen]");if(el)demoNav(el.dataset.screen);});
  document.getElementById("offline-demo")?.addEventListener("change",e=>{state.offlineDemo=e.target.checked;render();});
  window.addEventListener("online",render);window.addEventListener("offline",render);window.addEventListener("pagehide",stopAudio);window.addEventListener("focus",checkNativeVoice);
  const reminders=window.SignKoreanReminders?.create({getData:()=>data,save:persist,translate:text,
    // Preview sessions never schedule or cancel native notifications.
    platform:DESIGN_PREVIEW?"browser":undefined,
    onChange:()=>{if(state.screen==="notifications")render();},
    onOpen:()=>{stopAudio();state.modal=null;if(data.onboardDone)tab("home");else{state.screen="onboarding";render();}}
  });
  window.addEventListener("focus",()=>reminders?.refresh());
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")reminders?.refresh();});
  if(DESIGN_PREVIEW){data.onboardDone=true;startSession();}
  render();
  checkNativeVoice();
  reminders?.init();
})();
