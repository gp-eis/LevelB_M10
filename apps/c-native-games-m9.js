/* Isolated current-book Level C native games. Native C geometry and source pins are recorded in QA. */
(() => {

  'use strict';

  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const safe=fn=>{try{return fn?.();}catch{return undefined;}};

  const scriptURL=document.currentScript?.src||window.location?.href||document.baseURI;

  const shuffle=list=>{const out=[...list];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};

  const fitRect=(width,height,nativeWidth,nativeHeight)=>{if(![width,height,nativeWidth,nativeHeight].every(n=>Number.isFinite(n)&&n>0))return{width:0,height:0};const ratio=nativeWidth/nativeHeight,w=Math.min(width,height*ratio);return{width:w,height:w/ratio};};

  function createShell({root,kind,title,world,week,onReturn=()=>{},onRestart=()=>{},onListen=()=>{},onSoundChange=()=>{}}){

    if(!root||!kind||!title)throw new Error('A native adventure shell requires its root, kind and title');

    const priorBodyClass=document.body.classList.contains('m10-cn-adventure-route'),priorOverflow=document.body.style.overflow,priorWorld=root.dataset.cNativeAdventureWorld,priorWeek=root.dataset.cNativeAdventureWeek,priorCompact=root.classList.contains('cnadv-week-compact');

    // Week1 has its own heading/progress strip. Actual Weeks2–4 use the compact

    // weekly topbar and footer progress. ABC already has its native compactor.

    const compactWeekly=true,finalLabel=compactWeekly?'Great job! ★':'Celebrate! ✦';

    document.body.classList.add('m10-cn-adventure-route');document.body.style.overflow='hidden';root.classList.add('m10-cn-adventure');if(compactWeekly)root.classList.add('cnadv-week-compact');root.dataset.cNativeAdventureKind=kind;root.dataset.cNativeAdventureWorld=world||'wonder-world';root.dataset.cNativeAdventureWeek=String(Number(week)||1);

    const sound='<button type="button" class="cnadv-icon" data-aa-sound aria-label="Mute sounds" aria-pressed="false">♫</button>',progress='<span class="cnadv-progress" data-aa-progress aria-live="polite"></span>',nextButton=`<button type="button" class="cnadv-next" data-aa-next hidden>${finalLabel}</button>`;

    const top=compactWeekly?`<nav class="cnadv-top" aria-label="Game controls"><button type="button" class="cnadv-back" data-aa-back aria-label="Back to games">←</button><div class="cnadv-week-title"><p>Level C · Week ${Number(week)}</p><h1 tabindex="-1">${esc(title)}</h1></div>${sound}<button type="button" class="cnadv-restart" data-aa-restart aria-label="Restart activity">↻</button></nav>`:`<div class="cnadv-top"><button type="button" class="cnadv-back" data-aa-back>← <span>Back</span></button><span class="cnadv-badge">${world==='puzzle-park'?'Puzzle Park':world==='phonics'?'Phonics':'Wonder World'}</span><div class="cnadv-tools">${sound}<button type="button" class="cnadv-restart" data-aa-restart aria-label="Restart this game">↻ <span>Start again</span></button></div></div><header class="cnadv-heading"><h1 tabindex="-1">${esc(title)}</h1>${progress}</header>`;

    root.innerHTML=`${top}<div class="cnadv-shell"><div class="cnadv-mission"><span class="cnadv-mission-number" data-aa-round aria-label="Round 1">1</span><div class="cnadv-mission-copy"><h2 data-aa-prompt></h2><p data-aa-instruction></p></div><button type="button" class="cnadv-listen" data-aa-listen aria-label="Listen to the game instructions">🔊 <span>Listen</span></button></div><div class="cnadv-stage" data-aa-stage></div><div class="cnadv-footer"><p data-aa-feedback role="status" aria-live="polite"></p>${compactWeekly?`<div class="cnadv-finish-actions">${progress}${nextButton}</div>`:nextButton}</div></div>`;

    const q=selector=>root.querySelector(selector),next=q('[data-aa-next]');let disposed=false,muted=false,completion=null;

    const live=()=>!disposed&&root.isConnected!==false&&!document.hidden;

    let speaking=false,duckTimer=null,soundRevision=0,activeClip=null,effectContext=null;const clips=new Map(),effectNodes=new Set();

    const stopSounds=()=>{soundRevision++;if(duckTimer!==null)clearInterval(duckTimer);duckTimer=null;activeClip=null;effectNodes.forEach(node=>{safe(()=>node.stop());safe(()=>node.disconnect());});effectNodes.clear();clips.forEach(clip=>{clip.onended=clip.onerror=null;safe(()=>clip.pause());safe(()=>{clip.currentTime=0;});});};

    const duck=()=>{if(activeClip)activeClip.volume=(speaking||window.speechSynthesis?.speaking===true)?0.12:0.55;};

    const fallback=kind=>safe(()=>window.gpFeedbackSounds?.[kind==='wrong'?'wrong':kind==='good'||kind==='finish'?'correct':'tap']?.());

    const shortTone=kind=>{

      try{const Context=window.AudioContext||window.webkitAudioContext;if(!Context){fallback(kind);return;}effectContext||=new Context();if(effectContext.state==='suspended')safe(()=>effectContext.resume()?.catch?.(()=>{}));

        const notes=kind==='wrong'?[220,175]:[540];notes.forEach((frequency,index)=>{const oscillator=effectContext.createOscillator(),gain=effectContext.createGain(),at=effectContext.currentTime+index*.10;oscillator.frequency.value=frequency;oscillator.type='sine';gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.055,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+.11);oscillator.connect(gain);gain.connect(effectContext.destination);effectNodes.add(oscillator);oscillator.onended=()=>{effectNodes.delete(oscillator);safe(()=>oscillator.disconnect());safe(()=>gain.disconnect());};oscillator.start(at);oscillator.stop(at+.12);});

      }catch{fallback(kind);}

    };

    const tone=(kind='pop')=>{

      if(!live()||muted)return;stopSounds();

      if(!['good','finish'].includes(kind)){shortTone(kind);return;}

      try{

        if(typeof window.Audio!=='function'){fallback(kind);return;}

        const stamp=soundRevision;let clip=clips.get(kind);

        if(!clip){clip=new window.Audio(new URL('assets/month10/level-a/games/native-ui-v1/'+(kind==='good'?'correct-bounce.wav':'round-celebration.wav'),scriptURL).href);clip.preload='auto';clips.set(kind,clip);}

        activeClip=clip;duck();clip.onended=()=>{if(stamp===soundRevision){clearInterval(duckTimer);duckTimer=null;activeClip=null;}};

        clip.onerror=()=>{if(stamp===soundRevision){stopSounds();fallback(kind);}};

        duckTimer=setInterval(duck,40);Promise.resolve(clip.play()).catch(()=>{if(stamp===soundRevision){stopSounds();fallback(kind);}});

      }catch{stopSounds();fallback(kind);}

    };

    const silenceWhenHidden=()=>{if(document.hidden)stopSounds();};document.addEventListener('visibilitychange',silenceWhenHidden);window.addEventListener('pagehide',stopSounds);

    q('[data-aa-back]').onclick=()=>{if(live())onReturn(world);};q('[data-aa-restart]').onclick=()=>{if(live())onRestart();};q('[data-aa-listen]').onclick=()=>{if(live())onListen();};

    q('[data-aa-sound]').onclick=()=>{if(!live())return;muted=!muted;if(muted)stopSounds();const control=q('[data-aa-sound]');control.textContent=muted?'♪̸':'♫';control.setAttribute('aria-label',muted?'Turn sounds on':'Mute sounds');control.setAttribute('aria-pressed',String(muted));onSoundChange(muted);};

    next.onclick=()=>{if(live()&&completion)completion();};

    const shell={root,compactWeekly,stage:q('[data-aa-stage]'),prompt:q('[data-aa-prompt]'),instruction:q('[data-aa-instruction]'),get muted(){return muted;},

      feedback(text,kind=''){if(disposed)return;const p=q('[data-aa-feedback]');p.textContent=text;p.className=kind?'is-'+kind:'';},

      progress(text,label=text){if(disposed)return;if(['path','maze','picture-puzzle','coloring','mistakes'].includes(kind)){text='';label='';}const p=q('[data-aa-progress]');p.textContent=text;p.setAttribute('aria-label',label);},

      round(number){if(disposed||!Number.isInteger(number)||number<1)return;const badge=q('[data-aa-round]');badge.textContent=String(number);badge.setAttribute('aria-label','Round '+number);},

      complete(handler,options={}){if(disposed)return;completion=typeof handler==='function'?handler:null;const label=typeof options==='string'?options:options.label||finalLabel;next.textContent=label;next.setAttribute('aria-label',label);next.hidden=!completion;},

      resetCompletion(){this.complete(null);},

      tone,stopSounds,setSpeaking(value){speaking=!!value;duck();},

      dispose(){if(disposed)return;disposed=true;completion=null;stopSounds();if(effectContext)safe(()=>effectContext.close()?.catch?.(()=>{}));effectContext=null;document.removeEventListener('visibilitychange',silenceWhenHidden);window.removeEventListener('pagehide',stopSounds);root.querySelectorAll('button').forEach(button=>button.onclick=null);root.classList.remove('m10-cn-adventure');if(!priorCompact)root.classList.remove('cnadv-week-compact');delete root.dataset.cNativeAdventureKind;if(priorWorld===undefined)delete root.dataset.cNativeAdventureWorld;else root.dataset.cNativeAdventureWorld=priorWorld;if(priorWeek===undefined)delete root.dataset.cNativeAdventureWeek;else root.dataset.cNativeAdventureWeek=priorWeek;if(!priorBodyClass)document.body.classList.remove('m10-cn-adventure-route');document.body.style.overflow=priorOverflow;}

    };

    return shell;

  }

  function mount({root,kind,week,assets,base,speak=()=>{},cancelSpeech=()=>window.speechSynthesis?.cancel(),onReturn=()=>{},onComplete=()=>{},onReward}){

    if(!['picture-hunt','picture-puzzle'].includes(kind)||![1,2,3,4].includes(Number(week?.week)))throw new Error('A reviewed Hunt/Puzzle week is missing');

    const config=kind==='picture-hunt'?week.hunt:week.puzzle,assetFor=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(asset=>asset.key===key);

    const imageKey=config?.sceneImageKey||config?.imageKey,asset=assetFor(imageKey),expectedHash=config?.sceneSha256||config?.imageSha256;

    if(config?.sourceVerified!==true||!asset?.path||expectedHash&&asset.sha256!==expectedHash||!Number.isFinite(config.nativeWidth)||!Number.isFinite(config.nativeHeight)||config.nativeWidth<=0||config.nativeHeight<=0)throw new Error('A adventure scene is unreviewed, missing or changed');

    const items=kind==='picture-hunt'?config.targets:config.pieces;

    if(!Array.isArray(items)||!items.length||kind==='picture-puzzle'&&items.length!==8||new Set(items.map(item=>item.id)).size!==items.length)throw new Error('A adventure source targets are missing or duplicated');

    const normalObjects=kind==='picture-hunt'?(config.normalObjects||[]):[];

    if(!Array.isArray(normalObjects)||new Set([...items,...normalObjects].map(item=>item.id)).size!==items.length+normalObjects.length)throw new Error('A Hunt normal objects must be distinct from the wanted targets');

    [...items,...normalObjects].forEach(item=>{

      const rect=[item.x,item.y,item.widthPct,item.heightPct];

      if(item.sourceVerified!==true||!Array.isArray(item.componentSourceRefs)||!item.componentSourceRefs.length||!rect.every(Number.isFinite)||item.widthPct<=0||item.heightPct<=0||item.x-item.widthPct/2<0||item.y-item.heightPct/2<0||item.x+item.widthPct/2>100||item.y+item.heightPct/2>100)throw new Error('A adventure region lacks source provenance or natural-image geometry');

      if(kind==='picture-hunt'&&(!item.label||!item.speech)||kind==='picture-puzzle'&&!['circle','square','triangle','rectangle'].includes(item.shape))throw new Error('A adventure source label or native cutout is missing');

    });

    const imageUrl=new URL(asset.path.replace(/^apps\//,''),base);if(asset.sha256)imageUrl.searchParams.set('v',asset.sha256.slice(0,12));

    const nativeWidth=config.nativeWidth,nativeHeight=config.nativeHeight,ratio=nativeWidth/nativeHeight,url=imageUrl.href;

    let disposed=false,epoch=0,voiceToken=0,renderDispose=()=>{},rewardDispose=()=>{},done=false,selected=null,drag=null,suppressUntil=0;

    const timers=new Set(),ghosts=new Set(),animations=new Set(),found=new Set();

    const priorRatio=root.style.getPropertyValue?.('--cnadv-native-ratio')||'';root.style.setProperty('--cnadv-native-ratio',String(ratio));

    const live=()=>!disposed&&root.isConnected!==false&&!document.hidden;

    const stopVoice=()=>{voiceToken++;safe(cancelSpeech);shell.setSpeaking(false);};

    function say(text,after){if(!live()||shell.muted||!text)return;stopVoice();const token=voiceToken;shell.setSpeaking(true);safe(()=>speak(text,ok=>{if(token===voiceToken)shell.setSpeaking(false);if(live()&&token===voiceToken)after?.(ok!==false);}));}

    function tone(correct){if(live()&&!shell.muted)shell.tone(correct?'good':'wrong');}

    function later(fn,delay){const stamp=epoch,id=setTimeout(()=>{timers.delete(id);if(live()&&stamp===epoch)fn();},delay);timers.add(id);return id;}

    function releaseDrag(){const old=drag;drag=null;if(old)safe(()=>old.button.releasePointerCapture?.(old.pointer));return old;}

    function clearTransient(){releaseDrag();timers.forEach(clearTimeout);timers.clear();animations.forEach(animation=>safe(()=>animation.cancel()));animations.clear();ghosts.forEach(ghost=>ghost.remove());ghosts.clear();}

    function burst(target){if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;const r=target.getBoundingClientRect();for(let i=0;i<10;i++){const star=document.createElement('span');star.classList.add('cnadv-spark');star.setAttribute('aria-hidden','true');star.textContent=i%2?'✦':'★';star.style.left=r.left+r.width/2+'px';star.style.top=r.top+r.height/2+'px';star.style.setProperty('--x',Math.cos(i*.628)*90+'px');star.style.setProperty('--y',Math.sin(i*.628)*80-25+'px');document.body.append(star);ghosts.add(star);later(()=>{star.remove();ghosts.delete(star);},900);}}

    const shell=createShell({root,kind,title:kind==='picture-hunt'?'Picture Hunt':'Picture Puzzle',world:kind==='picture-hunt'?'wonder-world':'puzzle-park',week:week.week,onReturn,onRestart:start,onListen:()=>say(shell.prompt.textContent+'. '+shell.instruction.textContent),onSoundChange:muted=>{if(muted)stopVoice();}});

    const q=selector=>root.querySelector(selector),all=selector=>[...root.querySelectorAll(selector)];

    function crop(item,extra=''){
      item={...item,...(item.preview||{})};

      const x=(item.x-item.widthPct/2)*nativeWidth/100,y=(item.y-item.heightPct/2)*nativeHeight/100,w=item.widthPct*nativeWidth/100,h=item.heightPct*nativeHeight/100;

      return `<svg viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" ${extra}><image href="${esc(url)}" x="0" y="0" width="${nativeWidth}" height="${nativeHeight}"/></svg>`;

    }

    function fit(scene,frame){const rect=fitRect(scene.clientWidth,scene.clientHeight,nativeWidth,nativeHeight);if(rect.width){frame.style.width=rect.width+'px';frame.style.height=rect.height+'px';}}

    function observe(scene,frame){let observer=null;const stamp=epoch,resize=()=>{if(!disposed&&stamp===epoch)fit(scene,frame);};if(typeof ResizeObserver==='function'){observer=new ResizeObserver(resize);observer.observe(scene);}window.addEventListener('resize',resize);resize();return()=>{observer?.disconnect();window.removeEventListener('resize',resize);};}

    function celebrate(){if(!live()||!done)return;stopVoice();shell.stopSounds();safe(rewardDispose);rewardDispose=typeof onReward==='function'?(safe(()=>onReward({title:kind==='picture-hunt'?'You found everything!':'The picture is complete!',returnFocus:q('[data-aa-next]'),kind,week:week.week,muted:shell.muted}))||(()=>{})):(()=>{});}

    function finish(message,read=true){

      if(done)return;done=true;root.dataset.complete='true';shell.tone('finish');shell.feedback(message,'good');shell.progress(kind==='picture-hunt'?`${items.length} / ${items.length}`:'★',kind==='picture-hunt'?'All source targets found':'Picture completed');shell.complete(celebrate);

      if(read)say(config.completionSpeech||config.speech);

      safe(()=>onComplete({kind,week:week.week,total:items.length,sourceTargetIds:[...found]}));

    }

    function start(){

      if(!live())return;epoch++;stopVoice();shell.stopSounds();clearTransient();safe(rewardDispose);rewardDispose=()=>{};renderDispose();renderDispose=()=>{};found.clear();selected=null;done=false;suppressUntil=0;delete root.dataset.complete;shell.complete(null);

      if(kind==='picture-hunt')renderHunt();else renderPuzzle();

    }

    function renderHunt(){

      const stamp=epoch;shell.prompt.textContent=config.prompt||`Find ${items.length} things in the picture!`;shell.instruction.textContent=config.instruction||'Tap a little picture to hear it. Then find it in the big picture.';shell.progress(`0 / ${items.length}`,`0 of ${items.length} source targets found`);

      shell.stage.innerHTML=`<div class="cnadv-hunt-layout"><div class="cnadv-hunt-scene" data-ah-scene><div class="cnadv-image-frame" data-ah-frame style="aspect-ratio:${ratio}"><img class="cnadv-scene-image" src="${esc(url)}" alt="${esc(asset.alt||config.imageAlt||'This week’s book picture')}" draggable="false">${normalObjects.map(item=>`<button type="button" class="cnadv-hotspot cnadv-normal-object" data-ah-normal="${esc(item.id)}" aria-label="${esc(item.label)}" style="left:${item.x}%;top:${item.y}%;width:${item.widthPct}%;height:${item.heightPct}%"></button>`).join('')}${items.map(item=>`<button type="button" class="cnadv-hotspot" data-ah-find="${esc(item.id)}" aria-label="Find ${esc(item.label)}" aria-pressed="false" style="left:${item.x}%;top:${item.y}%;width:${item.widthPct}%;height:${item.heightPct}%"></button>`).join('')}<span class="cnadv-wrong-mark" data-ah-wrong aria-hidden="true">×</span></div><p class="cnadv-response" data-ah-response role="status" aria-live="polite"></p></div><aside class="cnadv-hunt-list" aria-label="Items to find"><h3>Find these!</h3><div class="cnadv-hunt-clues">${items.map(item=>`<button type="button" class="cnadv-hunt-clue" data-ah-clue="${esc(item.id)}" aria-label="Hear ${esc(item.label)}"><span class="cnadv-hunt-thumb">${crop(item)}</span><span class="cnadv-hunt-label">${esc(item.label)}</span></button>`).join('')}</div></aside></div>`;

      const frame=q('[data-ah-frame]'),scene=q('[data-ah-scene]'),response=q('[data-ah-response]'),wrong=q('[data-ah-wrong]'),disconnect=observe(scene,frame);

      let responseVersion=0,wrongTimer=null;

      function clearWrong(){if(wrongTimer!==null){clearTimeout(wrongTimer);timers.delete(wrongTimer);wrongTimer=null;}wrong.classList.remove('is-visible');}

      function feedback(text,correct){const version=++responseVersion;response.textContent=text;response.className='cnadv-response is-visible '+(correct?'is-good':'is-try');later(()=>{if(version===responseVersion)response.classList.remove('is-visible');},1200);}

      function find(id,event){

        if(!live()||stamp!==epoch||done)return;const item=items.find(item=>item.id===id);

        if(!item){const normal=normalObjects.find(object=>object.id===id);if(!normal)return;clearWrong();tone(false);shell.feedback(normal.label+' is not on the list. Match one of the little pictures.','try');feedback('× Try another item',false);say(normal.speech);wrong.style.left=normal.x+'%';wrong.style.top=normal.y+'%';wrong.classList.add('is-visible');wrongTimer=later(()=>{wrongTimer=null;wrong.classList.remove('is-visible');},800);return;}

        clearWrong();if(found.has(id)){say(item.speech);feedback('✓ Already found!',true);return;}

        found.add(id);const button=q(`[data-ah-find="${id}"]`),clue=q(`[data-ah-clue="${id}"]`);button.classList.add('is-found');button.setAttribute('aria-pressed','true');button.setAttribute('aria-label',item.label+' found');clue.classList.add('is-found');

        const mark=document.createElement('span');mark.classList.add('cnadv-found-mark');mark.setAttribute('aria-hidden','true');mark.textContent='✓';mark.style.left=item.x+'%';mark.style.top=item.y+'%';frame.append(mark);

        shell.progress(`${found.size} / ${items.length}`,`${found.size} of ${items.length} source targets found`);tone(true);feedback('✓ Found! '+item.label,true);shell.feedback(item.speech,'good');

        if(found.size===items.length){burst(button);finish('You found everything in the picture!',false);say(item.speech,ok=>{if(ok&&done)say(config.completionSpeech);});}else say(item.speech);

      }

      function pointer(event){

        if(event.button>0||event.isPrimary===false||!live()||stamp!==epoch)return;const r=frame.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*100,y=(event.clientY-r.top)/r.height*100;

        const tapSide=Math.min(56,Math.max(34,(Number.isFinite(window.innerWidth)?window.innerWidth:r.width)*.04));

        const candidates=[...items,...normalObjects].filter(item=>Math.abs(x-item.x)*r.width/100<=Math.max(item.widthPct*r.width/100,tapSide)/2&&Math.abs(y-item.y)*r.height/100<=Math.max(item.heightPct*r.height/100,tapSide)/2).sort((a,b)=>Math.hypot((x-a.x)*r.width,(y-a.y)*r.height)-Math.hypot((x-b.x)*r.width,(y-b.y)*r.height));if(candidates.length)find(candidates[0].id,event);

      }

      frame.onpointerdown=pointer;

      all('[data-ah-find]').forEach(button=>button.onclick=event=>{if(!event.detail)find(button.dataset.ahFind,event);});

      all('[data-ah-normal]').forEach(button=>button.onclick=event=>{if(!event.detail)find(button.dataset.ahNormal,event);});

      all('[data-ah-clue]').forEach(button=>button.onclick=()=>{if(live()&&stamp===epoch)say(items.find(item=>item.id===button.dataset.ahClue).speech);});

      const image=frame.querySelector('img');image.onload=()=>fit(scene,frame);image.onerror=()=>{if(live()&&stamp===epoch)shell.feedback('The picture could not load. Tap Start again.','try');};

      shell.feedback('Search the whole picture. Tick off every item on your list!');

      renderDispose=()=>{disconnect();clearWrong();frame.onpointerdown=null;image.onload=image.onerror=null;all('[data-ah-find],[data-ah-normal],[data-ah-clue]').forEach(button=>button.onclick=null);};

    }

    function renderPuzzle(){

      const stamp=epoch,clip=shape=>shape==='circle'?'circle(50%)':shape==='triangle'?'polygon(50% 0,100% 100%,0 100%)':'inset(0)';

      const cutout=item=>`<span class="cnadv-cutout" style="--piece-ratio:${ratio*item.widthPct/item.heightPct};aspect-ratio:${ratio*item.widthPct/item.heightPct};clip-path:${clip(item.shape)}">${crop(item)}</span>`;

      shell.prompt.textContent='Put the missing pieces back!';shell.instruction.textContent='Pick up a piece and drag it into the matching space. Or tap a piece, then its space.';shell.progress('6 pieces','Place six interface pieces');

      shell.stage.innerHTML=`<div class="cnadv-puzzle-game"><div class="cnadv-puzzle-scene" data-ap-scene><div class="cnadv-image-frame" data-ap-frame style="aspect-ratio:${ratio}"><img class="cnadv-scene-image" src="${esc(url)}" alt="${esc(config.caption||'The book picture')}" draggable="false">${items.map(item=>`<button type="button" class="cnadv-puzzle-hole" data-ap-hole="${esc(item.id)}" aria-label="Empty ${esc(item.shape)} space" style="left:${item.x-item.widthPct/2}%;top:${item.y-item.heightPct/2}%;width:${item.widthPct}%;height:${item.heightPct}%;clip-path:${clip(item.shape)}"><span class="cnadv-puzzle-guide">${crop(item)}</span></button>`).join('')}<span class="cnadv-puzzle-reaction" data-ap-reaction role="status"></span></div></div><div class="cnadv-puzzle-tray" role="group" aria-label="Missing picture pieces">${shuffle(items).map(item=>`<button type="button" class="cnadv-puzzle-piece" data-ap-piece="${esc(item.id)}" aria-label="${esc(item.shape)} picture piece" aria-pressed="false"><span class="cnadv-piece-lift">${cutout(item)}</span><span class="cnadv-piece-check" data-ap-check="${esc(item.id)}" aria-hidden="true"></span></button>`).join('')}</div><p class="cnadv-puzzle-count" data-ap-count aria-live="polite">0 / 6 pieces placed</p></div>`;

      const frame=q('[data-ap-frame]'),scene=q('[data-ap-scene]'),reaction=q('[data-ap-reaction]'),disconnect=observe(scene,frame);

      function choose(id){if(!live()||stamp!==epoch||done||found.has(id))return;const item=items.find(item=>item.id===id);if(!item)return;if(selected!==id)say(item.shape+' piece. Find its matching space in the picture.');selected=id;all('[data-ap-piece]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.apPiece===id)));shell.feedback('Now find the space with the same shape and picture.');}

      function place(id){

        if(!live()||stamp!==epoch||done||found.has(id))return;

        if(!selected){shell.feedback('Choose a loose piece first.');say('Choose a loose piece first.');return;}

        if(id!==selected){tone(false);reaction.textContent='× Try another space';reaction.className='cnadv-puzzle-reaction is-visible is-wrong';shell.feedback('That piece fits somewhere else. Try another space!','try');say('Try another space. Match the picture and the edges.');later(()=>reaction.classList.remove('is-visible'),750);return;}

        found.add(id);const piece=q(`[data-ap-piece="${id}"]`);q(`[data-ap-hole="${id}"]`).hidden=true;piece.disabled=true;piece.classList.add('is-placed');piece.setAttribute('aria-pressed','false');q(`[data-ap-check="${id}"]`).textContent='✓';selected=null;q('[data-ap-count]').textContent=`${found.size} / 6 pieces placed`;tone(true);reaction.textContent='✓ Perfect fit!';reaction.className='cnadv-puzzle-reaction is-visible';later(()=>reaction.classList.remove('is-visible'),750);

        if(found.size===items.length){q('.cnadv-puzzle-game').classList.add('is-complete');finish('The picture is complete! Great puzzle solving.');}else{shell.feedback('It fits! Find another missing piece.','good');say('It fits!');}

      }

      function clearDrag(){const old=releaseDrag();if(old?.ghost){old.ghost.remove();ghosts.delete(old.ghost);}all('.is-lifting,.is-drop-hover').forEach(node=>node.classList.remove('is-lifting','is-drop-hover'));}

      function settleGhost(old,destination){

        const ghost=old.ghost;if(!ghost)return;old.ghost=null;

        const remove=()=>{ghost.remove();ghosts.delete(ghost);};

        if(typeof ghost.animate!=='function'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){remove();return;}

        const from=ghost.getBoundingClientRect();let animation;

        animation=ghost.animate([{left:from.left+from.width/2+'px',top:from.top+from.height/2+'px',width:from.width+'px',height:from.height+'px'},{left:destination.left+destination.width/2+'px',top:destination.top+destination.height/2+'px',width:destination.width+'px',height:destination.height+'px'}],{duration:180,easing:'ease-out',fill:'forwards'});

        animations.add(animation);animation.onfinish=animation.oncancel=()=>{animations.delete(animation);remove();};

      }

      function under(event){const hit=document.elementFromPoint?.(event.clientX,event.clientY)?.closest?.('[data-ap-hole]');if(hit&&root.contains(hit)&&!hit.hidden)return hit;return null;}

      all('[data-ap-piece]').forEach(button=>{

        button.onclick=()=>{if(performance.now()>=suppressUntil)choose(button.dataset.apPiece);};

        button.onpointerdown=event=>{if(!live()||stamp!==epoch||done||button.disabled||event.button>0||event.isPrimary===false)return;clearDrag();choose(button.dataset.apPiece);drag={id:button.dataset.apPiece,pointer:event.pointerId,x:event.clientX,y:event.clientY,button,ghost:null};safe(()=>button.setPointerCapture(event.pointerId));};

        button.onpointermove=event=>{

          if(!live()||stamp!==epoch||!drag||event.pointerId!==drag.pointer)return;

          if(!drag.ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>5){const item=items.find(item=>item.id===drag.id),r=q(`[data-ap-hole="${drag.id}"]`).getBoundingClientRect(),ghost=document.createElement('div');ghost.classList.add('cnadv-puzzle-ghost');ghost.innerHTML=cutout(item);ghost.style.width=r.width+'px';ghost.style.height=r.height+'px';document.body.append(ghost);ghosts.add(ghost);drag.ghost=ghost;button.classList.add('is-lifting');}

          if(drag.ghost){event.preventDefault?.();drag.ghost.style.left=event.clientX+'px';drag.ghost.style.top=event.clientY+'px';all('.is-drop-hover').forEach(node=>node.classList.remove('is-drop-hover'));under(event)?.classList.add('is-drop-hover');}

        };

        button.onpointerup=event=>{

          if(!live()||stamp!==epoch||!drag||event.pointerId!==drag.pointer)return;

          if(drag.ghost){suppressUntil=performance.now()+400;let hole=under(event);if(!hole){const target=q(`[data-ap-hole="${drag.id}"]`),r=target.getBoundingClientRect();if(Math.hypot(event.clientX-r.left-r.width/2,event.clientY-r.top-r.height/2)<24)hole=target;}

            const destination=hole?.dataset.apHole===drag.id?hole.getBoundingClientRect():(button.querySelector('.cnadv-cutout')||button).getBoundingClientRect();settleGhost(drag,destination);

            if(hole)place(hole.dataset.apHole);else{shell.feedback('Bring the piece over a blank space and let go.');say('Move the piece over its matching space, then let go.');}

          }

          clearDrag();

        };

        button.onpointercancel=button.onlostpointercapture=event=>{if(drag?.button===button&&drag.pointer===event.pointerId)clearDrag();};

      });

      all('[data-ap-hole]').forEach(button=>button.onclick=()=>place(button.dataset.apHole));

      const image=frame.querySelector('img');image.onload=()=>fit(scene,frame);image.onerror=()=>{if(live()&&stamp===epoch)shell.feedback('The picture could not load. Tap Start again.','try');};

      shell.feedback('Six pieces are missing. Can you complete the picture?');

      renderDispose=()=>{disconnect();clearDrag();image.onload=image.onerror=null;all('[data-ap-piece]').forEach(button=>button.onclick=button.onpointerdown=button.onpointermove=button.onpointerup=button.onpointercancel=button.onlostpointercapture=null);all('[data-ap-hole]').forEach(button=>button.onclick=null);};

    }

    const visibility=()=>{if(document.hidden){stopVoice();clearTransient();safe(rewardDispose);rewardDispose=()=>{};all('.is-lifting,.is-drop-hover,.cnadv-wrong-mark,.cnadv-response').forEach(node=>node.classList.remove('is-lifting','is-drop-hover','is-visible'));}};

    function dispose(){if(disposed)return;disposed=true;epoch++;stopVoice();clearTransient();safe(rewardDispose);renderDispose();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',dispose);shell.dispose();delete root.dataset.complete;if(priorRatio)root.style.setProperty('--cnadv-native-ratio',priorRatio);else root.style.removeProperty?.('--cnadv-native-ratio');}

    document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',dispose);start();return dispose;

  }

  window.M10CNAdventures={mount,createShell,fitRect};

})();


/* Native Month9 A Path Finder/Maze mechanics with reviewed Month10 endpoints.

 * Curves/corridor graphs are neutral evergreen game UI, not a real park map or

 * printed book task. No old topics, illustrated scenes, actors or ranges. */

(() => {

  'use strict';

  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const tracks=[

    {x:110,end:490,color:'#cb653d',d:'M110 180 L110 280 Q110 310 150 310 L420 310 Q490 310 490 370 L490 620'},

    {x:300,end:110,color:'#5578b3',d:'M300 180 L300 235 Q300 260 265 260 L205 260 Q170 260 170 300 L170 405 Q170 440 130 440 Q110 440 110 480 L110 620'},

    {x:490,end:300,color:'#68893d',d:'M490 180 L490 220 Q490 240 450 240 L390 240 Q350 240 350 280 L350 460 Q350 500 300 500 L250 500 Q215 500 215 540 Q215 570 260 570 Q300 570 300 600 L300 620'}

  ];

  const nativeBCorridors={1:[[0,5,6,1,2,7,12,11,16,21,22,17,18,13,14,19,24,29],[2,3,4,9,8],[11,10,15,20,25,26,27,28],[22,23]],2:[[0,1,6,5,10,15,16,11,12,17,22,23,18,13,14,19,24,29],[1,2,3,4,9,8,7],[15,20,25,26,27,28],[22,21]],3:[[0,5,10,11,6,7,12,17,16,21,26,27,22,23,18,19,24,29],[0,1,2,3,4,9,14,13,8],[10,15,20,25],[27,28]],4:[[0,5,10,11,6,7,12,17,16,21,26,27,22,23,18,19,24,29],[0,1,2,3,4,9,14,13,8],[10,15,20,25],[27,28]]};

  function mount({root,kind,week,items,assets,base,speak=()=>{},cancelSpeech=()=>{},onReward=()=>{},onReturn=()=>{}}={}){

    const number=typeof week==='object'?week?.week:week,pool=items||week?.memoryCards||week?.items;

    if(!root||!['path','maze'].includes(kind)||!Number.isInteger(number)||number<1||number>4||!Array.isArray(pool)||pool.length<4||new Set(pool.map(item=>item?.id)).size!==pool.length||pool.some(item=>!item?.id||!item.sourceVerified||item.practiceEligible!==true||!item.label||!item.sentence||!item.imageKey))throw new TypeError('Path/Maze requires a reviewed source week and four unique eligible book pictures.');

    if(!window.M10CNAdventures?.createShell)throw new Error('Native A adventure shell is missing');

    const assetFor=key=>typeof assets?.get==='function'?assets.get(key):assets?.find?.(a=>a.key===key),imageURL=(key,expectedHash)=>{const record=assetFor(key);if(!record?.path)throw new Error('Missing reviewed endpoint picture: '+key);if(expectedHash&&(record.canonicalPictureSha256||record.sha256)!==expectedHash)throw new Error('Changed reviewed endpoint picture: '+key);const url=new URL(record.path.replace(/^apps\//,''),base);if(record.sha256)url.searchParams.set('v',record.sha256.slice(0,12));return url.href;},picture=item=>imageURL(item.imageKey,item.imageSha256);

    pool.forEach(picture);

    const presentation=week?.presentation||{},portraitKey=presentation.pathBackgroundImageKey,landscapeKey=presentation.landscapeBackgroundImageKey;

    if((portraitKey||landscapeKey)&&(!portraitKey||!landscapeKey))throw new TypeError('Path/Maze artwork requires both complete portrait and landscape references.');

    const backgroundURLs=portraitKey?{portrait:imageURL(portraitKey),landscape:imageURL(landscapeKey)}:null;

    const backgroundMarkup=className=>backgroundURLs?`<image class="${className}" href="${esc(backgroundURLs.portrait)}" width="600" height="800" preserveAspectRatio="xMidYMid meet"/>`:`<rect class="${className}" width="1200" height="800" fill="#f5efd9"/>`;

    const fitBackground=(board,wide,xScale)=>{if(!backgroundURLs)return;const backdrop=board.querySelector('.book-game-backdrop');backdrop.setAttribute('href',wide?backgroundURLs.landscape:backgroundURLs.portrait);backdrop.setAttribute('width',600*xScale);};

    let disposed=false,widgetCleanup=()=>{},rewardCleanup=()=>{},selectedMaze=0,voice=0,generation=0;

    const live=()=>!disposed&&!document.hidden&&root.isConnected!==false;

    const stop=()=>{voice++;try{cancelSpeech();}catch{}shell.setSpeaking?.(false);};

    const say=text=>{if(live()&&!shell.muted){stop();const token=voice;shell.setSpeaking?.(true);try{speak(text,()=>{if(token===voice)shell.setSpeaking?.(false);});}catch{shell.setSpeaking?.(false);}}};

    const tone=kind=>{if(!live()||shell.muted)return;try{if(shell.tone)shell.tone(kind);else window.gpFeedbackSounds?.[kind==='wrong'?'wrong':kind==='pop'?'tap':'correct']?.();}catch{}};

    const shell=window.M10CNAdventures.createShell({root,kind,title:kind==='path'?'Path Finder':'Maze Explorer',world:kind==='path'?'wonder-world':'puzzle-park',week:number,onReturn,onRestart:()=>render(),onListen:()=>say(shell.prompt.textContent+' '+shell.instruction.textContent),onSoundChange:muted=>{if(muted)stop();}});

    root.dataset.gameAdaptation='neutral-ui-geometry-with-reviewed-book-endpoints';if(backgroundURLs)root.dataset.gameScene='month10-illustrated-whole-frame';

    const complete=()=>{const stamp=generation;tone('finish');shell.progress(kind==='path'?'★ ★ ★':'★',kind==='path'?'All paths connected':'Maze completed');shell.complete(()=>{if(!live()||stamp!==generation)return;stop();shell.stopSounds?.();rewardCleanup();rewardCleanup=onReward({title:'Great job!',returnFocus:root.querySelector('.cnadv-next'),muted:shell.muted})||(()=>{});});};

    function render(){if(disposed)return;generation++;stop();shell.stopSounds?.();rewardCleanup();rewardCleanup=()=>{};widgetCleanup();shell.complete(null);widgetCleanup=kind==='path'?pathGame():mazeGame();}

    function pathGame(){

      const stamp=generation,usable=()=>live()&&generation===stamp;

      const stage=shell.stage,activeItems=pool.slice(0,3),progress=[0,0,0],found=new Set();let active=-1,drag=null,xScale=1;

      shell.prompt.textContent='Connect each word to its book picture!';shell.instruction.textContent='Choose a word. Follow its winding path with your finger, or tap the glowing dot.';shell.progress('☆ ☆ ☆','0 of 3 paths connected');

      stage.innerHTML=`<div class="cnconnect-game"><div class="cnconnect-players" role="group" aria-label="Choose a word">${activeItems.map((item,i)=>`<button type="button" data-player="${i}" aria-pressed="false"><img src="${esc(picture(item))}" alt=""><b>${esc(item.label)}</b><span class="cnconnect-check"></span></button>`).join('')}</div><div class="cnconnect-board"><svg viewBox="0 0 600 800" role="group" aria-label="Three winding paths to book pictures">${backgroundMarkup('book-game-backdrop')}<g class="cnconnect-paths" fill="none" stroke-linecap="round" stroke-linejoin="round">${tracks.map((track,i)=>`<path d="${track.d}" stroke="#ac834d" stroke-width="32"/><path class="cnconnect-route" data-route="${i}" d="${track.d}" stroke="#fff3d4" stroke-width="24"/><path class="cnconnect-ink" data-ink="${i}" d="${track.d}" stroke="${track.color}" stroke-width="14" stroke-dasharray="0 9999"/>`).join('')}</g>${tracks.map((track,i)=>`<g class="cnconnect-start" data-start="${i}" role="button" tabindex="0" aria-label="Start ${esc(activeItems[i].label)} path"><image href="${esc(picture(activeItems[i]))}" x="${track.x-42}" y="95" width="84" height="84" preserveAspectRatio="xMidYMid meet"/></g><g data-end="${i}"><circle cx="${track.end}" cy="652" r="46" fill="white" stroke="${track.color}" stroke-width="4"/><image href="${esc(picture(activeItems[i]))}" x="${track.end-40}" y="612" width="80" height="80" preserveAspectRatio="xMidYMid meet"/></g>`).join('')}<g class="cnconnect-unused"><image href="${esc(picture(pool[3]))}" x="500" y="714" width="70" height="70" preserveAspectRatio="xMidYMid meet"/><text x="485" y="760" text-anchor="end" font-size="15" fill="#655d50">Not used this round</text></g><circle class="cnconnect-tip" r="17" fill="white" stroke="#8065b2" stroke-width="5" visibility="hidden"/><circle class="cnconnect-next" r="12" fill="#ffe56d" stroke="white" stroke-width="4" visibility="hidden"/></svg></div><div class="cnconnect-footer"><span class="cnconnect-count" aria-live="polite">0 / 3 connected</span><button class="cnconnect-step" type="button" disabled>Follow the dot →</button></div></div>`;

      const q=s=>stage.querySelector(s),all=s=>[...stage.querySelectorAll(s)],board=q('svg'),tip=q('.cnconnect-tip'),next=q('.cnconnect-next'),step=q('.cnconnect-step'),routes=all('.cnconnect-route'),lengths=routes.map(route=>route.getTotalLength());

      const fit=()=>{if(disposed||generation!==stamp)return;const short=matchMedia('(min-width:751px) and (max-height:520px)').matches,wide=matchMedia('(min-width:751px)').matches,desktop=matchMedia('(min-width:901px)').matches&&!short;xScale=wide?2:1;board.setAttribute('viewBox',`0 0 ${600*xScale} 800`);fitBackground(board,wide,xScale);q('.cnconnect-paths').setAttribute('transform',`scale(${xScale} 1)`);tracks.forEach((t,i)=>{q(`[data-start="${i}"]`).setAttribute('transform',`translate(${t.x*(xScale-1)} 0)`);q(`[data-end="${i}"]`).setAttribute('transform',`translate(${t.end*(xScale-1)} 0)`);});q('.cnconnect-unused').setAttribute('transform',`translate(${520*(xScale-1)} 0)`);const area=q('.cnconnect-board');if(desktop){area.style.width='';area.style.height='';}else{const rect=stage.getBoundingClientRect(),width=Math.max(0,Math.min(rect.width-(short?200:wide?140:0),(rect.height-(short?8:wide?62:115))*(wide?1.5:.75)));area.style.width=width+'px';area.style.height=width/(wide?1.5:.75)+'px';}paint();};

      const point=d=>routes[active].getPointAtLength(d);

      function paint(){if(active<0)return;const p=point(progress[active]),n=point(Math.min(lengths[active],progress[active]+45));for(const [node,value]of [[tip,p],[next,n]]){node.setAttribute('cx',value.x*xScale);node.setAttribute('cy',value.y);node.setAttribute('visibility','visible');}q(`[data-ink="${active}"]`).setAttribute('stroke-dasharray',`${progress[active]} 9999`);}

      function choose(i){if(!usable()||!Number.isInteger(i)||i<0||i>2)return;if(found.has(i)){shell.feedback('That word is already connected. Choose another word.');say('That word is already connected. Choose another word.');return;}active=i;step.disabled=false;all('[data-player]').forEach((button,index)=>button.setAttribute('aria-pressed',String(index===i)));paint();shell.feedback('Follow the path to the matching book picture.');say(activeItems[i].label+'. Follow the path to the matching book picture.');}

      function advance(distance){if(!usable()||active<0)return;progress[active]=Math.min(lengths[active],distance);paint();if(progress[active]<lengths[active]-1)return;const i=active;found.add(i);q(`[data-player="${i}"] .cnconnect-check`).textContent='✓';q('.cnconnect-count').textContent=`${found.size} / 3 connected`;all('[data-player]')[i].setAttribute('aria-pressed','false');tip.setAttribute('visibility','hidden');next.setAttribute('visibility','hidden');active=-1;step.disabled=true;tone('good');shell.feedback(activeItems[i].sentence,'good');say(activeItems[i].sentence);shell.progress('★ '.repeat(found.size)+'☆ '.repeat(3-found.size),`${found.size} of 3 paths connected`);if(found.size===3)complete();}

      const locate=event=>{const rect=board.getBoundingClientRect();return{x:(event.clientX-rect.left)*600/rect.width,y:(event.clientY-rect.top)*800/rect.height};};

      const follow=event=>{if(active<0)return;const p=locate(event);let best=progress[active],gap=25;for(let d=progress[active];d<=Math.min(lengths[active],progress[active]+65);d+=2){const candidate=point(d),distance=Math.hypot(p.x-candidate.x,p.y-candidate.y);if(distance<gap){gap=distance;best=d;}}if(best>progress[active])advance(best>=lengths[active]-3?lengths[active]:best);};

      const down=event=>{if(!usable()||event.button>0)return;const start=event.target.closest?.('[data-start]');if(start){choose(Number(start.dataset.start));return;}if(active<0)return;drag=event.pointerId;board.setPointerCapture?.(drag);follow(event);event.preventDefault();},move=event=>{if(drag===event.pointerId)follow(event);},up=()=>{if(drag!==null){try{board.releasePointerCapture?.(drag);}catch{}}drag=null;};

      all('[data-player]').forEach(button=>button.onclick=()=>choose(Number(button.dataset.player)));step.onclick=()=>{if(active>=0)advance(progress[active]+45);};all('[data-start]').forEach(node=>node.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();choose(Number(node.dataset.start));}});

      board.addEventListener('pointerdown',down);board.addEventListener('pointermove',move);board.addEventListener('pointerup',up);board.addEventListener('pointercancel',up);const observer=new ResizeObserver(fit);observer.observe(stage);fit();shell.feedback('Choose any word to start connecting.');

      const cleanup=()=>{up();observer.disconnect();all('[data-player]').forEach(button=>button.onclick=null);step.onclick=null;all('[data-start]').forEach(node=>node.onkeydown=null);board.removeEventListener('pointerdown',down);board.removeEventListener('pointermove',move);board.removeEventListener('pointerup',up);board.removeEventListener('pointercancel',up);};cleanup.suspend=up;return cleanup;

    }

    function mazeGame(){

      const stamp=generation,usable=()=>live()&&generation===stamp;

      const stage=shell.stage,layout=week.maze.layouts[selectedMaze],paths=layout.paths,edges=layout.edges,start=layout.start,goal=layout.goal,target=pool[selectedMaze];let current=start,trail=[start],done=false,drag=null,xScale=1,lastSpokenHint=-Infinity;const spokenMilestones=new Set();

      const speakHint=text=>{const now=Date.now();if(now-lastSpokenHint>=1800){say(text);lastSpokenHint=now;}};

      const point=n=>[75+(n%6)*90,(number===1?170:150)+Math.floor(n/6)*(number===1?100:105)],line=path=>path.map(n=>{const[x,y]=point(n);return`${x*xScale},${y}`;}).join(' ');

      shell.prompt.textContent='Find the book picture: '+target.label+'.';shell.instruction.textContent='Drag the ball along the paths, or use the arrows. You can go back at a dead end.';shell.progress('☆','Maze not completed');

      stage.innerHTML=`<div class="cnmaze-wrap"><div class="golf-game"><div class="golf-board"><svg viewBox="0 0 600 800" role="group" tabindex="0" aria-label="Find the book picture: ${esc(target.label)}">${backgroundMarkup('book-game-backdrop')}<g fill="none" stroke-linecap="round" stroke-linejoin="round">${[['#66883c',48],['#fff0bd',35]].map(([color,width])=>paths.map(path=>`<polyline data-cnmaze-points="${path.join(',')}" points="${line(path)}" stroke="${color}" stroke-width="${width}"/>`).join('')).join('')}<polyline class="golf-trail" stroke="#f4bc51" stroke-width="10"/></g><g class="cnmaze-hitnodes">${Array.from({length:36},(_,n)=>{const[x,y]=point(n);return`<circle cx="${x}" cy="${y}" r="23" fill="transparent" data-node="${n}"/>`;}).join('')}</g><g class="cnmaze-goal" pointer-events="none"><image href="${esc(picture(target))}" x="-40" y="-40" width="80" height="80" preserveAspectRatio="xMidYMid meet"/></g><g class="golf-ball" pointer-events="none"><circle cy="5" r="32" fill="#395b4b55"/><circle r="30" fill="white" stroke="#809b9a" stroke-width="2"/></g></svg></div><aside class="cnmaze-toolbox"><div><p class="cnmaze-panel-label">Choose a maze</p><div class="cnmaze-picker" role="group" aria-label="Choose a maze">${[0,1,2].map(i=>`<button data-maze="${i}" type="button" aria-pressed="${selectedMaze===i}">Maze ${i+1}</button>`).join('')}</div></div><div><p class="cnmaze-panel-label">Move the ball</p><div class="golf-controls" role="group" aria-label="Move the ball"><button data-dir="up" type="button" aria-label="Move up">↑</button><button data-dir="left" type="button" aria-label="Move left">←</button><span class="golf-status" role="status">⛳</span><button data-dir="right" type="button" aria-label="Move right">→</button><button data-dir="down" type="button" aria-label="Move down">↓</button></div></div></aside></div></div>`;

      const q=s=>stage.querySelector(s),all=s=>[...stage.querySelectorAll(s)],board=q('svg');

      const paint=()=>{const[x,y]=point(current);q('.golf-ball').setAttribute('transform',`translate(${x*xScale} ${y})`);q('.golf-trail').setAttribute('points',line(trail));};

      const fit=()=>{if(disposed||generation!==stamp)return;const short=matchMedia('(min-width:751px) and (max-height:520px)').matches,wide=matchMedia('(min-width:901px)').matches||short,ratio=number===1&&!wide?1122/1402:1.5;xScale=800*ratio/600;board.setAttribute('viewBox',`0 0 ${600*xScale} 800`);fitBackground(board,wide||number!==1,xScale);all('[data-cnmaze-points]').forEach(path=>path.setAttribute('points',line(path.dataset.cnmazePoints.split(',').map(Number))));all('[data-node]').forEach(node=>node.setAttribute('cx',point(Number(node.dataset.node))[0]*xScale));const[gx,gy]=point(goal);q('.cnmaze-goal').setAttribute('transform',`translate(${gx*xScale} ${gy})`);const goalImage=q('.cnmaze-goal image'),goalSize=short?140:80;for(const [name,value]of Object.entries({x:-goalSize/2,y:-goalSize/2,width:goalSize,height:goalSize}))goalImage.setAttribute(name,String(value));const rect=stage.getBoundingClientRect(),width=Math.max(0,Math.min(rect.width-(short?304:wide?252:16),(rect.height-(wide?16:130))*ratio));q('.golf-board').style.width=width+'px';q('.golf-board').style.height=width/ratio+'px';paint();};

      const blocked=()=>{tone('wrong');q('.golf-status').textContent='↩';const hint='Follow the path. Try another direction.';shell.feedback(hint);speakHint(hint);};

      function move(n){if(!usable()||done||n===current)return;if(!edges.some(([a,b])=>a===current&&b===n||b===current&&a===n)){blocked();return;}current=n;const previous=trail.indexOf(n);trail=previous<0?[...trail,n]:trail.slice(0,previous+1);paint();tone('pop');q('.golf-status').textContent='⛳';if(current===goal){done=true;q('.golf-status').textContent='★';shell.feedback(target.sentence,'good');say(target.sentence);complete();}else if(edges.filter(edge=>edge.includes(n)).length===1){const hint='A dead end! Go back and try a different path.';shell.feedback(hint);speakHint(hint);}else if(n===paths[0][Math.floor(paths[0].length/2)]&&!spokenMilestones.has('halfway')){spokenMilestones.add('halfway');const hint='You are halfway there! Keep following the path.';shell.feedback(hint);say(hint);}else shell.feedback('Keep going. Follow the path to the book picture.');}

      function direction(d){if(!usable()||done)return;const offset={up:-6,down:6,left:-1,right:1}[d];if(offset===undefined)return;if(d==='left'&&current%6===0||d==='right'&&current%6===5)blocked();else move(current+offset);}

      const locate=event=>{const rect=board.getBoundingClientRect();return{x:(event.clientX-rect.left)*600*xScale/rect.width,y:(event.clientY-rect.top)*800/rect.height};};

      const down=event=>{if(!usable()||done||event.button>0)return;const p=locate(event),[x,y]=point(current);if(Math.hypot(p.x/xScale-x,p.y-y)<35){drag=event.pointerId;board.setPointerCapture?.(drag);event.preventDefault();}else{const n=Number(event.target.dataset?.node);if(Number.isInteger(n)&&n>=0&&n<36)move(n);}};

      const motion=event=>{if(drag!==event.pointerId||!usable()||done)return;const p=locate(event),neighbors=edges.filter(edge=>edge.includes(current)).map(edge=>edge[0]===current?edge[1]:edge[0]);for(const n of neighbors){const[x,y]=point(n);if(Math.hypot(p.x/xScale-x,p.y-y)<38){move(n);break;}}};

      const up=()=>{if(drag!==null){try{board.releasePointerCapture?.(drag);}catch{}}drag=null;};

      const keys=event=>{if(!usable()||event.target.closest?.('button,a,input,select,textarea,[contenteditable=true]')||document.querySelector('dialog[open],[aria-modal="true"]'))return;const d={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[event.key];if(d){event.preventDefault();direction(d);}};

      all('[data-dir]').forEach(button=>button.onclick=()=>direction(button.dataset.dir));all('[data-maze]').forEach(button=>button.onclick=()=>{if(usable()&&selectedMaze!==Number(button.dataset.maze)){selectedMaze=Number(button.dataset.maze);render();}});

      board.addEventListener('pointerdown',down);board.addEventListener('pointermove',motion);board.addEventListener('pointerup',up);board.addEventListener('pointercancel',up);window.addEventListener('keydown',keys);const observer=new ResizeObserver(fit);observer.observe(stage);fit();shell.feedback('Start with the white ball. Find the book picture!');

      const cleanup=()=>{up();observer.disconnect();all('[data-dir]').forEach(button=>button.onclick=null);all('[data-maze]').forEach(button=>button.onclick=null);board.removeEventListener('pointerdown',down);board.removeEventListener('pointermove',motion);board.removeEventListener('pointerup',up);board.removeEventListener('pointercancel',up);window.removeEventListener('keydown',keys);};cleanup.suspend=up;return cleanup;

    }

    const visibility=()=>{if(document.hidden){stop();shell.stopSounds?.();widgetCleanup.suspend?.();rewardCleanup();rewardCleanup=()=>{};}};document.addEventListener('visibilitychange',visibility);render();

    return()=>{if(disposed)return;disposed=true;stop();shell.stopSounds?.();widgetCleanup();rewardCleanup();shell.dispose();delete root.dataset.gameScene;document.removeEventListener('visibilitychange',visibility);};

  }

  window.M10CNPathGames={mount};

})();


/* Remaining native B adventure families. New source packs provide all teaching

 * values. No older-month topics, ranges, illustrations or random facts live here.

 * Picture patterns are optional vocabulary review, never a printed Math task. */

(() => {

  'use strict';

  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const COLORS=[['Red','#ee655b'],['Orange','#f6a04d'],['Yellow','#f7d55e'],['Green','#75ba83'],['Blue','#65aade'],['Purple','#ac83cd'],['Pink','#ed9cb7'],['Brown','#8b5a2b'],['Black','#202020'],['White','#ffffff']];

  const titles={coloring:'Color Studio',numbers:'Number Connect',collect:'Count & Collect',arithmetic:'Add & Take Away',pattern:'Pattern Builder',mistakes:'Spot the Mistakes'};

  const numberResultNoun=name=>({mountains:'mountains','pine tree':'a pine tree',elephant:'an elephant',waterfall:'a waterfall'})[name]||name;

  const hands='<span class="cnrem-serving-hands" aria-hidden="true">'+['left','right'].map(side=>`<svg class="cnrem-hand ${side}" viewBox="0 0 100 160"><path d="M20 160V103C18 83 10 67 12 60q3-7 9-2l14 21-3-50q0-10 7-10t8 10l3 33V17q0-10 8-10t8 10v47l4-37q1-9 8-8t7 10l-3 45 3-22q2-9 9-6t5 12l-5 37q-2 17-18 30v35Z" fill="#e9ae7b" stroke="#ac7352" stroke-width="3"/><path d="M17 136h63v24H17Z" fill="#83b6ac" stroke="#4e827b" stroke-width="3"/></svg>`).join('')+'</span>';

  const refs=rows=>Array.isArray(rows)&&rows.length&&rows.every(r=>r.bookId&&r.sourceHash&&Number.isInteger(r.pdfPage));

  function colorDisplayView(config,width,height){
    const bounds=(config?.objects||[]).map(object=>object.bounds);
    if(!bounds.length||bounds.some(b=>!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[1]<0||b[3]>1||b[1]>=b[3]))return{width,height,top:0,sourceHeight:height};
    const margin=Math.max(8,Math.ceil(height*.015)),top=Math.max(0,Math.floor(Math.min(...bounds.map(b=>b[1]))*height)-margin),bottom=Math.min(height,Math.ceil(Math.max(...bounds.map(b=>b[3]))*height)+margin);
    return{width,height:bottom-top,top,sourceHeight:height};
  }
  function createModel(kind,config,{operation='add'}={}){

    let round=0,selected=null,solved=false,done=false,next=0;const moved=new Set(),found=new Set(),placed=new Map(),painted=new Map(),history=[];

    const rounds=()=>kind==='arithmetic'?config[operation]:config.rounds;

    if(kind==='numbers'&&(!Array.isArray(config.points)||config.points.length!==10||config.range?.[0]!==1||config.range?.[1]!==10||!refs(config.sourceRefs)))throw new Error('Number Connect requires the current-book 1–10 path.');

    if(['collect','arithmetic','pattern'].includes(kind)&&(!rounds()?.length||rounds().some(r=>!r.id||!refs(r.sourceRefs))))throw new Error('Reviewed game rounds and source references are required.');

    if(kind==='collect'&&rounds().some(r=>!Number.isInteger(r.wanted)||r.wanted<1||r.wanted>10||!Number.isInteger(r.supply)||r.supply<r.wanted||r.supply>12||!r.unitImageKey))throw new Error('Count & Collect needs exact source counts and single-object pictures.');

    if(kind==='arithmetic'&&['add','take'].some(mode=>!Array.isArray(config[mode])||config[mode].some(r=>!Number.isInteger(r.initial)||!Number.isInteger(r.change)||r.initial<1||r.change<1||r.result!==(mode==='add'?r.initial+r.change:r.initial-r.change)||r.result<0||r.result>100||!r.unitImageKey)))throw new Error('Add & Take Away needs valid exact source calculation quantities.');

    if(kind==='arithmetic'&&['add','take'].some(mode=>config[mode].some(r=>!Array.isArray(r.tokenWeights)||r.tokenWeights.some(n=>![1,10].includes(n))||r.tokenWeights.reduce((a,b)=>a+b,0)!==(mode==='add'?r.change:r.initial)||!Array.isArray(r.initialWeights)||r.initialWeights.reduce((a,b)=>a+b,0)!==r.initial)))throw new Error('Calculation token bundles must preserve every source quantity.');
    if(kind==='pattern'&&(config.assessed!==true||config.printedPatternTask!==true||rounds().some(r=>!r.sequence?.length||!r.gaps?.length||r.gaps.some(i=>!Number.isInteger(i)||i<0||i>=r.sequence.length)||!r.choiceIds?.length||r.sequence.some(id=>!config.items.some(item=>item.id===id)))))throw new Error('Numeric patterns require their exact printed source rule.');

    if(kind==='mistakes'&&(!config.targets?.length||new Set(config.targets.map(t=>t.id)).size!==config.targets.length||config.targets.some(t=>!t.id||!t.message||!refs(t.sourceRefs))))throw new Error('Mistakes needs a finite reviewed current-source target set.');

    const current=()=>rounds()?.[round];
    const movedAmount=()=>kind==='arithmetic'?[...moved].reduce((n,id)=>n+current().tokenWeights[id],0):moved.size;

    function action(type,value,target){

      if(type==='reset'){round=0;selected=null;solved=done=false;next=0;moved.clear();found.clear();placed.clear();painted.clear();history.length=0;return{ok:true};}

      if(type==='operation'&&kind==='arithmetic'&&['add','take'].includes(value)){operation=value;return action('reset');}

      if(type==='next'){if(!solved||done)return{ok:false};round++;solved=false;selected=null;moved.clear();placed.clear();return{ok:true};}

      if(kind==='coloring'){

        if(type==='paint'&&typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(target)){const prior=painted.get(value);if(prior===target)return{ok:true,repeat:true};history.push([value,prior]);painted.set(value,target);done=false;return{ok:true};}

        if(type==='undo'&&history.length){const[id,prior]=history.pop();prior?painted.set(id,prior):painted.delete(id);done=false;return{ok:true};}

        if(type==='finish'&&painted.size){done=true;return{ok:true,done:true};}return{ok:false};

      }

      if(kind==='numbers'&&type==='dot'){

        if(!Number.isInteger(value)||value<0||value>=config.points.length)return{ok:false};if(value<next)return{ok:true,repeat:true};if(value!==next||done)return{ok:false};next++;done=next===config.points.length;return{ok:true,done};

      }

      if(kind==='mistakes'&&type==='find'){

        const item=config.targets.find(t=>t.id===value);if(!item)return{ok:false};if(found.has(value))return{ok:true,repeat:true};found.add(value);done=found.size===config.targets.length;return{ok:true,done,item};

      }

      if(solved||done)return{ok:false};const item=current();

      if(kind==='pattern'){

        if(type==='select'&&item.choiceIds.includes(value)){selected=value;return{ok:true};}

        if(type==='place'&&item.gaps.includes(value)&&!placed.has(value)){if(!selected||selected!==item.sequence[value])return{ok:false};placed.set(value,selected);selected=null;solved=placed.size===item.gaps.length;done=solved&&round===rounds().length-1;return{ok:true,solved,done};}

      }

      if(['collect','arithmetic'].includes(kind)&&type==='move'){

        const limit=kind==='collect'?item.supply:item.tokenWeights.length;if(!Number.isInteger(value)||value<0||value>=limit)return{ok:false};

        const insert=target===undefined?!moved.has(value):target==='basket'||kind==='arithmetic'&&(operation==='add'?target==='plate':target==='other');insert?moved.add(value):moved.delete(value);return{ok:true};

      }

      if(type==='check'&&['collect','arithmetic'].includes(kind)){

        if(movedAmount()!==(kind==='collect'?item.wanted:item.change))return{ok:false};solved=true;done=round===rounds().length-1;return{ok:true,solved,done};

      }

      return{ok:false};

    }

    return{action,get state(){return{round,selected,solved,done,next,operation,movedAmount:movedAmount(),current:current(),rounds:rounds()?.length||1,moved:[...moved],found:[...found],placed:Object.fromEntries(placed),painted:Object.fromEntries(painted),history:history.length};}};

  }

  function mount({root,kind,week,assets,base,readingPack,speak=()=>{},cancelSpeech=()=>{},onComplete=()=>{},onReward=()=>{},onReturn=()=>{}}={}){

    if(!root||!titles[kind]||!Number.isInteger(week?.week)||week.week<1||week.week>4||week.sourceVerified!==true||!window.M10CNAdventures?.createShell)throw new Error('A current-source week and native adventure shell are required.');

    const config=week[kind],world=['coloring','mistakes'].includes(kind)?'wonder-world':'puzzle-park',model=createModel(kind,config);

    const assetFor=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===key);

    const urlFor=key=>{const a=assetFor(key);if(!a?.path)throw new Error('Missing source game picture: '+key);const u=new URL(a.path.replace(/^apps\//,''),base);if(a.sha256)u.searchParams.set('v',a.sha256.slice(0,12));return u.href;};

    if(['collect','arithmetic'].includes(kind)){const rows=kind==='collect'?config.rounds:[...config.add,...config.take];rows.forEach(r=>{if(!week.mathUnits?.[r.unitImageKey])urlFor(r.unitImageKey);});}

    if(kind==='pattern'&&(!Array.isArray(config.items)||config.items.some(m=>!Number.isInteger(m.number))))throw new Error('Source number-rule tokens are missing.');

    if(kind==='mistakes'){urlFor(config.correctImageKey);urlFor(config.alteredImageKey);if(config.reviewed!==true)throw new Error('The altered scene and target regions must be reviewed before play.');}

    let disposed=false,generation=0,widgetCleanup=()=>{},rewardCleanup=()=>{},voice=0,selectedColor=0,drag=null,ghost=null,suppressUntil=0,announcementTimer=null,queuedCompletion=null;

    const timers=new Set(),animations=new Set(),live=()=>!disposed&&!document.hidden&&root.isConnected!==false;

    const nativeAsset=(key,file)=>assetFor(key)?urlFor(key):new URL('assets/month10/level-a/games/native-ui-v1/'+file,base).href;

    const stopSounds=()=>shell.stopSounds?.();

    const duck=speaking=>shell.setSpeaking?.(speaking);

    const stopVoice=()=>{voice++;try{cancelSpeech();}catch{}duck(false);};

    const stop=()=>{stopVoice();stopSounds();};

    const say=text=>{if(announcementTimer!==null){clearTimeout(announcementTimer);timers.delete(announcementTimer);announcementTimer=null;}if(!live()||!text)return;if(shell.muted){completeQueued({silent:true});return;}stopVoice();const stamp=voice;duck(true);try{speak(text,ok=>{if(stamp!==voice||!live())return;duck(false);completeQueued({silent:ok===false});});}catch{duck(false);completeQueued({silent:true});}};

    const tone=kind=>{if(shell.muted)return;const type=kind===false||kind==='wrong'?'wrong':kind==='finish'?'finish':'good';if(shell.tone){shell.tone(type);return;}try{window.gpFeedbackSounds?.[type==='wrong'?'wrong':'correct']?.();}catch{}};

    const later=(fn,ms)=>{const id=setTimeout(()=>{timers.delete(id);if(live())fn();},ms);timers.add(id);return id;};

    const shell=window.M10CNAdventures.createShell({root,kind,title:titles[kind],world,week:week.week,onReturn:()=>{stop();onReturn(world);},onRestart:()=>start(),onListen:()=>say(shell.prompt.textContent+' '+shell.instruction.textContent),onSoundChange:muted=>{if(muted){stop();completeQueued({silent:true});}}});

    root.classList.add('m10-cn-remaining');root.dataset.gameSourceMapping=week.weekMappingStatus;root.dataset.gameAdaptation=kind==='pattern'?'optional-non-assessed-source-word-picture-pattern':kind==='mistakes'?'source-object-visual-silliness-web-adaptation':'current-book-task-native-web-adaptation';

    const q=s=>shell.stage.querySelector(s),all=s=>[...shell.stage.querySelectorAll(s)];

    const button=(label,attrs='',cls='')=>`<button type="button" class="cnrem-action ${cls}" ${attrs}>${label}</button>`;

    const picture=(key,alt,cls='')=>week.mathUnits?.[key]?`<span class="${cls} b-native-unit" role="img" aria-label="${esc(alt)}">${week.mathUnits[key]}</span>`:`<img class="${cls}" src="${esc(urlFor(key))}" alt="${esc(alt)}" draggable="false">`;

    function clearDrag(){const old=drag;drag=null;if(old)try{old.button.releasePointerCapture?.(old.pointer);}catch{}ghost?.remove();ghost=null;all('.is-lifting').forEach(e=>e.classList.remove('is-lifting'));}

    function clearTransient(){clearDrag();for(const id of timers)clearTimeout(id);timers.clear();announcementTimer=null;for(const a of animations)a.cancel?.();animations.clear();}

    function finish(message,{silent=false}={}){root.dataset.complete='true';shell.feedback(message,'good');if(['collect','arithmetic','pattern'].includes(kind))progress();else shell.progress(kind==='mistakes'?'★ ★ ★ ★ ★':'★');if(!silent){tone('finish');say(message);}onComplete({kind,week:week.week,complete:true,assessed:kind==='pattern'?config.assessed===true:true});shell.complete(()=>{if(!live()||model.state.done!==true)return;stop();rewardCleanup();rewardCleanup=onReward({title:'Great job!',returnFocus:root.querySelector('[data-aa-next]'),kind,week:week.week,muted:shell.muted})||(()=>{});},{label:'Great job! ★'});}

    function completeQueued({silent=false}={}){const pending=queuedCompletion;if(!pending||pending.kind!==kind||!['numbers','mistakes'].includes(kind)||!live()||pending.generation!==generation||!model.state.done)return;queuedCompletion=null;finish(pending.message,{silent});}

    function progress(){const s=model.state;if(['collect','arithmetic','pattern'].includes(kind)){const completed=s.round+(s.solved?1:0);shell.progress(`${completed} / ${s.rounds} rounds`,`${completed} of ${s.rounds} rounds completed`);}}

    function nextRound(){if(!model.action('next').ok)return;stop();shell.resetCompletion();render();announceRound();shell.prompt.tabIndex=-1;shell.prompt.focus?.({preventScroll:true});}

    function announceRound(){if(announcementTimer!==null){clearTimeout(announcementTimer);timers.delete(announcementTimer);}announcementTimer=later(()=>{announcementTimer=null;say(shell.prompt.textContent+' '+shell.instruction.textContent);},120);}

    function sceneStyle(){if(['coloring','pattern','collect','arithmetic'].includes(kind))return '';if(!config.backgroundImageKey&&!week.boardImageKey&&!week.presentation?.backgroundImageKey&&!week.mistakes?.correctImageKey)return '';const key=config.backgroundImageKey||week.boardImageKey||week.presentation?.backgroundImageKey||week.mistakes.correctImageKey;return `--cnrem-scene:url('${urlFor(key)}')`;}

    const quantityDots=n=>`<span class="cnrem-quantity-dots" aria-hidden="true">${Array.from({length:n},()=>'<i></i>').join('')}</span>`;

    function wrong(message){shell.feedback(message,'try');tone(false);say(message);const play=q('.cnrem-play');if(play){play.classList.remove('is-wrong');void play.offsetWidth;play.classList.add('is-wrong');later(()=>play.classList.remove('is-wrong'),450);}}

    function observe(parent,frame,w,h){const update=()=>{if(disposed)return;const r=parent.getBoundingClientRect(),size=window.M10CNAdventures.fitRect(r.width,r.height,w,h);if(size.width){frame.style.width=size.width+'px';frame.style.height=size.height+'px';}};const observer=typeof ResizeObserver==='function'?new ResizeObserver(update):null;observer?.observe(parent);window.addEventListener('resize',update);update();return()=>{observer?.disconnect();window.removeEventListener('resize',update);};}

    function movable(button,key,onMove){

      button.onclick=e=>{if(live()&&(e?.detail===0||performance.now()>=suppressUntil))onMove(key);};

      button.onpointerdown=e=>{if(!live()||button.disabled||e.button>0||e.isPrimary===false||drag)return;drag={key,pointer:e.pointerId,x:e.clientX,y:e.clientY,button};try{button.setPointerCapture(e.pointerId);}catch{}};

      button.onpointermove=e=>{if(!live()||!drag||drag.pointer!==e.pointerId)return;if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){ghost=document.createElement('div');ghost.className='cnrem-drag-ghost';ghost.innerHTML=button.innerHTML;ghost.setAttribute('aria-hidden','true');const bounds=button.getBoundingClientRect();ghost.style.width=Math.min(90,bounds.width)+'px';ghost.style.height=Math.min(90,bounds.height)+'px';document.body.append(ghost);button.classList.add('is-lifting');}if(ghost){e.preventDefault?.();ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';}};

      button.onpointerup=e=>{if(!drag||drag.pointer!==e.pointerId)return;const dropped=!!ghost,drop=document.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('[data-ar-drop]'),value=drag.key;clearDrag();if(dropped){suppressUntil=performance.now()+400;if(drop&&root.contains(drop))onMove(value,drop.dataset.arDrop,drop.dataset.arSlot);}};

      button.onpointercancel=button.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId){suppressUntil=performance.now()+400;clearDrag();}};

    }

    function roundDone(result,message){if(!result.ok){wrong(message);return;}tone(true);render();if(result.done)finish(message);else{shell.feedback(message,'good');say(message);if(result.solved)shell.complete(nextRound,{label:'Next round →'});}}

    function start(){if(disposed)return;queuedCompletion=null;stop();clearTransient();rewardCleanup();rewardCleanup=()=>{};widgetCleanup();widgetCleanup=()=>{};model.action('reset');root.dataset.complete='false';onComplete({kind,week:week.week,complete:false,assessed:kind==='pattern'?config.assessed===true:true});shell.resetCompletion();render();announceRound();}

    function render(){if(!live())return;generation++;const stamp=generation;clearDrag();widgetCleanup();widgetCleanup=()=>{};shell.stage.replaceChildren();progress();if(kind==='numbers')renderNumbers();else if(kind==='collect'||kind==='arithmetic')renderCounting();else if(kind==='pattern')renderPattern();else if(kind==='mistakes')renderMistakes();else renderColor();for(const element of all('button')){const click=element.onclick;if(click)element.onclick=(...args)=>{if(live()&&stamp===generation)click(...args);};}}

    function renderNumbers(){
      const s=model.state,stamp=generation,spec=config.picture;let pointer=null;
      if(!spec?.name||!Array.isArray(spec.points)||spec.points.length!==10)throw new Error('Number Connect needs its reviewed source-themed picture outline.');
      const portraitKey=config.backgroundImageKey||`a-game-path-board-week-${week.week}-v1`,sceneKey=assetFor(portraitKey)?portraitKey:week.presentation?.backgroundImageKey||week.mistakes.correctImageKey;

      const wideKey=config.landscapeBackgroundImageKey||week.presentation?.backgroundImageKey||week.mistakes.correctImageKey,sceneAsset=assetFor(sceneKey),wideAsset=assetFor(wideKey),sceneRatio=sceneAsset?.width&&sceneAsset?.height?sceneAsset.width/sceneAsset.height:.75,wideRatio=wideAsset?.width&&wideAsset?.height?wideAsset.width/wideAsset.height:1.5;

      shell.prompt.textContent='Finish the '+spec.name+' picture!';shell.instruction.textContent='Join 1–10 in order. Tap the dots or slide to the next one.';shell.progress(s.next+' / 10',s.next+' of 10 dots joined');
      const path=n=>Array.isArray(spec.segments)?spec.segments.slice(0,Math.max(0,n-1)).join(' '):spec.points.slice(0,n).map((p,i)=>(i?'L':'M')+(p[0]*6)+' '+(p[1]*5)).join(' ');const closing=spec.closePath||'Z';
      shell.stage.innerHTML=`<div class="cnrem-play cnrem-dots"><div class="cnrem-dot-heading"><span>✏️ Connect and discover</span><b>1–10</b></div><div class="cnrem-worksheet" style="--cnrem-number-scene:url('${urlFor(sceneKey)}');--cnrem-number-scene-ratio:${sceneRatio};--cnrem-number-wide-scene:url('${urlFor(wideKey)}');--cnrem-number-wide-ratio:${wideRatio}"><div class="cnrem-dot-board ${s.done?'is-complete':''}"><svg viewBox="0 0 600 500" aria-hidden="true"><g class="cnrem-reveal-detail">${spec.detailsSvg}</g><path class="cnrem-dot-line" d="${path(s.next)+(s.done?' '+closing:'')}"/></svg>${spec.points.map(([x,y],i)=>button(`<span class="cnrem-dot-label">${i+1}</span><span class="cnrem-dot-point"></span>`,`data-ar-dot="${i}" aria-label="Dot ${i+1}${i<s.next?', connected':''}" style="left:${x}%;top:${y}%"`,'cnrem-dot '+(i<s.next?'is-joined':i===s.next?'is-next':''))).join('')}</div></div><p class="cnrem-status" data-ar-hint role="status">${s.done?'You made '+numberResultNoun(spec.name)+'!':'Start at '+(s.next+1)}</p></div>`;

      const board=q('.cnrem-dot-board');
      const choose=i=>{if(!live()||stamp!==generation)return;const r=model.action('dot',i);if(r.repeat){say(String(i+1));return;}if(!r.ok){const b=q('[data-ar-dot="'+i+'"]');b?.classList.add('try-again');later(()=>b?.classList.remove('try-again'),500);q('[data-ar-hint]').textContent='Find '+(model.state.next+1)+' next.';shell.feedback('Try '+(model.state.next+1)+'. Your picture is still here!','try');say('Find '+(model.state.next+1)+' next.');return;}
        tone(true);const n=model.state.next;all('[data-ar-dot]').forEach((b,j)=>{b.classList.toggle('is-joined',j<n);b.classList.toggle('is-next',j===n);b.setAttribute('aria-label','Dot '+(j+1)+(j<n?', connected':''));});q('.cnrem-dot-line').setAttribute('d',path(n)+(r.done?' '+closing:''));q('[data-ar-hint]').textContent=r.done?'You made '+numberResultNoun(spec.name)+'!':'Next: '+(n+1);shell.progress(n+' / 10',n+' of 10 dots joined');if(r.done){board.classList.add('is-complete');queuedCompletion={kind,generation:stamp,message:'You connected the dots and made '+numberResultNoun(spec.name)+'!'};}else shell.feedback((i+1)+' joined. Find '+(n+1)+'!');say(String(i+1));};

      all('[data-ar-dot]').forEach(b=>b.onclick=e=>{if(!e?.detail)choose(+b.dataset.arDot);});
      board.onpointerdown=e=>{if(!live()||e.button>0||e.isPrimary===false||pointer!==null)return;const target=e.target.closest?.('[data-ar-dot]');if(!target)return;pointer=e.pointerId;try{board.setPointerCapture(pointer);}catch{}choose(+target.dataset.arDot);e.preventDefault?.();};
      board.onpointermove=e=>{if(pointer!==e.pointerId||!live()||model.state.done)return;const rect=board.getBoundingClientRect(),i=model.state.next,p=spec.points[i];if(p){const x=rect.left+rect.width*p[0]/100,y=rect.top+rect.height*p[1]/100;if(Math.abs(e.clientX-x)<28&&Math.abs(e.clientY-y)<28){e.preventDefault?.();choose(i);}}};
      const release=e=>{if(e?.pointerId!==undefined&&pointer!==e.pointerId)return;const id=pointer;pointer=null;try{if(id!==null)board.releasePointerCapture?.(id);}catch{}};
      board.onpointerup=board.onpointercancel=board.onlostpointercapture=release;widgetCleanup=()=>{release();board.onpointerdown=board.onpointermove=board.onpointerup=board.onpointercancel=board.onlostpointercapture=null;};
      shell.feedback('Start with 1 to draw the missing outline.');
    }
    function renderCounting(){
      const s=model.state,item=s.current,isCollect=kind==='collect',adding=s.operation==='add',amount=isCollect?s.moved.length:s.movedAmount,count=isCollect?amount:adding?item.initial+amount:item.initial-amount;
      shell.round?.(s.round+1);shell.prompt.textContent=isCollect?`Collect ${item.wanted} ${item.object}!`:`Start with ${item.initial}. ${adding?'Add':'Take away'} ${item.change} ${item.object}!`;
      const bundled=!isCollect&&[...item.tokenWeights,...item.initialWeights].includes(10);
      shell.instruction.textContent=isCollect?'Tap or drag animals into the basket. Then check your count.':(adding?'Move counters from the box to the counting tray. Then tap Ready!':'Move counters from the counting tray into the box. Then tap Ready!')+(bundled?' A blue bundle is 10 counters. A yellow counter is 1.':'');
      const total=isCollect?item.supply:item.tokenWeights.length,positions=[[12,20],[28,24],[44,18],[61,23],[78,18],[89,36],[74,45],[55,39],[33,44],[13,42],[91,51],[8,53]];
      const token=weight=>weight===10?`<span class="cnrem-ten-bundle" role="img" aria-label="10 counters in one bundle">${picture(item.unitImageKey,'')}<b>10</b></span>`:picture(item.unitImageKey,isCollect?item.object:'1 counter');
      const unit=(id,zone)=>{const weight=isCollect?1:item.tokenWeights[id];return button(token(weight),`data-ar-object="${id}" data-zone="${zone}" aria-label="${zone==='basket'?'Return':'Move'} ${weight===10?'bundle of 10 counters':isCollect?item.object+' '+(id+1):'1 counter'}" ${isCollect&&zone==='tree'?`style="left:${positions[id][0]}%;top:${positions[id][1]}%"`:''} ${s.solved?'disabled':''}`,'cnrem-object'+(weight===10?' is-ten':''));};
      const ids=Array.from({length:total},(_,i)=>i),selected=ids.filter(i=>s.moved.includes(i)),remaining=ids.filter(i=>!s.moved.includes(i));
      if(isCollect){
        const basket=nativeAsset('a-game-native-collection-basket-v1','collection-basket.png');
        shell.stage.innerHTML=`<div class="cnrem-play cnrem-counting cnrem-collect-world ${s.solved?'is-delivered':''}"><div class="cnrem-goal"><b>${item.wanted}</b><span class="cnrem-picture-progress" role="img" aria-label="${Math.min(count,item.wanted)} of ${item.wanted} ${esc(item.object)} collected">${Array.from({length:item.wanted},(_,i)=>`<span class="${i<count?'is-collected':''}">${picture(item.unitImageKey,'')}</span>`).join('')}</span></div><div class="cnrem-pick-supply" data-ar-drop="tree" aria-label="Animals to collect">${remaining.map(id=>unit(id,'tree')).join('')}</div><div class="cnrem-basket" data-ar-drop="basket" aria-label="Collection basket"><img class="cnrem-basket-back" src="${esc(basket)}" alt="" draggable="false"><div class="cnrem-basket-items">${selected.map(id=>unit(id,'basket')).join('')}</div><img class="cnrem-basket-front" src="${esc(basket)}" alt="" draggable="false"><strong><span class="cnrem-count">${count}</span> in your basket</strong>${s.solved?hands:''}</div>${button(s.solved?'✓ Animals collected!':'Check basket →',`data-ar-check ${s.solved?'disabled':''}`,'cnrem-submit')}</div>`;
      }else{
        const zone=(where,title,units,staticWeights=[])=>`<section class="cnrem-count-zone ${where} ${where==='other'?(adding?'is-supply':'is-takeaway'):''}" data-ar-drop="${where}" aria-label="${title}"><h3>${title}</h3><div class="cnrem-unit-grid">${staticWeights.map(weight=>`<span class="cnrem-object is-fixed ${weight===10?'is-ten':''}">${token(weight)}</span>`).join('')}${units.map(id=>unit(id,where)).join('')}</div>${where==='plate'?`<strong><span class="cnrem-count">${count}</span> counters</strong>${s.solved?hands:''}`:''}</section>`;
        shell.stage.innerHTML=`<div class="cnrem-play cnrem-counting cnrem-arithmetic"><div class="cnrem-modes" role="group" aria-label="Choose addition or subtraction">${button('+ Add',`data-ar-operation="add" aria-pressed="${adding}"`)}${button('− Take away',`data-ar-operation="take" aria-pressed="${!adding}"`)}</div><div class="cnrem-goal">${s.solved?`${item.initial} ${adding?'+':'−'} ${item.change} = ${item.result}`:`${adding?'Add':'Take away'} ${item.change}`}${bundled?'<small>Blue bundle = 10 · Yellow counter = 1</small>':quantityDots(item.change)}</div><div class="cnrem-count-zones ${s.solved?'is-served':''}">${zone('plate','Counting tray',adding?selected:remaining,adding?item.initialWeights:[])+zone('other',adding?'Counter box':'Take-away box',adding?remaining:selected)}</div>${button(s.solved?'✓ Counters ready!':'Ready! →',`data-ar-check ${s.solved?'disabled':''}`,'cnrem-submit')}</div>`;
      }
      const move=(id,target)=>{const before=isCollect?model.state.moved.length:model.state.movedAmount,r=model.action('move',Number(id),target);if(!r.ok)return;tone(true);render();const state=model.state,moved=isCollect?state.moved.length:state.movedAmount,actual=isCollect?moved:adding?item.initial+moved:item.initial-moved,needed=(isCollect?item.wanted:item.change)-moved;const message=`${moved<before?'Back it goes. ':''}${actual} ${item.object} ${isCollect?'in your basket':'on the tray'}. ${needed===0?(isCollect?'Now tap Check basket.':'Now tap Ready!'):needed>0?`${isCollect?'Collect':adding?'Add':'Take away'} ${needed} more.`:`Put ${-needed} back.`}`;say(message);shell.feedback(message);};
      all('[data-ar-object]').forEach(e=>movable(e,+e.dataset.arObject,move));
      q('[data-ar-check]').onclick=()=>{const result=model.action('check'),actual=isCollect?model.state.moved.length:model.state.movedAmount,wanted=isCollect?item.wanted:item.change;roundDone(result,result.ok?(isCollect?`You collected exactly ${item.wanted} ${item.object}! Your basket is ready.`:`${item.initial} ${adding?'plus':'minus'} ${item.change} equals ${item.result}!`):actual<wanted?`We need ${wanted}. ${isCollect?'Pick':'Move'} ${wanted-actual} more ${item.object}!`:`Put ${actual-wanted} ${item.object} back.`);};
      all('[data-ar-operation]').forEach(e=>e.onclick=()=>{if(model.state.operation===e.dataset.arOperation)return;stop();clearTransient();model.action('operation',e.dataset.arOperation);root.dataset.complete='false';shell.resetCompletion();onComplete({kind,week:week.week,complete:false});render();announceRound();});
      if(!s.solved)shell.feedback(isCollect?'Pick animals and check your basket!':'Move the counters to make the number change.');
    }

    function renderPattern(){
      const s=model.state,item=s.current,models=new Map(config.items.map(item=>[item.id,item])),token=id=>`<span class="cnrem-number-token">${esc(models.get(id).number)}</span>`,active=item.gaps.find(i=>!s.placed[i]);
      shell.round?.(s.round+1);shell.prompt.textContent='Find the number rule!';shell.instruction.textContent='Look at the numbers. Drag a number into each empty space, or tap a number and a space.';
      shell.stage.innerHTML=`<div class="cnrem-play cnrem-pattern" style="${sceneStyle()}"><div class="cnrem-pattern-banner">${s.solved?'★ Pattern complete!':'Find the number rule'}</div><div class="cnrem-pattern-row">${item.sequence.map((id,i)=>item.gaps.includes(i)?button(s.placed[i]?token(s.placed[i]):'<span>?</span>',`data-ar-slot="${i}" data-ar-drop="pattern" aria-label="Number space ${i+1}${s.placed[i]?', '+esc(models.get(s.placed[i]).label):''}" ${s.placed[i]||s.solved?'disabled':''}`,'cnrem-pattern-slot '+(i===active?'is-active ':'')+(s.placed[i]?'is-filled':'')): `<div class="cnrem-pattern-fixed" aria-label="${esc(models.get(id).label)}">${token(id)}</div>`).join('')}</div><div class="cnrem-pattern-supply" role="group" aria-label="Choose a number">${item.choiceIds.map(id=>button(token(id)+'<small>'+esc(models.get(id).label)+'</small>',`data-ar-pattern="${id}" aria-label="${esc(models.get(id).label)} piece" aria-pressed="${s.selected===id}" ${s.solved?'disabled':''}`)).join('')}</div><div class="cnrem-pattern-banner cnrem-pattern-progress">${Object.keys(s.placed).length} / ${item.gaps.length} pieces placed</div></div>`;
      const place=(id,slot)=>{model.action('select',id);const result=model.action('place',Number(slot));roundDone(result,result.ok?(result.solved?'You found the number rule!':models.get(id).label+'. That fits! Fill the next space.'):'Look at the number rule. Try another number.');};
      all('[data-ar-pattern]').forEach(e=>{const id=e.dataset.arPattern;movable(e,id,(selected,target,slot)=>{if(target==='pattern')place(selected,slot);else{model.action('select',selected);say(models.get(selected).label+'. Tap an empty space.');render();shell.feedback('Now tap the empty space for that number.');}});});
      all('[data-ar-slot]').forEach(e=>e.onclick=()=>{if(!model.state.selected){shell.feedback('Choose a number below, then tap this space.');say('Choose a number below, then tap this space.');return;}place(model.state.selected,e.dataset.arSlot);});
      shell.feedback('Look at the numbers. Find the rule.');
    }
    function renderMistakes(){
      const s=model.state,stamp=generation;let responseTimer=null;
      shell.prompt.textContent=`Find ${config.targets.length} things that look wrong.`;shell.instruction.textContent='Look carefully. Tap the things that do not belong here!';shell.progress(s.found.length+' / '+config.targets.length);
      const regions=[...config.targets.map(t=>({...t,mistake:true})),...(config.normalTargets||[])];
      const discovered=s.found.map(id=>config.targets.find(t=>t.id===id));
      const thumb=t=>`<span class="cnrem-discovery-icon" style="aspect-ratio:${t.widthPct*config.nativeWidth/(t.heightPct*config.nativeHeight)}"><img src="${esc(urlFor(config.alteredImageKey))}" alt="" style="width:${10000/t.widthPct}%;height:${10000/t.heightPct}%;left:${-(t.x-t.widthPct/2)*100/t.widthPct}%;top:${-(t.y-t.heightPct/2)*100/t.heightPct}%"></span>`;
      shell.stage.innerHTML=`<div class="cnrem-mistakes"><div class="cnrem-mistake-scene"><div class="cnrem-mistake-frame" style="aspect-ratio:${config.nativeWidth}/${config.nativeHeight}">${picture(config.alteredImageKey,'An animal park scene with five silly changes.','cnrem-mistake-photo')}${regions.map(t=>button('',`data-ar-mistake="${esc(t.id)}" aria-label="${esc(t.label)}${s.found.includes(t.id)?', found':''}" style="left:${t.x}%;top:${t.y}%;width:${t.widthPct}%;height:${t.heightPct}%"`,'cnrem-hotspot')).join('')}${discovered.map(t=>`<span class="cnrem-found-mark" style="left:${t.x}%;top:${t.y}%" aria-hidden="true">✓</span>`).join('')}<span class="cnrem-wrong-mark" aria-hidden="true">×</span></div><div class="cnrem-mistake-response" role="status"></div></div><aside class="cnrem-discoveries"><h3>My discoveries <span>${s.found.length} / ${config.targets.length}</span></h3><ul>${config.targets.map((_,i)=>{const t=discovered[i];return `<li ${t?'class="is-found"':''}>${t?thumb(t):'<span class="cnrem-discovery-icon">?</span>'}<span>${t?esc(t.label):'Mystery '+(i+1)}</span></li>`;}).join('')}</ul><p>What looks out of place?</p></aside></div>`;
      const frame=q('.cnrem-mistake-frame'),parent=q('.cnrem-mistake-scene'),unwatch=observe(parent,frame,config.nativeWidth,config.nativeHeight);
      function respond(message,ok,target){const response=q('.cnrem-mistake-response'),mark=q('.cnrem-wrong-mark');if(responseTimer){clearTimeout(responseTimer);timers.delete(responseTimer);}response.textContent=message;response.className='cnrem-mistake-response is-visible '+(ok?'is-good':'is-try');if(!ok&&target){mark.style.left=target.x+'%';mark.style.top=target.y+'%';mark.classList.add('is-visible');}responseTimer=later(()=>{response.classList.remove('is-visible');mark.classList.remove('is-visible');},900);}
      function choose(id){if(!live()||generation!==stamp)return;const item=regions.find(t=>t.id===id),r=model.action('find',id);if(r.repeat){respond('✓ Already discovered!',true);say(item.label+'. You already found this one!');return;}if(!r.ok){tone(false);const text=item.label+'. This belongs here. Keep looking!';respond('× This belongs here',false,item);shell.feedback(text,'try');say(text);return;}tone(true);render();const currentResponse=q('.cnrem-mistake-response');currentResponse.textContent='✓ Mistake found!';currentResponse.classList.add('is-visible','is-good');later(()=>currentResponse.classList.remove('is-visible'),900);shell.feedback(r.item.message,'good');if(r.done)queuedCompletion={kind,generation,message:'You found every mistake! Great spotting.'};say(r.item.label+'. '+r.item.message);}
      all('[data-ar-mistake]').forEach(e=>{e.onclick=event=>{if(!event?.detail)choose(e.dataset.arMistake);};e.onpointerdown=event=>{if(event.button===0&&event.isPrimary!==false)choose(e.dataset.arMistake);};});
      widgetCleanup=()=>{unwatch();all('[data-ar-mistake]').forEach(e=>e.onpointerdown=null);};
    }
    function renderColor(){
      const custom=Boolean(config.imageKey),pack=readingPack,engine=window.M10ReadingScene,stamp=generation;
      if(!custom&&(!pack?.scene||!pack.items?.length||!engine?.whiteRegion||!engine?.polygonRegion))throw new Error('Color Studio needs reviewed closed-region art.');
      const scene=custom?{imageKey:config.imageKey,width:config.nativeWidth,height:config.nativeHeight}:pack.scene,w=scene.width,h=scene.height;
      if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)throw new Error('Color Studio requires actual native image dimensions.');
      const displayView=colorDisplayView(config,w,h),items=custom?[]:pack.items;shell.prompt.textContent=config.title;shell.instruction.textContent='Choose a color, then tap a white part. You can change colors whenever you like.';
      shell.stage.innerHTML=`<div class="cnrem-color"><div class="cnrem-palette" role="group" aria-label="Choose a color">${COLORS.map(([name,c],i)=>button(`<span style="background:${c}" aria-hidden="true"></span><small>${name}</small>`,`data-ar-color="${i}" aria-label="${name}" aria-pressed="${selectedColor===i}"`)).join('')}</div><div class="cnrem-color-work" style="${sceneStyle()}"><div class="cnrem-color-frame" style="aspect-ratio:${w}/${displayView.height}"><div class="cnrem-color-source" style="top:${-displayView.top/displayView.height*100}%;height:${h/displayView.height*100}%"><canvas width="${w}" height="${h}" aria-label="Color the current-book pictures" role="img"></canvas><div class="cnrem-color-motion" aria-hidden="true"></div></div></div></div><div class="cnrem-color-tools">${button('↶ Undo','data-ar-undo disabled')}<span class="cnrem-status" data-ar-paint-status role="status">Preparing your picture…</span>${button("I'm finished! ★",'data-ar-finish disabled')}</div><div class="cnrem-region-choices" role="group" aria-label="Choose an outlined part to color">${items.map(item=>button(esc(item.label),`data-ar-region="${esc(item.id)}" disabled`)).join('')}</div></div>`;
      const canvas=q('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),frame=q('.cnrem-color-frame'),parent=q('.cnrem-color-work'),motion=q('.cnrem-color-motion'),image=new Image(),unwatch=observe(parent,frame,w,displayView.height),prepared=new Map(),regions=[],labels=new Int32Array(w*h);labels.fill(-1);
      let ready=false,pixels=null,basePixels=null,busy=false,motionTimer=null,paintHintGiven=false;const liveRender=()=>live()&&generation===stamp;
      function paintPixels(fills){const result=new Uint8ClampedArray(basePixels);for(const[id,value]of Object.entries(fills)){const item=prepared.get(id);if(!item)continue;const rgb=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16));for(const at of item.paintIndices){const k=at*4;for(let c=0;c<3;c++)result[k+c]=Math.round(rgb[c]*basePixels[k+c]/255);}}return result;}
      function draw(data=paintPixels(model.state.painted)){const out=ctx.createImageData(w,h);out.data.set(data);ctx.putImageData(out,0,0);const state=model.state,locked=busy||state.done;q('[data-ar-undo]').disabled=!state.history||locked;q('[data-ar-finish]').disabled=!Object.keys(state.painted).length||busy;q('[data-ar-finish]').textContent=state.done?'↻ Watch again!':"I'm finished! ★";q('[data-ar-finish]').setAttribute('aria-label',state.done?'Watch your colored objects move again':'Finish coloring and watch your picture move');all('[data-ar-color]').forEach(e=>e.disabled=locked);all('[data-ar-region]').forEach(e=>e.disabled=locked);q('[data-ar-paint-status]').textContent=busy?'Watch your colors move!':state.done?'Your colors came to life!':COLORS[selectedColor][0]+' selected · '+Object.keys(state.painted).length+' painted';shell.progress(state.done?'★':'🎨',state.done?'Picture finished':'Free coloring');}
      function fill(id){if(!liveRender()||!ready||busy||model.state.done||!prepared.has(id))return;const result=model.action('paint',id,COLORS[selectedColor][1]);if(result.repeat)return;root.dataset.complete='false';shell.resetCompletion();draw();tone(true);if(!paintHintGiven){paintHintGiven=true;say(COLORS[selectedColor][0]+'! Paint another part, or choose a new color.');}shell.feedback(COLORS[selectedColor][0]+'! You can paint another part or choose a new color.');onComplete({kind,week:week.week,complete:false});}
      function labelNeutralRegions(){
        const eligible=p=>{const k=p*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2];return pixels[k+3]>200&&Math.min(r,g,b)>195&&Math.max(r,g,b)-Math.min(r,g,b)<27;};
        const queue=new Int32Array(w*h);
        for(let at=0;at<labels.length;at++){if(labels[at]!==-1||!eligible(at))continue;const id=regions.length;let length=1;queue[0]=at;labels[at]=id;for(let n=0;n<length;n++){const p=queue[n],x=p%w;for(const next of[x>0?p-1:-1,x<w-1?p+1:-1,p-w,p+w])if(next>=0&&next<labels.length&&labels[next]===-1&&eligible(next)){labels[next]=id;queue[length++]=next;}}const indices=Array.from(queue.subarray(0,length)),key='region-'+id;regions.push(key);if(length>=100)prepared.set(key,{id:key,label:'Outlined part '+(id+1),indices,paintIndices:indices});}
      }
      image.onload=()=>{if(!liveRender())return;try{if(image.naturalWidth!==w||image.naturalHeight!==h)throw new Error('Color scene dimensions changed.');ctx.drawImage(image,0,0);pixels=ctx.getImageData(0,0,w,h).data;basePixels=new Uint8ClampedArray(pixels);
        if(custom)labelNeutralRegions();else items.forEach((item,i)=>{if(!item.mask)throw new Error('Color Studio requires closed source masks.');let indices=[];const contour=Array.isArray(item.mask.polygons);if(contour){const r=engine.polygonRegion(w,h,item.mask);if(!r.ok)throw new Error('Invalid source color contour.');indices=r.pixels;}else{const set=new Set();for(const seed of item.mask.seeds){const r=engine.whiteRegion(pixels,w,h,seed,item.mask.bounds,item.mask);if(!r.ok)throw new Error('Invalid source white-region mask.');for(const at of r.pixels)set.add(at);}indices=[...set];}for(const at of indices){if(labels[at]>=0)throw new Error('Source coloring masks overlap.');labels[at]=i;}regions.push(item.id);prepared.set(item.id,{...item,indices,paintIndices:contour?engine.contourPaintIndices(pixels,w,h,indices,item.mask.preserveInk!==false):indices});});
        if(!prepared.size)throw new Error('No closed white coloring parts were found.');
        if(custom)q('.cnrem-region-choices').innerHTML=[...prepared.values()].map(item=>button(esc(item.label),`data-ar-region="${item.id}"`)).join('');all('[data-ar-region]').forEach(e=>e.onclick=()=>fill(e.dataset.arRegion));ready=true;draw();shell.feedback('Pick a color and paint a white part.');
      }catch(error){q('[data-ar-paint-status]').textContent='The coloring picture could not be prepared.';shell.feedback(error.message,'try');}};
      image.onerror=()=>{if(liveRender())q('[data-ar-paint-status]').textContent='Picture could not load. Try Start again.';};image.src=urlFor(scene.imageKey);
      all('[data-ar-color]').forEach(e=>e.onclick=()=>{if(!liveRender()||busy||model.state.done)return;selectedColor=+e.dataset.arColor;all('[data-ar-color]').forEach(b=>b.setAttribute('aria-pressed',String(b===e)));if(ready)draw();say(COLORS[selectedColor][0]+'. Tap a white part to paint.');shell.feedback(COLORS[selectedColor][0]+' selected. Tap a part to paint it.');});
      canvas.onpointerdown=e=>{if(e.button>0||e.isPrimary===false||!ready||busy)return;const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*w/r.width),y=Math.floor((e.clientY-r.top)*h/r.height);if(x<0||x>=w||y<0||y>=h)return;let number=labels[y*w+x],id=regions[number];if(!prepared.has(id)){let best=225;for(let dy=-14;dy<=14;dy++)for(let dx=-14;dx<=14;dx++){const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;const candidate=regions[labels[yy*w+xx]],distance=dx*dx+dy*dy;if(prepared.has(candidate)&&distance<best){best=distance;id=candidate;}}}if(!prepared.has(id)){shell.feedback('Tap inside an outlined white part.');say('Tap inside a white part to paint it.');return;}fill(id);};
      q('[data-ar-undo]').onclick=()=>{if(!ready||busy||model.state.done)return;model.action('undo');root.dataset.complete='false';shell.resetCompletion();draw();onComplete({kind,week:week.week,complete:false});say('Last color undone. You can choose another color.');shell.feedback('Last color undone.');};
      q('[data-ar-finish]').onclick=()=>{if(!ready||busy||!Object.keys(model.state.painted).length)return;stop();busy=true;draw();motion.replaceChildren();const current=paintPixels(model.state.painted),backdrop=new Uint8ClampedArray(current);
        const objects=custom&&Array.isArray(config.objects)?config.objects:[];
        if(objects.length){for(const object of objects){const left=Math.max(0,Math.floor(object.bounds[0]*w)),top=Math.max(0,Math.floor(object.bounds[1]*h)),right=Math.min(w,Math.ceil(object.bounds[2]*w)),bottom=Math.min(h,Math.ceil(object.bounds[3]*h));if(right<=left||bottom<=top)continue;const part=document.createElement('canvas');part.width=right-left;part.height=bottom-top;const partCtx=part.getContext('2d'),out=partCtx.createImageData(part.width,part.height);const transfer=(x,y)=>{const source=(y*w+x)*4,dest=((y-top)*part.width+x-left)*4;out.data.set(current.subarray(source,source+4),dest);backdrop[source+3]=0;};if(Array.isArray(object.maskRows)){for(const[y,x0,x1]of object.maskRows)for(let x=x0;x<x1;x++)if(x>=left&&x<right&&y>=top&&y<bottom)transfer(x,y);}else{for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)transfer(x,y);}partCtx.putImageData(out,0,0);part.className='cnrem-moving-cutout';part.dataset.motion=object.motion||'sway';part.dataset.object=object.name;if(Array.isArray(object.anchor)){part.style.transformOrigin=Math.max(0,Math.min(100,(object.anchor[0]*w-left)/(right-left)*100))+'% '+Math.max(0,Math.min(100,(object.anchor[1]*h-top)/(bottom-top)*100))+'%';}part.style.left=left/w*100+'%';part.style.top=top/h*100+'%';part.style.width=(right-left)/w*100+'%';part.style.height=(bottom-top)/h*100+'%';motion.append(part);}}
        else if(engine?.contourSprite){for(const id of Object.keys(model.state.painted)){const item=prepared.get(id),sprite=engine.contourSprite(current,w,h,item.indices),part=document.createElement('canvas');part.width=sprite.width;part.height=sprite.height;const partCtx=part.getContext('2d'),out=partCtx.createImageData(sprite.width,sprite.height);out.data.set(sprite.pixels);partCtx.putImageData(out,0,0);part.className='cnrem-moving-cutout';part.dataset.motion='sway';part.style.left=sprite.left/w*100+'%';part.style.top=sprite.top/h*100+'%';part.style.width=sprite.width/w*100+'%';part.style.height=sprite.height/h*100+'%';for(const at of item.indices)backdrop[at*4+3]=0;motion.append(part);}}
        draw(backdrop);motion.classList.add('is-moving');shell.feedback('Watch your colors come to life!','good');say('Watch your colors come to life!');const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;motionTimer=later(()=>{if(!liveRender())return;busy=false;motion.classList.remove('is-moving');motion.replaceChildren();model.action('finish');draw();finish('Your colorful cave picture is ready for an adventure!');},reduced?180:3600);
      };
      widgetCleanup=()=>{unwatch();image.onload=image.onerror=null;if(motionTimer){clearTimeout(motionTimer);timers.delete(motionTimer);}canvas.onpointerdown=null;motion.classList.remove('is-moving');};
    }
    const hidden=()=>{if(document.hidden){queuedCompletion=null;stop();clearTransient();rewardCleanup();rewardCleanup=()=>{};if(['coloring','numbers','mistakes'].includes(kind)){widgetCleanup();widgetCleanup=()=>{};}}};

    const visible=()=>{if(document.hidden||disposed)return;if(kind==='coloring')render();else if(kind==='numbers'||kind==='mistakes'){render();if(model.state.done){queuedCompletion={kind,generation,message:kind==='numbers'?'You connected the dots and made '+numberResultNoun(config.picture.name)+'!':'You found every mistake! Great spotting.'};completeQueued({silent:true});}}};
    document.addEventListener('visibilitychange',hidden);document.addEventListener('visibilitychange',visible);

    function dispose(){if(disposed)return;disposed=true;queuedCompletion=null;generation++;stop();clearTransient();rewardCleanup();widgetCleanup();document.removeEventListener('visibilitychange',hidden);document.removeEventListener('visibilitychange',visible);window.removeEventListener('pagehide',dispose);shell.dispose();root.classList.remove('m10-cn-remaining');delete root.dataset.complete;delete root.dataset.gameSourceMapping;delete root.dataset.gameAdaptation;}

    window.addEventListener('pagehide',dispose);start();return dispose;

  }

  window.M10CNRemainingGames={mount,createModel,COLORS,colorDisplayView};

})();


/* Month9 project drawing games: one authored missing part, one continuous path.
 * Specs provide current-book subjects; original alphabet/Math source packs stay intact. */
(() => {
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safe=fn=>{try{return fn?.();}catch{return undefined;}};
  const numberWords=['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  function validateSpec(spec,kind){
    const total=spec?.labels?.length;
    if(!spec||spec.kind!==kind||spec.canvasWidth!==600||spec.canvasHeight!==500||!spec.word||!spec.nounPhrase||!Array.isArray(spec.points)||spec.points.length!==total||!Array.isArray(spec.segments)||spec.segments.length!==total-1||!spec.closePath||!spec.art)throw new Error('Connect needs a complete authored 600×500 drawing.');
    const expected=kind==='numbers'?numberWords.slice(0,20).map((_,i)=>String(i+1)):'ABCDEFGHIJKLMNOPQRST'.slice(0,spec.week===1?16:20).split('');
    if(JSON.stringify(spec.labels)!==JSON.stringify(expected)||!spec.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>0&&p[0]<600&&p[1]>0&&p[1]<500))throw new Error('Connect labels or drawing landmarks are invalid.');
    if(spec.labelRange!==(kind==='numbers'?'1–20':spec.week===1?'A–P':'A–T'))throw new Error('Native C Connect range label is missing or incorrect.');
    if((!Number.isInteger(spec.minimumFittedBoardWidth)||spec.minimumFittedBoardWidth<275||spec.minimumFittedBoardWidth>350)||!spec.sourceRefs?.length||spec.adaptation?.printedGame!==false||spec.adaptation?.selectedSequenceEditorial!==true||spec.adaptation?.weeklyAssignmentPrinted!==false)throw new Error('Connect requires source references and explicit editorial game sequencing.');
    if(!/class=["'][^"']*(?:cncd-reveal|reveal-detail)/.test(spec.art)||/<\s*(?:script|image|foreignObject|text)\b|\bon\w+\s*=|(?:https?:|data:|javascript:)|\b(?:href|src)\s*=/i.test(spec.art))throw new Error('Connect artwork must be a safe native SVG drawing with a real completion reveal.');
    return spec;
  }
  function drawingFit(spec,width,height){
    let minimum=Infinity,edge=Infinity;
    spec.points.forEach((p,i)=>{edge=Math.min(edge,p[0],600-p[0],p[1],500-p[1]);for(let j=i+1;j<spec.points.length;j++)minimum=Math.min(minimum,Math.max(Math.abs(p[0]-spec.points[j][0]),Math.abs(p[1]-spec.points[j][1])));});
    const required=Math.max(spec.minimumFittedBoardWidth/600,32.5/minimum,16.5/edge),scale=Math.max(required,Math.min(width/600,height/500));
    return {width:600*scale,height:500*scale,minimumSeparation:minimum*scale,needsScroll:600*scale>width+.5||500*scale>height+.5};
  }
  function mount({root,kind,week,assets,base,speak=()=>{},cancelSpeech=()=>{},onReturn=()=>{},onReward=()=>{},onComplete=()=>{}}={}){
    if(!root||!['numbers','abc'].includes(kind)||week?.sourceVerified!==true||![1,2,3,4].includes(Number(week.week))||!window.M10CNAdventures?.createShell)throw new Error('A current-source Connect week and native shell are required.');
    const spec=validateSpec(week.connect?.[kind]||week[kind],kind),total=spec.labels.length;
    if(Number(spec.week)!==Number(week.week))throw new Error('Connect drawing belongs to a different week.');
    const assetFor=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===key);
    const assetURL=key=>{const a=assetFor(key);if(!a?.path)throw new Error('Connect scenery asset is missing.');const u=new URL(a.path.replace(/^apps\//,''),base);if(a.sha256)u.searchParams.set('v',a.sha256.slice(0,12));return u.href;};
    const portrait=spec.backgroundImageKey?assetURL(spec.backgroundImageKey):'',wide=spec.backgroundWideImageKey?assetURL(spec.backgroundWideImageKey):'',world=kind==='abc'?'phonics':'puzzle-park';
    let disposed=false,epoch=0,voiceVersion=0,count=0,drag=null,pictureFinished=false,completionReady=false,pendingVisibleFinish=false,voiceTimer=null,autoTimer=null,wrongTimer=null,observer=null,rewardCleanup=()=>{};
    const timers=new Set(),live=()=>!disposed&&root.isConnected!==false&&!document.hidden;
    const later=(fn,ms)=>{const version=epoch,id=setTimeout(()=>{timers.delete(id);if(version===epoch&&!disposed)fn();},ms);timers.add(id);return id;};
    const cancelTimer=id=>{if(id!==null){clearTimeout(id);timers.delete(id);}};
    const clearAuto=()=>{cancelTimer(autoTimer);autoTimer=null;};
    const stopVoice=()=>{voiceVersion++;cancelTimer(voiceTimer);voiceTimer=null;safe(cancelSpeech);shell?.setSpeaking(false);};
    function say(text,after){
      stopVoice();if(!live())return;if(shell.muted||!text){after?.(false);return;}
      const version=voiceVersion;let settled=false;shell.setSpeaking(true);
      const settle=ok=>{if(settled||disposed||version!==voiceVersion)return;settled=true;cancelTimer(voiceTimer);voiceTimer=null;shell.setSpeaking(false);if(live())after?.(ok!==false);};
      voiceTimer=later(()=>settle(false),Math.min(18000,3000+String(text).length*100));
      try{speak(String(text),settle);}catch{settle(false);}
    }
    const shell=window.M10CNAdventures.createShell({root,kind:kind==='abc'?'abc-connect':'number-connect',title:kind==='abc'?'ABC Connect':'Number Connect',world,week:week.week,
      onReturn:()=>{if(live()){stopVoice();up();safe(rewardCleanup);onReturn(kind==='abc'?'phonics-games':'puzzle-park');}},
      onRestart:start,onListen:()=>{clearAuto();const pending=pictureFinished&&!completionReady;say(shell.prompt.textContent+'. '+shell.instruction.textContent,ok=>{if(pending&&pictureFinished&&!completionReady)finish(ok);});},
      onSoundChange:muted=>{if(muted){stopVoice();if(pictureFinished&&!completionReady&&live())finish(false);}}
    });
    const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
    root.classList.add('m10-cn-connect');root.dataset.connectKind=kind;root.dataset.connectPicture=spec.word;
    const label=i=>spec.labels[i],spoken=i=>kind==='numbers'?numberWords[i]:'Letter '+label(i),message=()=>`You connected the dots and made ${spec.nounPhrase}!`;
    function up(){const id=drag;drag=null;if(id!==null)safe(()=>q('[data-cncd-board]')?.releasePointerCapture?.(id));}
    function clearWrong(){cancelTimer(wrongTimer);wrongTimer=null;all('.cncd-dot.is-wrong').forEach(b=>b.classList.remove('is-wrong'));}
    function finish(read=true){
      if(disposed||!pictureFinished||completionReady)return;if(!live()){pendingVisibleFinish=true;return;}
      completionReady=true;pendingVisibleFinish=false;root.dataset.complete='true';shell.feedback(message(),'good');shell.progress(`${total} / ${total}`,'Picture completed');shell.tone('finish');
      shell.complete(()=>{if(!live())return;stopVoice();shell.stopSounds();safe(rewardCleanup);rewardCleanup=onReward({title:'Great job!',kind,week:week.week,muted:shell.muted,returnFocus:q('[data-aa-next]')})||(()=>{});});
      if(read)say(message());safe(()=>onComplete({kind,week:week.week,total,sourceRefs:spec.sourceRefs}));
    }
    function choose(button){
      if(!live()||!button)return;clearAuto();const i=Number(button.dataset.cncdDot);if(!Number.isInteger(i)||i<0||i>=total)return;
      if(pictureFinished||i<count){say(spoken(i));return;}
      if(i!==count){clearWrong();button.classList.add('is-wrong');q('[data-cncd-hint]').textContent=`Find ${label(count)} next.`;shell.feedback(`Try ${label(count)}. Your picture is still here!`,'try');say(`Find ${spoken(count)} next.`);wrongTimer=later(()=>{wrongTimer=null;button.classList.remove('is-wrong');},500);return;}
      clearWrong();button.classList.remove('is-next');button.classList.add('is-joined');button.setAttribute('aria-label',`Dot ${label(i)}, connected`);count++;root.dataset.connectCount=String(count);shell.progress(`${count} / ${total}`,`${count} of ${total} dots joined`);q('[data-cncd-line]').setAttribute('d',spec.segments.slice(0,count-1).join(' '));shell.tone('good');
      if(count===total){
        pictureFinished=true;up();q('[data-cncd-line]').setAttribute('d',spec.segments.join(' ')+' '+spec.closePath);q('[data-cncd-board]').classList.add('is-complete');all('[data-cncd-dot]').forEach(b=>b.disabled=true);q('[data-cncd-hint]').textContent=`You made ${spec.nounPhrase}!`;say(spoken(i),ok=>finish(ok));
      }else{q(`[data-cncd-dot="${count}"]`).classList.add('is-next');q('[data-cncd-hint]').innerHTML=`Next: <b>${esc(label(count))}</b>`;shell.feedback(`${label(i)} joined. Find ${label(count)}!`);say(kind==='numbers'?spoken(i):`${spoken(i)}. Find ${spoken(count)} next.`);}
    }
    function fit(){
      if(disposed)return;up();const short=Boolean(window.matchMedia?.('(min-width:601px) and (max-height:520px)').matches),desktop=Boolean(window.matchMedia?.('(min-width:901px)').matches)&&!short;
      root.classList.toggle('cncd-short',short);const area=q('[data-cncd-area]'),board=q('[data-cncd-board]');if(!area||!board)return;
      area.style.backgroundImage=(short||desktop?wide:portrait)?`url("${short||desktop?wide:portrait}")`:'none';const r=area.getBoundingClientRect(),pad=desktop?16:8,layout=drawingFit(spec,Math.max(0,(area.clientWidth||r.width)-pad*2),Math.max(0,(area.clientHeight||r.height)-pad*2));
      board.style.width=layout.width+'px';board.style.height=layout.height+'px';area.classList.toggle('needs-scroll',layout.needsScroll);
    }
    function start(){
      if(disposed)return;epoch++;stopVoice();clearAuto();clearWrong();timers.forEach(clearTimeout);timers.clear();up();safe(rewardCleanup);rewardCleanup=()=>{};observer?.disconnect();observer=null;count=0;pictureFinished=completionReady=pendingVisibleFinish=false;root.dataset.complete='false';root.dataset.connectCount='0';shell.complete(null);shell.progress(`0 / ${total}`,`0 of ${total} dots joined`);
      shell.prompt.textContent=`Finish the ${spec.word} picture!`;shell.instruction.textContent=`Join ${spec.labelRange} in order. Tap the dots or slide to the next one.`;
      shell.stage.innerHTML=`<div class="cncd-game"><div class="cncd-heading"><span>✏️ Connect and discover</span><b>${esc(spec.labelRange)}</b></div><div class="cncd-area" data-cncd-area><div class="cncd-board" data-cncd-board><svg viewBox="0 0 600 500" aria-hidden="true">${spec.art}<path class="cncd-line" data-cncd-line d=""/></svg>${spec.points.map(([x,y],i)=>`<button type="button" class="cncd-dot ${i===0?'is-next':''}" data-cncd-dot="${i}" aria-label="Dot ${esc(label(i))}" style="left:${x/6}%;top:${y/5}%"><span class="cncd-label">${esc(label(i))}</span><i class="cncd-point"></i></button>`).join('')}</div></div><div class="cncd-hint" data-cncd-hint role="status">Start at <b>${esc(label(0))}</b></div></div>`;
      const board=q('[data-cncd-board]');board.onpointerdown=e=>{if(!live()||pictureFinished||drag!==null||e.button>0||e.isPrimary===false)return;const b=e.target.closest?.('[data-cncd-dot]');if(!b)return;drag=e.pointerId;safe(()=>board.setPointerCapture?.(drag));choose(b);e.preventDefault?.();};
      board.onpointermove=e=>{if(!live()||pictureFinished||drag!==e.pointerId)return;const b=q(`[data-cncd-dot="${count}"]`),r=b?.getBoundingClientRect();if(r&&e.clientX>=r.left-5&&e.clientX<=r.right+5&&e.clientY>=r.top-5&&e.clientY<=r.bottom+5)choose(b);};
      board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{if(drag===e.pointerId)up();};all('[data-cncd-dot]').forEach(b=>b.onclick=e=>{if(!e.detail)choose(b);});
      shell.feedback(`Start with ${label(0)} to draw the missing outline.`);fit();if(typeof ResizeObserver==='function'){observer=new ResizeObserver(fit);observer.observe(q('[data-cncd-area]'));}
      autoTimer=later(()=>{autoTimer=null;if(live())say(shell.prompt.textContent+'. '+shell.instruction.textContent);},120);
    }
    const visibility=()=>{if(document.hidden){stopVoice();up();clearWrong();clearAuto();timers.forEach(clearTimeout);timers.clear();shell.stopSounds();safe(rewardCleanup);rewardCleanup=()=>{};if(pictureFinished&&!completionReady)pendingVisibleFinish=true;}else if(pendingVisibleFinish)finish(false);};
    function dispose(){if(disposed)return;disposed=true;epoch++;stopVoice();up();clearWrong();timers.forEach(clearTimeout);timers.clear();observer?.disconnect();observer=null;safe(rewardCleanup);rewardCleanup=()=>{};document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',fit);window.removeEventListener('pagehide',dispose);shell.dispose();root.classList.remove('m10-cn-connect','cncd-short');delete root.dataset.connectKind;delete root.dataset.connectPicture;delete root.dataset.connectCount;delete root.dataset.complete;}
    document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',fit);window.addEventListener('pagehide',dispose);start();return dispose;
  }
  window.M10CNConnect={mount,validateSpec,drawingFit};
})();

(() => {
 window.M10CNNativePath={mount({stage,prompt,instruction,tone,feedback,complete,say=()=>{},items,picture,background,nativePaths}){
 const nativeTracks=nativePaths||[
 {name:'Bee',color:'#d47934',x:90,end:340,d:'M90 180 L90 215 Q90 250 125 250 L385 250 Q420 250 420 285 L420 310 Q420 345 385 345 L250 345 Q215 345 215 380 L215 405 Q215 440 180 440 L135 440 Q100 440 100 475 L100 500 Q100 535 135 535 L305 535 Q340 535 340 570 L340 650'},
 {name:'Bird',color:'#5578b3',x:300,end:500,d:'M300 180 L300 195 Q300 215 270 215 L235 215 Q200 215 200 250 L200 285 Q200 320 235 320 L465 320 Q500 320 500 355 L500 395 Q500 430 465 430 L430 430 Q395 430 395 465 L395 520 Q395 555 430 555 L465 555 Q500 555 500 590 L500 650'},
 {name:'Cat',color:'#ba5680',x:510,end:190,d:'M510 180 L510 220 Q510 285 475 285 L335 285 Q300 285 300 320 L300 355 Q300 390 265 390 L125 390 Q90 390 90 425 L90 445 Q90 480 125 480 L250 480 Q285 480 285 515 L285 555 Q285 590 250 590 L225 590 Q190 590 190 625 L190 650'}
 ];

 const tracks=nativeTracks.map((t,i)=>({...t,name:items[i].label,model:items[i]}));
 const distractor='M215 380 L215 410 Q215 455 180 455 L95 455 Q60 455 60 490 L60 650';
  let active=-1,drag=null,done=false,awaitingEnd=false,timer,xScale=1;const progress=[0,0,0],found=new Set();
  prompt.textContent='Follow the book pictures!';instruction.textContent='Trace a winding path, then choose its matching picture. Watch out for the extra fourth book picture path!';
  stage.innerHTML=`<div class="cnconnect-game"><div class="cnconnect-players" role="group" aria-label="Choose an picture">${tracks.map((t,i)=>`<button data-player="${i}" aria-pressed="false" aria-label="${t.name} path"><img src="${picture(t.model)}" alt="" style="width:42px;height:42px;object-fit:contain"><b>${t.name}</b><span class="cnconnect-check"></span></button>`).join('')}</div><div class="cnconnect-board"><svg viewBox="0 0 600 800" role="group" aria-label="Three picture paths and one extra fourth book picture path"><image href="${background}" width="600" height="800" preserveAspectRatio="xMidYMid slice"/><g class="cnconnect-paths" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${distractor}" stroke="#ac834d" stroke-width="32"/><path d="${distractor}" stroke="#fff3d4" stroke-width="24"/>${tracks.map((t,i)=>`<path d="${t.d}" stroke="#ac834d" stroke-width="32"/><path class="cnconnect-route" data-route="${i}" d="${t.d}" stroke="#fff3d4" stroke-width="24"/><path class="cnconnect-ink" data-ink="${i}" d="${t.d}" stroke="${t.color}" stroke-width="14" stroke-dasharray="0 9999"/>`).join('')}</g>${tracks.map((t,i)=>`<g class="cnconnect-start" data-start="${i}" role="button" tabindex="0" aria-label="Start ${t.name} path"><image href="${picture(t.model)}" x="${t.x-42}" y="100" width="84" height="84"/></g><g data-end="${i}" role="button" tabindex="0" aria-label="Choose ${t.name} destination"><circle cx="${t.end}" cy="687" r="44" fill="transparent"/><circle cx="${t.end}" cy="687" r="29" fill="#fffdf0" stroke="${t.color}" stroke-width="4"/><image href="${picture(t.model)}" x="${t.end-25}" y="662" width="50" height="50"/></g>`).join('')}<g class="distractor-end" data-end="extra" role="button" tabindex="0" aria-label="Choose Extra picture destination"><circle cx="60" cy="687" r="44" fill="transparent"/><circle cx="60" cy="687" r="29" fill="#fffdf0" stroke="#82955d" stroke-width="4"/><image href="${picture(items[3])}" x="35" y="662" width="50" height="50"/></g><circle class="cnconnect-tip" r="17" fill="white" stroke="#8065b2" stroke-width="5" visibility="hidden"/><circle class="cnconnect-next" r="12" fill="#ffe56d" stroke="white" stroke-width="4" visibility="hidden"/></svg></div><div class="cnconnect-footer"><span class="cnconnect-count" aria-live="polite">0 / 3 connected</span><button class="cnconnect-step" disabled>Follow the dot →</button></div></div>`;
  const playArea=stage.querySelector('.cnconnect-board');
  const fitArea=()=>{
    const host=playArea.parentElement,wide=matchMedia('(min-width:751px)').matches,desktop=matchMedia('(min-width:901px)').matches;
    xScale=wide?2:1;const ratio=wide?3/2:3/4;
    // The desktop workstation fits the complete landscape illustration with CSS.
    // Keep the established phone/tablet sizing and input coordinate mapping.
    if(desktop){playArea.style.width='';playArea.style.height='';}
    else{const rail=wide?140:0,foot=wide?62:115;const availableW=host.clientWidth-rail,availableH=host.clientHeight-foot,width=Math.max(0,Math.min(availableW,availableH*ratio));playArea.style.width=width+'px';playArea.style.height=width/ratio+'px';}
    const svg=stage.querySelector('.cnconnect-board svg');svg.setAttribute('viewBox',`0 0 ${600*xScale} 800`);
    const background=svg.querySelector('image');background.setAttribute('href',background);background.setAttribute('width',600*xScale);
    svg.querySelector('.cnconnect-paths').setAttribute('transform',`scale(${xScale} 1)`);
    tracks.forEach((t,i)=>{svg.querySelector(`[data-start="${i}"]`).setAttribute('transform',`translate(${t.x*(xScale-1)} 0)`);svg.querySelector(`[data-end="${i}"]`).setAttribute('transform',`translate(${t.end*(xScale-1)} 0)`);});
    svg.querySelector('.distractor-end').setAttribute('transform',`translate(${60*(xScale-1)} 0)`);
    if(active>=0)paint();
  };
  const sizeObserver=new ResizeObserver(fitArea);sizeObserver.observe(stage);if(stage.parentElement)sizeObserver.observe(stage.parentElement);fitArea();
  const board=stage.querySelector('svg'),tip=stage.querySelector('.cnconnect-tip'),next=stage.querySelector('.cnconnect-next'),step=stage.querySelector('.cnconnect-step');
  const routes=[...stage.querySelectorAll('.cnconnect-route')],lengths=routes.map(p=>p.getTotalLength());
  const announce=(text,kind)=>{feedback(text,kind);say(text);};
  function point(distance){return routes[active].getPointAtLength(distance);}
  function paint(){if(active<0)return;const d=progress[active],p=point(d),q=point(Math.min(lengths[active],d+45));tip.setAttribute('cx',p.x*xScale);tip.setAttribute('cy',p.y);next.setAttribute('cx',q.x*xScale);next.setAttribute('cy',q.y);tip.setAttribute('visibility','visible');next.setAttribute('visibility','visible');stage.querySelector(`[data-ink="${active}"]`).setAttribute('stroke-dasharray',`${d} 9999`);}
  function choose(i){if(done)return;if(found.has(i)){announce('That picture is already connected! Choose another picture.');return;}active=i;awaitingEnd=progress[i]>=lengths[i]-1;step.disabled=awaitingEnd;stage.querySelectorAll('[data-player]').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));paint();announce(`${tracks[i].name}. Follow its path to the matching picture.`);}
  function destination(id){if(done)return;if(active<0){announce('Choose a starting picture first.');return;}if(id==='extra'||Number(id)!==active){tone('wrong');announce(id==='extra'?'The fourth book picture is the extra path. Keep following your picture!':'That is a different picture. Follow your path to its matching friend.');return;}if(!awaitingEnd){announce('Follow the whole path before choosing its destination.');return;}const i=active;found.add(i);stage.querySelector(`[data-player="${i}"] .cnconnect-check`).textContent='✓';stage.querySelector('.cnconnect-count').textContent=`${found.size} / 3 connected`;tone('good');announce(`${tracks[i].name} connected!${found.size<tracks.length?' Choose another picture.':''}`);tip.setAttribute('visibility','hidden');next.setAttribute('visibility','hidden');stage.querySelector(`[data-player="${i}"]`).setAttribute('aria-pressed','false');active=-1;awaitingEnd=false;step.disabled=true;if(found.size===3){done=true;complete(board,'All three pictures connected! You avoided the extra path.');}}
  function advance(d){if(active<0||done||awaitingEnd)return;progress[active]=Math.min(lengths[active],d);paint();if(progress[active]>=lengths[active]-1){awaitingEnd=true;step.disabled=true;next.setAttribute('visibility','hidden');announce(`Now choose the ${tracks[active].name.toLowerCase()} at the end of your path.`);}}
  function follow(e){if(active<0)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());p.x/=xScale;let best=progress[active],distance=25;for(let d=progress[active];d<=Math.min(lengths[active],progress[active]+65);d+=2){const q=point(d),gap=Math.hypot(p.x-q.x,p.y-q.y);if(gap<distance){distance=gap;best=d;}}if(best>progress[active])advance(best>=lengths[active]-3?lengths[active]:best);}
  function down(e){if(e.button!==0||e.isPrimary===false||drag!==null)return;const destinationButton=e.target.closest('[data-end]');if(destinationButton){destination(destinationButton.dataset.end);return;}if(e.target.closest('.cnconnect-next')&&active>=0){advance(progress[active]+45);return;}const start=e.target.closest('[data-start]');if(start){choose(Number(start.dataset.start));return;}if(active<0){feedback('Choose an picture at the top first.');return;}drag=e.pointerId;board.setPointerCapture(e.pointerId);follow(e);e.preventDefault();}
  const motion=e=>{if(drag===e.pointerId)follow(e);},up=()=>{const id=drag;drag=null;if(id!==null)try{board.releasePointerCapture?.(id);}catch{}};
  function click(e){const b=e.target.closest('[data-player]');if(b)choose(Number(b.dataset.player));if(e.target.closest('.cnconnect-step')&&active>=0)advance(progress[active]+45);}
  function key(e){const end=e.target.closest('[data-end]');if(end&&(e.key==='Enter'||e.key===' ')){e.preventDefault();destination(end.dataset.end);return;}const start=e.target.closest('[data-start]');if(start&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(Number(start.dataset.start));}}
  stage.addEventListener('click',click);board.addEventListener('pointerdown',down);board.addEventListener('pointermove',motion);board.addEventListener('pointerup',up);board.addEventListener('pointercancel',up);board.addEventListener('keydown',key);feedback('Choose any picture to start connecting.');
  return {suspend:up,dispose(){up();sizeObserver.disconnect();clearTimeout(timer);stage.removeEventListener('click',click);board.removeEventListener('pointerdown',down);board.removeEventListener('pointermove',motion);board.removeEventListener('pointerup',up);board.removeEventListener('pointercancel',up);board.removeEventListener('keydown',key);}};
 }};
})();


(() => {
 const mazeMount=window.M10CNPathGames.mount;
 const safe=fn=>{try{return fn?.();}catch{return undefined;}};
 window.M10CNPathGames={mount(options){
  if(options.kind!=='path')return mazeMount(options);
  const {root,week,assets,base,speak=()=>{},cancelSpeech=()=>{},onReturn=()=>{},onReward=()=>{}}=options,items=options.items||week.wheelCards;
  if(!root||week?.sourceVerified!==true||!Array.isArray(items)||items.length<4||items.some(i=>!i.sourceVerified||!i.practiceEligible))throw new Error('B Path Finder requires four reviewed current-book models.');
  const record=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===key);
  const picture=item=>{const a=record(item.imageKey);if(!a?.path||item.imageSha256&&(a.canonicalPictureSha256||a.sha256)!==item.imageSha256)throw new Error('B path source picture is missing or changed.');const u=new URL(a.path.replace(/^apps\//,''),base);if(a.sha256)u.searchParams.set('v',a.sha256.slice(0,12));return u.href;};items.forEach(picture);
  const neutral='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#f4efd9"/></svg>');
  const background=week.presentation?.landscapeBackgroundImageKey?picture({imageKey:week.presentation.landscapeBackgroundImageKey}):neutral;
  let disposed=false,voice=0,widget=null,reward=()=>{},finished=false;
  const live=()=>!disposed&&!document.hidden&&root.isConnected!==false;
  const stop=()=>{voice++;safe(cancelSpeech);shell.setSpeaking(false);};
  const say=(text,after)=>{stop();if(!live())return;if(shell.muted){after?.();return;}const token=voice;shell.setSpeaking(true);safe(()=>speak(text,()=>{if(!live()||token!==voice)return;shell.setSpeaking(false);after?.();}));};
  const shell=window.M10CNAdventures.createShell({root,kind:'path',title:'Path Finder',world:'wonder-world',week:week.week,onReturn:()=>{stop();onReturn('wonder-world');},onRestart:start,onListen:()=>say(shell.prompt.textContent+' '+shell.instruction.textContent),onSoundChange:muted=>{if(muted)stop();}});
  const complete=(_,message)=>{if(finished||!live())return;finished=true;root.dataset.complete='true';shell.feedback(message,'good');shell.progress('3 / 3 connected');say(message);shell.complete(()=>{if(live()){stop();reward();reward=onReward({title:'Great job!',kind:'path',week:week.week,muted:shell.muted,returnFocus:root.querySelector('[data-aa-next]')})||(()=>{});}});};
  function start(){if(disposed)return;stop();widget?.dispose();reward();reward=()=>{};finished=false;root.dataset.complete='false';shell.complete(null);shell.progress('0 / 3 connected');widget=window.M10CNNativePath.mount({stage:shell.stage,prompt:shell.prompt,instruction:shell.instruction,tone:kind=>{if(live())shell.tone(kind);},feedback:(text,kind)=>{if(live())shell.feedback(text,kind);},complete,say,items,picture,background,nativePaths:week.path.tracks});}
  const hidden=()=>{if(document.hidden){stop();widget?.suspend?.();reward();reward=()=>{};}};
  document.addEventListener('visibilitychange',hidden);start();
  return()=>{if(disposed)return;disposed=true;stop();widget?.dispose();reward();document.removeEventListener('visibilitychange',hidden);shell.dispose();delete root.dataset.complete;};
 }};
})();

/* Public B host boundary. Adventure art must be reviewed before it is mounted. */
(() => {
  'use strict';
  const coreKinds=['memory','wheel','picture-match','pick-right'];
  function mount(options){
    const {root,kind,week}=options;
    if(!root||week?.sourceVerified!==true||![1,2,3,4].includes(week.week))throw new Error('A reviewed Level C week is required.');
    if(coreKinds.includes(kind))return window.M10CNCoreGames.mount(options);
    if(['path','maze'].includes(kind))return window.M10CNPathGames.mount({...options,items:week.wheelCards});
    if(['numbers','abc'].includes(kind))return window.M10CNConnect.mount(options);
    if(['picture-hunt','picture-puzzle'].includes(kind)){
      const spec=kind==='picture-hunt'?week.hunt:week.puzzle;
      if(spec?.sourceVerified!==true)throw new Error('This Level C picture awaits reviewed artwork.');
      return window.M10CNAdventures.mount(options);
    }
    if(['coloring','mistakes'].includes(kind)&&week[kind]?.sourceVerified!==true)throw new Error('This Level C artwork awaits review.');
    return window.M10CNRemainingGames.mount(options);
  }
  function ready(week,kind){
    if(week?.sourceVerified!==true)return false;
    if(coreKinds.includes(kind))return week.memoryCards?.length===4&&week.wheelCards?.length>=4;
    if(['path','maze'].includes(kind))return week.wheelCards?.length>=4;
    const field={'picture-hunt':'hunt','picture-puzzle':'puzzle'}[kind]||kind;
    return week[field]?.sourceVerified===true;
  }
  window.M10CNGames={mount,ready};
})();

/* Native C rounded-jigsaw controller; exact contour geometry comes from its pack. */
(() => {
 window.M10CNJigsaw={mount({stage,prompt,instruction,tone,feedback,complete,say=()=>{},config,pictureURL}){
 const pieces=config.pieces;
 const rim=p=>`<svg class="jigsaw-edge" viewBox="${p.viewBox}" preserveAspectRatio="none" aria-hidden="true"><polygon points="${p.outline}"/></svg>`;
 const crop=p=>`<img draggable="false" alt="" src="${pictureURL}" style="width:${10000/p.w}%;height:${10000/p.h}%;left:${-100*p.x/p.w}%;top:${-100*p.y/p.h}%"><svg class="jigsaw-edge" viewBox="${p.viewBox}" preserveAspectRatio="none" aria-hidden="true"><polygon points="${p.outline}"/></svg>`;
  let disposed=false,selected=null,drag=null,ghost=null,timer,done=false,suppressClick=false;const found=new Set(),floating=new Set();
  prompt.textContent='Fit the jigsaw pieces together!';instruction.textContent='Drag a piece into its space, or tap a piece and then a space. Match the picture and the rounded edges.';
  stage.innerHTML=`<div class="puzzle-game"><div class="puzzle-scene"><div class="puzzle-picture"><img class="puzzle-base" src="${pictureURL}" alt="Complete book-themed animal scene" draggable="false">${pieces.map(p=>`<button class="puzzle-hole" data-hole="${p.id}" aria-label="Empty ${p.shape} space" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;clip-path:${p.clip}"><span class="hole-depth"></span><span class="puzzle-cutout puzzle-guide">${crop(p)}</span>${rim(p)}</button>`).join('')}<span class="puzzle-reaction" role="status"></span></div></div><div class="puzzle-tray" role="group" aria-label="Missing picture pieces">${[pieces[5],pieces[0],pieces[7],pieces[2],pieces[4],pieces[1],pieces[6],pieces[3]].map(p=>`<button class="puzzle-piece" data-piece="${p.id}" aria-label="${p.name} piece" aria-pressed="false"><span class="piece-lift"><span class="puzzle-cutout" style="--piece-ratio:${p.w*3/(p.h*2)};aspect-ratio:${p.w*3/(p.h*2)};clip-path:${p.clip}">${crop(p)}</span></span><span class="piece-check" aria-hidden="true"></span></button>`).join('')}</div><div class="puzzle-count" aria-live="polite">0 / 8 pieces placed</div></div>`;
  const reaction=stage.querySelector('.puzzle-reaction'),scene=stage.querySelector('.puzzle-scene'),picture=stage.querySelector('.puzzle-picture');
  const fit=()=>{picture.style.width=Math.min(scene.clientWidth,scene.clientHeight*3/2)+'px';};const observer=new ResizeObserver(fit);observer.observe(scene);fit();
  function choose(id){if(disposed||done||found.has(id))return;if(selected!==id)say(pieces.find(p=>p.id===id).name+'. Find its matching space in the picture.');selected=id;stage.querySelectorAll('[data-piece]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.piece===id));feedback('Now find the space with the same shape and picture.');}
  function place(id){if(disposed||done||found.has(id))return;if(!selected){feedback('Choose a loose piece first.');say('Choose a loose piece first.');return;}clearTimeout(timer);if(id!==selected){reaction.textContent='× Try another space';reaction.className='puzzle-reaction visible wrong-place';tone('wrong');feedback('That piece fits somewhere else. Try another space!');say('Try another space. Match the picture and the edges.');timer=setTimeout(()=>reaction.classList.remove('visible'),750);return;}
   found.add(id);const hole=stage.querySelector(`[data-hole="${id}"]`),piece=stage.querySelector(`[data-piece="${id}"]`);hole.classList.add('is-placed');hole.disabled=true;hole.setAttribute('aria-label','Placed '+pieces.find(p=>p.id===id).name+' jigsaw piece');piece.disabled=true;piece.setAttribute('aria-pressed','false');piece.querySelector('.piece-check').textContent='✓';piece.classList.add('placed');selected=null;stage.querySelector('.puzzle-count').textContent=`${found.size} / 8 pieces placed`;reaction.textContent='✓ Perfect fit!';reaction.className='puzzle-reaction visible';tone('good');feedback('It fits! Find another missing piece.','good');say(`${pieces.find(p=>p.id===id).name}. It fits! ${found.size} of ${pieces.length} pieces placed.`);timer=setTimeout(()=>reaction.classList.remove('visible'),750);if(found.size===8){done=true;stage.querySelector('.puzzle-game').classList.add('puzzle-complete');complete(piece,'The picture is complete! Great puzzle solving.');}}
  function down(e){const b=e.target.closest('[data-piece]');if(disposed||done||drag||e.isPrimary===false||!b||b.disabled||e.button!==0)return;suppressClick=false;choose(b.dataset.piece);drag={id:b.dataset.piece,x:e.clientX,y:e.clientY,pointer:e.pointerId};b.setPointerCapture(e.pointerId);}
  function clearHover(){stage.querySelectorAll('.drop-hover').forEach(b=>b.classList.remove('drop-hover'));}
  function move(e){if(!drag||e.pointerId!==drag.pointer)return;if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){
    const source=stage.querySelector('[data-piece="'+drag.id+'"]');const hole=stage.querySelector('[data-hole="'+drag.id+'"]'),r=hole.getBoundingClientRect();
    ghost=document.createElement('div');ghost.className='puzzle-ghost';ghost.append(source.querySelector('.puzzle-cutout').cloneNode(true));ghost.style.width=r.width+'px';ghost.style.height=r.height+'px';document.body.append(ghost);floating.add(ghost);source.classList.add('lifting');
   }if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';clearHover();const hole=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hole]');hole?.classList.add('drop-hover');}}
  function up(e){if(!drag||e.pointerId!==drag.pointer)return;try{stage.querySelector('[data-piece="'+drag.id+'"]')?.releasePointerCapture?.(drag.pointer);}catch{}if(ghost){suppressClick=true;const source=stage.querySelector('[data-piece="'+drag.id+'"]');let hole=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hole]');
    if(!hole){const target=stage.querySelector('[data-hole="'+drag.id+'"]'),r=target.getBoundingClientRect();if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<24)hole=target;}
    const correct=hole?.dataset.hole===drag.id;const end=(correct?hole:source.querySelector('.puzzle-cutout')).getBoundingClientRect();const start=ghost.getBoundingClientRect(),g=ghost;
    if(hole)place(hole.dataset.hole);else{feedback('Bring the piece over a blank space and let go.');say('Move the piece over its matching space, then let go.');}
    const animation=g.animate([{left:(start.x+start.width/2)+'px',top:(start.y+start.height/2)+'px',width:start.width+'px',height:start.height+'px'},{left:(end.x+end.width/2)+'px',top:(end.y+end.height/2)+'px',width:end.width+'px',height:end.height+'px'}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:180,easing:'ease-out',fill:'forwards'});
    animation.onfinish=()=>{g.remove();floating.delete(g);};ghost=null;source.classList.remove('lifting');
   }clearHover();drag=null;}
  function cancel(e){if(e?.pointerId!==undefined&&drag&&e.pointerId!==drag.pointer)return;if(drag)try{stage.querySelector('[data-piece="'+drag.id+'"]')?.releasePointerCapture?.(drag.pointer);}catch{}ghost?.remove();ghost=null;drag=null;clearHover();stage.querySelectorAll('.lifting').forEach(b=>b.classList.remove('lifting'));}
  function click(e){if(suppressClick){suppressClick=false;return;}const piece=e.target.closest('[data-piece]');if(piece)choose(piece.dataset.piece);const hole=e.target.closest('[data-hole]');if(hole)place(hole.dataset.hole);}
  stage.addEventListener('pointerdown',down);stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',cancel);stage.addEventListener('click',click);feedback('Eight jigsaw pieces are missing. Match the tabs and spaces!');
  return {suspend(){cancel();},dispose(){if(disposed)return;disposed=true;observer.disconnect();clearTimeout(timer);cancel();floating.forEach(g=>g.remove());floating.clear();stage.removeEventListener('pointerdown',down);stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerup',up);stage.removeEventListener('pointercancel',cancel);stage.removeEventListener('click',click);}};
 }};
})();
/* Public C-only host boundary. Shared A/B/C engine defaults are never changed. */
(() => {
  'use strict';
  const kinds=['picture-hunt','mistakes','path','coloring','maze','numbers','picture-puzzle','pattern','collect','arithmetic','abc'];
  const safe=fn=>{try{return fn?.();}catch{return undefined;}};
  function ready(week,kind){
    if(!kinds.includes(kind)||week?.sourceVerified!==true||![1,2,3,4].includes(Number(week.week)))return false;
    if(['numbers','abc'].includes(kind)){try{window.M10CNConnect.validateSpec(week.connect?.[kind],kind);return true;}catch{return false;}}
    if(kind==='path')return week.path?.sourceVerified===true&&week.path.tracks?.length===3&&week.wheelCards?.length>=4;
    if(kind==='maze')return week.maze?.sourceVerified===true&&week.maze.layouts?.length===3&&week.maze.layouts.every(m=>m.start>=0&&m.goal<36&&m.edges?.length);
    const cfg=kind==='picture-hunt'?week.hunt:kind==='picture-puzzle'?week.puzzle:week[kind];
    if(cfg?.sourceVerified!==true)return false;
    if(kind==='picture-hunt')return cfg.targets?.length===8&&!!cfg.sceneImageKey&&!!cfg.sceneSha256;
    if(kind==='picture-puzzle')return cfg.pieces?.length===8&&cfg.pieces.every(p=>p.clip&&p.outline&&p.viewBox)&&!!cfg.imageSha256;
    if(kind==='mistakes')return cfg.targets?.length===5&&!!cfg.imageSha256;
    if(kind==='coloring')return cfg.objects?.length===3&&cfg.objects.every(o=>o.maskRows?.length)&&!!cfg.imageSha256;
    return kind==='arithmetic'?cfg.add?.length===3&&cfg.take?.length===3:cfg.rounds?.length===3;
  }
  function mountCore({root,kind,week,assets,base,headingIconKey,speak=()=>{},cancelSpeech=()=>{},onReward,onReturn,onRoundComplete}={}){
    if(!root||!['picture-match','pick-right'].includes(kind)||!window.M10CGames?.mount)throw new Error('C choice-game engine/root is missing.');
    const rounds=kind==='picture-match'?week?.pictureRounds:week?.pickRounds;
    if(!rounds?.length||!week?.wheelCards?.length)throw new Error('C source-reviewed core game bank is missing.');
    const prior=document.body.classList.contains('m10-cn-core-route');
    document.body.classList.add('m10-cn-core-route');root.classList.add('m10-cn-games');root.dataset.cNativeGameKind=kind;
    const dispose=window.M10CGames.mount({root,kind,rounds,items:week.wheelCards,assets,base,headingIconKey,
      continuous:true,nativeAB:true,overlayClass:'m10-cn-game-overlay m10-cn-game-'+kind,
      speak,mute:cancelSpeech,onReward,onReturn,onRoundComplete});
    let disposed=false;
    return()=>{if(disposed)return;disposed=true;dispose();root.classList.remove('m10-cn-games');delete root.dataset.cNativeGameKind;if(!prior)document.body.classList.remove('m10-cn-core-route');};
  }
  function mountJigsaw({root,week,assets,base,speak=()=>{},cancelSpeech=()=>{},onReturn=()=>{},onReward=()=>{},onComplete=()=>{}}){
    const config=week.puzzle;
    const asset=typeof assets?.get==='function'?assets.get(config.imageKey):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===config.imageKey);
    if(!asset?.path||asset.sha256!==config.imageSha256)throw new Error('C jigsaw image is missing or changed.');
    const url=new URL(asset.path.replace(/^apps\//,''),base);url.searchParams.set('v',asset.sha256.slice(0,12));
    let disposed=false,voice=0,finished=false,widget=null,reward=()=>{};
    const live=()=>!disposed&&!document.hidden&&root.isConnected!==false;
    const stop=()=>{voice++;safe(cancelSpeech);shell.setSpeaking(false);};
    const say=text=>{stop();if(!live()||shell.muted)return;const token=voice;shell.setSpeaking(true);safe(()=>speak(text,()=>{if(live()&&token===voice)shell.setSpeaking(false);}));};
    const shell=window.M10CNAdventures.createShell({root,kind:'picture-puzzle',title:'Picture Puzzle',world:'puzzle-park',week:week.week,
      onReturn:()=>{stop();onReturn('puzzle-park');},onRestart:start,
      onListen:()=>say(shell.prompt.textContent+' '+shell.instruction.textContent),onSoundChange:muted=>{if(muted)stop();}});
    function complete(_,message){if(!live()||finished)return;finished=true;root.dataset.complete='true';shell.feedback(message,'good');onComplete({kind:'picture-puzzle',week:week.week,complete:true});shell.complete(()=>{if(!live()||!finished)return;stop();reward();reward=onReward({title:'Great job!',returnFocus:root.querySelector('[data-aa-next]'),muted:shell.muted})||(()=>{});},{label:'Great job! ★'});}
    function start(){if(disposed)return;stop();widget?.dispose();reward();reward=()=>{};finished=false;root.dataset.complete='false';shell.resetCompletion();shell.progress('');widget=window.M10CNJigsaw.mount({stage:shell.stage,prompt:shell.prompt,instruction:shell.instruction,
      tone:kind=>{if(live())shell.tone(kind);},feedback:(text,kind)=>{if(live())shell.feedback(text,kind);},complete,say,config,pictureURL:url.href});}
    const hidden=()=>{if(document.hidden){stop();widget?.suspend?.();reward();reward=()=>{};}};
    const dispose=()=>{if(disposed)return;disposed=true;voice++;safe(cancelSpeech);widget?.dispose();reward();shell.dispose();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',dispose);};
    document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',dispose);start();return dispose;
  }
  function mount(options={}){
    const {kind,week}=options;
    if(!ready(week,kind))throw new Error('This C game source/art bank has not passed review: '+kind);
    if(['path','maze'].includes(kind))return window.M10CNPathGames.mount({...options,items:week.wheelCards});
    if(['numbers','abc'].includes(kind))return window.M10CNConnect.mount(options);
    if(kind==='picture-puzzle')return mountJigsaw(options);
    if(kind==='picture-hunt')return window.M10CNAdventures.mount(options);
    return window.M10CNRemainingGames.mount(options);
  }
  window.M10CNativeGames={mount,mountCore,ready,kinds,createModel:(...args)=>window.M10CNRemainingGames.createModel(...args),drawingFit:(...args)=>window.M10CNConnect.drawingFit(...args)};
})();
