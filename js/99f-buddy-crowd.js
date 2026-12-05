// ════════════════════════════════════════════════════════════════════════
//  BUDDY CROWD (v0.2.368, Tyler)
//  The more buddies float on screen, the smaller each one gets, so a full screen still reads:
//    1–5 buddies = full size · 6–7 = 5% smaller · 8–12 = 10% smaller · 13+ = 15% smaller.
//  Done with the CSS `scale` property (not `transform`), so it stacks on top of js/11's inline
//  translate/scale transform and the singing hop (js/90) without fighting them. Old Safari that has
//  no `scale` property simply keeps full size.
// ════════════════════════════════════════════════════════════════════════
(function(){
  const css=document.createElement('style');
  css.textContent='#alienLayer .bouncer{scale:var(--bsz,1);transition:scale .6s ease;}';
  document.head.appendChild(css);
  function crowdScale(n){return n>=13?.85:n>=8?.9:n>=6?.95:1;}
  window.crowdScale=crowdScale;
  let last=-1;
  function tick(){
    const n=typeof bouncers!=='undefined'?bouncers.length:0;
    if(n===last)return;last=n;
    const lay=document.getElementById('alienLayer');if(lay)lay.style.setProperty('--bsz',String(crowdScale(n)));
  }
  setInterval(tick,500);tick();
})();
