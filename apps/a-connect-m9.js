/* Month9 project drawing games: one authored missing part, one continuous path.
 * Specs provide current-book subjects; original alphabet/Math source packs stay intact. */
(() => {
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safe=fn=>{try{return fn?.();}catch{return undefined;}};
  const numberWords=['one','two','three','four','five','six','seven','eight','nine','ten'];
  function validateSpec(spec,kind){
    const total=spec?.labels?.length;
    if(!spec||spec.kind!==kind||spec.canvasWidth!==600||spec.canvasHeight!==500||!spec.word||!spec.nounPhrase||!Array.isArray(spec.points)||spec.points.length!==total||!Array.isArray(spec.segments)||spec.segments.length!==total-1||!spec.closePath||!spec.art||!spec.backgroundImageKey||!spec.backgroundWideImageKey)throw new Error('Connect needs a complete authored 600×500 drawing.');
    const expected=kind==='numbers'?numberWords.map((_,i)=>String(i+1)):'ABCDEFGHIJKL'.slice(0,spec.week===1?12:6).split('');
    if(JSON.stringify(spec.labels)!==JSON.stringify(expected)||!spec.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>0&&p[0]<600&&p[1]>0&&p[1]<500))throw new Error('Connect labels or drawing landmarks are invalid.');
    if(![250,275].includes(spec.minimumFittedBoardWidth)||!spec.sourceRefs?.length||spec.adaptation?.printedGame!==false||spec.adaptation?.selectedSequenceEditorial!==true||spec.adaptation?.weeklyAssignmentPrinted!==false)throw new Error('Connect requires source references and explicit editorial game sequencing.');
    if(!/class=["'][^"']*(?:ncd-reveal|reveal-detail)/.test(spec.art)||/<\s*(?:script|image|foreignObject|text)\b|\bon\w+\s*=|(?:https?:|data:|javascript:)|\b(?:href|src)\s*=/i.test(spec.art))throw new Error('Connect artwork must be a safe native SVG drawing with a real completion reveal.');
    return spec;
  }
  function drawingFit(spec,width,height){
    let minimum=Infinity,edge=Infinity;
    spec.points.forEach((p,i)=>{edge=Math.min(edge,p[0],600-p[0],p[1],500-p[1]);for(let j=i+1;j<spec.points.length;j++)minimum=Math.min(minimum,Math.max(Math.abs(p[0]-spec.points[j][0]),Math.abs(p[1]-spec.points[j][1])));});
    const required=Math.max(spec.minimumFittedBoardWidth/600,44.5/minimum,22.5/edge),scale=Math.max(required,Math.min(width/600,height/500));
    return {width:600*scale,height:500*scale,minimumSeparation:minimum*scale,needsScroll:600*scale>width+.5||500*scale>height+.5};
  }
  function mount({root,kind,week,assets,base,speak=()=>{},cancelSpeech=()=>{},onReturn=()=>{},onReward=()=>{},onComplete=()=>{}}={}){
    if(!root||!['numbers','abc'].includes(kind)||week?.sourceVerified!==true||![1,2,3,4].includes(Number(week.week))||!window.M10AAdventures?.createShell)throw new Error('A current-source Connect week and native shell are required.');
    const spec=validateSpec(week[kind],kind),total=spec.labels.length;
    if(Number(spec.week)!==Number(week.week))throw new Error('Connect drawing belongs to a different week.');
    const assetFor=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===key);
    const assetURL=key=>{const a=assetFor(key);if(!a?.path)throw new Error('Connect scenery asset is missing.');const u=new URL(a.path.replace(/^apps\//,''),base);if(a.sha256)u.searchParams.set('v',a.sha256.slice(0,12));return u.href;};
    const portrait=assetURL(spec.backgroundImageKey),wide=assetURL(spec.backgroundWideImageKey),world=kind==='abc'?'phonics':'puzzle-park';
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
    const shell=window.M10AAdventures.createShell({root,kind:kind==='abc'?'abc-connect':'number-connect',title:kind==='abc'?'ABC Connect':'Number Connect',world,week:week.week,
      onReturn:()=>{if(live()){stopVoice();up();safe(rewardCleanup);onReturn(kind==='abc'?'phonics-games':'puzzle-park');}},
      onRestart:start,onListen:()=>{clearAuto();const pending=pictureFinished&&!completionReady;say(shell.prompt.textContent+'. '+shell.instruction.textContent,ok=>{if(pending&&pictureFinished&&!completionReady)finish(ok);});},
      onSoundChange:muted=>{if(muted){stopVoice();if(pictureFinished&&!completionReady&&live())finish(false);}}
    });
    const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
    root.classList.add('m10-a-connect');root.dataset.connectKind=kind;root.dataset.connectPicture=spec.word;
    const label=i=>spec.labels[i],spoken=i=>kind==='numbers'?numberWords[i]:'Letter '+label(i),message=()=>`You connected the dots and made ${spec.nounPhrase}!`;
    function up(){const id=drag;drag=null;if(id!==null)safe(()=>q('[data-ncd-board]')?.releasePointerCapture?.(id));}
    function clearWrong(){cancelTimer(wrongTimer);wrongTimer=null;all('.ncd-dot.is-wrong').forEach(b=>b.classList.remove('is-wrong'));}
    function finish(read=true){
      if(disposed||!pictureFinished||completionReady)return;if(!live()){pendingVisibleFinish=true;return;}
      completionReady=true;pendingVisibleFinish=false;root.dataset.complete='true';shell.feedback(message(),'good');if(week.week===1)shell.progress('★','Picture completed');shell.tone('finish');
      shell.complete(()=>{if(!live())return;stopVoice();shell.stopSounds();safe(rewardCleanup);rewardCleanup=onReward({title:'Great job!',kind,week:week.week,muted:shell.muted,returnFocus:q('[data-aa-next]')})||(()=>{});});
      if(read)say(message());safe(()=>onComplete({kind,week:week.week,total,sourceRefs:spec.sourceRefs}));
    }
    function choose(button){
      if(!live()||!button)return;clearAuto();const i=Number(button.dataset.ncdDot);if(!Number.isInteger(i)||i<0||i>=total)return;
      if(pictureFinished||i<count){say(spoken(i));return;}
      if(i!==count){clearWrong();button.classList.add('is-wrong');q('[data-ncd-hint]').textContent=`Find ${label(count)} next.`;shell.feedback(`Try ${label(count)}. Your picture is still here!`,'try');say(`Find ${spoken(count)} next.`);wrongTimer=later(()=>{wrongTimer=null;button.classList.remove('is-wrong');},500);return;}
      clearWrong();button.classList.remove('is-next');button.classList.add('is-joined');button.setAttribute('aria-label',`Dot ${label(i)}, connected`);count++;root.dataset.connectCount=String(count);shell.progress(`${count} / ${total}`,`${count} of ${total} dots joined`);q('[data-ncd-line]').setAttribute('d',spec.segments.slice(0,count-1).join(' '));shell.tone('good');
      if(count===total){
        pictureFinished=true;up();q('[data-ncd-line]').setAttribute('d',spec.segments.join(' ')+' '+spec.closePath);q('[data-ncd-board]').classList.add('is-complete');all('[data-ncd-dot]').forEach(b=>b.disabled=true);q('[data-ncd-hint]').textContent=`You made ${spec.nounPhrase}!`;say(spoken(i),ok=>finish(ok));
      }else{q(`[data-ncd-dot="${count}"]`).classList.add('is-next');q('[data-ncd-hint]').innerHTML=`Next: <b>${esc(label(count))}</b>`;shell.feedback(`${label(i)} joined. Find ${label(count)}!`);say(kind==='numbers'?spoken(i):`${spoken(i)}. Find ${spoken(count)} next.`);}
    }
    function fit(){
      if(disposed)return;up();const short=Boolean(window.matchMedia?.('(min-width:601px) and (max-height:520px)').matches),desktop=Boolean(window.matchMedia?.('(min-width:901px)').matches)&&!short;
      root.classList.toggle('ncd-short',short);const area=q('[data-ncd-area]'),board=q('[data-ncd-board]');if(!area||!board)return;
      area.style.backgroundImage=`url("${short||desktop?wide:portrait}")`;const r=area.getBoundingClientRect(),pad=desktop?16:8,layout=drawingFit(spec,Math.max(0,(area.clientWidth||r.width)-pad*2),Math.max(0,(area.clientHeight||r.height)-pad*2));
      board.style.width=layout.width+'px';board.style.height=layout.height+'px';area.classList.toggle('needs-scroll',layout.needsScroll);
    }
    function start(){
      if(disposed)return;epoch++;stopVoice();clearAuto();clearWrong();timers.forEach(clearTimeout);timers.clear();up();safe(rewardCleanup);rewardCleanup=()=>{};observer?.disconnect();observer=null;count=0;pictureFinished=completionReady=pendingVisibleFinish=false;root.dataset.complete='false';root.dataset.connectCount='0';shell.complete(null);shell.progress(`0 / ${total}`,`0 of ${total} dots joined`);
      shell.prompt.textContent=`Finish the ${spec.word} picture!`;shell.instruction.textContent=`Join ${spec.labelRange} in order. Tap the dots or slide to the next one.`;
      shell.stage.innerHTML=`<div class="ncd-game"><div class="ncd-heading"><span>✏️ Connect and discover</span><b>${esc(spec.labelRange)}</b></div><div class="ncd-area" data-ncd-area><div class="ncd-board" data-ncd-board><svg viewBox="0 0 600 500" aria-hidden="true">${spec.art}<path class="ncd-line" data-ncd-line d=""/></svg>${spec.points.map(([x,y],i)=>`<button type="button" class="ncd-dot ${i===0?'is-next':''}" data-ncd-dot="${i}" aria-label="Dot ${esc(label(i))}" style="left:${x/6}%;top:${y/5}%"><span class="ncd-label">${esc(label(i))}</span><i class="ncd-point"></i></button>`).join('')}</div></div><div class="ncd-hint" data-ncd-hint role="status">Start at <b>${esc(label(0))}</b></div></div>`;
      const board=q('[data-ncd-board]');board.onpointerdown=e=>{if(!live()||pictureFinished||drag!==null||e.button>0||e.isPrimary===false)return;const b=e.target.closest?.('[data-ncd-dot]');if(!b)return;drag=e.pointerId;safe(()=>board.setPointerCapture?.(drag));choose(b);e.preventDefault?.();};
      board.onpointermove=e=>{if(!live()||pictureFinished||drag!==e.pointerId)return;const b=q(`[data-ncd-dot="${count}"]`),r=b?.getBoundingClientRect();if(r&&e.clientX>=r.left-5&&e.clientX<=r.right+5&&e.clientY>=r.top-5&&e.clientY<=r.bottom+5)choose(b);};
      board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{if(drag===e.pointerId)up();};all('[data-ncd-dot]').forEach(b=>b.onclick=e=>{if(!e.detail)choose(b);});
      shell.feedback(`Start with ${label(0)} to draw the missing outline.`);fit();if(typeof ResizeObserver==='function'){observer=new ResizeObserver(fit);observer.observe(q('[data-ncd-area]'));}
      autoTimer=later(()=>{autoTimer=null;if(live())say(shell.prompt.textContent+'. '+shell.instruction.textContent);},120);
    }
    const visibility=()=>{if(document.hidden){stopVoice();up();clearWrong();clearAuto();timers.forEach(clearTimeout);timers.clear();shell.stopSounds();safe(rewardCleanup);rewardCleanup=()=>{};if(pictureFinished&&!completionReady)pendingVisibleFinish=true;}else if(pendingVisibleFinish)finish(false);};
    function dispose(){if(disposed)return;disposed=true;epoch++;stopVoice();up();clearWrong();timers.forEach(clearTimeout);timers.clear();observer?.disconnect();observer=null;safe(rewardCleanup);rewardCleanup=()=>{};document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',fit);window.removeEventListener('pagehide',dispose);shell.dispose();root.classList.remove('m10-a-connect','ncd-short');delete root.dataset.connectKind;delete root.dataset.connectPicture;delete root.dataset.connectCount;delete root.dataset.complete;}
    document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',fit);window.addEventListener('pagehide',dispose);start();return dispose;
  }
  window.M10AConnect={mount,validateSpec,drawingFit};
})();
