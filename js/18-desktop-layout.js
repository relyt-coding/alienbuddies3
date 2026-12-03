
// ══════════════════════════════════════════════
//  V5 — DESKTOP / RESPONSIVE LAYOUT
// ══════════════════════════════════════════════


// Settings stored alongside save data
let v5Settings = {
  particles: true,
  bouncerNames: true,
  mobileView: false,
  masterMuted: false,
  moreAliens: false,   // allow more than 10 bouncing aliens (performance warning)
  bouncerLimit: 20,    // how many, when moreAliens is on
  layoutMode: 'auto',  // 'auto' | 'desktop' | 'mobile'
  earnHidden: true,  // (always on since v0.2.72)
  controllerOn: false // gamepad support (Settings)
};

function loadV5Settings(){
  try{
    const s = localStorage.getItem('ab2_v5_settings');
    if(s) v5Settings = Object.assign(v5Settings, JSON.parse(s));
  }catch(e){}
}
function saveV5Settings(){
  try{ localStorage.setItem('ab2_v5_settings', JSON.stringify(v5Settings)); }catch(e){}
}

// If the window is resized across the 900px line (or the LAYOUT setting changes), switch layouts live
// Desktop: everything scales with the window (rem text, sidebars, tracker dots) and a short window gets a compact layout.
// Phones keep their own layout. A window that is too small asks for more room instead of breaking.
function applyWindowScale(){
  const root=document.documentElement,b=document.body,W=innerWidth,H=innerHeight;
  if(IS_DESKTOP){
    const s=Math.max(.7,Math.min(1.3,Math.min(W/1440,H/820)));
    root.style.fontSize=(16*s).toFixed(2)+'px';
    root.style.setProperty('--ds',s.toFixed(3));
    root.style.setProperty('--bunker-w',Math.round(360*s)+'px');
    root.style.setProperty('--shop-w',Math.round(380*s)+'px');
    b.classList.toggle('short-win',H<720);
  }else{
    root.style.fontSize='';['--ds','--bunker-w','--shop-w'].forEach(k=>root.style.removeProperty(k));
    b.classList.remove('short-win');
  }
  // too small? (computers: window must stay usable; phones held sideways: ask to turn it upright)
  const phone=IS_MOBILE_DEVICE&&!IS_DESKTOP;
  const tiny=phone?(H<230&&W>H):(W<520||H<380); // phones held sideways get their own layout (js/34-wide-layouts.js); only truly tiny screens are asked to turn
  const ov=document.getElementById('tooSmallOverlay');
  if(ov){
    ov.querySelector('.ts-msg').textContent=phone?'Turn your phone upright to play':'Please make this window bigger';
    ov.querySelector('.ts-sub').textContent=phone?'This screen is too short':'The game needs a little more room (at least 520 × 380)';
  }
  b.classList.toggle('too-small',tiny);
  if(window._chkNarrow)window._chkNarrow();
  if(typeof fitPadAreaSoon==='function')fitPadAreaSoon();
}
// when the centre column is narrow, stack the score above the two trackers instead of squeezing them side by side
(function(){
  const gv=document.getElementById('gameView');
  const chk=()=>{if(!gv)return;document.body.classList.toggle('narrow-center',IS_DESKTOP&&gv.clientWidth>0&&gv.clientWidth<680);};
  if(gv&&typeof ResizeObserver!=='undefined')new ResizeObserver(chk).observe(gv);
  addEventListener('resize',()=>setTimeout(chk,50));
  window._chkNarrow=chk;
})();
addEventListener('resize',applyWindowScale);
addEventListener('orientationchange',()=>setTimeout(applyWindowScale,250));

function recheckDesktopMode(){
  applyWindowScale();
  const now=_detectDesktop();
  if(now===IS_DESKTOP)return;
  IS_DESKTOP=now;
  document.body.classList.toggle('desktop-mode',IS_DESKTOP);
  if(IS_DESKTOP)applyDesktopMode();
  else{ // back to the phone layout
    const sv=document.getElementById('storeView'),bv=document.getElementById('bunkerView');
    sv&&sv.classList.remove('sidebar-collapsed');bv&&bv.classList.remove('sidebar-collapsed');
  }
  applyWindowScale();
  if(typeof requestRender==='function')requestRender();
  setTimeout(()=>{typeof clampBouncersToBounds==='function'&&clampBouncersToBounds();},100);
}
(function(){
  let t=null;
  addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(recheckDesktopMode,200);});
})();

function applyDesktopMode(){
  const useDesktop = IS_DESKTOP;
  applyWindowScale();
  document.body.classList.toggle('desktop-mode', useDesktop);

  // Show mobile view toggle row only on desktop
  if(useDesktop){
    // Ensure both sidebars start visible and populated
    const sv = document.getElementById('storeView');
    const bv = document.getElementById('bunkerView');
    if(sv){sv.classList.remove('sidebar-collapsed');}
    if(bv){bv.classList.remove('sidebar-collapsed');}
    // On desktop hide the old mobile slide classes
    document.body.classList.remove('store-open','bunker-open');
    // Only render panels if a game is loaded
    if(document.body.classList.contains('game-active')){
      renderStore();
      renderBunkerView();
    }
    updateCollapseBtn('shop', false);
    updateCollapseBtn('bunker', false);
  }
  // Always refresh arrow state after layout changes
  if(typeof updateOnboardingArrows==='function') setTimeout(updateOnboardingArrows,100);
}

function updatePartyBtnPosition(){
  if(!document.body.classList.contains('desktop-mode')) return;
  const pb = document.getElementById('partyBtn');
  if(!pb) return;
  const sv = document.getElementById('storeView');
  const shopCollapsed = sv && sv.classList.contains('sidebar-collapsed');
  pb.style.right = shopCollapsed ? '1.4rem' : 'calc(var(--shop-w,380px) + 1.4rem)';
}

function updateCollapseBtn(side, collapsed){
  if(side==='shop'){
    const btn = document.getElementById('collapseShopBtn');
    if(btn) btn.textContent = collapsed ? '◀ FUSEBOX' : 'FUSEBOX ▶';
  } else {
    const btn = document.getElementById('collapseBunkerBtn');
    // v0.2.349: the tab names the panel it will show. While the cockpit is up, that is COCKPIT.
    const ck=document.body.classList.contains('cockpit-open');
    const label=ck?'COCKPIT':'BUNKER';
    if(btn) btn.textContent = collapsed ? label+' ▶' : '◀ '+label;
  }
}

// Collapse toggle handlers
document.getElementById('collapseShopBtn')&&document.getElementById('collapseShopBtn').addEventListener('click',()=>{
  const sv = document.getElementById('storeView');
  const collapsed = sv.classList.toggle('sidebar-collapsed');
  updateCollapseBtn('shop', collapsed);
  // Opening the shop sidebar counts as visiting the shop — hide the arrow
  if(!collapsed){ shopOpenCount=Math.max(shopOpenCount,1); updateOnboardingArrows(); renderStore(); }
  updatePartyBtnPosition();
  setTimeout(repositionCollapseButtons,350);
});
document.getElementById('collapseBunkerBtn')&&document.getElementById('collapseBunkerBtn').addEventListener('click',()=>{
  const bv = document.getElementById('bunkerView');
  const collapsed = bv.classList.toggle('sidebar-collapsed');
  updateCollapseBtn('bunker', collapsed);
  // Re-render bunker when expanding so stats are always fresh
  if(!collapsed){renderBunkerView();}
  setTimeout(repositionCollapseButtons,350);
});

// Reposition collapse buttons dynamically based on sidebar widths
function repositionCollapseButtons(){
  if(!document.body.classList.contains('desktop-mode')) return;
  const gs = document.getElementById('gameScreen');
  if(!gs) return;
  const bv = document.getElementById('bunkerView');
  const sv = document.getElementById('storeView');
  const bunkerCollapsed = bv && bv.classList.contains('sidebar-collapsed');
  const shopCollapsed = sv && sv.classList.contains('sidebar-collapsed');
  const bunkerW = bunkerCollapsed ? 0 : (bv ? bv.getBoundingClientRect().width : 300);
  const shopW = shopCollapsed ? 0 : (sv ? sv.getBoundingClientRect().width : 320);
  const cb = document.getElementById('collapseBunkerBtn');
  const cs = document.getElementById('collapseShopBtn');
  if(cb) cb.style.left = bunkerW + 'px';
  if(cs) cs.style.right = shopW + 'px';
}

// ── Settings Panel ──
function openSettings(){
  syncSettingsUI();
  if(typeof _paintLayoutSetting==='function')_paintLayoutSetting();
  document.getElementById('settingsPanel').classList.add('open');
}
function closeSettings(){
  document.getElementById('settingsPanel').classList.remove('open');
  saveV5Settings();
}

function syncSettingsUI(){
  // Sync master volume from existing soundboard slider
  const mv = document.getElementById('masterVolSlider');
  const smv = document.getElementById('settingsMasterSlider');
  if(mv && smv) smv.value = mv.value;
  const muteBtn = document.getElementById('masterMuteBtn');
  const sMuteBtn = document.getElementById('settingsMuteBtn');
  if(muteBtn && sMuteBtn) sMuteBtn.textContent = muteBtn.textContent;

  const bgOld = document.getElementById('bgMusicToggle');
  const bgNew = document.getElementById('settingsBgMusic');
  if(bgOld && bgNew) bgNew.checked = bgOld.checked;


}

// Settings master volume — bridge to existing audio system
document.getElementById('settingsMasterSlider')&&document.getElementById('settingsMasterSlider').addEventListener('input',function(){
  const mv = document.getElementById('masterVolSlider');
  if(mv){mv.value=this.value;mv.dispatchEvent(new Event('input'));}
  const mn = document.getElementById('masterVolNum');
  if(mn){mn.value=Math.round(this.value*100);}
});
document.getElementById('settingsMuteBtn')&&document.getElementById('settingsMuteBtn').addEventListener('click',()=>{
  const oldBtn = document.getElementById('masterMuteBtn');
  if(oldBtn) oldBtn.click();
  const sMuteBtn = document.getElementById('settingsMuteBtn');
  const oldBtnAfter = document.getElementById('masterMuteBtn');
  if(sMuteBtn && oldBtnAfter) sMuteBtn.textContent = oldBtnAfter.textContent;
});
document.getElementById('settingsBgMusic')&&document.getElementById('settingsBgMusic').addEventListener('change',function(){
  const old = document.getElementById('bgMusicToggle');
  if(old){old.checked=this.checked;old.dispatchEvent(new Event('change'));}
});

// Particles toggle


// Reset save file
document.getElementById('settingsSaveExitBtn')&&document.getElementById('settingsSaveExitBtn').addEventListener('click',()=>{
  closeSettings();
  autoSave();
  if(typeof goToHomeScreen==='function') goToHomeScreen();
  else location.reload();
});

document.getElementById('settingsCloseBtn')&&document.getElementById('settingsCloseBtn').addEventListener('click',closeSettings);

// Socials button
const socialsBtn=document.getElementById('socialsBtn');
const socialsModal=document.getElementById('socialsModal');
function openSocials(){socialsModal.style.display='flex';}
socialsBtn&&socialsBtn.addEventListener('click',openSocials);
socialsBtn&&socialsBtn.addEventListener('touchend',e=>{e.preventDefault();openSocials();});
const settingsSocialsBtn=document.getElementById('settingsSocialsBtn');
settingsSocialsBtn&&settingsSocialsBtn.addEventListener('click',()=>{closeSettings();openSocials();});
socialsModal&&socialsModal.addEventListener('click',e=>{if(e.target===socialsModal)socialsModal.style.display='none';});


// ── Fit the drum pad grid into the vertical space left over (desktop) ──
// With many sequencer tracks (e.g. 6) the pads used to be pushed off the bottom / the last track got clipped.
// This measures the free height and shrinks the pad grid just enough (never above its normal size).
const PAD_GRID_CAPS={1:160,2:326,3:410,4:410,5:560,6:560,7:680,8:680};
const PAD_GRID_MIN_W=200;
// phone: balance the whole composition vertically. The leftover space between the header and the SETTINGS / EDIT PADS
// buttons is split into equal gaps — header | score+trackers | (sequencer) | pads | buttons — so nothing hugs the top.
// (Pad heights are fixed BEFORE this runs, so the extra margins never change the pad sizing.)
function clearPhoneBalance(){
  ['scoreRow','seqArea'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.marginTop='';});
  const pa=document.querySelector('#gameView .pad-area');if(pa)pa.style.marginTop='';
}
function centerPhonePads(grid,sb,seqOn){
  grid.style.marginTop='';
  const b=document.body.classList;
  if(!sb||b.contains('store-open')||b.contains('bunker-open')||b.contains('desktop-mode'))return;
  const app=document.querySelector('#gameView .app');if(!app||app.offsetHeight===0)return;
  const vis=e=>e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0;
  const scoreRow=document.getElementById('scoreRow'),seqArea=document.getElementById('seqArea'),pa=document.querySelector('#gameView .pad-area');
  const padsOn=vis(pa)&&grid.offsetParent!==null;
  const anchors=[scoreRow,vis(seqArea)?seqArea:null,padsOn?pa:null].filter(vis);
  if(!anchors.length)return;
  const last=padsOn?grid:anchors[anchors.length-1];
  const free=sb.getBoundingClientRect().top-8-last.getBoundingClientRect().bottom;
  if(free<14)return;
  const each=Math.floor(free/(anchors.length+1));
  anchors.forEach(e=>{e.style.marginTop=each+'px';});
}
function fitPadArea(){
  const grid=document.getElementById('padGrid');
  const app=document.querySelector('#gameView .app');
  const area=grid&&grid.closest('.pad-area');
  if(!grid||!app||!area)return;
  // sideways phone / desktop DAW mode have their own one-row pad sizing (js/34-wide-layouts.js)
  if(document.body.classList.contains('phone-land')){document.body.classList.remove('pad-fit');clearPhoneBalance();if(typeof fitLandPads==='function')fitLandPads();return;}
  if(document.body.classList.contains('daw-wide')){grid.style.maxWidth='';grid.style.height='';grid.style.marginTop='';return;}
  if(!document.body.classList.contains('desktop-mode')&&(document.body.classList.contains('store-open')||document.body.classList.contains('bunker-open')))return; // phone: home is off-screen — keep its last layout so it doesn't reflow on return
  if(!document.body.classList.contains('desktop-mode')||app.offsetHeight===0){
    grid.style.maxWidth='';grid.style.marginTop='';grid.style.marginLeft='';grid.style.marginRight='';clearPhoneBalance();
    // phone layout: size the pads to the space left above the SETTINGS / EDIT PADS buttons so they never overlap
    // v0.2.207: the bottom limit is whichever bottom-row button is really on screen (iPads use the thumb row, where the
    //   old SETTINGS button is hidden, so the pads used to run under the row on a sideways iPad)
    const sb=['soundboardBtn','settingsOpenBtn','openBunkerBtn','padEditToggleBtn'].map(id=>document.getElementById(id)).find(e=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.top>innerHeight*.5;})||null;
    // v0.2.208 (Galaxy Fold): no bottom button on screen = use the bottom of the window (minus the thumb row's height)
    const sbTop=()=>sb?sb.getBoundingClientRect().top:innerHeight-64;
    const nPads=Math.max(1,Math.min(8,parseInt(grid.getAttribute('data-pads'))||1));
    const seqOn=document.body.classList.contains('seq-on');
    // tablets held sideways / short computer windows: wide pads would eat the sequencer's room, so keep the pad grid about screen-height wide
    if(innerWidth>innerHeight&&grid.parentElement){const cap=Math.round(Math.min(grid.parentElement.clientWidth,innerHeight*0.8));if(cap<grid.parentElement.clientWidth-20){grid.style.maxWidth=cap+'px';grid.style.marginLeft='auto';grid.style.marginRight='auto';}}
    if(grid.offsetParent!==null&&!document.body.classList.contains('store-open')&&!document.body.classList.contains('bunker-open')){
      const nn=Math.max(1,Math.min(8,parseInt(grid.getAttribute('data-pads'))||1));
      const colsN=nn<=1?1:(nn===3?3:(nn<=4?2:(nn<=6?3:4)));
      const rowsN=Math.ceil(nn/colsN);
      const natural=rowsN*((grid.clientWidth-(colsN-1)*6)/colsN/1.4)+(rowsN-1)*6;
      // v0.2.208 (Galaxy Fold / big system font): a tall header used to push the pads under the bottom buttons with only their
      //   tops showing. Measure with the normal header; if the pads would get squashed, shrink the header (body.pad-squeeze) and measure again.
      const B=document.body.classList;
      const roomNow=()=>sbTop()-10-grid.getBoundingClientRect().top;
      B.remove('pad-squeeze');let room=roomNow();
      if(room<Math.min(natural,rowsN*90)){B.add('pad-squeeze');room=roomNow();}
      if(seqOn||nPads>=2||room<natural){
        // sequencer on: never taller than natural; sequencer off: let pads grow (up to 35% taller) to fill the free space
        const want=seqOn?Math.min(natural,room):Math.min(natural*1.35,room);
        // always fit what's left (never below ~40px a row: they stay tappable)
        document.body.classList.add('pad-fit');grid.style.height=Math.floor(Math.max(want,rowsN*40))+'px';centerPhonePads(grid,sb||document.getElementById('soundboardBtn'),seqOn);return;
      }
    }
    document.body.classList.remove('pad-fit','pad-squeeze');grid.style.height='';centerPhonePads(grid,sb||document.getElementById('soundboardBtn'),seqOn);
    return;
  }
  document.body.classList.remove('pad-fit');grid.style.height='';grid.style.marginTop='';
  const n=Math.max(1,Math.min(8,parseInt(grid.getAttribute('data-pads'))||1));
  // sequencer not unlocked yet (early game): the pads are the whole screen, so let them be much bigger
  const _cols=n<=1?1:(n===3?3:(n<=4?2:(n<=6?3:4)));
  // early game: every pad is a comfortable ~195px square no matter how many there are (1 pad isn't giant, 3 aren't tiny)
  const cap=document.body.classList.contains('seq-on')?(PAD_GRID_CAPS[n]||410):Math.min(900,_cols*195+(_cols-1)*6);
  // height used by everything except the pad area
  let used=0;
  [...app.children].forEach(ch=>{
    if(ch===area)return;
    const cs=getComputedStyle(ch);
    if(cs.display==='none'||cs.position==='absolute'||cs.position==='fixed')return;
    used+=ch.getBoundingClientRect().height+parseFloat(cs.marginTop)+parseFloat(cs.marginBottom);
  });
  const acs=getComputedStyle(app),acsArea=getComputedStyle(area);
  const inner=app.clientHeight-parseFloat(acs.paddingTop)-parseFloat(acs.paddingBottom);
  let avail=inner-used-parseFloat(acsArea.paddingTop)-parseFloat(acsArea.paddingBottom)-24; // 24px breathing room
  // early game (no sequencer yet): the stretched middle block eats the measured space, so give the pads up to ~40% of the column height
  if(!document.body.classList.contains('seq-on'))avail=Math.max(avail,inner*0.4);
  // grid geometry (matches the CSS: 4:3 pads, 6px gap, columns per pad count)
  const cols=n<=1?1:(n===3?3:(n<=4?2:(n<=6?3:4)));
  const rows=Math.ceil(n/cols);
  const gap=6,ratio=document.body.classList.contains('seq-on')?0.75:1; // early game: square pads
  const padH=(avail-(rows-1)*gap)/rows;
  let W=(padH/ratio)*cols+(cols-1)*gap;
  W=Math.max(PAD_GRID_MIN_W,Math.min(cap,W));
  grid.style.maxWidth=Math.floor(W)+'px';
  // v0.2.198: never past the bottom of the window. The estimate above can overshoot (early game forces ~40% of the column,
  // short browser windows), so measure where the pads really end and shrink the grid until the last row fits.
  for(let k=0;k<6;k++){
    const gr=grid.getBoundingClientRect();if(!gr.height)break;
    const ar=app.getBoundingClientRect(),limit=Math.min(innerHeight,ar.bottom||innerHeight)-24;
    const spill=app.scrollHeight-app.clientHeight,over=gr.bottom-limit;if(over<=1&&spill<=1)break;
    // the column is centred, so once it overflows, shrinking by d only lifts the bottom about d/2: take off twice the
    // overshoot, and at least the amount the column spills (that spill is what pushes the title off the top)
    const nh=Math.max(rows*60,gr.height-Math.max(over*(spill>1?2:1),spill));
    const w2=Math.floor(Math.max(120,Math.min(W,gr.width*nh/gr.height)));if(w2>=Math.floor(gr.width))break;
    grid.style.maxWidth=w2+'px';W=w2;
  }
}
(function(){
  let raf=0;
  const schedule=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;fitPadArea();});};
  window.fitPadAreaSoon=schedule;
  window.addEventListener('resize',schedule);
  setInterval(()=>{if(!document.hidden)schedule();},1200);
  if(typeof ResizeObserver!=='undefined'){
    const ro=new ResizeObserver(schedule);
    const app=document.querySelector('#gameView .app');
    if(app){ro.observe(app);[...app.children].forEach(ch=>{if(!ch.classList.contains('pad-area'))ro.observe(ch);});}
  }
  schedule();
})();

// ── Keep the aliens from crossing the pad editor window ──
// The alien layer floats above everything, so while Edit Pads is open we cut holes in it
// where the editor (pad area, pad-count picker, reminder bubble) is, so the aliens pass behind it.
// (The sequencer itself is NOT cut out — aliens may float over it.)
(function(){
  const layer=document.getElementById('alienLayer');
  if(!layer)return;
  let last='';
  function rects(){
    const out=[];
    const sels=padEditMode?['.pad-area','#padCountSelector','#editModeReminder']:[];
    sels.forEach(sel=>{
      document.querySelectorAll(sel).forEach(el=>{
        if(el.closest('#homeScreen'))return;
        const cs=getComputedStyle(el);
        if(cs.display==='none'||cs.visibility==='hidden')return;
        // the reminder's wrapper is stretched tall; only its bubble should block the aliens
        const tgt=(sel==='#editModeReminder'&&el.firstElementChild)?el.firstElementChild:el;
        const r=tgt.getBoundingClientRect();
        if(r.width<4||r.height<4)return;
        out.push(r);
      });
    });
    return out;
  }
  // Any open pop-up window (reassign pad, save/load/clear) hides the aliens completely while it is open
  function modalOpen(){
    if(document.getElementById('padAssignModal')?.classList.contains('open'))return true;
    return ['savePatModal','loadPatModal','clearTrackModal'].some(id=>{
      const m=document.getElementById(id);return m&&m.style.display&&m.style.display!=='none';
    });
  }
  function update(){
    const hide=modalOpen();
    if(hide!==layer._hiddenByModal){layer._hiddenByModal=hide;layer.style.visibility=hide?'hidden':'';}
    const rs=rects();
    let v='none';
    if(rs.length){
      const W=innerWidth,H=innerHeight;
      let pts=`0px 0px,${W}px 0px,${W}px ${H}px,0px ${H}px,0px 0px`;
      rs.forEach(r=>{
        const x1=Math.round(r.left),y1=Math.round(r.top),x2=Math.round(r.right),y2=Math.round(r.bottom);
        pts+=`,${x1}px ${y1}px,${x1}px ${y2}px,${x2}px ${y2}px,${x2}px ${y1}px,${x1}px ${y1}px,0px 0px`;
      });
      v=`polygon(evenodd,${pts})`;
    }
    if(v!==last){last=v;layer.style.clipPath=v;layer.style.webkitClipPath=v;}
  }
  setInterval(()=>{if(!document.hidden)update();},100);
  addEventListener('resize',update);
  update();
})();
