/* Whole K10 grammar groups remain outside the native fixed flip-card frame.
 * This adapter does not touch its flip/shuffle/source controls or Speech deck. */
(() => {
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function lessonView(lesson){
    if(lesson?.level!=='C'||lesson.week!==4||!lesson.cards?.some(c=>c.sourceSentences?.length>1))return lesson;
    return {...lesson,cards:lesson.cards.map(card=>card.sourceSentences?.length>1?{...card,sentence:card.sourceSentences[0],sourceSentences:[...card.sourceSentences]}:{...card})};
  }
  function mount({host,cardRoot,lesson,speak,mute=()=>{}}){
    if(!host||!cardRoot||typeof speak!=='function')throw new TypeError('Grammar models need their own host, native card root and listening adapter.');
    host.hidden=true;host.innerHTML='';
    if(lesson?.level!=='C'||lesson.week!==4)return()=>{host.hidden=true;host.innerHTML='';};
    const cards=new Map((lesson.cards||[]).filter(c=>c.sourceSentences?.length>1).map(c=>[c.id,c]));
    let disposed=false,signature=null,version=0;const handlers=[];
    const live=()=>!disposed&&!document.hidden&&host.isConnected!==false&&cardRoot.isConnected!==false;
    const rows=()=>[...host.querySelectorAll('[data-cels-grammar-model]')];
    function stop(){version++;mute();rows().forEach(row=>{row.classList.remove('is-listening');row.querySelector('button')?.removeAttribute('aria-busy');});}
    function clearHandlers(){handlers.forEach(b=>b.onclick=null);handlers.length=0;}
    function render(){
      if(disposed)return;
      const source=cardRoot.dataset.flashcardSource,id=cardRoot.dataset.cardId,card=source==='literacy'?cards.get(id):null;
      const next=card?JSON.stringify([source,id,card.sourceSentences]):'hidden';if(next===signature)return;
      signature=next;stop();clearHandlers();
      if(!card){host.hidden=true;host.innerHTML='';return;}
      host.hidden=false;host.dataset.cardId=card.id;
      host.innerHTML=`<section class="card c-els-card-models"><h2>Grammar models</h2>${card.sourceSentences.map((text,i)=>`<section class="c-els-model-row" data-cels-grammar-model="${i}"><p>${esc(text)}</p><button type="button" class="reset-button" data-cels-grammar-model-listen="${i}" aria-label="Listen to ${esc(text)}">🔊 Listen</button></section>`).join('')}<p class="c-els-model-status" role="status" aria-live="polite" data-cels-model-status></p></section>`;
      [...host.querySelectorAll('[data-cels-grammar-model-listen]')].forEach(button=>{
        button.onclick=()=>{
          if(!live()||host.hidden)return;stop();const token=version,at=Number(button.dataset.celsGrammarModelListen),row=rows()[at],status=host.querySelector('[data-cels-model-status]');let settled=false;
          row.classList.add('is-listening');button.setAttribute('aria-busy','true');status.textContent='Listening…';
          const done=ok=>{if(settled)return;settled=true;if(!live()||host.hidden||token!==version)return;row.classList.remove('is-listening');button.removeAttribute('aria-busy');status.textContent=ok===true?'Well done! Listen to another model.':'Tap Listen to try again.';};
          try{speak(card.sourceSentences[at],done);}catch(_){done(false);}
        };handlers.push(button);
      });
    }
    const observer=new MutationObserver(render);observer.observe(cardRoot,{attributes:true,attributeFilter:['data-card-id','data-flashcard-source']});
    const visibility=()=>{if(document.hidden){stop();const status=host.querySelector('[data-cels-model-status]');if(status)status.textContent='Tap Listen to hear a model.';}};
    document.addEventListener('visibilitychange',visibility);render();
    return()=>{if(disposed)return;disposed=true;observer.disconnect();stop();clearHandlers();document.removeEventListener('visibilitychange',visibility);host.hidden=true;host.innerHTML='';};
  }
  window.M10CELSCardModels={lessonView,mount};
})();
