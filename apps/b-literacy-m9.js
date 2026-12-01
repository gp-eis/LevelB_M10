/* Month9 B controls with actual Month10 Active Literacy picture choices and
 * complete Writing rows. No previous-month curriculum or fabricated padding. */
(() => {
  'use strict';
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function validate(page) {
    if(!page||!['picture-match','trace-say'].includes(page.type)||!page.id||!page.source||page.source.bookId!=='m10-b-active-literacy')throw new TypeError('B Literacy requires a current-book activity.');
    if(page.type==='picture-match'&&(!Array.isArray(page.rows)||page.rows.length!==2||page.rows.some(row=>!row.id||!row.label||!Array.isArray(row.choices)||row.choices.length!==2||row.choices.filter(c=>c.correct===true).length!==1||row.choices.some(c=>!c.id||!c.imageKey||!c.label))))throw new TypeError('B matching requires the two source picture choices for each of two rows.');
    if(page.type==='trace-say'&&(!Array.isArray(page.targets)||!page.targets.length||page.targets.some(t=>!t.imageKey||!t.sentence||t.textStatus!=='source-exact')))throw new TypeError('B writing requires every exact source sentence and picture.');
    return true;
  }
  function mount({root,page,lesson,assets,base,speak,mute=()=>{},onComplete=()=>{},onReward=()=>{},onRecordingChange=()=>{},onRecordStart=mute,muteForRecordingPlayback=mute}) {
    validate(page);
    if(!root||lesson?.level!=='B'||typeof speak!=='function'||!assets?.get)throw new TypeError('B Literacy requires its local root, lesson, pictures and listening adapter.');
    let disposed=false,voice=0,rewardTimer=null,disposeTrace=()=>{},disposeVoice=()=>{},complete=false;
    const handlers=[],q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)];
    const bind=(node,event,fn)=>{if(!node)return;node[event]=(...args)=>{if(!disposed)fn(...args);};handlers.push([node,event]);};
    const image=(key,alt,extra='')=>{
      const asset=assets.get(key);if(!asset?.path)throw new Error('Missing source B Literacy picture: '+key);
      const path=String(asset.path).replace(/^apps\//,'');
      return `<img src="${esc(new URL(path,base).href)}" alt="${esc(alt)}" ${extra}>`;
    };
    const stop=()=>{voice++;clearTimeout(rewardTimer);rewardTimer=null;mute();qa('.is-speaking').forEach(node=>{node.classList.remove('is-speaking');node.removeAttribute('aria-busy');});};
    const live=()=>!disposed&&!document.hidden&&root.isConnected!==false;
    function say(text,button,ended=()=>{}) {
      if(!live())return;stop();const token=voice;let settled=false;
      button?.classList.add('is-speaking');button?.setAttribute('aria-busy','true');
      const done=ok=>{if(settled)return;settled=true;if(!live()||token!==voice)return;button?.classList.remove('is-speaking');button?.removeAttribute('aria-busy');ended(ok===true);};
      try{speak(text,done);}catch(_){done(false);}
    }
    root.classList.add('m10-b-literacy');root.dataset.sourceBook=page.source.bookId;root.dataset.sourcePdfPage=String(page.source.pdfPage);root.dataset.activityId=page.id;
    if(page.type==='picture-match') {
      const solved=new Set(),heard=new Set(),orders=page.rows.map(row=>Math.random()<.5?[...row.choices]:[...row.choices].reverse());
      root.innerHTML=`<section class="card match-activity" id="lesson-focus"><h2>🌈 Find the picture!</h2><p class="instruction">Pick a picture. Win a star! ⭐</p><div class="match-star-track" aria-label="Collect two stars">${page.rows.map(()=>'<span data-match-star aria-hidden="true">☆</span>').join('')}</div>${page.rows.map((row,index)=>`<section class="match-row m10-match-row" data-match-row="${index}"><div class="match-prompt"><h3>${esc(row.label)}</h3><button class="match-listen" type="button" data-match-listen="${index}" data-no-click-sound aria-label="Listen to ${esc(row.label)}"><span aria-hidden="true">🔊</span><span>Listen</span></button></div><div class="picture-choices">${orders[index].map((choice,n)=>`<button class="picture-choice" data-match-choice="${esc(choice.id)}" data-row="${index}" type="button" aria-label="Choose picture ${n+1}: ${esc(choice.label)}" data-no-click-sound>${image(choice.imageKey,choice.label)}<span class="answer-mark" aria-hidden="true"></span></button>`).join('')}</div><p class="match-feedback" role="status" aria-live="polite">Choose the matching picture.</p><p class="match-audio-status" data-match-audio-status role="status" aria-live="polite" hidden></p></section>`).join('')}<p class="activity-result" role="status" aria-live="polite"></p><button class="reset-button" type="button" data-reset-matches>🎲 Play again!</button></section>`;
      const rows=qa('[data-match-row]'),result=q('.activity-result');
      function audioStatus(index,ok) {const status=rows[index].querySelector('[data-match-audio-status]');status.hidden=ok;status.textContent=ok?'':'Could not play the word. Tap Listen to try again.';}
      function finishWhenReady() {
        if(complete||solved.size!==page.rows.length)return;
        clearTimeout(rewardTimer);const token=voice;
        rewardTimer=setTimeout(()=>{rewardTimer=null;if(!live()||token!==voice||complete)return;complete=true;onComplete(true);onReward();},850);
      }
      function play(index,text,button,isTarget=false) {
        say(text,button,ok=>{audioStatus(index,ok);if(ok&&isTarget&&solved.has(index))heard.add(index);if(ok)finishWhenReady();});
      }
      qa('[data-match-listen]').forEach(button=>bind(button,'onclick',()=>{const index=Number(button.dataset.matchListen);play(index,page.rows[index].label,button,true);}));
      qa('[data-match-choice]').forEach(button=>bind(button,'onclick',()=>{
        const index=Number(button.dataset.row),row=page.rows[index],choice=row.choices.find(c=>c.id===button.dataset.matchChoice),host=rows[index];
        if(!choice)return;
        if(solved.has(index)){play(index,choice.label,button,choice.correct);return;}
        host.querySelectorAll('.picture-choice').forEach(node=>{node.classList.remove('is-wrong');node.querySelector('.answer-mark').textContent='';});
        button.classList.add(choice.correct?'is-correct':'is-wrong');button.querySelector('.answer-mark').textContent=choice.correct?'✓':'×';
        host.querySelector('.match-feedback').textContent=choice.correct?'Yes! That’s right!':'Try the other picture.';
        if(choice.correct){solved.add(index);host.dataset.solved='true';button.setAttribute('aria-pressed','true');const star=qa('[data-match-star]')[index];star.classList.add('is-earned');star.textContent='⭐';
          if(solved.size===page.rows.length){result.textContent='⭐ Great job! You found both pictures.';result.classList.add('celebrate');}}
        say(choice.label,button,ok=>{audioStatus(index,ok);if(ok){window.gpFeedbackSounds?.[choice.correct?'correct':'wrong']?.();if(choice.correct)heard.add(index);finishWhenReady();}});
      }));
      bind(q('[data-reset-matches]'),'onclick',()=>{
        stop();solved.clear();heard.clear();complete=false;onComplete(false);
        rows.forEach((row,index)=>{delete row.dataset.solved;row.querySelector('.match-feedback').textContent='Choose the matching picture.';const status=row.querySelector('[data-match-audio-status]');status.hidden=true;status.textContent='';const choices=[...row.querySelectorAll('.picture-choice')].reverse();choices.forEach((button,n)=>{button.classList.remove('is-correct','is-wrong');button.removeAttribute('aria-pressed');button.querySelector('.answer-mark').textContent='';const definition=page.rows[index].choices.find(c=>c.id===button.dataset.matchChoice);button.setAttribute('aria-label',`Choose picture ${n+1}: ${definition.label}`);row.querySelector('.picture-choices').append(button);});});
        qa('[data-match-star]').forEach(star=>{star.classList.remove('is-earned');star.textContent='☆';});result.textContent='';result.classList.remove('celebrate');
      });
      onComplete(false);
    } else {
      if(!window.M10LiteracyTracing||!window.M10ARowRecording)throw new Error('B Literacy needs the native tracing and row recording components.');
      root.innerHTML=`<section class="card writing-activity source-pairs" id="lesson-focus"><h2>✏️ Trace &amp; say!</h2><p class="instruction">Trace it. Hear it. Say it! ⭐</p><div class="writing-layout sentence-pairs">${window.M10LiteracyTracing.rowsHTML(page.targets,image)}</div><p class="note">Follow the letters and tap Go! 🌟</p><button class="primary" type="button" data-writing-done>I’ve finished practicing</button><p class="activity-result" role="status" aria-live="polite"></p></section>`;
      const body=q('#lesson-focus');
      disposeTrace=window.M10LiteracyTracing.mount({root:body,lessonId:lesson.id,page:page.page,mute,onComplete:done=>{if(!disposed){complete=!!done;onComplete(complete);}},onReward:()=>{if(live())onReward();}});
      disposeVoice=window.M10ARowRecording.mount({root:body,rows:page.targets.map((target,index)=>({id:String(index),text:target.sentence})),speak,mute:muteForRecordingPlayback,onRecordStart,onRecordingChange});
    }
    const visibility=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',visibility);
    const cleanup=()=>{if(disposed)return;disposed=true;stop();disposeVoice();disposeTrace();handlers.forEach(([node,event])=>node[event]=null);document.removeEventListener('visibilitychange',visibility);root.classList.remove('m10-b-literacy');};
    return cleanup;
  }
  window.M10BLiteracy={mount,validate};
})();
