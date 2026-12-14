// ════════════════════════════════════════════════════════════════════════
//  BUNKER THAT GROWS + ZOOM (v0.2.378, Tyler)
//  The bunker grid starts small and grows with your buddies instead of showing 99 empty slots from day one:
//    4×4 → (8 buddies) 5×5 → (13) 6×6 → (18) 7×7 → (25) 8×8 → (32) 9×9 → (41) the full 9 × 11 = 99.
//  A size grows once the bunker is half full, so there is always room to see the next ones arrive. Each bunker grows
//  on its own (extra bunkers start at 4×4 again). Only the shown cells are laid out; the rest are display:none.
//  Zoom: − / + / FIT buttons above the grid, pinch on phones (js/12's pinch, now down to ×0.5 and up to ×4), ctrl+wheel /
//  trackpad pinch on computers. While zoomed in, one finger (or a mouse drag) moves the grid. The buddies are redrawn
//  sharper once a zoom settles (js/12 paintCellBuddy reads bZoom).
// ════════════════════════════════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const STEPS=[[4,4],[5,5],[6,6],[7,7],[8,8],[9,9],[9,11]];
  function layoutFor(n){
    // the first size whose half is more than n buddies (so a size grows when it is half full)
    for(const s of STEPS){if(n<Math.floor(s[0]*s[1]/2))return s;}
    return STEPS[STEPS.length-1];
  }
  window.bunkerLayoutFor=layoutFor;
  const css=document.createElement('style');
  css.textContent=`
#bunkerGrid.bk-grew{animation:bkGrow .5s cubic-bezier(.2,1.4,.4,1);}
@keyframes bkGrow{0%{opacity:.4;filter:brightness(1.8);}100%{opacity:1;filter:none;}}
#bkZoomBar{display:flex;justify-content:flex-end;align-items:center;gap:6px;margin:0 .3rem 4px;}
#bkZoomBar button{font-family:'Bebas Neue',sans-serif;min-width:2.3rem;height:2.1rem;padding:0 .55rem;border-radius:9px;border:1px solid #1f5a44;
  background:#08140f;color:#7dffc2;font-size:1.15rem;letter-spacing:.06em;cursor:pointer;line-height:1;}
#bkZoomBar button:disabled{opacity:.35;cursor:default;}
#bkZoomBar .bkz-pct{font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.12em;color:#3f8a6c;min-width:3rem;text-align:center;}
.bunker-grid-wrap.bk-pan{cursor:grab;}
.bunker-grid-wrap.bk-pan.bk-drag{cursor:grabbing;}
`;
  document.head.appendChild(css);

  // ── the growing grid ──
  let lastKey='';
  function applyLayout(){
    const grid=$('bunkerGrid');if(!grid)return;
    const v=typeof viewingBunker==='number'?viewingBunker:0;
    let n=0;try{n=typeof bunkerIds==='function'?bunkerIds(v).length:Math.max(0,Math.min(BUNKER_SIZE,totalAliens-v*BUNKER_SIZE));}catch(e){}
    const [c,r]=layoutFor(n),show=Math.min(c*r,grid.children.length),key=v+':'+c+'x'+r;
    const grew=lastKey&&lastKey.split(':')[0]===String(v)&&lastKey!==key,same=key===lastKey;
    lastKey=key;
    const cols='repeat('+c+',1fr)';if(grid.style.gridTemplateColumns!==cols.replace(',',', ')&&grid.style.gridTemplateColumns!==cols)grid.style.gridTemplateColumns=cols;
    let changed=false;
    [...grid.children].forEach((cell,i)=>{const d=i<show?'':'none';if(cell.style.display!==d){cell.style.display=d;changed=true;}});
    if(same&&!changed)return;
    if(grew){grid.classList.remove('bk-grew');void grid.offsetWidth;grid.classList.add('bk-grew');}
    // cells changed size: draw the buddies again at the new size
    requestAnimationFrame(repaint);
  }
  function repaint(){
    const grid=$('bunkerGrid');if(!grid||typeof paintCellBuddy!=='function')return;
    for(const cell of grid.children){if(!cell.classList.contains('occupied')||cell.style.display==='none')continue;
      const cv=cell.querySelector('.cell-buddy');if(!cv||cell._globalIdx==null)continue;
      const z=typeof bZoom==='number'?bZoom:1;
      if(Math.abs((cv._w||0)-cell.clientWidth)>2||Math.abs((cv._z||1)-z)>.25)paintCellBuddy(cv,cell._globalIdx);}
  }
  if(typeof renderBunkerView==='function'){
    const _r=renderBunkerView;
    window.renderBunkerView=renderBunkerView=function(){const out=_r.apply(this,arguments);try{applyLayout();}catch(e){}return out;};
  }

  // ── zoom buttons, mouse wheel, mouse drag ──
  let settle=0;
  window.bunkerZoomed=function(){
    const pct=$('bkZoomPct');if(pct)pct.textContent=Math.round(bZoom*100)+'%';
    const out=$('bkZoomOut'),inn=$('bkZoomIn');if(out)out.disabled=bZoom<=BZ_MIN+.001;if(inn)inn.disabled=bZoom>=BZ_MAX-.001;
    const w=document.querySelector('.bunker-grid-wrap');if(w)w.classList.toggle('bk-pan',bZoom>1.001);
    clearTimeout(settle);settle=setTimeout(repaint,220);
  };
  function zoomTo(z,cx,cy){
    // zoom around a point given relative to the wrapper's centre (0,0 = the middle)
    z=Math.max(BZ_MIN,Math.min(BZ_MAX,z));const k=z/bZoom;cx=cx||0;cy=cy||0;
    bPanX=cx-(cx-bPanX)*k;bPanY=cy-(cy-bPanY)*k;bZoom=z;
    if(typeof clampPan==='function')clampPan();applyBunkerTransform();
  }
  window.bunkerZoomTo=zoomTo;
  function addBar(){
    const wrap=document.querySelector('.bunker-grid-wrap');if(!wrap||$('bkZoomBar'))return;
    const bar=document.createElement('div');bar.id='bkZoomBar';
    bar.innerHTML='<button type="button" id="bkZoomOut" aria-label="Zoom out">−</button><span class="bkz-pct" id="bkZoomPct">100%</span>'+
      '<button type="button" id="bkZoomIn" aria-label="Zoom in">+</button><button type="button" id="bkZoomFit" aria-label="Reset zoom">FIT</button>';
    wrap.parentNode.insertBefore(bar,wrap);
    // the buttons zoom around the top of the grid, where the buddies fill in first
    const top=()=>-wrap.clientHeight/2;
    $('bkZoomOut').addEventListener('click',()=>zoomTo(bZoom/1.35,0,top()));
    $('bkZoomIn').addEventListener('click',()=>zoomTo(bZoom*1.35,0,top()));
    $('bkZoomFit').addEventListener('click',()=>{if(typeof resetBunkerView==='function')resetBunkerView();});
    // computers: ctrl+wheel (and trackpad pinch, which arrives as ctrl+wheel) zooms at the pointer
    wrap.addEventListener('wheel',e=>{
      if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();
      const r=wrap.getBoundingClientRect();zoomTo(bZoom*Math.exp(-e.deltaY*.0035),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
    },{passive:false});
    // computers: drag with the mouse while zoomed in
    let drag=null,moved=false;
    wrap.addEventListener('mousedown',e=>{if(e.button!==0||bZoom<=1.001)return;drag={x:e.clientX,y:e.clientY,px:bPanX,py:bPanY};moved=false;wrap.classList.add('bk-drag');});
    addEventListener('mousemove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;
      bPanX=drag.px+dx;bPanY=drag.py+dy;if(typeof clampPan==='function')clampPan();applyBunkerTransform();});
    addEventListener('mouseup',()=>{if(!drag)return;drag=null;wrap.classList.remove('bk-drag');});
    // a drag must not also open the buddy you let go over
    wrap.addEventListener('click',e=>{if(moved){moved=false;e.stopPropagation();e.preventDefault();}},true);
    // iPhone Safari: keep its own page zoom out of the bunker so the pinch zooms the grid
    ['gesturestart','gesturechange'].forEach(ev=>wrap.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
    window.bunkerZoomed();
  }
  addBar();
  // the size can change while the bunker is closed (new buddies, moving buddies between bunkers)
  setInterval(()=>{try{applyLayout();}catch(e){}},1500);
  addEventListener('resize',()=>{lastKey='';setTimeout(applyLayout,120);});
})();
