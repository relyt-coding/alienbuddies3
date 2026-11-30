// ══════════════════════════════════════════════
//  SEQUENCER + PADS ON THE KEYBOARD (v0.2.278)
//  • CTRL (a quick tap of either Ctrl, on its own) switches the instrument: DRUMS ↔ KEYS. That is the same switch the
//    DRUMS | KEYS buttons use, so the sound, the labels and the save state all go with it.
//  • In the sequencer the arrow keys walk a glowing ring over the step grid: LEFT / RIGHT a step, UP / DOWN a track.
//    SPACE (or ENTER) lights or clears that step, SHIFT + SPACE plays that track's sound so you can hear what you are
//    placing, SHIFT + LEFT/RIGHT jumps a beat, CTRL + LEFT/RIGHT jumps a bar, and P starts or stops the loop.
//    ESC lets go of the grid. It all runs off the same elements the mouse uses, so nothing can drift out of sync.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const vis=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2;};
  const game=()=>document.body.classList.contains('game-active');
  function modalUp(){
    if(typeof overlayUp==='function'&&overlayUp())return true;
    const ids=['alienNameModal','padAssignModal','seqFullModal','skillTreeModal','phOverlay','raceOverlay'];
    return ids.some(id=>{const el=$(id);return el&&(el.classList.contains('open')||el.classList.contains('on'))&&vis(el);});
  }
  // ── CTRL: DRUMS ↔ KEYS ──
  function toggleInstrument(){
    // click the switch the player would click — visible one first, then whichever exists (a hidden button still works,
    // and the buddy-keys card only appears once a save has buddies, so a strict "visible" test would block it for ages)
    const groups=[$('keysSwitch'),$('keysSwitchSeq')].filter(Boolean);
    groups.sort((a,b)=>(vis(b)?1:0)-(vis(a)?1:0));
    for(const g of groups){
      const btns=[...g.querySelectorAll('button')];
      const keys=btns.find(b=>/keys/i.test(b.textContent||'')),drums=btns.find(b=>/drum|pads/i.test(b.textContent||''));
      const keysOn=keys&&(keys.classList.contains('on')||keys.classList.contains('active'));
      const target=keysOn?drums:keys;
      if(target){target.click();return true;}
    }
    return false;
  }
  let ctrlAt=0,ctrlUsed=false;
  addEventListener('keydown',e=>{
    if(e.code==='ControlLeft'||e.code==='ControlRight'){if(!e.repeat){ctrlAt=performance.now();ctrlUsed=false;}return;}
    if(e.ctrlKey)ctrlUsed=true;
  },true);
  addEventListener('keyup',e=>{
    if(e.code!=='ControlLeft'&&e.code!=='ControlRight')return;
    if(!ctrlAt||ctrlUsed)return;
    if(performance.now()-ctrlAt>650)return;
    ctrlAt=0;
    if(!game())return;
    if(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))return;   // never while typing
    toggleInstrument();
  },true);

  // ── the step grid ──
  let row=0,col=0,shown=false,curEl=null;
  function grid(){
    if(typeof seqLayers==='undefined'||!seqLayers||!seqLayers.length)return null;
    const full=seqLayers.filter(l=>l.fullStepEls&&l.fullStepEls.some(e=>e&&e.offsetParent!==null));
    if(full.length)return full.map(l=>l.fullStepEls.slice(0,typeof STEPS==='number'?STEPS:16));
    const small=seqLayers.filter(l=>l.stepEls&&l.stepEls.some(e=>e&&e.offsetParent!==null));
    if(small.length)return small.map(l=>l.stepEls.slice(0,typeof STEPS==='number'?STEPS:16));
    return null;
  }
  function paint(){
    const G=grid();if(!G){curEl=null;return;}
    G.forEach((r,ri)=>r.forEach((el,ci)=>el&&el.classList.toggle('seq-cur',shown&&ri===row&&ci===col)));
    curEl=G[row]&&G[row][col];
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
  function seqPreview(){
    try{const L=seqLayers[row];if(L&&L.soundId&&typeof playSound==='function')playSound(L.soundId,1,undefined,row);}catch(e){}
  }
  addEventListener('keydown',e=>{
    if(!game()||modalUp())return;
    if(e.metaKey||e.altKey)return;
    const k=e.code||e.key;
    if(k==='KeyP'&&!e.ctrlKey&&!e.shiftKey){
      const b=$('seqPlayPauseBtn');
      if(b&&vis(b)&&grid()){e.preventDefault();e.stopImmediatePropagation();b.click();return;}
    }
    if(!/^(Arrow|Space|Enter|NumpadEnter|Escape)/.test(k))return;
    const G=grid();if(!G)return;
    if(k==='Escape'){if(shown){e.preventDefault();e.stopImmediatePropagation();shown=false;paint();}return;}
    if(!shown){shown=true;clamp();paint();e.preventDefault();e.stopImmediatePropagation();return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.repeat)return;
      if(e.shiftKey)seqPreview();else seqToggle();
      paint();
      return;
    }
    let dc=0,dr=0;
    if(k==='ArrowLeft')dc=-1;else if(k==='ArrowRight')dc=1;else if(k==='ArrowUp')dr=-1;else if(k==='ArrowDown')dr=1;
    if(!dc&&!dr)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(dc){
      const jump=e.ctrlKey?16:e.shiftKey?4:1;
      col+=dc*jump;
      const G2=grid();if(col<0)col=0;if(G2&&col>G2[row].length-1)col=G2[row].length-1;
    }
    if(dr){row+=dr;clamp();}
    clamp();paint();
    const el=curEl;if(el&&el.scrollIntoView)try{el.scrollIntoView({block:'nearest',inline:'nearest'});}catch(err){}
  },true);
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&shown){shown=false;paint();}},true);
  const css=document.createElement('style');css.textContent=`
.seq-step.seq-cur{outline:2px solid #ffffff !important;outline-offset:-2px;box-shadow:0 0 12px 2px rgba(255,255,255,.7) !important;z-index:4;position:relative;}`;
  document.head.appendChild(css);
  // keep the ring flush when the grid is rebuilt (tracks added, steps changed)
  setInterval(()=>{if(shown)paint();},400);
})();
