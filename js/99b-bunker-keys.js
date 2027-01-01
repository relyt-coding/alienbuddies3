// ══════════════════════════════════════════════
//  THE BUNKER ON THE KEYBOARD (v0.2.282)
//  The 99-cell bunker grid, walked like a grid: LEFT / RIGHT one cell, UP / DOWN a row (11 cells). SPACE or ENTER opens
//  the buddy under the ring (the same click the mouse makes, so the profile card, preview and naming all behave), and ESC
//  lets go of the grid again. SHIFT + LEFT / RIGHT skips to the previous / next bunker when you own more than one.
//  The cockpit already has its own arrow layer (js/92) and the buddy designer is covered by js/98.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const on=()=>document.body.classList.contains('bunker-open')&&!!$('bunkerView')&&$('bunkerView').offsetParent!==null;
  const visEl=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e);
    if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.2)return false;
    const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;};
  const cells=()=>[...document.querySelectorAll('#bunkerGrid .alien-cell')].filter(visEl);
  const COLS=11;
  let i=0,shown=false;
  function paint(){const L=cells();L.forEach((c,k)=>c.classList.toggle('bk-cur',shown&&k===i));}
  function clamp(){const n=cells().length;if(!n)return false;i=Math.max(0,Math.min(n-1,i));return true;}
  function press(){
    const L=cells();const c=L[i];if(!c)return false;
    c.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
    return true;
  }
  function otherBunker(dir){
    const b=dir>0?$('bunkerNext'):$('bunkerPrev');
    if(b&&visEl(b)){b.click();return true;}
    return false;
  }
  // v0.2.348 (Tyler): SPACE hatches the next buddy while the Bunker is open, if you can afford it. Before this the
  //   first press only lit up the selection ring, which read as "Space does nothing".
  function hatchNext(){
    const n=typeof totalAliens==='number'?totalAliens:0;
    const cost=typeof alienCost==='function'?alienCost(n):Infinity;
    if(!(typeof score==='number'&&score>=cost))return false;
    const btn=$('alienBuyBtn');
    if(btn&&visEl(btn)){btn.click();return true;}
    const ce=document.querySelector('.cornerEgg:not(.full)')||$('padEgg');
    if(ce&&visEl(ce)){
      const r=ce.getBoundingClientRect();
      ce.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'mouse',button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
      return true;
    }
    return false;
  }
  document.addEventListener('keydown',e=>{
    if(!on())return;
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const k=e.code||e.key;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    if(!/^(Arrow|Space|Enter|NumpadEnter|Escape)/.test(k))return;
    // the egg first: Space hatches when you can afford the next buddy
    if((k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' ')){
      if(hatchNext()){e.preventDefault();e.stopImmediatePropagation();return;}
    }
    // v0.2.391: the playroom has no grid to walk: SPACE throws the ball, the arrows go to the grid (ESC there comes back)
    if(document.body.classList.contains('bk-room')){
      if(k==='Escape')return;
      e.preventDefault();e.stopImmediatePropagation();
      if(/^Arrow/.test(k)){if(window.bunkerRoom)bunkerRoom(false);}else if(!e.repeat&&window.playRoomThrow)playRoomThrow();
      return;
    }
    if(k==='Escape'&&!shown&&window.bunkerRoom){e.preventDefault();e.stopImmediatePropagation();bunkerRoom(true);return;}
    if(k==='Escape'){if(shown){e.preventDefault();e.stopImmediatePropagation();shown=false;paint();}return;}
    if(!shown){
      shown=true;clamp();paint();
      if(/^(Arrow|Space|Enter|NumpadEnter)/.test(k)){e.preventDefault();e.stopImmediatePropagation();}
      return;
    }
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)press();
      return;
    }
    let di=0,shiftRow=false;
    if(k==='ArrowLeft')di=-1;
    else if(k==='ArrowRight'){di=1;shiftRow=true;}
    else if(k==='ArrowUp')di=-COLS;
    else if(k==='ArrowDown')di=COLS;
    if(!di)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.shiftKey&&(k==='ArrowLeft'||k==='ArrowRight')){if(otherBunker(k==='ArrowRight'?1:-1)){i=0;clamp();paint();}return;}
    const L=cells(),row=Math.floor(i/COLS),col=i%COLS;
    let r2=row,c2=col;
    if(k==='ArrowLeft')c2=Math.max(0,col-1);
    else if(k==='ArrowRight')c2=Math.min(COLS-1,col+1);
    else if(k==='ArrowUp')r2=Math.max(0,row-1);
    else if(k==='ArrowDown')r2=Math.min(Math.ceil(L.length/COLS)-1,row+1);
    i=r2*COLS+c2;clamp();paint();
    const el=cells()[i];if(el&&el.scrollIntoView)try{el.scrollIntoView({block:'nearest'});}catch(err){}
  },true);
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&shown){shown=false;paint();}},true);
  const css=document.createElement('style');css.textContent=`
#bunkerGrid .alien-cell.bk-cur{outline:2px solid #ffffff !important;outline-offset:-2px;box-shadow:0 0 14px 2px rgba(255,255,255,.75),inset 0 0 12px rgba(255,255,255,.25) !important;z-index:4;}`;
  document.head.appendChild(css);
  setInterval(()=>{if(shown&&on())paint();},400);
})();
