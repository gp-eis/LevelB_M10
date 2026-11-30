/* Current Month10 C Phonics inside source-derived native C documents. */
(()=>{'use strict';
 const names={missing:"What's Missing?",pop:"Look and Pop",train:"Vowel Team Train",falling:"Falling Letters",basket:"Sound Basket",echo:"Echo Rhythm"};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
 const safe=fn=>{try{return fn?.();}catch{return undefined;}};
 function childBridge(config){
  'use strict';
  const pending=new Map(),timeouts=new Set(),intervals=new Set(),contexts=new Set(),media=new Set();
  const nativeTimeout=window.setTimeout.bind(window),nativeInterval=window.setInterval.bind(window),nativeClearTimeout=window.clearTimeout.bind(window),nativeClearInterval=window.clearInterval.bind(window);
  let disposed=false,suspended=false,sequence=0,muted=false;
  const send=(type,extra={})=>{if(!disposed)parent.postMessage({namespace:'m10-c-phonics-v1',token:config.token,type,...extra},config.origin);};
  window.setTimeout=(fn,ms,...args)=>{let handle;const run=()=>{timeouts.delete(handle);if(disposed)return;if(suspended){handle=nativeTimeout(run,100);timeouts.add(handle);return;}if(typeof fn==='function')fn(...args);};handle=nativeTimeout(run,ms);timeouts.add(handle);return handle;};
  window.clearTimeout=id=>{timeouts.delete(id);nativeClearTimeout(id);};
  window.setInterval=(fn,ms,...args)=>{const id=nativeInterval(()=>{if(!disposed&&!suspended&&typeof fn==='function')fn(...args);},ms);intervals.add(id);return id;};
  window.clearInterval=id=>{intervals.delete(id);nativeClearInterval(id);};
  const NativeContext=window.AudioContext||window.webkitAudioContext;
  if(NativeContext){class ManagedContext extends NativeContext{constructor(...a){super(...a);contexts.add(this);}}window.AudioContext=ManagedContext;if(window.webkitAudioContext)window.webkitAudioContext=ManagedContext;}
  const NativeAudio=window.Audio;
  if(NativeAudio)window.Audio=class ManagedAudio extends NativeAudio{constructor(...a){super(...a);media.add(this);}};
  function cancel(){for(const [,resolve]of pending)resolve(false);pending.clear();media.forEach(a=>{safe(()=>a.pause());});safe(()=>window.speechSynthesis?.cancel());send('cancel');}
  function safe(fn){try{return fn?.();}catch{return undefined;}}
  function say(text){if(disposed||suspended||muted)return Promise.resolve(false);cancel();const id=++sequence;return new Promise(resolve=>{pending.set(id,resolve);send('say',{id,text:String(text)});});}
  function suspend(value){suspended=value;if(value){cancel();contexts.forEach(c=>safe(()=>c.suspend()));document.querySelectorAll('video,audio').forEach(m=>safe(()=>m.pause()));document.querySelectorAll('.dragging').forEach(n=>n.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:1})));}else contexts.forEach(c=>safe(()=>c.resume()));window.dispatchEvent(new Event(value?'m10-c-suspend':'m10-c-resume'));}
  function dispose(){if(disposed)return;cancel();disposed=true;window.dispatchEvent(new Event('pagehide'));for(const id of timeouts)nativeClearTimeout(id);for(const id of intervals)nativeClearInterval(id);timeouts.clear();intervals.clear();contexts.forEach(c=>safe(()=>c.close()));media.forEach(a=>{a.onended=a.onerror=null;safe(()=>a.pause());safe(()=>a.removeAttribute('src'));});window.removeEventListener('message',receive);}
  function receive(event){if(event.source!==parent||event.origin!==config.origin)return;const m=event.data;if(m?.namespace!=='m10-c-phonics-v1'||m.token!==config.token)return;if(m.type==='speech-end'){const resolve=pending.get(m.id);pending.delete(m.id);resolve?.(m.ok===true);}else if(m.type==='suspend')suspend(Boolean(m.value));else if(m.type==='dispose')dispose();}
  window.addEventListener('message',receive);
  window.addEventListener('pagehide',()=>{if(!disposed)dispose();});
  window.addEventListener('error',e=>send('error',{message:String(e.message).slice(0,500)}));
  window.M10CBridge={say,cancel,restart:()=>send('restart'),reward:()=>send('reward',{muted}),dispose,get active(){return !disposed&&!suspended;},get muted(){return muted;},set muted(value){muted=Boolean(value);if(muted)cancel();}};
  window.showActivityReward=()=>send('reward',{muted});
  window.addEventListener('DOMContentLoaded',()=>{
   const modal=document.querySelector('#success-modal');if(modal)new MutationObserver(()=>send(modal.hidden?'reward-reset':'reward',{muted})).observe(modal,{attributes:true,attributeFilter:['hidden']});
   send('ready');
  });
 }

 function mount({root,kind,week,assets,base,headingIconKey,speak=()=>{},cancelSpeech=()=>{},onReturn=()=>{},onReward}={}){
  if(!root||!names[kind]||week?.level!=='C'||week.sourceVerified!==true||![1,2,3,4].includes(week.week)||!['oi','oy','oo','ue'].includes(week.family)||week.words?.length!==2||!week.lowercase)throw new TypeError('C Phonics needs the reviewed current-book vowel-team week.');
  const t=window.M10CPhonicsTemplates?.[['falling','basket','echo'].includes(kind)?'arcade':'core'];
  if(!t)throw new Error('The source-derived C Phonics template bundle is missing.');
  const assetFor=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===key);
  const assetURL=(key,expected)=>{const a=assetFor(key);if(!a?.path||expected&&(a.canonicalPictureSha256||a.sha256)!==expected||!/^apps\/assets\//.test(a.path))throw new Error('Missing or changed C Phonics picture: '+key);const u=new URL(a.path.replace(/^apps\//,''),base);if(u.origin!==location.origin)throw new Error('C Phonics accepts local assets only.');u.searchParams.set('v',a.sha256.slice(0,12));return u.href;};
  const item=w=>{if(w.textStatus!=='source-exact'||!w.id||!w.sentence||!w.team||w.before+w.team+w.after!==w.word)throw new TypeError('C Phonics requires exact source words and models.');return {...w,image:assetURL(w.imageKey,w.imageSha256)};};
  const words=week.words.map(item),pool=week.wordPool.map(item),byWord=Object.fromEntries(pool.map(w=>[w.word,w]));
  const icon=assetURL(week.iconKeys[kind]||headingIconKey),guide=assetURL(week.guideImageKey||'c-selector-phonics');
  const origin=location.origin;
  let disposed=false,voice=0,frame=null,token='',rewardCleanup=()=>{},activeReward=false,resizeObserver=null;
  const prior=document.body.classList.contains('m10-c-phonics-route');document.body.classList.add('m10-c-phonics-route');root.classList.add('m10-c-phonics');root.dataset.phonicsKind=kind;
  const send=(type,extra={})=>{if(!disposed&&frame?.contentWindow)frame.contentWindow.postMessage({namespace:'m10-c-phonics-v1',token,type,...extra},origin);};
  function stop(){voice++;safe(cancelSpeech);}
  function fit(){if(!frame||disposed)return;const top=frame.getBoundingClientRect().top;frame.style.height=Math.max(280,Math.floor((window.visualViewport?.height||innerHeight)-Math.max(0,top)-12))+'px';}
  function render(){
   stop();safe(rewardCleanup);rewardCleanup=()=>{};activeReward=false;
   if(frame){safe(()=>frame.contentWindow.M10CBridge?.dispose());send('dispose');frame.remove();}delete root.dataset.complete;
   token=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-');
   const config={token,origin,week:week.week};
   const content={level:'c',levelName:'Level C',week:week.week,words:words.map(w=>({...w,display:w.word})),wordPool:pool,basketGroups:week.basketGroups.map(g=>({...g,items:g.items.map(item)})),echoLengths:week.echoLengths,echoFamilies:week.echoFamilies.map(g=>({...g,examples:g.examples.map(w=>byWord[w])}))};
   const setup='const app=document.querySelector('+json(['falling','basket','echo'].includes(kind)?'#arcade':'#game-app')+'),gameType='+json(kind)+',game='+json(kind)+',week='+week.week+',level="c",content='+json(content)+',phonicsWords=content.words,focus={teams:'+json(week.family)+',words:'+json(words.map(w=>w.word).join(', '))+'},focusTeams='+json(week.choiceTeams)+',gameNames='+json(names)+',gameIcons={falling:"🪂",basket:"🧺",echo:"🥁"},gameIconImages={'+json(kind)+':'+json(icon)+'},theme={label:"Month 10 Double Letter Vowels",shortLabel:"Phonics",guide:{celebrate:'+json(guide)+'}},instructions={falling:"Tap the falling letters or letter teams in the correct order.",basket:"Listen to the word. Read its vowel team, then drag or tap the matching basket.",echo:"Listen to the whole-word pattern, then tap the picture drums in the same order."};let muted=false;function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}';
   if(/(?:fetch\(|https?:\/\/|\/apps\/level-|Month 9)/.test(t.js.replaceAll('http://www.w3.org/2000/svg','SVG_NAMESPACE')))throw new Error('Unexpected old source or network URL in C Phonics template.');
   let script=t.js.replaceAll('__HEADING_ICON__',icon);
   if(['falling','basket','echo'].includes(kind))script+='\nif(game==="falling")renderCFalling();else if(game==="basket")renderCBasket();else renderCEcho();';
   frame=document.createElement('iframe');frame.className='cp-native-frame';frame.title=names[kind]+' · Level C Week '+week.week;frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.setAttribute('referrerpolicy','no-referrer');frame.setAttribute('data-cp-native',kind);
   const css=t.css+'\nhtml,body{margin:0;min-width:0}body{min-height:100svh}.site-logo-bar,.gp-navigation{display:none!important}.c-shell{padding-top:10px}.page{padding-top:16px}.phonics-picture-button{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}.phonics-picture-button .phonics-word-image{min-width:0;min-height:0;max-width:100%;max-height:100%;object-fit:contain}';
   frame.srcdoc='<!doctype html><html lang="en-US" translate="no"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src '+esc(origin)+' data:; media-src \'none\'; font-src \'none\'; connect-src \'none\'; form-action \'none\'"><title>'+esc(names[kind])+'</title><style>'+css.replace(/<\/style/gi,'<\\/style')+'</style></head><body data-game-category="phonics"'+(['falling','basket','echo'].includes(kind)?' class="theme-nature game-'+kind+'"':' data-game="'+kind+'"')+'><script>('+childBridge.toString()+')('+json(config)+');<\/script>'+t.body+'<script>'+setup+script.replace(/<\/script/gi,'<\\/script')+'<\/script></body></html>';
   root.replaceChildren(frame);frame.addEventListener('load',fit,{once:true});requestAnimationFrame(fit);
  }
  function receive(event){
   if(disposed||event.source!==frame?.contentWindow||event.origin!==origin)return;const m=event.data;if(m?.namespace!=='m10-c-phonics-v1'||m.token!==token)return;
   if(m.type==='say'&&Number.isSafeInteger(m.id)&&typeof m.text==='string'&&m.text.length<=1200){stop();const stamp=voice;safe(()=>speak(m.text,ok=>{if(!disposed&&stamp===voice)send('speech-end',{id:m.id,ok:ok===true});}));}
   else if(m.type==='cancel')stop();
   else if(m.type==='restart')render();
   else if(m.type==='reward'&&!activeReward){activeReward=true;root.dataset.complete='true';rewardCleanup=onReward?.({title:'Great job!',kind,week:week.week,returnFocus:frame,muted:Boolean(m.muted),onClose:()=>activeReward=false})||(()=>{});}
   else if(m.type==='reward-reset'){activeReward=false;delete root.dataset.complete;safe(rewardCleanup);rewardCleanup=()=>{};}
   else if(m.type==='error')root.dataset.phonicsError=String(m.message).slice(0,500);
   else if(m.type==='ready'){root.dataset.phonicsReady='true';fit();}
  }
  function hidden(){if(document.hidden)stop();send('suspend',{value:document.hidden});}
  window.addEventListener('message',receive);document.addEventListener('visibilitychange',hidden);window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
  if(typeof ResizeObserver==='function'){resizeObserver=new ResizeObserver(fit);resizeObserver.observe(root);}
  render();
  return()=>{if(disposed)return;safe(()=>frame?.contentWindow.M10CBridge?.dispose());send('dispose');disposed=true;stop();safe(rewardCleanup);window.removeEventListener('message',receive);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);resizeObserver?.disconnect();frame?.remove();root.classList.remove('m10-c-phonics');if(!prior)document.body.classList.remove('m10-c-phonics-route');};
 }
 window.M10CPhonics={mount,families:Object.keys(names)};
})();
