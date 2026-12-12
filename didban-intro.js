
/* MOEDSH intro is independent of the site's Supabase and application logic. */
(function(){
  const screen=document.getElementById("moedshIntro");
  const video=document.getElementById("moedshIntroVideo");
  const skip=document.getElementById("moedshIntroSkip");
  if(!screen||!video)return;
  let closed=false;
  function closeIntro(){
    if(closed)return;
    closed=true;
    screen.classList.add("is-hidden");
    window.setTimeout(()=>{if(screen.parentNode)screen.parentNode.removeChild(screen)},500);
  }
  skip?.addEventListener("click",closeIntro);
  video.addEventListener("ended",closeIntro,{once:true});
  video.addEventListener("error",closeIntro,{once:true});
  // Fallback: the intro never blocks the site for longer than about 4.2 seconds.
  window.setTimeout(closeIntro,4200);
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    closeIntro();
    return;
  }
  const lowEndDevice=matchMedia('(max-width:650px)').matches||(navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2);if(lowEndDevice){closeIntro();return;}const playAttempt=video.play();
  if(playAttempt&&typeof playAttempt.catch==="function"){
    playAttempt.catch(closeIntro);
  }
})();
