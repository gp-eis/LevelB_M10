/* Native Month9 A Phonics controllers; current S/T book data is separate.
 * Recorded cues say letter name + sound. Never synthesize isolated phonemes. */
(() => {
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
 const safe=fn=>{try{return fn?.();}catch{return undefined;}};
 const MAZE_LAYOUTS = [
      // Zigzag mountain
      [
        { x: 70, y: 250 }, { x: 180, y: 80 }, { x: 320, y: 250 },
        { x: 460, y: 80 }, { x: 560, y: 170 }
      ],
      // Zigzag valley
      [
        { x: 70, y: 90 }, { x: 180, y: 260 }, { x: 320, y: 80 },
        { x: 460, y: 260 }, { x: 560, y: 170 }
      ],
      // Wide S-curve
      [
        { x: 60, y: 80 }, { x: 200, y: 80 }, { x: 320, y: 260 },
        { x: 460, y: 260 }, { x: 560, y: 170 }
      ],
      // Reverse S-curve
      [
        { x: 60, y: 260 }, { x: 200, y: 260 }, { x: 320, y: 80 },
        { x: 460, y: 80 }, { x: 560, y: 170 }
      ],
      // Horseshoe / U-turn
      [
        { x: 90, y: 70 }, { x: 90, y: 260 }, { x: 320, y: 280 },
        { x: 520, y: 180 }, { x: 560, y: 100 }
      ],
      // Upside-down U
      [
        { x: 80, y: 280 }, { x: 80, y: 100 }, { x: 320, y: 60 },
        { x: 520, y: 140 }, { x: 560, y: 240 }
      ],
      // Stair steps climbing
      [
        { x: 60, y: 280 }, { x: 180, y: 280 }, { x: 180, y: 160 },
        { x: 360, y: 160 }, { x: 360, y: 70 }, { x: 560, y: 70 }
      ],
      // Stair steps descending
      [
        { x: 60, y: 70 }, { x: 180, y: 70 }, { x: 180, y: 180 },
        { x: 360, y: 180 }, { x: 360, y: 280 }, { x: 560, y: 280 }
      ],
      // Border loop then finish right
      [
        { x: 70, y: 70 }, { x: 540, y: 70 }, { x: 540, y: 260 },
        { x: 120, y: 260 }, { x: 120, y: 160 }, { x: 560, y: 160 }
      ],
      // Spiral-ish swirl into the goal
      [
        { x: 90, y: 170 }, { x: 90, y: 70 }, { x: 500, y: 70 },
        { x: 500, y: 250 }, { x: 220, y: 250 }, { x: 560, y: 160 }
      ],
      // Diagonal sweep down-right then up
      [
        { x: 70, y: 60 }, { x: 220, y: 160 }, { x: 360, y: 280 },
        { x: 500, y: 180 }, { x: 560, y: 110 }
      ],
      // Diagonal sweep up-right then down
      [
        { x: 70, y: 290 }, { x: 220, y: 190 }, { x: 360, y: 70 },
        { x: 500, y: 160 }, { x: 560, y: 240 }
      ],
      // Sideways C opening right
      [
        { x: 220, y: 70 }, { x: 80, y: 70 }, { x: 80, y: 270 },
        { x: 240, y: 270 }, { x: 560, y: 170 }
      ],
      // Lightning bolt
      [
        { x: 100, y: 60 }, { x: 260, y: 60 }, { x: 160, y: 180 },
        { x: 340, y: 180 }, { x: 240, y: 290 }, { x: 560, y: 170 }
      ],
      // Soft wave across the middle
      [
        { x: 60, y: 170 }, { x: 180, y: 80 }, { x: 320, y: 260 },
        { x: 450, y: 90 }, { x: 560, y: 170 }
      ],
      // Bottom runway then sharp climb
      [
        { x: 60, y: 280 }, { x: 220, y: 280 }, { x: 380, y: 280 },
        { x: 480, y: 140 }, { x: 560, y: 80 }
      ],
      // Top runway then drop to goal
      [
        { x: 60, y: 70 }, { x: 220, y: 70 }, { x: 380, y: 70 },
        { x: 480, y: 180 }, { x: 560, y: 260 }
      ],
      // Arc bow from bottom-left to right
      [
        { x: 70, y: 280 }, { x: 170, y: 120 }, { x: 320, y: 60 },
        { x: 470, y: 120 }, { x: 560, y: 250 }
      ]
    ];
 const names={'find-letter':'Find the Letter','build-word':'Build the Word','picture-match':'Picture Match','letter-maze':'Letter Maze',falling:'Falling Letters',basket:'Sound Basket',echo:'Echo Rhythm',abc:'ABC Connect'};
 function mount({root,kind,week,assets,base,headingIconKey,speak=()=>{},cancelSpeech=()=>{},onReward,onComplete=()=>{},onReturn=()=>{}}={}){
  if(!root||!names[kind]||![1,2,3,4].includes(week?.week)||!Array.isArray(week.words)||week.words.length!==3||new Set(week.words.map(w=>w.id)).size!==3||week.words.some(w=>!w.word||!w.sentence||w.textStatus!=='source-exact'||w.initial!==week.letter))throw new TypeError('A Phonics needs a reviewed three-word S/T source week.');
  const assetFor=key=>typeof assets?.get==='function'?assets.get(key):(Array.isArray(assets)?assets:assets?.assets||[]).find(a=>a.key===key);
  const url=(path,hash)=>{const u=new URL(path.replace(/^apps\//,''),base);if(hash)u.searchParams.set('v',hash.slice(0,12));return u.href;};
  const picture=w=>{const a=assetFor(w.imageKey);if(!a?.path||a.sha256!==w.imageSha256)throw new Error('Missing or changed Phonics picture: '+w.imageKey);return `<img src="${esc(url(a.path,a.sha256))}" alt="${esc(a.alt||w.word)}" draggable="false">`;};
  week.words.forEach(picture);const pool=week.wordPool||week.words;pool.forEach(picture);
  const icon=assetFor(headingIconKey);if(!icon?.path)throw new Error('A Phonics needs its native evergreen game icon.');
  const cues=new Map((week.audio||[]).map(c=>[c.letter,c]));
  if([...cues.values()].some(c=>c.kind!=='recorded-letter-name-and-classroom-sound'||c.syntheticFallbackAllowed!==false||c.notPureIsolatedPhoneme!==true))throw new Error('Phonics sound provenance is invalid.');
  const priorClass=document.body.classList.contains('m10-a-phonics-route');document.body.classList.add('m10-a-phonics-route');root.classList.add('m10-a-phonics');root.dataset.phonicsKind=kind;
  let disposed=false,epoch=0,voice=0,muted=false,recording=null,recordDone=null,widgetCleanup=()=>{},rewardCleanup=()=>{},dialog=null,dialogAction=null,successInert=[],successOverflow='',successFocus=null,abcShell=null,lastWord='',lastMazeLayout=-1,useTeachingBoard=true;
  const timers=new Map(),intervals=new Set(),observers=new Set(),particles=new Set();
  const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const live=()=>!disposed&&!document.hidden&&root.isConnected!==false;
  const quiet=()=>muted||abcShell?.muted;
  function stop(){voice++;safe(cancelSpeech);if(recording){root.dataset.phonicsCueState='cancelled';recording.onended=recording.onerror=null;safe(()=>recording.pause());safe(()=>recording.currentTime=0);recording=null;}const finish=recordDone;recordDone=null;finish?.(false);}
  function clearWork(){particles.forEach(p=>p.remove());particles.clear();effectNodes.forEach(n=>safe(()=>n.stop()));effectNodes.clear();for(const [id,resolve]of timers){clearTimeout(id);resolve?.(false);}timers.clear();for(const id of intervals)clearInterval(id);intervals.clear();}
  const later=(fn,ms)=>{const stamp=epoch,id=setTimeout(()=>{timers.delete(id);if(live()&&stamp===epoch)fn();},ms);timers.set(id,null);return id;};
  const wait=ms=>new Promise(resolve=>{const stamp=epoch,id=setTimeout(()=>{timers.delete(id);resolve(live()&&stamp===epoch);},ms);timers.set(id,resolve);});
  function say(text,after){if(!live()||quiet()||!text){after?.(false);return;}stop();const token=voice;safe(()=>speak(text,ok=>{if(live()&&token===voice)after?.(ok!==false);}));}
  function cue(letter){
   stop();if(!live()||quiet())return Promise.resolve(false);const record=cues.get(String(letter).toLowerCase());
   if(!record){feedback('A recorded sound cue is not available for this letter.');return Promise.resolve(false);}
   const token=voice;return new Promise(resolve=>{
    const audio=new Audio(url(record.path,record.sha256));recording=audio;root.dataset.phonicsCueLetter=record.letter;root.dataset.phonicsCueState='playing';let settled=false,timeout;
    const finish=ok=>{if(settled)return;settled=true;clearTimeout(timeout);timers.delete(timeout);if(recordDone===finish)recordDone=null;if(recording===audio)recording=null;audio.onended=audio.onerror=null;safe(()=>audio.pause());resolve(Boolean(ok&&live()&&token===voice));};recordDone=finish;
    audio.preload='auto';audio.volume=1;audio.onended=()=>{if(token===voice)root.dataset.phonicsCueState='ended';finish(true);};audio.onerror=()=>{if(live()&&token===voice){root.dataset.phonicsCueState='error';feedback('The recorded letter cue could not play. Try Listen again.');}finish(false);};timeout=setTimeout(()=>{if(token===voice)root.dataset.phonicsCueState='error';finish(false);},8000);timers.set(timeout,()=>finish(false));
    safe(()=>{const result=audio.play();result?.catch(()=>audio.onerror?.());});
   });
  }
  let effectContext=null;const effectNodes=new Set();
  function tone(right=true){if(!live()||quiet())return;safe(()=>{const C=window.AudioContext||window.webkitAudioContext;if(!C){window.gpFeedbackSounds?.[right?'correct':'wrong']?.();return;}effectContext??=new C();if(effectContext.state==='suspended')effectContext.resume();const now=effectContext.currentTime,notes=right==='win'?[523,659,784]:[right===false?220:right==='place'?520:right==='star'?880:660];notes.forEach((f,i)=>{const oscillator=effectContext.createOscillator(),gain=effectContext.createGain(),start=now+i*.13,duration=right==='win'?.22:right===false?.18:.12;oscillator.type=right===false?'sawtooth':right==='place'?'triangle':'sine';oscillator.frequency.setValueAtTime(f,start);gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(right===false?.07:.15,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);oscillator.connect(gain);gain.connect(effectContext.destination);effectNodes.add(oscillator);oscillator.onended=()=>{effectNodes.delete(oscillator);safe(()=>oscillator.disconnect());safe(()=>gain.disconnect());};oscillator.start(start);oscillator.stop(start+duration+.02);});});}
  function burst(target=root){if(!live()||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;const r=target.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;for(let i=0;i<20;i++){const p=document.createElement('i');p.className='ap-native-confetti';p.setAttribute('aria-hidden','true');p.style.left=x+'px';p.style.top=y+'px';p.style.background=['#ffd752','#12afa8','#ff6f61','#8266d4'][i%4];p.style.setProperty('--x',Math.cos(Math.PI*2*i/20)*160+'px');p.style.setProperty('--y',Math.sin(Math.PI*2*i/20)*160-60+'px');document.body.append(p);particles.add(p);later(()=>{p.remove();particles.delete(p);},800);}}
  function queuedCue(letter,previous,valid){if(!cues.has(String(letter).toLowerCase()))return previous;const next={done:false,promise:null},play=()=>live()&&valid()?cue(letter):Promise.resolve(false);next.promise=previous&&!previous.done?previous.promise.then(ok=>ok?play():false):play();next.promise.then(()=>{next.done=true;});return next;}
  function feedback(text,state=''){const f=q('[data-ap-feedback]');if(f){f.textContent=text;f.className='ap-feedback'+(state?' is-'+state:'');}else abcShell?.feedback(text,state);}
  function setProgress(total,current){const p=q('[data-ap-progress]');if(p){p.innerHTML=Array.from({length:total},(_,i)=>`<i class="${i<current?'done':i===current?'current':''}"></i>`).join('');p.setAttribute('aria-label',`${current} of ${total} complete`);}}
  function pickWord(){const choices=week.words.filter(w=>w.id!==lastWord),w=(choices.length?choices:week.words)[Math.floor(Math.random()*(choices.length||week.words.length))];lastWord=w.id;return w;}
  const display=w=>week.week%2?w.word[0].toUpperCase()+w.word.slice(1):w.word;
  function closeSuccess(){dialogAction=null;if(!dialog)return;dialog.onkeydown=null;dialog.querySelectorAll('button').forEach(b=>b.onclick=null);dialog.remove();dialog=null;successInert.forEach(({node,inert})=>node.inert=inert);successInert=[];document.body.style.overflow=successOverflow;if(successFocus?.isConnected)safe(()=>successFocus.focus({preventScroll:true}));successFocus=null;}
  function success(title,text,buttonText,action,keepRecordedCue=false){
   if(!live())return;if(keepRecordedCue)safe(cancelSpeech);else stop();closeSuccess();const stamp=epoch;successFocus=document.activeElement;successOverflow=document.body.style.overflow;successInert=[...document.body.children].map(node=>({node,inert:node.inert}));dialog=document.createElement('div');const arcadeFinish=['falling','basket','echo'].includes(kind);dialog.className='ap-success'+(arcadeFinish?' is-arcade':kind==='picture-match'?' is-picture':'');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','ap-success-title');dialog.innerHTML=`<section class="ap-success-card">${arcadeFinish?'<span class="ap-panel-medal" aria-hidden="true">🏆</span>'+(assetFor(week.guideImageKey)?'<img class="ap-native-guide" src="'+esc(url(assetFor(week.guideImageKey).path,assetFor(week.guideImageKey).sha256))+'" alt="GP Friends park ranger guide celebrating">':''):'<div class="ap-success-emoji" aria-hidden="true">🎉</div>'}<h2 id="ap-success-title">${esc(title)}</h2>${text?'<p>'+esc(text)+'</p>':''}<button type="button" class="ap-pill green">${esc(buttonText)}</button></section>`;document.body.append(dialog);successInert.forEach(({node})=>node.inert=true);document.body.style.overflow='hidden';
   const button=dialog.querySelector('button'),shown=dialog;button.setAttribute('data-no-click-sound','');if(arcadeFinish){tone('win');burst(dialog.querySelector('section'));}dialogAction=()=>{if(live()&&stamp===epoch){safe(rewardCleanup);rewardCleanup=()=>{};closeSuccess();action();safe(()=>q('button')?.focus({preventScroll:true}));}};button.onclick=dialogAction;dialog.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();button.focus();}else if(e.key==='Escape'){e.preventDefault();stop();}};safe(()=>button.focus());
   safe(()=>onComplete({kind,week:week.week,text}));
   // Month9's reward observer layers one reward over its DIV success frame.
   // Each layer snapshots/restores prior inert states; teardown reverses order.
   if(typeof onReward==='function')Promise.resolve().then(()=>{if(live()&&stamp===epoch&&dialog===shown){safe(rewardCleanup);rewardCleanup=onReward({title,returnFocus:button,kind,week:week.week,muted:Boolean(quiet())})||(()=>{});}});
  }
  function page(subtitle,body,toolbar=''){
   root.innerHTML=`<main class="ap-page"><header class="ap-heading"><h1><img src="${esc(url(icon.path,icon.sha256))}" alt="">${names[kind]}</h1><p>${esc(subtitle)}</p></header>${toolbar?`<div class="ap-toolbar">${toolbar}</div>`:''}${body}</main>`;all('button').forEach(b=>b.setAttribute('data-no-click-sound',''));
  }
  function reset(){if(!live())return;epoch++;stop();clearWork();safe(rewardCleanup);rewardCleanup=()=>{};closeSuccess();widgetCleanup();widgetCleanup=()=>{};delete root.dataset.complete;
   ({'find-letter':findLetter,'build-word':buildWord,'picture-match':pictureMatch,'letter-maze':letterMaze,falling,basket,echo,abc}[kind])();
  }
  function findLetter(){
   const stamp=epoch,target=week.target;let found=0,done=false;const distractors=shuffle([...'rFuTDbCIPaesnwkhgy'].filter(c=>c.toLowerCase()!==week.letter)).slice(0,9),sample=[target,'r','F','u',week.letter==='t'?'P':'T',target,'D',target,target,'b','C','I',target,'a',target],board=useTeachingBoard?sample:shuffle([...Array(6).fill(target),...distractors]);useTeachingBoard=false;
   page('Tap every matching letter to circle it!',`<div class="ap-find-instruction"><h2>Circle the letter: ${target}</h2><button class="ap-speaker" data-ap-cue="${week.letter}" aria-label="${esc(cues.get(week.letter)?.label||'Recorded sound unavailable')}" type="button">🔊</button></div><section class="ap-find-board"><div class="ap-letter-grid">${board.map((letter,i)=>`<button type="button" class="ap-letter" data-ap-letter="${i}" aria-label="Letter ${letter}">${letter}</button>`).join('')}</div></section><p class="ap-feedback" data-ap-feedback role="status" aria-live="polite"></p>`,`<button type="button" class="ap-pill orange" data-ap-reset>🔄 New Board</button>`);
   q('[data-ap-reset]').onclick=reset;q('[data-ap-cue]').onclick=()=>cue(week.letter);
   all('[data-ap-letter]').forEach(b=>b.onclick=()=>{if(!live()||stamp!==epoch||done||b.disabled)return;const letter=board[Number(b.dataset.apLetter)];if(cues.has(letter.toLowerCase()))void cue(letter);if(letter!==target){b.classList.add('is-wrong');tone(false);feedback('Look for '+target+'!','try');later(()=>b.classList.remove('is-wrong'),550);return;}b.disabled=true;b.classList.add('is-circled');found++;feedback(`Found ${found} / 6`);if(found===6){done=true;root.dataset.complete='true';success('You found every '+target+'!','','🔄 Play Again',reset,true);later(()=>tone('win'),350);}});
   widgetCleanup=()=>all('button').forEach(b=>b.onclick=null);
  }
  function buildWord(){
   const stamp=epoch,w=pickWord(),letters=[...display(w)],placed=letters.map(()=>null);let locked=false,dragId=null,pendingInitial=null,reviewVersion=0,wrongTimer=null,cueVersion=0;
   page('Drag or tap the letters to build the word!',`<section class="ap-word-board"><div class="ap-word-prompt"><p class="ap-spelling">${esc(display(w))}</p><div class="ap-word-picture">${picture(w)}</div><p>Build the word for this picture</p><button type="button" class="ap-pill" data-ap-word-listen>🔊 Hear the Word</button></div><div class="ap-slots" aria-label="Letter spaces">${letters.map((_,i)=>`<button type="button" class="ap-slot" data-ap-slot="${i}" aria-label="Letter space ${i+1}"></button>`).join('')}</div><p class="ap-bank-label">Letter bank</p><div class="ap-bank">${shuffle(letters.map((letter,i)=>({letter,i}))).map(t=>`<button type="button" class="ap-tile" draggable="true" data-ap-tile="${t.i}" aria-label="Letter ${t.letter}">${esc(t.letter)}</button>`).join('')}</div><p class="ap-feedback" data-ap-feedback role="status" aria-live="polite"></p></section>`,`<button type="button" class="ap-pill orange" data-ap-reset>🔄 New Word</button><button type="button" class="ap-pill blue" data-ap-clear>🧹 Clear</button>`);
   const usable=()=>live()&&stamp===epoch;function paint(){all('[data-ap-slot]').forEach((b,i)=>{b.textContent=placed[i]===null?'':letters[placed[i]];b.setAttribute('aria-label',placed[i]===null?'Letter space '+(i+1):'Remove letter '+letters[placed[i]]);});all('[data-ap-tile]').forEach(b=>{const used=placed.includes(Number(b.dataset.apTile));b.disabled=used;b.classList.toggle('is-used',used);b.draggable=!used;});}
   function clear(){if(!usable())return;reviewVersion++;cueVersion++;pendingInitial=null;stop();locked=false;if(wrongTimer!==null){clearTimeout(wrongTimer);timers.delete(wrongTimer);wrongTimer=null;}placed.fill(null);q('.ap-slots').classList.remove('is-wrong');all('[data-ap-slot]').forEach(b=>b.classList.remove('is-correct'));paint();feedback('');}
   async function review(){const version=++reviewVersion,initial=pendingInitial;if(initial&&!initial.done)await initial.promise;if(!usable()||version!==reviewVersion||!locked||placed.map(i=>letters[i]).join('')!==display(w))return;say(w.word,()=>{if(usable()&&version===reviewVersion&&locked)success('Great job!',display(w),'➡️ Next Word',reset);});}
   function put(id,index=placed.indexOf(null)){if(!usable()||locked||placed.includes(id)||index<0||placed[index]!==null)return;placed[index]=id;paint();tone('place');const cueStamp=cueVersion;pendingInitial=queuedCue(letters[id],pendingInitial,()=>usable()&&cueStamp===cueVersion);if(placed.every(x=>x!==null)){locked=true;const built=placed.map(i=>letters[i]).join('');if(built===display(w)){all('[data-ap-slot]').forEach(b=>b.classList.add('is-correct'));feedback('You built '+display(w)+'!','good');void review();}else{tone(false);q('.ap-slots').classList.add('is-wrong');feedback('Almost! Try again.','try');wrongTimer=later(()=>{wrongTimer=null;clear();},650);}}}
   q('[data-ap-reset]').onclick=reset;q('[data-ap-clear]').onclick=clear;q('[data-ap-word-listen]').onclick=()=>{if(locked&&placed.map(i=>letters[i]).join('')===display(w))void review();else{reviewVersion++;cueVersion++;pendingInitial=null;say(w.word);}};
   all('[data-ap-tile]').forEach(b=>{b.onclick=()=>put(Number(b.dataset.apTile));b.ondragstart=e=>{if(!usable()||locked)return;dragId=Number(b.dataset.apTile);b.classList.add('is-dragging');e.dataTransfer?.setData('text/plain',String(dragId));};b.ondragend=()=>{dragId=null;b.classList.remove('is-dragging');all('[data-ap-slot]').forEach(s=>s.classList.remove('is-drop-target'));};});
   all('[data-ap-slot]').forEach((b,i)=>{b.onclick=()=>{if(!usable()||locked)return;reviewVersion++;cueVersion++;pendingInitial=null;stop();placed[i]=null;paint();};b.ondragover=e=>{if(usable()&&!locked&&placed[i]===null){e.preventDefault();b.classList.add('is-drop-target');}};b.ondragleave=()=>b.classList.remove('is-drop-target');b.ondrop=e=>{e.preventDefault();b.classList.remove('is-drop-target');if(dragId!==null)put(dragId,i);dragId=null;};});
   widgetCleanup=()=>{reviewVersion++;cueVersion++;pendingInitial=null;dragId=null;wrongTimer=null;all('button').forEach(b=>b.onclick=b.ondragstart=b.ondragend=b.ondragover=b.ondragleave=b.ondrop=null);};widgetCleanup.suspend=()=>{reviewVersion++;cueVersion++;pendingInitial=null;dragId=null;wrongTimer=null;if(locked&&placed.map(i=>i===null?'':letters[i]).join('')!==display(w)){locked=false;q('.ap-slots').classList.remove('is-wrong');placed.fill(null);paint();feedback('Try the letters again.');}};
  }
  function pictureMatch(){
   const stamp=epoch,rounds=shuffle(week.words);let index=0,locked=false,reviewVersion=0;
   page('Listen to the sentence. Tap the matching picture!',`<section class="ap-match-board"><p class="ap-sentence-progress" data-ap-count></p><div class="ap-picture-choices" data-ap-choices></div><div class="ap-sentence-box"><p data-ap-sentence></p><button type="button" class="ap-speaker" data-ap-listen aria-label="Listen to the sentence">🔊</button></div><p class="ap-feedback" data-ap-feedback role="status" aria-live="polite"></p></section>`);
   const usable=()=>live()&&stamp===epoch;function review(){const current=index,version=++reviewVersion;say(rounds[index].sentence,()=>{if(usable()&&locked&&current===index)later(()=>{if(version===reviewVersion&&current===index)advance();},450);});}
   function advance(){if(!usable()||!locked)return;index++;if(index===rounds.length){root.dataset.complete='true';success('Great job!','You matched '+week.words.map(w=>w.word).join(', ')+'.','🔄 Try Again',reset);}else render();}
   function render(){locked=false;q('[data-ap-count]').textContent=`Sentence ${index+1} of 3`;q('[data-ap-sentence]').textContent=rounds[index].sentence;q('[data-ap-choices]').innerHTML=shuffle(week.words).map(w=>`<button type="button" class="ap-picture-choice" data-ap-choice="${esc(w.id)}" aria-label="Choose ${esc(w.word)}">${picture(w)}</button>`).join('');feedback('');all('[data-ap-choice]').forEach(b=>b.onclick=()=>{if(!usable()||locked)return;if(b.dataset.apChoice!==rounds[index].id){b.classList.add('is-wrong');tone(false);feedback('Try another picture.','try');later(()=>b.classList.remove('is-wrong'),550);return;}locked=true;b.classList.add('is-correct');all('[data-ap-choice]').forEach(b=>b.disabled=true);tone();feedback(rounds[index].sentence,'good');review();});say(rounds[index].sentence);}
   q('[data-ap-listen]').onclick=()=>locked?review():say(rounds[index].sentence);render();widgetCleanup=()=>all('button').forEach(b=>b.onclick=null);
  }
  function letterMaze(){
   const stamp=epoch,w=pickWord(),options=MAZE_LAYOUTS.map((_,i)=>i).filter(i=>i!==lastMazeLayout),layout=options[Math.floor(Math.random()*options.length)];lastMazeLayout=layout;
   const original=MAZE_LAYOUTS[layout].map(p=>[p.x,p.y]),points=original.map(p=>[...p]),intermediate=points.slice(1,-1).map((_,i)=>i+1),stars=intermediate.length<=3?intermediate:[intermediate[0],intermediate[Math.floor((intermediate.length-1)/2)],intermediate.at(-1)];let hit=0,progress=0,drag=null,done=false;
   page('Drag the letter '+week.target+' along the path to finish the word!',`<section class="ap-maze-board"><div class="ap-maze-prompt"><div class="ap-maze-picture">${picture(w)}</div><div><button type="button" class="ap-pill" data-ap-word-listen>🔊 Hear the Word</button><p>Follow the path and collect the stars!</p></div></div><div class="ap-maze-stage" data-ap-maze><svg viewBox="0 0 640 340" aria-hidden="true"><polyline class="ap-path-line" points="${points.map(p=>p.join(',')).join(' ')}"/><polyline class="ap-path-inner" points="${points.map(p=>p.join(',')).join(' ')}"/>${stars.map((n,i)=>`<text class="ap-maze-star" data-ap-star="${i}" x="${points[n][0]}" y="${points[n][1]}">★</text>`).join('')}</svg><div class="ap-maze-goal"><span class="ap-blank" data-ap-blank></span><span>${esc(w.word.slice(1).toLowerCase())}</span></div><button type="button" class="ap-maze-letter" data-ap-maze-letter aria-label="Follow the path with ${week.target}">${week.target}</button></div><p class="ap-feedback" data-ap-feedback role="status" aria-live="polite"></p></section>`,`<button type="button" class="ap-pill orange" data-ap-reset>🔄 New Word</button>`);
   root.dataset.phonicsMazeLayout=String(layout);const tile=q('[data-ap-maze-letter]'),stage=q('[data-ap-maze]'),goal=q('.ap-maze-goal'),usable=()=>live()&&stamp===epoch;
   const position=p=>{tile.style.left=p[0]/6.4+'%';tile.style.top=p[1]/3.4+'%';};position(points[0]);
   function review(){say(w.word,()=>{if(usable()&&done)success('You made the word!',display(w),'➡️ Next Word',reset);});}
   function finish(){if(!usable()||done||hit!==3)return;done=true;up();tile.hidden=true;q('[data-ap-blank]').textContent=week.target;feedback('You built '+w.word+'!','good');review();}
   function collect(p){const next=stars[hit];if(next!==undefined&&Math.hypot(p[0]-points[next][0],p[1]-points[next][1])<=42){q(`[data-ap-star="${hit}"]`).classList.add('is-hit');progress=next;hit++;tone('star');feedback(`Stars: ${hit} / 3`);}if(hit===3&&Math.hypot(p[0]-points.at(-1)[0],p[1]-points.at(-1)[1])<=42)finish();}
   function follow(e){if(!usable()||done)return;const r=stage.getBoundingClientRect(),p=[(e.clientX-r.left)*640/r.width,(e.clientY-r.top)*340/r.height],last=stars[hit]??points.length-1;let best=null;for(let i=progress;i<last;i++){const a=points[i],b=points[i+1],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1))),projected=[a[0]+dx*t,a[1]+dy*t],dist=Math.hypot(p[0]-projected[0],p[1]-projected[1]);if(!best||dist<best.dist)best={p:projected,dist};}if(!best||best.dist>42){feedback('Stay on the path and find the next star.','try');return;}position(best.p);collect(best.p);}
   function up(){const old=drag;drag=null;if(old!==null)safe(()=>tile.releasePointerCapture?.(old));tile.classList.remove('is-dragging');}
   tile.onpointerdown=e=>{if(!usable()||done||drag!==null||e.button>0||e.isPrimary===false)return;drag=e.pointerId;tile.classList.add('is-dragging');safe(()=>tile.setPointerCapture(e.pointerId));e.preventDefault();};tile.onpointermove=e=>{if(drag===e.pointerId)follow(e);};tile.onpointerup=tile.onpointercancel=tile.onlostpointercapture=e=>{if(drag===e.pointerId)up();};tile.onclick=e=>{if(!e.detail&&usable()&&!done){const p=points[stars[hit]??points.length-1];position(p);collect(p);}};
   function fitGoal(){if(!usable())return;up();const width=stage.clientWidth||stage.getBoundingClientRect().width,needed=goal.offsetWidth||goal.getBoundingClientRect().width,end=Math.min(original.at(-1)[0],(width-needed+24)/width*640);if(!(end>80))return;const minX=Math.min(...original.map(p=>p[0])),left=((tile.offsetWidth||64)/2+8)/width*640,scale=(end-left)/(original.at(-1)[0]-minX||1);points.forEach((p,i)=>p[0]=left+(original[i][0]-minX)*scale);all('.ap-maze-stage polyline').forEach(n=>n.setAttribute('points',points.map(p=>p.join(',')).join(' ')));stars.forEach((n,i)=>q(`[data-ap-star="${i}"]`).setAttribute('x',points[n][0]));goal.style.left=end/6.4+'%';goal.style.top=points.at(-1)[1]/3.4+'%';position(points[progress]);}
   fitGoal();let resize;if(typeof ResizeObserver==='function'){resize=new ResizeObserver(fitGoal);resize.observe(stage);observers.add(resize);}
   q('[data-ap-reset]').onclick=reset;q('[data-ap-word-listen]').onclick=()=>done?review():say(w.word);feedback('Drag '+week.target+' along the path and hit 3 stars!');widgetCleanup=()=>{up();resize?.disconnect();observers.delete(resize);delete root.dataset.phonicsMazeLayout;all('button').forEach(b=>b.onclick=b.onpointerdown=b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=null);};widgetCleanup.suspend=up;
  }
  function arcade(body){page('Level A · Week '+week.week+' · '+week.target+' phonics',`<section class="ap-arcade-board"><div class="ap-arcade-mission"><span aria-hidden="true">${{falling:'🪂',basket:'🧺',echo:'🥁'}[kind]}</span><p data-ap-mission-text>${{falling:'Tap the falling letters in the correct order.',basket:'Look at the picture. Put it with its first letter.',echo:'Hear the recorded letter cues. Tap the drums in the same order.'}[kind]}</p></div><div class="ap-progress" data-ap-progress></div><div class="ap-arcade-stage">${body}</div></section>`,`<button type="button" class="ap-pill blue" data-ap-instructions>🔊 Hear Instructions</button><button type="button" class="ap-pill green" data-ap-mute aria-label="${muted?'Turn sound on':'Mute sound'}">${muted?'🔇 Sound Off':'🔈 Sound On'}</button>`);q('[data-ap-instructions]').onclick=()=>{widgetCleanup.beforeInstructions?.();say(q('[data-ap-mission-text]').textContent,()=>widgetCleanup.afterInstructions?.());};q('[data-ap-mute]').onclick=e=>{muted=!muted;e.currentTarget.textContent=muted?'🔇 Sound Off':'🔈 Sound On';e.currentTarget.setAttribute('aria-label',muted?'Turn sound on':'Mute sound');if(muted){stop();widgetCleanup.onMute?.();}};}
  function falling(){
   const stamp=epoch,rounds=shuffle(week.words);let index=0,letter=0,running=false,tick=null,reviewVersion=0,finishing=false,pendingInitial=null,cueVersion=0;
   arcade(`<div class="ap-falling-layout"><div class="ap-falling-target"><article class="ap-picture-card"><button type="button" class="ap-speaker" data-ap-word-listen aria-label="Hear the word">🔊</button><div data-ap-picture></div><strong data-ap-word></strong></article><div class="ap-falling-slots" data-ap-falling-slots></div><p class="ap-feedback" data-ap-feedback role="status" aria-live="polite"></p></div><div class="ap-fall-zone" data-ap-zone><button type="button" class="ap-start" data-ap-start>▶ Start</button></div></div>`);
   const usable=()=>live()&&stamp===epoch;function halt(){running=false;if(tick){clearInterval(tick);intervals.delete(tick);tick=null;}}
   function show(){reviewVersion++;cueVersion++;pendingInitial=null;letter=0;finishing=false;all('.ap-falling-tile').forEach(n=>n.remove());const w=rounds[index];q('[data-ap-picture]').innerHTML=picture(w);q('[data-ap-word]').textContent=display(w);q('[data-ap-falling-slots]').style.setProperty('--slot-count',String(w.word.length));q('[data-ap-falling-slots]').innerHTML=[...display(w)].map(c=>`<span>${esc(c)}</span>`).join('');setProgress(3,index);feedback('Build '+display(w)+'.');}
   async function review(){const version=++reviewVersion,current=index,initial=pendingInitial;finishing=true;if(initial&&!initial.done)await initial.promise;if(!usable()||version!==reviewVersion||current!==index||!finishing)return;say(rounds[index].word,()=>{if(!usable()||version!==reviewVersion||current!==index)return;later(()=>{if(version!==reviewVersion||current!==index)return;index++;if(index===3){root.dataset.complete='true';success('Phonics Champion!','You caught every sound and built every word!','Play Again',reset);}else{show();start();}},600);});}
   function start(){if(!usable()||running)return;running=true;q('[data-ap-start]')?.remove();tick=setInterval(spawn,720);intervals.add(tick);spawn();}
   function spawn(){if(!usable()||!running)return;const w=rounds[index],letters=[...display(w)],expected=letters[letter],others=[...new Set(week.words.flatMap(w=>[...display(w)]).filter(c=>c.toLowerCase()!==expected.toLowerCase()))],character=Math.random()<.48||!others.length?expected:others[Math.floor(Math.random()*others.length)],tile=document.createElement('button');tile.type='button';tile.setAttribute('data-no-click-sound','');tile.className='ap-falling-tile';tile.textContent=character;tile.setAttribute('aria-label','Catch '+character);tile.style.left=3+Math.random()*80+'%';tile.style.setProperty('--speed',4.9+Math.random()*1.8+'s');tile.onanimationend=()=>tile.remove();tile.onclick=()=>{if(!usable()||!running||tile.disabled)return;tile.disabled=true;if(character.toLowerCase()!==letters[letter].toLowerCase()){const zr=q('[data-ap-zone]').getBoundingClientRect(),tr=tile.getBoundingClientRect();tile.style.top=tr.top-zr.top+'px';tone(false);tile.classList.add('is-wrong');feedback('Try another letter!','try');later(()=>tile.remove(),520);return;}all('[data-ap-falling-slots] span')[letter].classList.add('is-filled');letter++;tile.classList.add('is-correct');tone();burst(tile);later(()=>tile.remove(),300);feedback('Great catch!','good');const cueStamp=cueVersion,current=index;pendingInitial=queuedCue(character,pendingInitial,()=>usable()&&cueStamp===cueVersion&&current===index);if(letter===letters.length){halt();void review();}};q('[data-ap-zone]').append(tile);}
   show();q('[data-ap-start]').onclick=()=>{tone();say(q('[data-ap-mission-text]').textContent);start();};q('[data-ap-word-listen]').onclick=()=>{if(finishing)void review();else{reviewVersion++;cueVersion++;pendingInitial=null;say(rounds[index].word);}};widgetCleanup=()=>{halt();reviewVersion++;cueVersion++;pendingInitial=null;all('button').forEach(b=>b.onclick=b.onanimationend=null);};widgetCleanup.beforeInstructions=()=>{reviewVersion++;cueVersion++;pendingInitial=null;};widgetCleanup.onMute=()=>{reviewVersion++;cueVersion++;pendingInitial=null;if(finishing)void review();};widgetCleanup.afterInstructions=()=>{if(finishing)void review();};widgetCleanup.suspend=()=>{halt();reviewVersion++;cueVersion++;pendingInitial=null;all('.ap-falling-tile').forEach(n=>n.remove());const zone=q('[data-ap-zone]');if(!q('[data-ap-start]')){const b=document.createElement('button');b.type='button';b.className='ap-start';b.setAttribute('data-ap-start','');b.textContent='▶ Start';b.onclick=()=>finishing?review():start();zone.append(b);}};
  }
  function basket(){
   const stamp=epoch,ids=week.arcade?.basketWordIds||[],rounds=shuffle(pool.filter(w=>ids.includes(w.id)));if(rounds.length!==6)throw new Error('Sound Basket needs its reviewed six-word S/T contrast pool.');let index=0,locked=false,dragging=false,reviewVersion=0;
   arcade(`<div class="ap-basket-layout"><article class="ap-picture-card ap-sort-card" draggable="true" data-ap-sort><button type="button" class="ap-speaker" data-ap-word-listen aria-label="Hear the word">🔊</button><div data-ap-picture></div><strong data-ap-word></strong><small>Drag me or tap a basket!</small></article><div class="ap-basket-row">${['s','t'].map(letter=>`<div class="ap-basket-wrap"><button type="button" class="ap-speaker" data-ap-cue="${letter}" aria-label="${esc(cues.get(letter)?.label||'Recorded cue unavailable')}">🔊</button><div class="ap-collected" data-ap-collected="${letter}"></div><button type="button" class="ap-basket" data-ap-basket="${letter}"><span>${letter}</span><b>${letter.toUpperCase()} beginning</b></button></div>`).join('')}</div><p class="ap-feedback" data-ap-feedback role="status" aria-live="polite"></p></div>`);
   const usable=()=>live()&&stamp===epoch;function show(){locked=false;all('[data-ap-cue]').forEach(b=>b.disabled=false);const w=rounds[index];q('[data-ap-picture]').innerHTML=picture(w);q('[data-ap-word]').textContent=w.word;setProgress(6,index);feedback('Which beginning letter?');say(w.word);}
   function review(){const version=++reviewVersion,current=index;say(rounds[index].word,async()=>{if(!usable()||version!==reviewVersion||current!==index)return;await cue(rounds[index].initial);if(!usable()||version!==reviewVersion||current!==index)return;later(()=>{if(version!==reviewVersion||current!==index)return;index++;if(index===6){root.dataset.complete='true';success('Phonics Champion!','You sorted every picture by its phonics sound!','Play Again',reset);}else show();},500);});}
   function choose(letter){if(!usable()||locked)return;const w=rounds[index];if(letter!==w.initial){tone(false);feedback('Good try. Look and listen for '+w.initial.toUpperCase()+'.','try');void cue(w.initial);return;}locked=true;all('[data-ap-cue]').forEach(b=>b.disabled=true);tone();burst(q('[data-ap-basket="'+letter+'"]'));q(`[data-ap-collected="${letter}"]`).insertAdjacentHTML('beforeend',picture(w));feedback('Yes! '+w.word+' begins with '+letter.toUpperCase()+'.','good');review();}
   all('[data-ap-cue]').forEach(b=>b.onclick=()=>{if(!locked)void cue(b.dataset.apCue);});all('[data-ap-basket]').forEach(b=>{b.onclick=()=>choose(b.dataset.apBasket);b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();if(dragging)choose(b.dataset.apBasket);dragging=false;};});q('[data-ap-sort]').ondragstart=e=>{if(!usable()||locked)return;dragging=true;e.dataTransfer?.setData('text/plain','phonics-picture');};q('[data-ap-sort]').ondragend=()=>dragging=false;q('[data-ap-word-listen]').onclick=()=>locked?review():say(rounds[index].word);show();widgetCleanup=()=>{dragging=false;reviewVersion++;all('button').forEach(b=>b.onclick=b.ondragover=b.ondrop=null);q('[data-ap-sort]').ondragstart=q('[data-ap-sort]').ondragend=null;};widgetCleanup.onMute=widgetCleanup.afterInstructions=()=>{if(locked)review();};
  }
  function echo(){
   const stamp=epoch,lengths=week.arcade?.echoLengths||[2,3,3],patterns=lengths.map(n=>{const first=Math.random()<.5?'s':'t';return Array.from({length:n},(_,i)=>i%2?(first==='s'?'t':'s'):first);});let round=0,player=[],locked=true,sequence=0;
   arcade(`<div class="ap-echo"><div class="ap-echo-phase" data-ap-phase>Listen first</div><div class="ap-beats" data-ap-beats></div><div class="ap-listen-row"><button type="button" class="ap-start" data-ap-pattern>▶ Hear Pattern</button></div><div class="ap-sound-deck">${['s','t'].map(c=>`<button type="button" class="ap-sound-pad" data-ap-sound="${c}" aria-label="${esc(cues.get(c)?.label||'Recorded cue unavailable')}">${c}</button>`).join('')}</div><p class="ap-feedback" data-ap-feedback role="status" aria-live="polite"></p></div>`);
   const usable=token=>live()&&stamp===epoch&&(token===undefined||token===sequence);
   function show(){player=[];locked=true;setProgress(3,round);q('[data-ap-beats]').innerHTML=patterns[round].map(()=>'<span>?</span>').join('');q('[data-ap-phase]').textContent='Listen first';feedback('Hear the whole recorded letter-name and sound pattern.');}
   async function play(){if(!usable())return;const token=++sequence;locked=true;player=[];stop();all('[data-ap-sound]').forEach(b=>b.classList.remove('is-flash'));q('[data-ap-phase]').textContent='Listen carefully';const beats=all('[data-ap-beats] span');beats.forEach(b=>{b.textContent='?';b.classList.remove('is-done');});for(let i=0;i<patterns[round].length;i++){if(!usable(token))return;const letter=patterns[round][i],pad=q(`[data-ap-sound="${letter}"]`);pad.classList.add('is-flash');beats[i].textContent=letter;beats[i].classList.add('is-done');const ok=await cue(letter);if(!usable(token))return;pad.classList.remove('is-flash');if(!ok){q('[data-ap-phase]').textContent='Try Hear Pattern again';feedback('Recorded sound did not finish. No synthetic sound was substituted.','try');return;}if(!await wait(170)||!usable(token))return;}if(!await wait(300)||!usable(token))return;beats.forEach(b=>{b.textContent='?';b.classList.remove('is-done');});locked=false;q('[data-ap-phase]').textContent='Your turn!';feedback('Echo the same recorded cue pattern.');}
   q('[data-ap-pattern]').onclick=play;all('[data-ap-sound]').forEach(b=>b.onclick=async()=>{if(!usable()||locked)return;const token=sequence,letter=b.dataset.apSound,played=cue(letter);b.classList.add('is-flash');later(()=>b.classList.remove('is-flash'),320);if(letter!==patterns[round][player.length]){locked=true;tone(false);feedback('Almost! Listen one more time.','try');await played;if(usable(token))later(play,650);return;}player.push(letter);const beat=all('[data-ap-beats] span')[player.length-1];beat.textContent=letter;beat.classList.add('is-done');if(player.length===patterns[round].length){locked=true;const ok=await played;if(!usable(token))return;if(!ok){q('[data-ap-phase]').textContent='Try Hear Pattern again';feedback('Recorded sound did not finish. Hear the pattern again.','try');return;}tone();burst(q('.ap-sound-deck'));feedback('Perfect echo!','good');later(()=>{round++;if(round===3){root.dataset.complete='true';success('Phonics Champion!','You echoed every phonics rhythm!','Play Again',reset);}else{show();later(play,450);}},900);}});show();widgetCleanup=()=>{sequence++;locked=true;all('button').forEach(b=>b.onclick=null);};widgetCleanup.suspend=()=>{sequence++;locked=true;all('[data-ap-sound]').forEach(b=>b.classList.remove('is-flash'));q('[data-ap-phase]').textContent='Listen first';};
  }
  function abc(){
   if(!window.M10AAdventures?.createShell)throw new Error('The native ABC adventure shell is missing.');
   const stamp=epoch,letters=week.alphabetReview?.letters,contour=week.abcContour;
   if(letters!=='ABCDEFGHIJKLMNOPQRSTUVWXYZ'||week.alphabetReview.stages?.join('')!==letters)throw new Error('ABC needs the exact source alphabet review.');
   const art=assetFor(contour?.imageKey);if(!contour||contour.pictureVisibleFromStart!==true||contour.points?.length!==13||contour.segments?.length!==13||!art||art.sha256!==contour.imageSha256)throw new Error('ABC needs its reviewed source-picture contour.');
   const background=assetFor(contour.backgroundImageKey);if(!background||background.sha256!==contour.backgroundImageSha256||contour.backgroundFit!=='contain'||!contour.outlineBounds?.width)throw new Error('ABC needs its reviewed, fully contained park setting.');
   let count=0,drag=null,done=false,board=null,resize=null,boardVersion=0,labelNodes=[];
   const usable=()=>live()&&stamp===epoch;
   if(!abcShell){abcShell=window.M10AAdventures.createShell({root,kind:'abc',title:'ABC Connect',world:'phonics-games',week:week.week,onReturn:()=>onReturn('phonics-games'),onRestart:reset,onListen:()=>say(abcShell.prompt.textContent+'. '+abcShell.instruction.textContent),onSoundChange:m=>{muted=m;if(m)stop();}});q('.aadv-badge').textContent='Phonics';
    // Actual Month9 Weeks2–4 use the compact topbar/play-card variant.
    if(week.week>1){root.classList.add('ap-abc-compact');const top=q('.aadv-top'),heading=q('.aadv-heading'),title=q('h1'),back=q('[data-aa-back]'),sound=q('[data-aa-sound]'),restart=q('[data-aa-restart]'),context=document.createElement('div'),finishActions=document.createElement('div');context.className='ap-abc-week-title';context.innerHTML='<p>Level A · Week '+week.week+'</p>';context.append(title);back.textContent='←';back.setAttribute('aria-label','Back to Phonics games');restart.textContent='↻';restart.setAttribute('aria-label','Restart activity');top.replaceChildren(back,context,sound,restart);heading.hidden=true;finishActions.className='ap-abc-finish-actions';finishActions.append(q('[data-aa-progress]'));finishActions.append(q('[data-aa-next]'));q('.aadv-footer').append(finishActions);q('[data-aa-next]').textContent='Great job! ★';}
   }
   abcShell.complete(null);if(week.week>1)q('[data-aa-next]').textContent='Great job! ★';root.classList.add('ap-abc');all('button').forEach(b=>b.setAttribute('data-no-click-sound',''));abcShell.prompt.textContent='Finish the '+contour.word+' outline!';abcShell.instruction.textContent='Join A to Z in two stages. Tap the dots or slide around the picture.';abcShell.progress('0 / 26','0 of 26 alphabet dots connected');
   // Colored source PNG is visible from the first frame. Each connection adds
   // its real alpha-derived contour segment; no generic badge or picture reveal.
   const points=contour.points,cw=contour.canvasWidth,ch=contour.canvasHeight;
   root.dataset.abcPicture=contour.word;
   function up(){const old=drag;drag=null;if(old!==null&&board)safe(()=>board.releasePointerCapture?.(old));}
   function clearBoard(){up();labelNodes.forEach(n=>n.remove());labelNodes=[];root.classList.remove('ap-abc-landscape');if(board){board.onpointerdown=board.onpointermove=board.onpointerup=board.onpointercancel=board.onlostpointercapture=null;board.querySelectorAll('button').forEach(b=>b.onclick=null);}resize?.disconnect();observers.delete(resize);resize=null;}
   function render(offset){
    clearBoard();const version=++boardVersion;
    abcShell.stage.innerHTML=`<div class="ap-abc-game"><div class="ap-abc-heading"><span>✏️ Connect and discover</span><b>${offset?'N–Z':'A–M'}</b></div><div class="ap-abc-area" data-ap-abc-area><div class="ap-abc-board ap-contour-board" data-ap-abc-board><svg viewBox="0 0 ${cw} ${ch}" aria-hidden="true"><image class="ap-abc-source-picture" href="${esc(url(art.path,art.sha256))}" x="${contour.imageRect.x}" y="${contour.imageRect.y}" width="${contour.imageRect.width}" height="${contour.imageRect.height}"/><path class="ap-abc-prior-outline" d="${offset?esc(contour.segments.join(' ')):''}" vector-effect="non-scaling-stroke"/><path class="ap-abc-line" data-ap-abc-line d="" vector-effect="non-scaling-stroke"/></svg>${points.map((p,i)=>`<button type="button" class="ap-dot ${i===0?'is-next':''} ${p[1]/ch<.15?'label-below':''}" data-ap-dot="${offset+i}" aria-label="Dot ${letters[offset+i]}" style="left:${p[0]/cw*100}%;top:${p[1]/ch*100}%"><span>${letters[offset+i]}</span><i></i></button>`).join('')}</div></div><p class="ap-abc-hint" data-ap-hint role="status">${offset?'Next: N':'Start at A'}</p></div>`;
    board=q('[data-ap-abc-board]');const area=q('[data-ap-abc-area]'),game=q('.ap-abc-game'),heading=q('.ap-abc-heading'),hint=q('[data-ap-hint]'),rail=q('.aadv-mission-copy');labelNodes=[heading,hint];
    area.style.backgroundImage=`url("${url(background.path,background.sha256)}")`;area.style.backgroundSize='contain';area.style.backgroundPosition='center';area.style.backgroundRepeat='no-repeat';
    function fit(){if(!usable()||version!==boardVersion)return;up();const short=Boolean(window.matchMedia?.('(min-width:601px) and (max-height:520px)').matches);root.classList.toggle('ap-abc-landscape',short);if(short&&rail&&heading.parentElement!==rail){rail.append(heading);rail.append(hint);}else if(!short&&heading.parentElement&&heading.parentElement!==game){game.insertBefore(heading,area);game.append(hint);}const r=area.getBoundingClientRect(),availableWidth=(area.clientWidth||r.width)-6,availableHeight=(area.clientHeight||r.height)-6;let minimum=Infinity;for(let i=0;i<13;i++)for(let j=i+1;j<13;j++)minimum=Math.min(minimum,Math.max(Math.abs(points[i][0]-points[j][0]),Math.abs(points[i][1]-points[j][1])));const containedBackgroundWidth=Math.min(availableWidth,availableHeight*contour.backgroundWidth/contour.backgroundHeight),scale=Math.max(44.5/minimum,Math.min(600/cw,650/ch,availableWidth/cw,availableHeight/ch,containedBackgroundWidth*.8/contour.outlineBounds.width));if(scale>0){board.style.width=cw*scale+'px';board.style.height=ch*scale+'px';area.classList.toggle('needs-scroll',cw*scale>availableWidth+.5||ch*scale>availableHeight+.5);}}
    fit();if(typeof ResizeObserver==='function'){resize=new ResizeObserver(fit);resize.observe(area);observers.add(resize);}
    function choose(b){
     if(!usable()||version!==boardVersion||done||!b)return;const i=Number(b.dataset.apDot);
     if(i<count){say('Letter '+letters[i]);return;}
     if(i!==count){tone(false);b.classList.add('is-wrong');feedback('Find letter '+letters[count]+' next.','try');later(()=>b.classList.remove('is-wrong'),500);return;}
     b.classList.remove('is-next');b.classList.add('is-joined');b.setAttribute('aria-label','Dot '+letters[i]+', connected');count++;q('[data-ap-abc-line]').setAttribute('d',contour.segments.slice(0,count-offset-1).join(' '));abcShell.progress(count+' / 26',count+' of 26 alphabet dots connected');tone();
     if(count===26){done=true;up();q('[data-ap-abc-line]').setAttribute('d',contour.segments.join(' '));board.classList.add('is-complete');q('[data-ap-hint]').textContent='You outlined the '+contour.word+'!';const message='You connected A to Z and outlined the '+contour.word+'!';feedback(message,'good');root.dataset.complete='true';say(message);abcShell.complete(()=>{if(usable()){safe(rewardCleanup);rewardCleanup=onReward?.({title:'Great job!',returnFocus:q('[data-aa-next]'),kind,week:week.week,muted:Boolean(quiet())})||(()=>{});}},{label:week.week>1?'Great job! ★':'Celebrate! ✦'});safe(()=>onComplete({kind,week:week.week,total:26}));}
     else if(count===13){render(13);feedback('A to M complete. Continue with N.');say('Letter M. Find letter N next.');}
     else{q(`[data-ap-dot="${count}"]`).classList.add('is-next');q('[data-ap-hint]').textContent='Next: '+letters[count];feedback('Find letter '+letters[count]+' next.');say('Letter '+letters[i]+'. Find letter '+letters[count]+' next.');}
    }
    board.onpointerdown=e=>{if(!usable()||done||drag!==null||e.button>0||e.isPrimary===false)return;const b=e.target.closest?.('[data-ap-dot]');if(!b)return;drag=e.pointerId;safe(()=>board.setPointerCapture(e.pointerId));choose(b);e.preventDefault();};
    board.onpointermove=e=>{if(!usable()||version!==boardVersion||done||drag!==e.pointerId)return;const next=q(`[data-ap-dot="${count}"]`),r=next?.getBoundingClientRect();if(r&&e.clientX>=r.left-4&&e.clientX<=r.right+4&&e.clientY>=r.top-4&&e.clientY<=r.bottom+4)choose(next);};
    board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{if(drag===e.pointerId)up();};board.querySelectorAll('[data-ap-dot]').forEach(b=>{b.setAttribute('data-no-click-sound','');b.onclick=e=>{if(!e.detail)choose(b);};});
   }
   render(0);feedback('Start with A.');widgetCleanup=clearBoard;widgetCleanup.suspend=up;
  }
  const hidden=()=>{if(document.hidden){stop();clearWork();safe(rewardCleanup);rewardCleanup=()=>{};widgetCleanup.suspend?.();}};
  function dispose(){if(disposed)return;disposed=true;epoch++;stop();clearWork();safe(rewardCleanup);closeSuccess();widgetCleanup();abcShell?.dispose();safe(()=>effectContext?.close());document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',dispose);root.classList.remove('m10-a-phonics','ap-abc','ap-abc-compact','ap-abc-landscape');delete root.dataset.phonicsKind;delete root.dataset.complete;delete root.dataset.phonicsCueLetter;delete root.dataset.phonicsCueState;delete root.dataset.abcPicture;if(!priorClass)document.body.classList.remove('m10-a-phonics-route');}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',dispose);reset();return dispose;
 }
 window.M10APhonics={mount};
})();
