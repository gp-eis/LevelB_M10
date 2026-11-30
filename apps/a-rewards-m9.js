/* Native Month9 A reward shell and its evergreen approved completion movie.
 * The local A preview configures the verified generic film, not lesson media. */
(() => {
  'use strict';
  let active=null,clipURL=null;
  const safe=fn=>{try{return fn?.();}catch{}};
  function configure(options={}){clipURL=typeof options.clipURL==='string'&&options.clipURL?options.clipURL:null;}
  function show({cancelSpeech=()=>window.speechSynthesis?.cancel(),returnFocus,muted=false}={}){
    active?.();safe(cancelSpeech);
    const focusBefore=returnFocus||document.activeElement,modal=document.createElement('div');
    modal.className='reward-modal m10-a-reward';
    modal.innerHTML='<section class="reward-dialog" role="dialog" aria-modal="true" aria-label="Great job celebration"><button type="button" class="reward-close" aria-label="Close celebration">×</button><h2>🌟 Great job!</h2>'+(clipURL?'<video data-stream-lesson playsinline preload="metadata" aria-label="Good-job celebration"></video>':'')+'<p class="reward-fallback" role="status">⭐ You did it! ⭐</p><button type="button" class="reward-replay">▶ Play again</button><button type="button" class="reward-done">Keep going! ➜</button></section>';
    const siblings=[...document.body.children].map(element=>({element,inert:element.inert})),oldOverflow=document.body.style.overflow;
    let disposed=false,playVersion=0;document.body.append(modal);siblings.forEach(({element})=>element.inert=true);document.body.style.overflow='hidden';
    const video=modal.querySelector('video'),fallback=modal.querySelector('.reward-fallback');
    const failed=()=>{if(!disposed){if(video)video.hidden=true;fallback.hidden=false;}};
    function play(){if(disposed)return;safe(cancelSpeech);const version=++playVersion;if(!video||typeof video.play!=='function'){failed();return;}video.hidden=false;fallback.hidden=true;video.currentTime=0;const started=safe(()=>video.play());started?.catch?.(()=>{if(version===playVersion)failed();});}
    if(video){window.GPStreamMedia.setVideoSource(video,clipURL);video.muted=!!muted;video.onplaying=()=>{if(!disposed){video.hidden=false;fallback.hidden=true;}};video.onerror=failed;}
    function close(restore=true){if(disposed)return;disposed=true;playVersion++;safe(cancelSpeech);if(video){safe(()=>video.pause());video.onplaying=video.onerror=null;window.GPStreamMedia.destroyVideo(video);}document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',leave);modal.onclick=modal.onkeydown=null;modal.querySelectorAll('button').forEach(b=>b.onclick=null);modal.remove();siblings.forEach(({element,inert})=>element.inert=inert);document.body.style.overflow=oldOverflow;if(active===dispose)active=null;if(restore&&focusBefore?.isConnected!==false)safe(()=>focusBefore?.focus({preventScroll:true}));}
    const dispose=()=>close(false),hidden=()=>{if(document.hidden)close(false);},leave=()=>close(false);
    modal.querySelector('.reward-close').onclick=()=>close();modal.querySelector('.reward-done').onclick=()=>close();
    modal.querySelector('.reward-replay').onclick=play;
    modal.onclick=event=>{if(event.target===modal)close();};
    modal.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();close();return;}if(event.key!=='Tab')return;const buttons=[...modal.querySelectorAll('button')];if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1).focus();}else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0].focus();}};
    document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',leave);active=dispose;modal.querySelector('.reward-close').focus();if(!safe(()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))play();else failed();return dispose;
  }
  function coordinator({root,cancelSpeech,isSpeaking=()=>false,isRecording=()=>false,delay=850}){
    let disposed=false,complete=false,shown=false,timer=null,reward=()=>{};
    const cancel=()=>{clearTimeout(timer);timer=null;};
    const valid=()=>!disposed&&root?.isConnected!==false&&!document.hidden&&complete;
    function wait(){cancel();if(!valid())return;if(isSpeaking()||isRecording()){timer=setTimeout(wait,80);return;}timer=setTimeout(()=>{timer=null;if(!valid())return;if(isSpeaking()||isRecording()){wait();return;}shown=true;reward();reward=show({cancelSpeech});},delay);}
    const visibility=()=>{if(document.hidden)cancel();else if(complete&&!shown&&!disposed)wait();};document.addEventListener('visibilitychange',visibility);
    return{complete(done){complete=!!done;if(!complete){shown=false;cancel();reward();reward=()=>{};}else if(!shown&&timer===null)wait();},dispose(){if(disposed)return;disposed=true;cancel();reward();reward=()=>{};document.removeEventListener('visibilitychange',visibility);}};
  }
  window.M10ARewards={show,coordinator,configure};
})();
