/* Native C workbenches with exact primary ELS K10 models. All matching/drawing
 * directions are recorded web adaptations, not invented printed book tasks. */
(() => {
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  function validate(page,week){
    if(!week||week.level!=='C'||week.bookId!=='m10-c-els-k10'||week.pageCount!==5||!page?.id||!['korean-opening','read-match','question-match','write-say','review','drawing'].includes(page.type))throw new TypeError('C Literacy requires its primary K10 week and a mapped activity.');
    if(page.type==='write-say'&&(!page.targets?.length||page.targets.some(t=>!t.sentence||t.textStatus!=='source-exact'||t.source?.bookId!==week.bookId)))throw new TypeError('K10 Write and Say requires every exact source utterance.');
    if(['review','question-match'].includes(page.type)&&(!page.rounds?.length||page.rounds.some(r=>!r.prompt||!r.choices?.length||r.choices.filter(c=>c.correct===true).length!==r.correctCount||!r.correctCount)))throw new TypeError('K10 choice rounds require their exact correct answer sets.');
    if(page.type==='read-match'&&(!page.models?.length||page.models.some(c=>!c.imageKey||!c.sentence)))throw new TypeError('K10 Read and Match requires complete source models and pictures.');
    if(page.type==='drawing'&&(!page.choices?.length||page.promptTextStatus!=='editorial-source-vocabulary-creative-practice'))throw new TypeError('K10 drawing needs a disclosed source-vocabulary adaptation.');
    return true;
  }
  function lessonView(lesson,week){
    if(lesson?.level!=='C'||week?.bookId!=='m10-c-els-k10')throw new TypeError('K10 lesson view is Level C only.');
    return {...lesson,cards:week.cards.map(c=>({...c})),writing:week.pages[2].targets.map(t=>({...t})),elsBookId:week.bookId};
  }
  function mount({root,page,week,lesson,assets,base,speak,mute=()=>{},onReward=()=>{},onComplete=()=>{},onRecordingChange=()=>{},onRecordStart=mute}){
    page=typeof page==='number'?week?.pages?.[page-1]:page;validate(page,week);
    if(!root||lesson?.level!=='C'||!assets?.get||typeof speak!=='function')throw new TypeError('K10 Literacy needs its root, source assets and listening adapter.');
    let disposed=false,voice=0,done=false,disposeTrace=()=>{},disposeRecording=()=>{},disposePage=()=>{},pausePage=()=>{};
    const timers=new Set(),later=(fn,ms)=>{const timer=setTimeout(()=>{timers.delete(timer);if(!disposed)fn();},ms);timers.add(timer);return timer;};
    const handlers=[],q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)];
    const bind=(node,event,fn)=>{if(!node)return;node[event]=(...args)=>{if(!disposed)fn(...args);};handlers.push([node,event]);};
    const live=()=>!disposed&&!document.hidden&&root.isConnected!==false;
    function stop(){voice++;mute();qa('.is-speaking').forEach(n=>{n.classList.remove('is-speaking');n.removeAttribute('aria-busy');});}
    function say(text,button,ended=()=>{}){
      if(!live())return;stop();const token=voice;let settled=false;button?.classList.add('is-speaking');button?.setAttribute('aria-busy','true');
      const finish=ok=>{if(settled)return;settled=true;if(!live()||voice!==token)return;button?.classList.remove('is-speaking');button?.removeAttribute('aria-busy');ended(ok===true);};
      try{speak(text,finish);}catch(_){finish(false);}
    }
    function completion(value){if(disposed)return;done=!!value;root.dataset.complete=String(done);onComplete(done);}
    function reward(){if(done||!live())return;completion(true);onReward();}
    function image(key,alt){
      if(!key)return '';
      const a=assets.get(key);if(!a?.path)throw new Error('Missing K10 source picture: '+key);
      const path=a.path.replace(/^apps\//,'');if(!/^assets\//.test(path))throw new Error('K10 teaching pictures must be local.');
      const url=new URL(path,base);if(a.sha256)url.searchParams.set('v',a.sha256.slice(0,12));
      return `<img src="${esc(url.href)}" alt="${esc(alt)}" draggable="false">`;
    }
    root.classList.add('m10-c-els');root.dataset.sourceBook=week.bookId;root.dataset.activityId=page.id;root.dataset.sourceRefs=JSON.stringify(page.sourceRefs||[]);completion(false);
    if(page.type==='korean-opening'){
      root.innerHTML='<section class="card placeholder-panel"><h2>Korean dubbed video</h2><p>The Month 10 Korean opening will be available when it is supplied.</p><span class="reserved-tag">Video pending</span></section>';
    }else if(page.type==='write-say'){
      if(!window.M10LiteracyTracing||!window.M10CRowRecording)throw new Error('K10 needs native C tracing and row recording.');
      root.innerHTML=`<section class="card writing-activity source-pairs" id="lesson-focus"><h2>✏️ Write and Say</h2><div class="writing-layout sentence-pairs">${window.M10LiteracyTracing.rowsHTML(page.targets,image)}</div><button class="primary" type="button" data-writing-done>I’ve finished practicing</button><p class="activity-result" role="status" aria-live="polite"></p><details class="c-els-grown-ups"><summary>For grown-ups</summary><p>Listen uses a browser English voice. Recording is temporary local practice with playback. It does not grade pronunciation or handwriting. Recordings clear when you leave.</p></details></section>`;
      const body=q('#lesson-focus');
      disposeTrace=window.M10LiteracyTracing.mount({root:body,lessonId:lesson.id+'-els-k10',page:3,mute,onComplete:completion,onReward:()=>{if(live())onReward();}});
      disposeRecording=window.M10CRowRecording.mount({root:body,rows:page.targets.map((t,i)=>({id:String(i),text:t.sentence})),speak,mute,onRecordStart,onRecordingChange});
    }else if(page.type==='read-match'){
      const models=page.models;let selected=null,chosenModel=null,placed=new Set(),drag=null;
      root.innerHTML=`<section class="card sentence-choice" id="lesson-focus"><section data-cels-choose><h2>🌈 Choose and Say</h2><p>Choose a picture. Hear its sentence!</p><div class="c-els-read-layout"><div class="c-els-cue-bank">${models.map(m=>`<button type="button" class="sticker-choice" data-cels-model="${esc(m.id)}" aria-label="Choose ${esc(m.label)}" aria-pressed="false">${image(m.imageKey,m.label)}<span>${esc(m.label)}</span></button>`).join('')}</div><div class="c-els-chosen"><div data-cels-preview></div><p class="completed-sentence" data-cels-sentence>Choose a picture.</p><button type="button" class="reset-button" data-cels-hear-choice disabled>🔊 Listen</button></div></div><button type="button" class="primary" data-cels-open-match disabled>Match the pictures →</button><p class="sticker-status" data-cels-read-status role="status" aria-live="polite">Choose any picture. Try different sentences!</p></section><section class="sticker-book" data-cels-match-stage hidden><h2>🧩 Match the Pictures</h2><button type="button" class="reset-button" data-cels-back-choose>← Choose a sentence</button><p>Drag a picture to its sentence—or tap to place!</p><div class="sticker-layout"><div class="c-els-match-slots">${models.map((m,i)=>`<div class="c-els-slot-row"><button type="button" class="sticker-space sticker-frame" data-cels-slot="${i}" aria-label="Match ${esc(m.sentence)}"><span class="c-els-slot-picture" data-slot-picture></span><span>${esc(m.sentence)}</span></button><button type="button" class="reset-button" data-cels-slot-listen="${i}" aria-label="Listen to ${esc(m.sentence)}">🔊 Listen</button></div>`).join('')}</div><div class="sticker-tray">${models.map(m=>`<button type="button" class="sticker-choice" data-cels-sticker="${esc(m.id)}" aria-label="Choose ${esc(m.label)} sticker" aria-pressed="false">${image(m.imageKey,m.label)}<span>${esc(m.label)}</span></button>`).join('')}</div></div><p class="sticker-status" data-cels-match-status role="status" aria-live="polite"></p><button type="button" class="reset-button" data-cels-match-reset>🎲 Play again</button></section></section>`;
      const readStatus=q('[data-cels-read-status]'),status=q('[data-cels-match-status]');
      function finishAfter(ok){if(ok&&placed.size===models.length)reward();else if(!ok)status.textContent='Tap Listen to hear the complete sentence.';}
      function cancelDrag(){if(!drag)return;drag.button.classList.remove('is-dragging');drag.ghost?.remove();qa('[data-cels-slot]').forEach(n=>n.classList.remove('is-drop-target'));drag=null;}
      function selectSticker(m,b){selected=m;qa('[data-cels-sticker]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));status.textContent='Find the sentence for '+m.label+'!';}
      function place(index,m,button){
        if(placed.has(index)){say(models[index].sentence,button,finishAfter);return;}
        if(!m){say(models[index].sentence,button);status.textContent='Choose a picture first!';return;}
        if(models[index].id!==m.id){window.gpFeedbackSounds?.wrong?.();button.classList.add('try-again');status.textContent='Try another sentence!';say(m.sentence,button);return;}
        placed.add(index);button.classList.remove('try-again');button.classList.add('is-placed');button.querySelector('[data-slot-picture]').innerHTML=image(m.imageKey,m.label);button.setAttribute('aria-pressed','true');
        const used=qa('[data-cels-sticker]').find(n=>n.dataset.celsSticker===m.id);used.disabled=true;used.setAttribute('aria-pressed','false');selected=null;window.gpFeedbackSounds?.correct?.();status.textContent=placed.size===models.length?'🌟 You finished your picture matches!':`⭐ Great match! ${placed.size} of ${models.length} placed.`;say(m.sentence,button,finishAfter);
      }
      qa('[data-cels-model]').forEach(b=>bind(b,'onclick',()=>{chosenModel=models.find(m=>m.id===b.dataset.celsModel);qa('[data-cels-model]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));q('[data-cels-preview]').innerHTML=image(chosenModel.imageKey,chosenModel.label);q('[data-cels-sentence]').textContent=chosenModel.sentence;q('[data-cels-hear-choice]').disabled=false;q('[data-cels-open-match]').disabled=false;readStatus.textContent='Try another picture, or match the pictures!';say(chosenModel.sentence,b);}));
      bind(q('[data-cels-hear-choice]'),'onclick',()=>{if(chosenModel)say(chosenModel.sentence,q('[data-cels-hear-choice]'));});
      bind(q('[data-cels-open-match]'),'onclick',()=>{stop();selected=null;q('[data-cels-choose]').hidden=true;q('[data-cels-match-stage]').hidden=false;status.textContent=`Drag a picture to its sentence, or tap to place. ${placed.size} of ${models.length} placed.`;});
      bind(q('[data-cels-back-choose]'),'onclick',()=>{stop();cancelDrag();selected=null;q('[data-cels-match-stage]').hidden=true;q('[data-cels-choose]').hidden=false;});
      qa('[data-cels-slot]').forEach(b=>bind(b,'onclick',()=>place(Number(b.dataset.celsSlot),selected,b)));
      qa('[data-cels-slot-listen]').forEach(b=>bind(b,'onclick',()=>say(models[Number(b.dataset.celsSlotListen)].sentence,b,finishAfter)));
      qa('[data-cels-sticker]').forEach(b=>{
        const m=models.find(x=>x.id===b.dataset.celsSticker);let suppress=false;
        bind(b,'onclick',()=>{if(suppress){suppress=false;return;}if(!b.disabled)selectSticker(m,b);});
        bind(b,'onpointerdown',e=>{if(b.disabled||e.button>0||e.isPrimary===false||drag)return;e.preventDefault();drag={id:e.pointerId,button:b,model:m,x:e.clientX,y:e.clientY,ghost:null};b.setPointerCapture?.(e.pointerId);});
        bind(b,'onpointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;if(!drag.ghost){const ghost=document.createElement('div');ghost.className='c-els-drag-ghost';ghost.innerHTML=image(m.imageKey,m.label);document.body.append(ghost);drag.ghost=ghost;b.classList.add('is-dragging');}drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';qa('[data-cels-slot]').forEach(n=>{const r=n.getBoundingClientRect();n.classList.toggle('is-drop-target',e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);});});
        bind(b,'onpointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const moved=!!drag.ghost;if(moved){const target=qa('[data-cels-slot]').find(n=>{const r=n.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;});if(target)place(Number(target.dataset.celsSlot),m,target);suppress=true;later(()=>{suppress=false;},0);}else selectSticker(m,b);cancelDrag();});
        ['onpointercancel','onlostpointercapture'].forEach(event=>bind(b,event,()=>cancelDrag()));
      });
      bind(q('[data-cels-match-reset]'),'onclick',()=>{stop();cancelDrag();selected=null;placed.clear();completion(false);qa('[data-cels-slot]').forEach(b=>{b.classList.remove('is-placed','try-again');b.removeAttribute('aria-pressed');b.querySelector('[data-slot-picture]').innerHTML='';});qa('[data-cels-sticker]').forEach(b=>{b.disabled=false;b.setAttribute('aria-pressed','false');});status.textContent=`Drag a picture to its sentence, or tap to place. 0 of ${models.length} placed.`;});
      disposePage=pausePage=cancelDrag;
    }else if(page.type==='question-match'||page.type==='review'){
      const rounds=page.rounds,selected=rounds.map(()=>new Set()),orders=rounds.map(r=>shuffle(r.choices));
      const heading=page.type==='question-match'?'🌈 Choose and Say':page.title==='Choose the Pictures'?'🌈 Choose the Pictures':'🌈 Sentence Review';
      root.innerHTML=`<section class="card m10-c-native" id="lesson-focus"><h2>${esc(heading)}</h2>${rounds.map((r,i)=>`<section class="els-pick" data-cels-round="${i}" data-question-kind="${r.kind}"><h3>${esc(r.prompt)}</h3><p>${r.correctCount===2?'Circle both answers that match the question.':r.kind==='statement-question-match'?'Choose the question that matches the sentence.':'Choose the picture that matches the sentence.'}</p><button type="button" class="reset-button" data-cels-prompt="${i}" aria-label="Listen to ${esc(r.prompt)}">🔊 Listen</button><div class="${r.choices.some(c=>c.imageKey)?'els-choices':'quiz-choices'}">${orders[i].map(c=>`<button type="button" class="${c.imageKey?'els-picture':'quiz-choice'}" data-cels-answer="${esc(c.id)}" data-cels-row="${i}" aria-pressed="false" aria-label="${esc(c.label)}">${c.imageKey?image(c.imageKey,c.label):esc(c.label)}</button>`).join('')}</div><p class="quiz-feedback" data-cels-feedback="${i}" role="status" aria-live="polite"></p></section>`).join('')}<button type="button" class="reset-button" data-cels-review-reset>🎲 Play again</button>${page.grammarReview?`<details class="sentence-practice c-els-grammar-review"><summary>Grammar Review</summary><p>${page.grammarReview.printedExplanations.map(esc).join(' · ')}</p>${page.grammarReview.modelGroups.map((g,i)=>`<section class="c-els-review-group"><p>${esc(g.statement)}</p><p>${esc(g.question)}</p>${g.answers.map(a=>`<p>${esc(a)}</p>`).join('')}<button type="button" class="reset-button" data-cels-grammar-listen="${i}">🔊 Listen</button></section>`).join('')}</details>`:''}</section>`;
      const feedback=i=>q(`[data-cels-feedback="${i}"]`),allSolved=()=>rounds.every((r,i)=>selected[i].size===r.correctCount);
      qa('[data-cels-prompt]').forEach(b=>bind(b,'onclick',()=>say(rounds[Number(b.dataset.celsPrompt)].prompt,b,ok=>{if(ok&&allSolved())reward();})));
      qa('[data-cels-answer]').forEach(b=>bind(b,'onclick',()=>{
        const i=Number(b.dataset.celsRow),r=rounds[i],c=r.choices.find(x=>x.id===b.dataset.celsAnswer);if(!c)return;
        if(c.correct){selected[i].add(c.id);b.classList.add('is-correct');b.setAttribute('aria-pressed','true');window.gpFeedbackSounds?.correct?.();feedback(i).textContent=(r.afterAnswer||[c.sentence]).join(' ');if(r.correctCount===2)feedback(i).textContent+=` ${selected[i].size} of 2 matching answers.`;}
        else{b.classList.add('is-wrong');window.gpFeedbackSounds?.wrong?.();feedback(i).textContent='Try another choice!';later(()=>b.classList.remove('is-wrong'),500);}
        const utterance=c.correct&&(r.afterAnswer?.length)?[c.sentence,...r.afterAnswer].join(' '):c.sentence;
        say(utterance,b,ok=>{if(!ok){feedback(i).textContent='Tap Listen to try the complete sentence again.';return;}if(c.correct&&allSolved())reward();});
      }));
      qa('[data-cels-grammar-listen]').forEach(b=>bind(b,'onclick',()=>{const g=page.grammarReview.modelGroups[Number(b.dataset.celsGrammarListen)];say([g.statement,g.question,...g.answers].join(' '),b);}));
      bind(q('[data-cels-review-reset]'),'onclick',()=>{stop();selected.forEach(s=>s.clear());completion(false);qa('[data-cels-answer]').forEach(b=>{b.classList.remove('is-correct','is-wrong');b.setAttribute('aria-pressed','false');});qa('[data-cels-feedback]').forEach(n=>n.textContent='');});
    }else if(page.type==='drawing'){
      const colors=[['Black','#171717'],['Brown','#8b572a'],['Red','#ef4545'],['Orange','#f28a24'],['Yellow','#ffd43b'],['Green','#45a94e'],['Blue','#3b8fe6'],['Violet','#7d54c7'],['Pink','#f177ae']];
      root.innerHTML=`<section class="card m10-c-native" id="lesson-focus"><h2>🎨 My Drawing</h2><p>${esc(page.prompt)}</p><div class="drawing-page-tabs">${page.choices.map((c,i)=>`<button type="button" class="reset-button" data-cels-drawing-choice="${i}" aria-pressed="${i===0}">${i+1}. ${esc(c.label)}</button>`).join('')}</div><section class="els-drawing"><h3 data-cels-drawing-caption></h3><button type="button" class="reset-button" data-cels-drawing-listen>🔊 Listen</button><div class="els-colors" aria-label="Drawing colors">${colors.map(([n,c],i)=>`<button type="button" data-cels-ink="${c}" aria-label="${n} crayon" aria-pressed="${i===0}" style="--ink:${c}">●</button>`).join('')}<button type="button" class="reset-button" data-cels-eraser aria-pressed="false">⌫ Eraser</button></div><div class="els-brush-sizes"><strong>Size</strong>${[['Small',14],['Medium',30],['Large',52]].map(([n,s])=>`<button type="button" class="reset-button" data-cels-brush="${s}" aria-pressed="${s===30}">${n}</button>`).join('')}</div><canvas width="800" height="520" aria-label="Drawing area"></canvas><div class="voice-buttons"><button type="button" class="reset-button" data-cels-clear-drawing>↻ Clear drawing</button><button type="button" class="primary" data-cels-finish-drawing>⭐ I’m done!</button></div><p data-cels-drawing-status role="status" aria-live="polite">Draw with your finger or mouse.</p></section></section>`;
      const canvas=q('canvas'),ctx=canvas.getContext('2d'),status=q('[data-cels-drawing-status]');let index=0,ink=colors[0][1],brush=30,erasing=false,pointer=null,previous=null,hasDrawing=false,loading=false,loadToken=0;
      const key=()=>`m10-c-k10-drawing:${lesson.id}:${page.choices[index].id}`,caption=()=>page.choices[index].sourceSentences?.[0]||page.choices[index].sentence;
      const anyInk=()=>{if(!hasDrawing)return false;try{const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data;for(let n=3;n<bytes.length;n+=4)if(bytes[n])return true;return false;}catch(_){return hasDrawing;}};
      function save(){if(loading)return;try{if(anyInk())localStorage.setItem(key(),canvas.toDataURL('image/png'));else localStorage.removeItem(key());status.textContent='Your drawing is saved on this device.';}catch(_){status.textContent='Your drawing is ready. Keep this page open to keep it.';}}
      function stopDrawing(){if(pointer!==null){pointer=null;previous=null;save();}}
      function load(){stopDrawing();stop();const token=++loadToken;ctx.clearRect(0,0,canvas.width,canvas.height);hasDrawing=false;loading=false;completion(false);q('[data-cels-drawing-caption]').textContent=caption();status.textContent='Draw with your finger or mouse.';try{const stored=localStorage.getItem(key());if(stored){loading=true;const picture=new Image();picture.onload=()=>{if(disposed||loadToken!==token)return;ctx.drawImage(picture,0,0);hasDrawing=true;loading=false;status.textContent='Your drawing is here. Add to it, or tap I’m done!';};picture.onerror=()=>{if(loadToken===token)loading=false;};picture.src=stored;}}catch(_){} }
      qa('[data-cels-drawing-choice]').forEach(b=>bind(b,'onclick',()=>{save();stopDrawing();index=Number(b.dataset.celsDrawingChoice);qa('[data-cels-drawing-choice]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));load();}));
      bind(q('[data-cels-drawing-listen]'),'onclick',()=>say(caption(),q('[data-cels-drawing-listen]')));
      qa('[data-cels-ink]').forEach(b=>bind(b,'onclick',()=>{ink=b.dataset.celsInk;erasing=false;q('[data-cels-eraser]').setAttribute('aria-pressed','false');qa('[data-cels-ink]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));}));
      bind(q('[data-cels-eraser]'),'onclick',()=>{erasing=true;q('[data-cels-eraser]').setAttribute('aria-pressed','true');qa('[data-cels-ink]').forEach(n=>n.setAttribute('aria-pressed','false'));});
      qa('[data-cels-brush]').forEach(b=>bind(b,'onclick',()=>{brush=Number(b.dataset.celsBrush);qa('[data-cels-brush]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));}));
      const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
      bind(canvas,'onpointerdown',e=>{if(loading||!live()||pointer!==null||e.button>0||e.isPrimary===false)return;e.preventDefault();pointer=e.pointerId;previous=point(e);canvas.setPointerCapture?.(pointer);ctx.globalCompositeOperation=erasing?'destination-out':'source-over';ctx.fillStyle=ink;ctx.beginPath();ctx.arc(previous.x,previous.y,brush/2,0,Math.PI*2);ctx.fill();if(!erasing)hasDrawing=true;completion(false);});
      bind(canvas,'onpointermove',e=>{if(pointer!==e.pointerId||!live())return;e.preventDefault();const p=point(e);ctx.globalCompositeOperation=erasing?'destination-out':'source-over';ctx.strokeStyle=ink;ctx.lineWidth=brush;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(previous.x,previous.y);ctx.lineTo(p.x,p.y);ctx.stroke();previous=p;});
      ['onpointerup','onpointercancel','onlostpointercapture'].forEach(event=>bind(canvas,event,e=>{if(pointer===e.pointerId)stopDrawing();}));
      bind(q('[data-cels-clear-drawing]'),'onclick',()=>{if(loading)return;pointer=null;previous=null;ctx.clearRect(0,0,canvas.width,canvas.height);hasDrawing=false;try{localStorage.removeItem(key());}catch(_){}completion(false);status.textContent='Ready for a new drawing!';});
      bind(q('[data-cels-finish-drawing]'),'onclick',()=>{if(!anyInk()){status.textContent='Draw your idea first!';return;}stopDrawing();save();window.gpFeedbackSounds?.correct?.();reward();});
      load();pausePage=stopDrawing;disposePage=()=>{stopDrawing();loadToken++;};
    }
    const visibility=()=>{if(document.hidden){stop();pausePage();}};
    document.addEventListener('visibilitychange',visibility);
    return()=>{if(disposed)return;disposePage();disposed=true;stop();timers.forEach(clearTimeout);timers.clear();disposeTrace();disposeRecording();handlers.forEach(([node,event])=>node[event]=null);document.removeEventListener('visibilitychange',visibility);root.classList.remove('m10-c-els');};
  }
  window.M10CELS={mount,validate,lessonView};
})();
