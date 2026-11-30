// ══════════════════════════════════════════════
//  THE PADS SCREEN ON THE KEYBOARD (v0.2.284, fixed v0.2.289)
//  SPACE and ENTER keep their normal job (hatch, unlock, buy, play the matching game or Planet Hop) until you press an
//  ARROW. Only the arrows start "interface mode": a ring that hops between the real things on the screen, and SPACE then
//  presses whatever it is on. (v0.2.289: the first SPACE used to be swallowed to arm the ring, so on this screen — where
//  there is no sound pill to land on — nothing at all happened for six seconds.)
//
//    steps ⇄ HI-HAT pill      left from the first step lands on the lane (SPACE opens its sound picker)
//    HI-HAT ↑ PLAY ↑ EGG      from the lane: UP is the loop button, UP again is the egg (SPACE hatches it)
//    HI-HAT ↓ VIEW ↓ SAVE     down from the lane is VIEW, down again is SAVE/LOAD PATTERN, then → CLEAR and → EXPORT
//    HI-HAT ← BUNKER  → FUSEBOX
//    PLAY →  back into the step grid
//
//  Inside the steps: arrows walk the grid, SPACE lights a step, SHIFT + SPACE plays that track, SHIFT + ←/→ jumps a beat,
//  CTRL + ←/→ jumps a bar, P starts or stops the loop, ESC lets go (which also hands SPACE back to the game).
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const vis=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2;};
  const game=()=>document.body.classList.contains('game-active');
  function modalUp(){
    if(typeof overlayUp==='function'&&overlayUp())return true;
    return ['alienNameModal','padAssignModal','seqFullModal','skillTreeModal'].some(id=>{const el=$(id);return el&&vis(el)&&(el.classList.contains('open')||el.classList.contains('on'));});
  }
  // ── the step grid ──
  let row=0,col=0,zone='steps',uiKey='lane',shown=false,curEl=null,lastNav=0;
  function grid(){
    if(typeof seqLayers==='undefined'||!seqLayers||!seqLayers.length)return null;
    const full=seqLayers.filter(l=>l.fullStepEls&&l.fullStepEls.some(e=>e&&e.offsetParent!==null));
    if(full.length)return full.map(l=>l.fullStepEls.slice(0,typeof STEPS==='number'?STEPS:16));
    const small=seqLayers.filter(l=>l.stepEls&&l.stepEls.some(e=>e&&e.offsetParent!==null));
    if(small.length)return small.map(l=>l.stepEls.slice(0,typeof STEPS==='number'?STEPS:16));
    return null;
  }
  // ── the screen itself: the things the ring can stand on outside the grid ──
  const NODES={
    lane:()=>[...document.querySelectorAll('.seq-snd-pill')].find(vis),
    play:()=>$('seqPlayPauseBtn'),
    egg:()=>{const c=document.querySelector('.cornerEgg');if(vis(c))return c;const p=$('padEgg');return vis(p)?p:null;},
    view:()=>$('vtbViewBtn'),
    save:()=>[$('seqSavePatBtn'),$('seqSaveArrBtn')].find(vis),
    clear:()=>$('seqClearBtn'),
    export:()=>[$('seqExportPatBtn'),$('seqExportArrBtn'),$('seqExportSongBtn')].find(vis),
    bunker:()=>[$('openBunkerBtn'),$('collapseBunkerBtn')].find(vis),
    fusebox:()=>[$('openStoreBtn'),$('collapseShopBtn')].find(vis)
  };
  // where each arrow leads from each node (his layout: lane is the middle; up is play, up-up is the egg)
  const MAP={
    lane:{up:'play',down:'view',left:'bunker',right:'fusebox'},
    play:{up:'egg',down:'lane',right:'steps'},
    egg:{down:'play'},
    view:{up:'lane',down:'save'},
    save:{up:'view',right:'clear',left:'lane'},
    clear:{left:'save',right:'export',up:'view'},
    export:{left:'clear',up:'view'},
    bunker:{right:'lane'},
    fusebox:{left:'lane'}
  };
  function paint(){
    if(zone==='steps'){
      const G=grid();
      if(G)G.forEach((r,ri)=>r.forEach((el,ci)=>el&&el.classList.toggle('seq-cur',shown&&ri===row&&ci===col)));
      curEl=G&&G[row]&&G[row][col];
      document.querySelectorAll('.pad-ui-cur').forEach(e=>e.classList.remove('pad-ui-cur'));
    }else{
      const G=grid();
      if(G)G.forEach(r=>r.forEach(el=>el&&el.classList.remove('seq-cur')));
      curEl=null;
      const el=NODES[uiKey]&&NODES[uiKey]();
      document.querySelectorAll('.pad-ui-cur').forEach(e=>e.classList.remove('pad-ui-cur'));
      if(el&&shown)el.classList.add('pad-ui-cur');
    }
  }
  function clamp(){
    const G=grid();if(!G)return false;
    row=Math.max(0,Math.min(G.length-1,row));
    col=Math.max(0,Math.min(G[row].length-1,col));
    return true;
  }
  function seqToggle(){
    const el=curEl||(grid()&&grid()[row]&&grid()[row][col]);
    if(!el)return false;
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'mouse',button:0}));
    return true;
  }
  function seqPreview(){try{const L=seqLayers[row];if(L&&L.soundId&&typeof playSound==='function')playSound(L.soundId,1,undefined,row);}catch(e){}}
  function pressNode(){const el=NODES[uiKey]&&NODES[uiKey]();if(!el)return false;el.click();return true;}
  addEventListener('keydown',e=>{
    if(!game()||modalUp())return;
    if(e.metaKey||e.altKey)return;
    const k=e.code||e.key;
    if(k==='KeyP'&&!e.ctrlKey&&!e.shiftKey){
      const b=$('seqPlayPauseBtn');
      if(b&&vis(b)&&grid()){e.preventDefault();e.stopImmediatePropagation();b.click();return;}
    }
    if(!/^(Arrow|Space|Enter|NumpadEnter|Escape)/.test(k))return;
    if(k==='Escape'){if(shown){e.preventDefault();e.stopImmediatePropagation();shown=false;paint();}return;}
    if(!shown){
      // v0.2.289: only an ARROW arms interface mode. SPACE / ENTER fall straight through to the game's own unlock layer
      //   (js/91) until the arrows have picked something, which is what this screen was always meant to do.
      if(!/^Arrow/.test(k))return;
      shown=true;lastNav=performance.now();
      if(grid()){zone='steps';clamp();}else{zone='ui';uiKey='lane';}
      paint();
      e.preventDefault();e.stopImmediatePropagation();
      return;
    }
    const isSpace=(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' ');
    if(isSpace){
      // nothing under the ring (that view has no such control): drop the ring and let SPACE be the game's again
      if(zone==='ui'&&!(NODES[uiKey]&&NODES[uiKey]())){shown=false;paint();return;}
      e.preventDefault();e.stopImmediatePropagation();
      if(e.repeat)return;
      if(zone==='steps'){if(e.shiftKey)seqPreview();else seqToggle();paint();}
      else pressNode();
      return;
    }
    if(!/^Arrow/.test(k))return;
    e.preventDefault();e.stopImmediatePropagation();
    lastNav=performance.now();
    if(zone==='steps'){
      // step grid: left off the first column hands you to the lane
      if(k==='ArrowLeft'&&col===0){zone='ui';uiKey='lane';paint();return;}
      if(k==='ArrowRight')col+=e.ctrlKey?16:e.shiftKey?4:1;
      else if(k==='ArrowLeft')col-=e.ctrlKey?16:e.shiftKey?4:1;
      else if(k==='ArrowUp')row-=1;else if(k==='ArrowDown')row+=1;
      clamp();paint();
      if(curEl&&curEl.scrollIntoView)try{curEl.scrollIntoView({block:'nearest',inline:'nearest'});}catch(err){}
      return;
    }
    // interface mode: the hop map
    const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[k];
    const next=MAP[uiKey]&&MAP[uiKey][dir];
    if(!next)return;
    if(next==='steps'){
      const G=grid();
      if(!G){uiKey='lane';paint();return;}
      zone='steps';row=0;col=0;clamp();
    }else uiKey=next;
    paint();
  },true);
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&shown){shown=false;paint();}},true);
  const css=document.createElement('style');css.textContent=`
.seq-step.seq-cur{outline:2px solid #ffffff !important;outline-offset:-2px;box-shadow:0 0 12px 2px rgba(255,255,255,.7) !important;z-index:4;position:relative;}
.pad-ui-cur{outline:2px solid #ffffff !important;outline-offset:2px;box-shadow:0 0 14px 2px rgba(255,255,255,.65) !important;border-radius:10px;position:relative;z-index:6;}`;
  document.head.appendChild(css);
  setInterval(()=>{if(!shown)return;if(performance.now()-lastNav>6000){shown=false;paint();return;}paint();},400);
})();
