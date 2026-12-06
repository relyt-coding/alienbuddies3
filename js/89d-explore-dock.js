// ══════════════════════════════════════════════
//  EXPLORE IN THE RIGHT GUTTER (v0.2.297)
//  The Fusebox sold everything it had, so on a computer its sidebar becomes EXPLORE: the skill tree docked in the one
//  gutter on the right, about a third of the screen. Buy from it without leaving the drum page.
//
//  The tree is still the same element (one tree, one set of nodes), it just lives in two places: docked in the gutter,
//  or full screen. Expanding moves it back into its modal and opens it; closing docks it again.
//  Phones keep the full screen tree only, there is no third of a screen to give away.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const treeOn=()=>typeof skillTreeUnlocked!=='undefined'&&!!skillTreeUnlocked;
  const desk=()=>document.body.classList.contains('desktop-mode');
  const modalOpen=()=>{const m=$('skillTreeModal');return !!m&&m.classList.contains('open');};
  const wantDock=()=>desk()&&treeOn()&&(!(typeof tabFaces!=='undefined'&&tabFaces&&tabFaces.right)||tabFaces.right==='explore');

  let dock=null,body=null,mounted=false,busy=false,gate=null;

  // v0.2.323: the Fusebox page is gone, so these live here rather than in build(), which only runs once the
  // tree is unlocked. The panel's old content is switched off rather than deleted, because the layout code
  // still measures the sidebar.
  const baseCss=document.createElement('style');baseCss.textContent=`
#storeView .page-header,#storeView .store-scroll{display:none!important;}
body #collapseShopBtn{display:none!important;}
body.desktop-mode #openStoreBtn{display:none!important;}
body:not(.desktop-mode) #openStoreBtn.gem-ready{border-color:#44eebb!important;color:#44eebb!important;}
/* the launch card lives in the RIGHT GUTTER, the empty panel beside the game column, in its upper-middle. It used to
   hang off the screen's right edge; v0.2.334 puts it inside that gutter at the spot Tyler marked. When there is no
   gutter to speak of (a phone, or a window with the game filling it) the card stays away and the little round gem
   tracker is the launch instead. */
#gemGate{position:fixed;right:0;top:clamp(84px,34%,460px);width:360px;
  display:none;align-items:flex-start;justify-content:flex-end;padding:0 28px;z-index:64;pointer-events:auto;}
body.gem-gate #gemGate{display:flex;}
body:not(.desktop-mode) #gemGate{display:none!important;}
#gemGate.gg-tight #skillTreeUnlockBtn{min-height:78px;gap:.55rem;padding:.55rem .6rem;border-radius:12px;}
#gemGate.gg-tight #skillTreeUnlockBtn .st-name{font-size:1.45rem;letter-spacing:.05em;}
#gemGate.gg-tight #skillTreeUnlockBtn #skillTreeUnlockCost{font-size:1rem !important;letter-spacing:.05em;}
#gemGate.gg-tight #skillTreeUnlockBtn .st-orbit{width:48px;height:48px;}
#gemGate.gg-tight #skillTreeUnlockBtn .st-orbit b:nth-of-type(1){width:16px;height:16px;margin:-8px;transform:translate(-7px,-10px);}
#gemGate.gg-tight #skillTreeUnlockBtn .st-orbit b:nth-of-type(2){width:14px;height:14px;margin:-7px;transform:translate(10px,-8px);}
#gemGate.gg-tight #skillTreeUnlockBtn .st-orbit b:nth-of-type(3){width:15px;height:15px;margin:-7.5px;transform:translate(-6px,9px);}
#gemGate.gg-tight #skillTreeUnlockBtn .st-orbit b:nth-of-type(4){width:12px;height:12px;margin:-6px;transform:translate(9px,9px);}
#gemGate .gg-in{width:100%;max-width:400px;}`;
  document.head.appendChild(baseCss);

  // v0.2.347 (Tyler): the launch card keeps a decent size even when the game column runs to the edge. It never
  //   shrinks below 280; with no gutter at all (a phone) it stays hidden and the round gem tracker is the launch.
  function placeGate(){
    if(!gate)return;
    const panel=$('gameView');
    const r=panel?panel.getBoundingClientRect():null;
    const colRight=r&&r.width>0?Math.min(innerWidth,r.right):0;
    const room=innerWidth-colRight-44;                        // the gutter's own width, less a margin either side
    if(room<168&&innerWidth>760){/* no gutter, but a real screen: keep the card anyway */}
    if(innerWidth<=760||document.body.classList.contains('thumb-nav')){gate.style.display='none';return;}
    gate.style.display='';
    gate.style.right='22px';
    gate.style.width=Math.max(300,Math.min(420,room))+'px';
    gate.classList.toggle('gg-tight',room<340);
  }
  addEventListener('resize',()=>{try{placeGate();}catch(e){}});

  // v0.2.323: before the tree exists, the right panel holds ONE thing: the gem launch. The button that
  // used to live in the shop page ("EXPLORE THE GALAXIES - hold to launch") is moved in here, so the hold
  // js/59 wired to it keeps working untouched.
  function buildGate(){
    if(gate)return;
    const sv=$('storeView');if(!sv)return;
    gate=document.createElement('div');gate.id='gemGate';
    gate.innerHTML='<div class="gg-in"></div>';
    const btn=$('skillTreeUnlockBtn');
    if(btn)gate.querySelector('.gg-in').appendChild(btn);
    // on the body, NOT inside #storeView: that panel has a transform, which traps position:fixed children
    document.body.appendChild(gate);
  }

  // v0.2.316: on a phone, HOLD the EXPLORE tab (bottom right) to unlock the galaxies once you have the 25 gems.
  // The big HOLD TO LAUNCH card in the shop page still works; this is the shortcut Tyler asked for, so the
  // tab itself is the unlock.
  (function(){
    const btn=$('openStoreBtn');if(!btn)return;
    const st=document.createElement('style');
    st.textContent='body.thumb-nav #openStoreBtn.exd-hold{border-color:#44eebb!important;color:#44eebb!important;box-shadow:0 0 16px -2px #44eebb;}';
    document.head.appendChild(st);
    let timer=0,did=false;
    const can=()=>!desk()&&!treeOn()&&typeof alienGems!=='undefined'&&
      Math.floor(alienGems)>=(typeof GEM_UNLOCK_COST!=='undefined'?GEM_UNLOCK_COST:25);
    const stop=()=>{if(timer){clearTimeout(timer);timer=0;}btn.classList.remove('exd-hold');};
    btn.addEventListener('pointerdown',()=>{
      if(!can())return;
      btn.classList.add('exd-hold');did=false;
      timer=setTimeout(()=>{timer=0;did=true;btn.classList.remove('exd-hold');
        if(typeof window.doSkillTreeUnlock==='function')window.doSkillTreeUnlock();},650);
    },true);
    ['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,stop,true));
    btn.addEventListener('click',e=>{if(did){did=false;e.stopPropagation();e.preventDefault();}},true);
  })();

  function build(){
    if(dock)return;
    const css=document.createElement('style');css.textContent=`
#exploreDock{position:fixed;top:0;right:0;bottom:0;width:var(--bunker-w,360px);z-index:300;display:none;flex-direction:column;
  background:#040612;border-left:1px solid #0a0a2a;box-shadow:-18px 0 40px -30px #000;}
body.explore-docked #exploreDock{display:flex;}
#exploreDock .exd-head{display:flex;align-items:center;gap:.4rem;padding:.5rem .7rem;
  border-bottom:1px solid #0a0a2a;flex-shrink:0;background:#03050f;}
#exploreDock .exd-t{font-family:'Bebas Neue',sans-serif;font-size:1rem;letter-spacing:.16em;color:#44aaff;}
#exploreDock .exd-gems{font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.08em;color:#44eebb;}
#exploreDock .exd-sp{flex:1;}
#exploreDock .exd-z{font-family:'Bebas Neue',sans-serif;font-size:1rem;line-height:1;color:#9fffd8;background:#0a1520;
  border:1px solid #1f3d55;border-radius:8px;width:26px;height:24px;display:flex;align-items:center;justify-content:center;
  cursor:pointer;touch-action:manipulation;padding:0;}
#exploreDock .exd-z:active{background:#12303f;}
#exploreDock .exd-x{font-family:'Bebas Neue',sans-serif;font-size:.9rem;letter-spacing:.1em;color:#9fffd8;background:#0a1520;
  border:1px solid #1f3d55;border-radius:8px;padding:.2rem .5rem;cursor:pointer;}
#exploreDock .exd-body{flex:1;display:flex;flex-direction:column;min-height:0;}
#exploreDock #skillTreeCanvas{flex:1 1 auto;min-height:0;}`;    document.head.appendChild(css);
    dock=document.createElement('div');dock.id='exploreDock';
    dock.innerHTML='<div class="exd-head"><span class="exd-t">EXPLORE</span><span class="exd-gems"></span>'+
      '<span class="exd-sp"></span>'+
      '<button class="exd-z" type="button" data-z="out" aria-label="Zoom out">−</button>'+
      '<button class="exd-z" type="button" data-z="in" aria-label="Zoom in">+</button>'+
      '<button class="exd-x" type="button">FULL SCREEN</button></div><div class="exd-body"></div>';
    document.body.appendChild(dock);
    body=dock.querySelector('.exd-body');
    dock.querySelector('.exd-x').addEventListener('click',expand);
    // v0.2.320: the dock had no zoom at all - the slider and +/- stayed behind in the full-screen modal, so
    // the only way to see more of the map was to go full screen. These drive the same stZoomTo().
    dock.querySelectorAll('.exd-z').forEach(b=>b.addEventListener('click',e=>{
      e.stopPropagation();
      const dir=b.getAttribute('data-z')==='in'?1.25:0.8;
      if(typeof stZoomTo==='function')stZoomTo(stScale*dir);
    }));
  }
  function centre(){
    const cv=$('skillTreeCanvas');if(!cv)return;
    if(typeof stPanX!=='number')return;
    stPanX=cv.clientWidth/2;
    stPanY=cv.clientHeight*((typeof stIs3D==='function'&&stIs3D())?ST_ANCHOR_Y:0.52);
    // v0.2.320: a tighter frame than before (760x620 -> 620x520), so the bubbles in the gutter are big enough
    // to read and tap instead of little dots. Full screen is still there for the whole map.
    const fit=Math.min(cv.clientWidth/620,cv.clientHeight/520);
    stScale=Math.max(0.42,Math.min(1.1,fit));
    if(typeof applyStTransform==='function')applyStTransform();
    if(typeof stBBForce==='function')stBBForce();
  }
  function dockNow(){
    if(busy||mounted||!wantDock()||modalOpen())return;
    build();
    busy=true;
    const host=dock.querySelector('.exd-body');
    const sv=$('storeView');if(sv)sv.style.display='none';
    document.body.classList.add('explore-docked');
    // v0.2.335 (Tyler): the panel is a MENU now, not a mini tree. The canvas never leaves the full-screen modal.
    dock.classList.add('exd-menu');
    mounted=true;busy=false;
    if(typeof window.exdMenuMount==='function')window.exdMenuMount(host);
  }
  function undock(){
    if(!mounted)return;
    if(typeof window.exdMenuUnmount==='function')window.exdMenuUnmount();
    dock.classList.remove('exd-menu');
    const sv=$('storeView');if(sv)sv.style.display='';
    document.body.classList.remove('explore-docked');
    mounted=false;
  }
  function expand(){
    undock();
    if(typeof openSkillTree==='function')openSkillTree();
  }
  window.stExploreExpand=expand;
  window.stExploreDock=dockNow;

  // the tree's own open/close: expanding is temporary, closing docks it again
  if(typeof openSkillTree==='function'){
    const _o=openSkillTree;
    window.openSkillTree=function(){undock();const r=_o.apply(this,arguments);return r;};
  }
  if(typeof closeSkillTree==='function'){
    const _c=closeSkillTree;
    window.closeSkillTree=function(){const r=_c.apply(this,arguments);setTimeout(dockNow,60);return r;};
  }
  // the EXPLORE tab (the old Fusebox button):
  //   computer, docked   -> open the tree full screen
  //   phone, tree open   -> straight to the full screen tree, there is no shop page worth a stop any more
  if(typeof openStore==='function'){
    const _s=openStore;
    window.openStore=function(){
      if(mounted){expand();return;}
      if(treeOn()){
        if(!desk()&&typeof openSkillTree==='function'){openSkillTree();return;}
      }else{
        // v0.2.323: no shop page any more. Before the tree, this button IS the gem launch: hold it.
        const g=(typeof alienGems==='number')?Math.floor(alienGems):0;
        if(typeof showToast==='function')showToast(g>=25?'Press this button to launch the galaxies!':'Earn 25 alien gems, then press this button to launch the galaxies.');   // v0.2.376: one press since v0.2.370
        if(typeof window.stHoldNudge==='function')try{window.stHoldNudge();}catch(e){}
        return;
      }
      return _s.apply(this,arguments);
    };
  }

  // the labels: this page is the door to the tree now, not a shop
  function relabel(){
    const t=document.querySelector('#storeView .page-title');
    const cb=$('collapseShopBtn');
    const ol=$('openStoreBtn');
    if(!treeOn()){
      // v0.2.317: before the unlock this is still the FUSEBOX. Nothing is called EXPLORE until a tree exists.
      if(t&&t.textContent!=='FUSEBOX')t.textContent='FUSEBOX';
      if(cb&&cb.textContent.indexOf('EXPLORE')>=0)cb.textContent=cb.textContent.replace('EXPLORE','FUSEBOX');
      if(ol){const lb=ol.querySelector('.nb-lbl');if(lb&&lb.textContent!=='GALAXIES')lb.textContent='GALAXIES';}
    }else{
      if(t&&t.textContent!=='EXPLORE')t.textContent='EXPLORE';
      if(cb&&cb.textContent.indexOf('FUSEBOX')>=0)cb.textContent=cb.textContent.replace('FUSEBOX','EXPLORE');
      if(ol){const lb=ol.querySelector('.nb-lbl');if(lb&&lb.textContent!=='EXPLORE')lb.textContent='EXPLORE';}
    }
    const g=$('exploreDock')&&$('exploreDock').querySelector('.exd-gems');
    if(g){const n=(typeof alienGems==='number')?Math.floor(alienGems):0;const s='💎 '+n;if(g.textContent!==s)g.textContent=s;}
  }
  function tick(){
    relabel();
    // the gem launch is the panel's only inhabitant until the tree is unlocked, and it appears the first
    // time you hold a gem
    const gems=(typeof alienGems==='number')?Math.floor(alienGems):0;
    if(!treeOn())buildGate();
    if(gate)placeGate();
    const showGate=!treeOn()&&gems>0;
    document.body.classList.toggle('gem-gate',showGate);
    {const ob=$('openStoreBtn');if(ob)ob.classList.toggle('gem-ready',!treeOn()&&gems>=25);}
    if(wantDock()){if(!mounted&&!modalOpen())dockNow();}
    else if(mounted)undock();
  }
  setInterval(tick,700);
  setTimeout(tick,300);
})();
