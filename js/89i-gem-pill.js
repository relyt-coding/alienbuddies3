// ══════════════════════════════════════════════════════════════════════════════
//  ONE GEM COUNTER, ONE PLACE (v0.2.312)
//
//  The gem count used to live in two page headers: the Fusebox one and the Bunker
//  one. On a computer the Fusebox is the right-hand sidebar, so the counter sat in
//  the middle of that panel until Explore unlocked and then moved to the top left
//  of the dock. Tyler: it wanders.
//
//  Now there is one pill in the top right corner, in the same spot on every screen
//  and every device, and the two in-panel counters are switched off. The pill opens
//  the same gem breakdown the counters did.
//
//  The corner reads, top to bottom, in the order things arrive in the game:
//    GEMS (first buddy)  ·  VAULT (32 steps)  ·  ACCOUNT (wifi signal)
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const B=document.body.classList;

  const css=document.createElement('style');css.textContent=`
#gemPill{position:fixed;top:10px;right:12px;z-index:66;display:none;align-items:center;gap:.3rem;
  height:30px;padding:0 .55rem 0 .4rem;border-radius:11px;border:1px solid #1e4a3a;background:rgba(6,20,14,.86);
  color:#8ff0c8;font-family:'Bebas Neue',sans-serif;font-size:.9rem;letter-spacing:.08em;line-height:1;
  cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;backdrop-filter:blur(4px);}
#gemPill.on{display:inline-flex;}
#gemPill .gp-ico{font-size:.85rem;line-height:1;}
#gemPill:active{transform:scale(.95);}
body.desktop-mode #gemPill{top:14px;height:33px;}
body.explore-docked #gemPill{right:calc(min(34vw,470px) + 12px);}
/* the two old in-panel counters stand down (their job is the pill now) */
#gemInfoShop,#gemCounterBunker{display:none!important;}`;
  document.head.appendChild(css);

  const p=document.createElement('button');
  p.id='gemPill';p.type='button';p.title='Alien gems';
  p.innerHTML='<span class="gp-ico">💎</span><span class="gp-n">0</span>';
  document.body.appendChild(p);
  p.addEventListener('click',e=>{e.stopPropagation();if(typeof openGemStats==='function')openGemStats();});

  let last=-1;
  function tick(){
    const playing=B.contains('game-active');
    const n=typeof alienGems==='number'?Math.floor(alienGems):0;
    const show=playing&&(n>0||(typeof totalAliens==='number'&&totalAliens>0));
    p.classList.toggle('on',!!show);
    if(show&&n!==last){
      last=n;
      p.querySelector('.gp-n').textContent=typeof fmtGems==='function'?fmtGems(n):String(n);
    }
  }
  setInterval(tick,500);
  setTimeout(tick,0);
  window.gemPillTick=tick;
})();
