/* Current-book B Phonics in isolated, source-derived Month9 B documents.
 * Native layout/controllers are compiled in b-phonics-native-v1.js.
 * Listening uses complete words/sentences and alphabet names, not invented phonemes.
 */
(() => {
 'use strict';
 const names={'find-word':'Find the Word','build-word':'Build the Word','letter-maze':'Letter Maze','picture-match':'Picture Match',falling:'Falling Letters',basket:'Sound Basket',echo:'Echo Rhythm'};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
 const safe=fn=>{try{return fn?.();}catch{return undefined;}};

 /* This function is serialized into the trusted child document. */
 function childBridge(config){
  'use strict';
  const pending=new Map(),timeouts=new Set(),intervals=new Set(),contexts=new Set(),media=new Set();
  const nativeTimeout=window.setTimeout.bind(window),nativeInterval=window.setInterval.bind(window),nativeClearTimeout=window.clearTimeout.bind(window),nativeClearInterval=window.clearInterval.bind(window);
  let disposed=false,suspended=false,sequence=0,muted=false;
  const send=(type,extra={})=>{if(!disposed)parent.postMessage({namespace:'m10-b-phonics-v1',token:config.token,type,...extra},config.origin);};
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
  function suspend(value){suspended=value;if(value){cancel();contexts.forEach(c=>safe(()=>c.suspend()));document.querySelectorAll('video,audio').forEach(m=>safe(()=>m.pause()));document.querySelectorAll('.dragging').forEach(n=>n.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:1})));}else contexts.forEach(c=>safe(()=>c.resume()));window.dispatchEvent(new Event(value?'m10-b-suspend':'m10-b-resume'));}
  function dispose(){if(disposed)return;cancel();disposed=true;window.dispatchEvent(new Event('pagehide'));for(const id of timeouts)nativeClearTimeout(id);for(const id of intervals)nativeClearInterval(id);timeouts.clear();intervals.clear();contexts.forEach(c=>safe(()=>c.close()));media.forEach(a=>{a.onended=a.onerror=null;safe(()=>a.pause());safe(()=>a.removeAttribute('src'));});window.removeEventListener('message',receive);}
  function receive(event){if(event.source!==parent||event.origin!==config.origin)return;const m=event.data;if(m?.namespace!=='m10-b-phonics-v1'||m.token!==config.token)return;if(m.type==='speech-end'){const resolve=pending.get(m.id);pending.delete(m.id);resolve?.(m.ok===true);}else if(m.type==='suspend')suspend(Boolean(m.value));else if(m.type==='dispose')dispose();}
  window.addEventListener('message',receive);
  window.addEventListener('pagehide',()=>{if(!disposed)dispose();});
  window.addEventListener('error',e=>send('error',{message:String(e.message).slice(0,500)}));
  window.M10BBridge={say,restart:()=>send('restart'),reward:()=>send('reward',{muted}),dispose,get active(){return !disposed&&!suspended;},get muted(){return muted;},set muted(value){muted=Boolean(value);if(muted)cancel();}};
  window.playLetterPhoneme=letter=>say('Letter '+String(letter).toLowerCase());
  window.showActivityReward=()=>send('reward',{muted});
  window.PHONICS_WEEK=config.week;
  window.configurePhonicsWeek=()=>{};
  window.addEventListener('DOMContentLoaded',()=>{
   const modal=document.querySelector('#success-modal');if(modal)new MutationObserver(()=>send(modal.hidden?'reward-reset':'reward',{muted})).observe(modal,{attributes:true,attributeFilter:['hidden']});
   send('ready');
  });
 }

 function mount({root,kind,week,assets,base,headingIconKey,speak=()=>{},cancelSpeech=()=>{},onReturn=()=>{},onReward}={}){
  if(!root||!names[kind]||!week?.sourceVerified||week.level!=='B'||![1,2,3,4].includes(week.week)||week.family!=='i-e'||!week.lowercase||![3,9].includes(week.words?.length))throw new TypeError('B Phonics needs a reviewed current-book long-i week.');
  const templates=window.M10BPhonicsTemplates,t=templates?.[['falling','basket','echo'].includes(kind)?'arcade':kind];if(!t)throw new Error('The source-derived B Phonics template bundle is missing.');
  const assetFor=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===key);
  const assetURL=(key,expected)=>{const a=assetFor(key);if(!a?.path||expected&&(a.canonicalPictureSha256||a.sha256)!==expected||!/^apps\/assets\//.test(a.path))throw new Error('Missing or changed B Phonics picture: '+key);const u=new URL(a.path.replace(/^apps\//,''),base);if(u.origin!==location.origin)throw new Error('B Phonics accepts local assets only.');u.searchParams.set('v',a.sha256.slice(0,12));return u.href;};
  const item=w=>{if(!['source-exact','source-word-listening-preview'].includes(w.textStatus)||!w.sentence||!w.id)throw new Error('B Phonics requires exact book models or explicitly marked source-word review.');return {...w,image:assetURL(w.imageKey,w.imageSha256)};};
  const words=week.words.map(item),pool=week.wordPool.map(item),pictureRounds=week.pictureRounds.map(item);
  const icon=assetURL(week.iconKeys?.[kind]||headingIconKey);
  let disposed=false,voice=0,frame=null,rewardCleanup=()=>{},activeReward=false,token='',resizeObserver=null;
  const prior=document.body.classList.contains('m10-b-phonics-route');document.body.classList.add('m10-b-phonics-route');root.classList.add('m10-b-phonics');root.dataset.phonicsKind=kind;
  const origin=location.origin;
  const send=(type,extra={})=>{if(!disposed&&frame?.contentWindow)frame.contentWindow.postMessage({namespace:'m10-b-phonics-v1',token,type,...extra},origin);};
  function stop(){voice++;safe(cancelSpeech);}
  function fit(){if(!frame||disposed)return;const top=frame.getBoundingClientRect().top,height=Math.max(280,Math.floor((window.visualViewport?.height||window.innerHeight)-Math.max(0,top)-12));frame.style.height=height+'px';}
  function render(){
   stop();safe(()=>rewardCleanup());rewardCleanup=()=>{};activeReward=false;
   if(frame){safe(()=>frame.contentWindow.M10BBridge?.dispose());send('dispose');frame.remove();}delete root.dataset.complete;
   token=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-');
   const reviewed={...week,words,wordPool:pool,pictureRounds,review:false,findDistractors:week.findDistractors||['treasure','fossils','mountains','cold','rain','animals']};
   let body=t.body.replace(/<img\b(?=[^>]*\bclass="[^"]*\bpage-title-icon\b[^"]*")[^>]*>/gi,tag=>tag.replace(/\bsrc="[^"]*"/i,'src="'+esc(icon)+'"'));
   let script=t.js;
   let extra='';
   if(['falling','basket','echo'].includes(kind)){
    if(kind==='basket'&&!week.readiness.soundBasket||kind==='echo'&&!week.readiness.echoRhythm){
     body='<main class="page"><header class="center"><h1 class="big-title page-title-with-icon"><img class="page-title-icon" src="'+esc(icon)+'" alt="">'+esc(names[kind])+'</h1><p class="subtitle">Level B · Week '+week.week+'</p></header><section class="phonics-board"><p class="status-text">The matching sound recordings are being prepared.</p></section></main>';script='';
    }else{
     const guide=week.guideImageKey?assetURL(week.guideImageKey):new URL('assets/ui/literacy-gerry.png',base).href;
     const content={level:'b',levelName:'Level B',week:week.week,words:words.map(w=>({...w,display:w.word,sound:'i-e',tokens:[...w.word]})),basketGroups:(week.basketGroups||[]).map(g=>({...g,items:g.items.map(item)})),echoSounds:week.echoSounds||[],echoLengths:[2,3,3]};
     extra='const app=document.querySelector("#arcade"),level="b",week='+week.week+',game='+json(kind)+',content='+json(content)+',theme={label:"Month 10 Cave Explorer Sound Trail",shortLabel:"Cave Explorer",guide:{celebrate:'+json(guide)+'}},gameNames='+json(names)+',gameIcons={falling:"🪂",basket:"🧺",echo:"🥁"},gameIconImages={'+json(kind)+':'+json(icon)+'},instructions={falling:"Tap the falling letters in the correct order.",basket:"Look at the picture and put it in the basket with the matching pattern.",echo:"Listen to the complete-word pattern, then tap the drums in the same order."};let muted=false;function speak(text){if(muted)return Promise.resolve(false);return window.M10BBridge.say(text);}function playSound(sound){return speak(sound.length===1?"Letter "+sound:sound);}function playSoundFully(sound){return playSound(sound);}function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}';
     script+='\nif(game==="falling")renderFalling();else if(game==="basket")renderBasket();else renderEcho();';
    }
   }
   // The child has no inherited navigation, remote font import, analytics, source fetch or old media URL.
   if(/(?:fetch\(|https?:\/\/)/.test(script.replaceAll('http://www.w3.org/2000/svg','SVG_NAMESPACE')))throw new Error('Unexpected network-capable native Phonics template.');
   const config={token,origin,week:reviewed};
   const css=t.css+'\nhtml,body{margin:0}body{min-height:100svh}.page{padding-top:16px}.page-title-icon{object-fit:contain}button:focus-visible{outline-offset:3px}.basket-row{grid-template-columns:repeat(2,minmax(0,1fr))}';
   frame=document.createElement('iframe');frame.className='bp-native-frame';frame.title=names[kind]+' · Level B Week '+week.week;frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.setAttribute('referrerpolicy','no-referrer');frame.setAttribute('data-bp-native',kind);
   frame.srcdoc='<!doctype html><html lang="en-US" translate="no"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src '+esc(origin)+' data:; media-src '+esc(origin)+'; font-src '+esc(origin)+'; connect-src \'none\'; form-action \'none\'"><title>'+esc(names[kind])+'</title><style>'+css.replace(/<\/style/gi,'<\\/style')+'</style></head><body data-game-category="phonics"><script>('+childBridge.toString()+')('+json(config)+');<\/script>'+body+'<script>'+extra+script.replace(/<\/script/gi,'<\\/script')+'<\/script></body></html>';
   root.replaceChildren(frame);frame.addEventListener('load',fit,{once:true});requestAnimationFrame(fit);
  }
  function receive(event){
   if(disposed||event.source!==frame?.contentWindow||event.origin!==origin)return;const m=event.data;if(m?.namespace!=='m10-b-phonics-v1'||m.token!==token)return;
   if(m.type==='say'&&Number.isSafeInteger(m.id)&&typeof m.text==='string'&&m.text.length<=1200){stop();const stamp=voice;safe(()=>speak(m.text,ok=>{if(!disposed&&stamp===voice)send('speech-end',{id:m.id,ok:ok!==false});}));}
   else if(m.type==='cancel')stop();
   else if(m.type==='restart')render();
   else if(m.type==='reward'&&!activeReward){activeReward=true;root.dataset.complete='true';rewardCleanup=onReward?.({title:'Great job!',kind,week:week.week,returnFocus:frame,muted:Boolean(m.muted),onClose:()=>activeReward=false})||(()=>{});}
   else if(m.type==='reward-reset'){activeReward=false;delete root.dataset.complete;safe(()=>rewardCleanup());rewardCleanup=()=>{};}
   else if(m.type==='error'){root.dataset.phonicsError=String(m.message).slice(0,500);}
   else if(m.type==='ready'){root.dataset.phonicsReady='true';fit();}
  }
  function hidden(){if(document.hidden)stop();send('suspend',{value:document.hidden});}
  window.addEventListener('message',receive);document.addEventListener('visibilitychange',hidden);window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
  if(typeof ResizeObserver==='function'){resizeObserver=new ResizeObserver(fit);resizeObserver.observe(root);}
  render();
  return ()=>{if(disposed)return;safe(()=>frame?.contentWindow.M10BBridge?.dispose());send('dispose');disposed=true;stop();safe(()=>rewardCleanup());window.removeEventListener('message',receive);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);resizeObserver?.disconnect();frame?.remove();root.classList.remove('m10-b-phonics');if(!prior)document.body.classList.remove('m10-b-phonics-route');};
 }
 window.M10BPhonics={mount,families:Object.keys(names)};
})();
