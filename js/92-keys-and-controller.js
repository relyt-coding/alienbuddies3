// ══════════════════════════════════════════════
//  KEYBOARD CARDS + GAME CONTROLLERS (v0.2.228)
//
//  1) MATCHING GAME ON THE KEYBOARD: the arrow keys move a glowing cursor between the cards (it jumps to the nearest
//     card in that direction, so any grid shape works, and wraps round to the far side at each edge) and Space / Enter
//     flips the card under it, through the card's own click handler. The first arrow (or Space) only shows the cursor.
//     On the intro card, Space after the flip presses DONE.
//     The win screen is still js/91's (Space claims the prize). A mouse click or a tap hides the cursor again.
//
//  2) CONTROLLERS: one small layer turns a gamepad into the keys the game already understands, so every keyboard
//     feature works on a controller without its own code:
//       D-pad / left stick → arrow keys (held = repeats)   ·   A (bottom button) → Space   ·   B (right button) → Escape
//       X / Y → Enter / Space (so either face button "presses")
//     Space keeps its meaning everywhere: unlock the next thing (js/91), jump in Planet Hop / Buddy Race, flip a card.
//     Key events carry `fromPad:true` in case a feature ever needs to tell them apart. Later: pads on the shoulder buttons.
// ══════════════════════════════════════════════
(function(){
  const B=document.body.classList,$=id=>document.getElementById(id);
  // v0.2.266: while the hatch screen is up it owns the keyboard. Every other pad of this file (file select, cockpit,
  //   shop, name card, matching game, Vault, pad list) stands down, so SPACE / ENTER / the arrows always reach the egg —
  //   before this, a computer with the Fusebox sidebar open could swallow SPACE and the egg never cracked.
  const eggUp=()=>{const e=$('eggReveal');return !!(e&&e.classList.contains('on'));};

  // ── 1) matching game cursor ──
  let cur=-1,shown=false;
  const modalOpen=()=>{const m=$('matchingModal');return !!m&&getComputedStyle(m).display!=='none';};
  const winOpen=()=>{const v=$('matchVictory');return !!v&&getComputedStyle(v).display!=='none';};
  const cards=()=>[...document.querySelectorAll('#matchGrid .match-card')];
  function paint(){cards().forEach((c,i)=>c.classList.toggle('mk-cur',shown&&i===cur));}
  function firstFree(L){const i=L.findIndex(c=>!c.classList.contains('flipped')&&!c.classList.contains('matched'));return i<0?0:i;}
  // v0.2.235: at an edge the cursor wraps to the far side of the same row / column (right → leftmost, up → bottom row)
  function wrap(dx,dy,L,cur,cx,cy){
    let best=-1,bv=-Infinity;
    L.forEach((c,i)=>{if(i===cur)return;const r=c.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      if(dx){
        if(Math.abs(y)>r.height*.5)return;                       // same row
        if(dx<0?x<=0:x>=0)return;                                // on the far side of the board
        const v=dx<0?x:-x;if(v>bv){bv=v;best=i;}
      }else{
        if(Math.abs(x)>r.width*.5)return;                        // same column
        if(dy<0?y<=0:y>=0)return;
        const v=dy<0?y:-y;if(v>bv){bv=v;best=i;}
      }});
    return best;
  }
  function move(dx,dy){
    const L=cards();if(!L.length)return;
    if(!shown||cur<0||cur>=L.length){shown=true;cur=firstFree(L);paint();return;}
    const r0=L[cur].getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    let best=-1,bd=Infinity;
    L.forEach((c,i)=>{if(i===cur)return;const r=c.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<4)return;                                   // has to be in that direction
      const d=along+side*2.2;if(d<bd){bd=d;best=i;}});     // prefer cards straight ahead over diagonal ones
    if(best<0)best=wrap(dx,dy,L,cur,cx,cy);                // edge: wrap round to the other side
    if(best>=0){cur=best;paint();try{if(typeof playMatchTick==='function')playMatchTick();}catch(e){}}
    else{const c=L[cur];c.classList.remove('mk-bump');void c.offsetWidth;c.classList.add('mk-bump');}
  }
  function press(){
    const L=cards();if(!L.length)return;
    // the intro card: once it's open, Space presses its DONE button
    const done=[...document.querySelectorAll('#matchGrid > button')].find(b=>getComputedStyle(b).display!=='none');
    if(done){done.click();shown=false;cur=-1;return;}
    if(!shown||cur<0||cur>=L.length){shown=true;cur=firstFree(L);paint();if(L.length>1)return;}
    L[cur].click();
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!modalOpen()||winOpen()||e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const k=e.code||e.key,dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];
    if(dir){e.preventDefault();e.stopImmediatePropagation();move(dir[0],dir[1]);return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)press();}
  },true);
  // a new grid (next level) starts without a cursor until you use the keys again; the mouse / a tap hides it
  const grid=$('matchGrid');
  if(grid)new MutationObserver(()=>{const n=cards().length;if(cur>=n)cur=-1;if(shown){if(cur<0){cur=firstFree(cards());}paint();}}).observe(grid,{childList:true});
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&shown&&modalOpen()){shown=false;paint();}},true);

  const css=document.createElement('style');css.textContent=`
#matchGrid .match-card.mk-cur{outline:3px solid #7fffd0;outline-offset:4px;border-radius:14px;box-shadow:0 0 22px 4px rgba(0,255,170,.55);z-index:3;}
#matchGrid .match-card.mk-cur:not(.flipped){animation:mkPulse 1.1s ease-in-out infinite;}
@keyframes mkPulse{50%{outline-color:#ffffff;box-shadow:0 0 30px 8px rgba(0,255,170,.75);}}
#matchGrid .match-card.mk-bump{animation:mkBump .25s ease-in-out;}
@keyframes mkBump{30%{transform:translateX(-4px);}70%{transform:translateX(4px);}}`;
  document.head.appendChild(css);

  // ── 3) THE VAULT ON THE KEYBOARD (v0.2.249) ──
  //  The arrow keys walk the Vault and Space / Enter presses what the glowing ring is on. The ring starts ON BACK the
  //  moment the Vault opens, so backing out is a single press; then DOWN takes you into the tabs and the tiles. An open
  //  entry pop-up (or the help card) takes Space for its own button. A mouse click or a tap hides the ring again.
  let vCur=null,vShown=false;
  const vOpen=()=>{const b=document.body.classList;return b.contains('vault-open')||!!($('vaultModal')&&$('vaultModal').classList.contains('open'));};
  const vPop=()=>{const p=$('vaultPop'),h=$('vaultHelp');
    return (p&&p.classList.contains('on'))?p:((h&&h.classList.contains('on'))?h:null);};
  function vItems(){
    const box=$('vaultBox');if(!box)return [];
    const out=[],back=$('vaultClose');if(back)out.push(['back',back]);
    [...box.querySelectorAll('.vt-tab')].forEach((e,i)=>out.push(['tab'+i,e]));
    [...box.querySelectorAll('.vb-tile')].forEach((e,i)=>out.push(['tile'+i,e]));
    return out;
  }
  function vPaint(){
    const items=vItems(),cur=vCur;
    items.forEach(([k,e])=>e.classList.toggle('vk-cur',vShown&&k===cur));
  }
  function vFocus(k,scroll){
    vCur=k;vShown=true;vPaint();
    if(scroll){const it=vItems().find(([kk])=>kk===k);if(it)try{it[1].scrollIntoView({block:'nearest'});}catch(e){}}
  }
  function vMove(dx,dy){
    const items=vItems();if(!items.length)return;
    if(!vShown||!items.some(([k])=>k===vCur)){vFocus('back');return;}
    const curEl=items.find(([k])=>k===vCur)[1],r0=curEl.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    // v0.2.249: DOWN from BACK goes to the tab bar first, so the walk is header → tabs → tiles
    const pool=(vCur==='back'&&dy>0&&items.some(([k])=>k.startsWith('tab')))?items.filter(([k])=>k.startsWith('tab')):items;
    let best=null,bd=Infinity;
    pool.forEach(([k,e])=>{if(k===vCur)return;const r=e.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<4)return;                                  // has to be in that direction
      const d=along+Math.max(0,side-r.height*.5)*2.4;     // prefer straight ahead over diagonal
      if(d<bd){bd=d;best=k;}});
    if(best)vFocus(best,true);
    else{curEl.classList.remove('vk-bump');void curEl.offsetWidth;curEl.classList.add('vk-bump');}
  }
  function vPress(){
    const pop=vPop();
    if(pop){const b=pop.querySelector('button');if(b)b.click();else pop.classList.remove('on');return;}
    const items=vItems();if(!items.length)return;
    if(!vShown||!items.some(([k])=>k===vCur)){vFocus('back');return;}
    const el=items.find(([k])=>k===vCur)[1];if(el)el.click();
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!vOpen()||e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const k=e.code||e.key,dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];
    if(dir){e.preventDefault();e.stopImmediatePropagation();vMove(dir[0],dir[1]);return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)vPress();}
  },true);
  // the Vault opening puts the ring on BACK straight away; closing clears it
  function vOnOpen(){
    if(!vOpen()){vShown=false;vCur=null;vPaint();return;}
    if(!vShown){vCur='back';setTimeout(()=>{if(vOpen()&&!vShown)vFocus('back');},40);}
  }
  new MutationObserver(vOnOpen).observe(document.body,{attributes:true,attributeFilter:['class']});
  {const vm=$('vaultModal');if(vm)new MutationObserver(vOnOpen).observe(vm,{attributes:true,attributeFilter:['class']});}
  // a new tab / a re-render keeps the ring on the same kind of thing
  {const vb=$('vaultBody');if(vb)new MutationObserver(()=>{if(vShown&&vOpen())vPaint();}).observe(vb,{childList:true});}
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&vShown&&vOpen()){vShown=false;vPaint();}},true);

  const vcss=document.createElement('style');vcss.textContent=`
#vaultBody{padding-left:4px;padding-right:4px;}
#vaultBox .vk-cur{outline:0;box-shadow:inset 0 0 0 3px #e0e055,inset 0 0 18px 3px rgba(224,224,85,.32);position:relative;z-index:4;}
#vaultBox .vk-cur:not(.own){animation:vkPulse 1.2s ease-in-out infinite;}
@keyframes vkPulse{50%{box-shadow:inset 0 0 0 3px #ffffff,inset 0 0 24px 6px rgba(224,224,85,.48);}}
#vaultBox .vk-bump{animation:vkBump .25s ease-in-out;}
@keyframes vkBump{30%{transform:translateX(-4px);}70%{transform:translateX(4px);}}`;
  document.head.appendChild(vcss);

  // ── 4) THE PAD SOUND LIST ON THE KEYBOARD (v0.2.249) ──
  //  Up / Down walk the sound list with a glowing ring (it opens on the pad's current sound, or the first one when the pad
  //  is empty), Left / Right nudge that sound's volume, Space / Enter picks it — which closes the list and fills the pad.
  //  Escape closes without choosing. A mouse click or a tap hides the ring again.
  let pCur=null,pShown=false;
  const pModal=()=>{const m=$('padAssignModal');return !!m&&m.classList.contains('open');};
  const pItems=()=>[...document.querySelectorAll('#padAssignList .pa-item')];
  // v0.2.255: the KEY BIND box is the row above the sounds (computers only), so UP from the first sound reaches it
  const kBind=()=>{const d=$('padKeybindDisplay');return d&&d.offsetParent!==null?d:null;};
  const pAll=()=>{const k=kBind();return k?[k,...pItems()]:pItems();};
  const pIsBind=el=>!!el&&el.id==='padKeybindDisplay';
  function pPaint(){const cur=pCur;pAll().forEach(e=>e.classList.toggle('pa-cur',pShown&&e===cur));}
  function pFocus(el,scroll){pCur=el;pShown=true;pPaint();if(scroll&&el){try{el.scrollIntoView({block:'nearest'});}catch(e){}}}
  function pStart(){const L=pItems();if(!L.length&&!kBind()){pCur=null;pShown=true;return;}pFocus(L.find(e=>e.classList.contains('active'))||L[0]||kBind(),true);}
  function pMove(d){
    const L=pAll();if(!L.length)return;
    if(!pShown||!pCur||!L.includes(pCur)){pFocus(L[0],true);return;}
    const i=L.indexOf(pCur),j=Math.max(0,Math.min(L.length-1,i+d));
    if(j!==i)pFocus(L[j],true);
    else{const e=L[i];e.classList.remove('pa-bump');void e.offsetWidth;e.classList.add('pa-bump');}
  }
  function pVolume(d){
    if(!pCur||pIsBind(pCur))return;
    const r=pCur.querySelector('.pa-vol-slider'),n=pCur.querySelector('.pa-vol-num');
    if(!r)return;
    const v=Math.max(0,Math.min(1,Math.round((parseFloat(r.value||0.75)+d)*100)/100));
    r.value=v;if(n)n.value=Math.round(v*100);
    r.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function pPreview(){
    // SHIFT on a sound plays it at its own volume, so you can hear what you set before choosing it
    if(!pCur||pIsBind(pCur))return;
    const id=pCur.dataset&&pCur.dataset.snd;if(!id)return;
    try{getCtx();playSound(id);}catch(e){}
    try{if(typeof paFlashItem==='function')paFlashItem(pCur);}catch(e){}
  }
  function pPick(){
    const L=pAll();if(!L.length)return;
    if(!pShown||!pCur||!L.includes(pCur)){pFocus(L[0],true);return;}
    if(pIsBind(pCur)){setTimeout(()=>{const b=$('padKeybindDisplay');if(b)b.click();},0);return;}   // let this key finish first
    try{pCur.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));}
    catch(e){pCur.dispatchEvent(new MouseEvent('pointerdown',{bubbles:true,cancelable:true}));}
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!pModal())return;
    if(typeof bindingListenActive!=='undefined'&&bindingListenActive)return;   // js/05 is waiting for the key to bind
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const k=e.code||e.key;
    if(k==='ShiftLeft'||k==='ShiftRight'){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat){if(pIsBind(pCur))pPick();else pPreview();}
      return;
    }
    if(k==='ArrowUp'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)pMove(-1);return;}
    if(k==='ArrowDown'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)pMove(1);return;}
    if(k==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();pVolume(-.05);return;}
    if(k==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();pVolume(.05);return;}
    if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(typeof closePadAssignModal==='function')closePadAssignModal();return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)pPick();}
  },true);
  {const m=$('padAssignModal');
   if(m)new MutationObserver(()=>{
     if(pModal()){if(!pShown||!document.querySelector('#padAssignList .pa-item'))setTimeout(pStart,20);else pPaint();}
     else{pShown=false;pCur=null;pPaint();}
   }).observe(m,{attributes:true,attributeFilter:['class']});}
  {const l=$('padAssignList');
   if(l)new MutationObserver(()=>{if(pModal()&&pShown)pPaint();}).observe(l,{childList:true});}
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&pShown&&pModal()){pShown=false;pPaint();}},true);

  // ── 5) THE HATCH SCREEN (v0.2.254) ──
  //  Once NAME IT / AWESOME! are up: SPACE or ENTER is AWESOME! (the old default), SHIFT is NAME IT, and any arrow key
  //  brings up a ring over the two buttons so you can pick the other one (SPACE / ENTER then presses whatever the ring is
  //  on). A controller's A button is Space and its d-pad is the arrows, so it all works from a pad too.
  let eSel='ok',eShown=false,eWasReady=false;
  function ePaint(){
    const ok=$('erOk'),nm=$('erName');
    if(ok)ok.classList.toggle('er-cur',eShown&&eSel==='ok');
    if(nm)nm.classList.toggle('er-cur',eShown&&eSel==='name');
  }
  // the first arrow brings the ring up ON AWESOME (the default choice); each arrow after it swaps
  function eArrow(){
    if(!eShown){eShown=true;eSel='ok';ePaint();return;}
    eSel=eSel==='ok'?'name':'ok';ePaint();
  }
  function ePress(which){const b=$(which==='name'?'erName':'erOk');if(b)b.click();}
  document.addEventListener('keydown',e=>{
    const root=$('eggReveal');
    if(!root||!root.classList.contains('on')||!root.classList.contains('show-btns'))return;
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const k=e.code||e.key;
    if(k==='ShiftLeft'||k==='ShiftRight'){e.preventDefault();e.stopImmediatePropagation();ePress('name');return;}
    if(/^Arrow/.test(k)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)eArrow();return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.shiftKey){if(!e.repeat)ePress('name');return;}
      if(!e.repeat)ePress(eShown?eSel:'ok');
    }
  },true);

  // the ring belongs to one appearance of the buttons: watch the reveal node (js/50 rebuilds it) and start clean each time
  let eObs=null,eObsNode=null;
  function eWatch(){
    const r=$('eggReveal');
    if(r===eObsNode)return;
    eObsNode=r;
    if(eObs)try{eObs.disconnect();}catch(e){}
    eObs=null;
    if(!r)return;
    eObs=new MutationObserver(()=>{
      const ready=r.classList.contains('on')&&r.classList.contains('show-btns');
      if(ready&&!eWasReady){eWasReady=true;eShown=false;eSel='ok';ePaint();}
      else if(!ready&&eWasReady){eWasReady=false;eShown=false;eSel='ok';ePaint();}
    });
    eObs.observe(r,{attributes:true,attributeFilter:['class']});
  }
  eWatch();setInterval(eWatch,700);

  // ── 6) THE BUDDY NAME CARD ON KEYS / CONTROLLER (v0.2.257) ──
  //  Arrows walk everything on the card — ✕ · NAME FOR ME · SAVE · CLEAR · the letter grid when it is up · ‹ › — and
  //  SPACE / ENTER presses what the ring is on (a grid cell types that letter, DONE saves). SHIFT saves. With a gamepad
  //  connected the letter grid is added automatically, so a pad can type a name without any keyboard.
  const PAD_ROWS=[
    ['A','B','C','D','E','F','G'],
    ['H','I','J','K','L','M','N'],
    ['O','P','Q','R','S','T','U'],
    ['V','W','X','Y','Z','0','1'],
    ['2','3','4','5','6','7','8'],
    ['9',' ','⌫','DONE']
  ];
  let pkPanel=null,pkCur=null,pShown2=false;
  const nmModal=()=>{const m=$('alienNameModal');return !!m&&m.classList.contains('open');};
  const nmInput=()=>$('bdyTagField');
  function padHas(){try{return [...(navigator.getGamepads?navigator.getGamepads():[])].some(p=>p&&p.connected);}catch(e){return false;}}
  function pkBuild(){
    if(pkPanel)return pkPanel;
    const host=$('anmEditSection');if(!host)return null;
    pkPanel=document.createElement('div');pkPanel.id='padKeys';
    PAD_ROWS.forEach(row=>row.forEach(ch=>{
      const b=document.createElement('button');b.type='button';b.textContent=ch;b.dataset.ch=ch;
      b.addEventListener('click',()=>pkType(ch));
      pkPanel.appendChild(b);
    }));
    host.appendChild(pkPanel);
    return pkPanel;
  }
  function pkType(ch){
    const inp=nmInput();if(!inp)return;
    if(ch==='DONE'){const s=$('alienNameSave');if(s)s.click();return;}
    if(ch==='⌫'){inp.value=(inp.value||'').slice(0,-1);}
    else if((inp.value||'').length<+inp.maxLength)inp.value=(inp.value||'')+ch;
    inp.dispatchEvent(new Event('input',{bubbles:true}));
    try{if(typeof bdyTagRender==='function')bdyTagRender();}catch(e){}
    try{const k=window.US_KIT;if(k&&k.mixer&&!(typeof sfxOn!=='undefined'&&!sfxOn)){const S=k.mixer(.25);if(S)k.tone(S,S.t,880,{type:'square',a:.004,d:.045});}}catch(e){}
  }
  // everything on the card that a ring can land on, in DOM order (the grid's cells are buttons too, so they come along)
  const nmCards=()=>{const b=$('alienNameBox');if(!b)return [];return [...b.querySelectorAll('button')].filter(x=>x.offsetParent!==null);};
  const nmIsCell=x=>!!(pkPanel&&x&&pkPanel.contains(x)&&x.dataset&&x.dataset.ch);
  // v0.2.268: the rows of the card, so UP / DOWN walk a line instead of hunting for the nearest box
  const nmIsRow=x=>{const r=$('alienNameBtns');return !!r&&!!x&&r.contains(x);};
  const nmIsPager=x=>!!x&&/^anm(Prev|Next)Btn$/.test(x.id||'');
  // the name box itself is the first "line": the ring can sit on it and typing carries straight on
  const nmInputOk=()=>{const i=nmInput();return !!i&&i.offsetParent!==null&&!(pkPanel&&pkPanel.offsetParent!==null);};
  function nmPaint(){const cur=pkCur;nmCards().forEach(b=>b.classList.toggle('pk-cur',pShown2&&b===cur));const i=nmInput();if(i)i.classList.toggle('pk-cur',pShown2&&i===cur);}
  function nmFocus(b,scroll){pkCur=b;pShown2=true;
    if(b!==nmInput()){const i=nmInput();if(i&&document.activeElement===i)try{i.blur();}catch(e){}}   // leave the box: stop typing into it
    nmPaint();if(scroll&&b)try{b.scrollIntoView({block:'nearest'});}catch(e){}}
  function nmFocusInput(){
    const i=nmInput();if(!i||i.offsetParent===null)return false;
    pkCur=i;pShown2=true;nmPaint();
    try{i.focus({preventScroll:true});}catch(e){try{i.focus();}catch(e2){}}
    try{const n=(i.value||'').length;i.setSelectionRange(n,n);}catch(e){}
    return true;
  }
  function nmStart(){const L=nmCards();if(!L.length)return;const x=L.find(b=>b.id==='alienNameSave')||L[0];nmFocus(x);}
  function nmMove(dx,dy){
    const L=nmCards();if(!L.length)return;
    const inp=nmInput();
    if(!pShown2||!pkCur||(pkCur!==inp&&!L.includes(pkCur))){
      // first arrow on a keyboard: start in the name box so LEFT / RIGHT move the caret from the start
      if(nmInputOk()&&nmFocusInput())return;
      nmFocus(L.find(b=>b.id==='alienNameSave')||L[0]);return;}
    // the name box is a line of its own: UP or DOWN leaves it for NAME FOR ME / SAVE / CLEAR
    if(pkCur===inp){const s=$('alienNameSave')||L[0];if(s)nmFocus(s,true);return;}
    if(dy<0&&nmIsRow(pkCur)&&nmInputOk()){nmFocusInput();return;}                    // back up into typing
    if(dy>0&&nmIsRow(pkCur)){const p=$('anmNextBtn');if(p&&p.offsetParent!==null){nmFocus(p,true);return;}}   // down to ‹ ›
    if(dy<0&&nmIsPager(pkCur)){const s=$('alienNameSave');if(s&&s.offsetParent!==null){nmFocus(s,true);return;}}
    const r0=pkCur.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    let best=null,bd=Infinity;
    L.forEach(b=>{if(b===pkCur)return;const r=b.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<4)return;const d=along+Math.max(0,side-r.height*.5)*2.2;
      if(d<bd){bd=d;best=b;}});
    if(best)nmFocus(best,true);
  }
  function nmPress(){
    const L=nmCards();if(!L.length)return;
    if(pkCur===nmInput()){nmFocusInput();return;}
    if(!pShown2||!pkCur||!L.includes(pkCur)){const s=$('alienNameSave');if(s&&s.offsetParent!==null){s.click();return;}nmFocus(L[0]);return;}
    if(nmIsCell(pkCur))pkType(pkCur.dataset.ch);
    else pkCur.click();
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!nmModal())return;
    const t=e.target;const inBox=!!t&&t===nmInput();
    const k=e.code||e.key;
    // v0.2.268: in the name box LEFT / RIGHT belong to the caret (and do nothing when it is empty); UP / DOWN step out
    //   of the box onto the line below (NAME FOR ME · SAVE · CLEAR), so the keyboard is never trapped in the field.
    if(inBox){
      if(k==='ArrowLeft'||k==='ArrowRight')return;
      if(k==='ArrowUp'||k==='ArrowDown'){
        e.preventDefault();e.stopImmediatePropagation();
        const s=$('alienNameSave')||$('alienNameRandom')||$('alienNameClear');
        if(s&&s.offsetParent!==null){pShown2=false;nmFocus(s,true);}
        return;
      }
    }
    if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    if(k==='ShiftLeft'||k==='ShiftRight'){
      const save=$('alienNameSave');
      if(save&&save.offsetParent!==null){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)save.click();}
      return;
    }
    if(/^Arrow/.test(k)){e.preventDefault();e.stopImmediatePropagation();
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];nmMove(d[0],d[1]);return;}
    if(k==='Escape'){
      // B on a pad: delete a letter while the grid has the ring, otherwise close the card
      if(pkPanel&&pkPanel.offsetParent!==null&&pShown2&&nmIsCell(pkCur)){e.preventDefault();e.stopImmediatePropagation();pkType('⌫');return;}
      const x=$('alienNameClose');
      if(x){e.preventDefault();e.stopImmediatePropagation();x.click();}
      return;
    }
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat){if(e.shiftKey){const s=$('alienNameSave');if(s&&s.offsetParent!==null)s.click();}else nmPress();}
    }
  },true);
  {const m=$('alienNameModal');
   if(m)new MutationObserver(()=>{
     const open=m.classList.contains('open');
     if(open&&padHas()){
       const p=pkBuild();if(p){p.style.display='grid';pShown2=false;pkCur=null;setTimeout(nmStart,30);
         try{const inp=nmInput();if(inp)inp.blur();}catch(e){}}   // no OS keyboard over the grid
     }else if(open){pkPanel&&(pkPanel.style.display='none');pShown2=false;pkCur=null;nmPaint();}
     else{pkPanel&&(pkPanel.style.display='none');pShown2=false;pkCur=null;nmPaint();}
   }).observe(m,{attributes:true,attributeFilter:['class']});}
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&pShown2){pShown2=false;nmPaint();}},true);

  // ── 7) THE FILE SELECT ON KEYS / CONTROLLER (v0.2.257) ──
  //  Arrows walk the save cards, SPACE / ENTER opens the one under the ring. First screen a controller ever meets.
  let hCur=null,hShown=false;
  const homeUp=()=>{const h=$('homeScreen');return !!h&&!h.classList.contains('hidden')&&h.style.display!=='none';};
  const hCards=()=>[...document.querySelectorAll('#homeScreen .slot-card')].filter(e=>e.offsetParent!==null);
  function hPaint(){const cur=hCur;hCards().forEach(e=>e.classList.toggle('pk-cur',hShown&&e===cur));}
  function hFocus(e,scroll){hCur=e;hShown=true;hPaint();if(scroll&&e)try{e.scrollIntoView({block:'nearest'});}catch(e2){}}
  function hMove(dx,dy){
    const L=hCards();if(!L.length)return;
    if(!hShown||!hCur||!L.includes(hCur)){hFocus(L[0]);return;}
    const r0=hCur.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    let best=null,bd=Infinity;
    L.forEach(e=>{if(e===hCur)return;const r=e.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<4)return;const d=along+Math.max(0,side-r.height*.5)*2.2;
      if(d<bd){bd=d;best=e;}});
    if(best)hFocus(best,true);
  }
  function hPress(){
    const L=hCards();if(!L.length)return;
    if(!hShown||!hCur||!L.includes(hCur)){hFocus(L[0]);return;}
    const main=hCur.firstElementChild;if(main)main.click();   // the card's own start area (the card itself has no handler)
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!homeUp()||e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const k=e.code||e.key;
    if(/^Arrow/.test(k)){e.preventDefault();e.stopImmediatePropagation();
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];hMove(d[0],d[1]);return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)hPress();}
  },true);
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&hShown){hShown=false;hPaint();}},true);

  // ── 8) THE COCKPIT ON KEYS / CONTROLLER (v0.2.257) ──
  //  Arrows walk the cards (games, CRYSTALS, BACK …), SPACE opens the one under the ring.
  let cCur=null,cShown=false;
  const ckUp=()=>document.body.classList.contains('cockpit-open');
  const ckItems=()=>[...document.querySelectorAll('#cockpitView button,#ckiList button,#ckList button,#mgList button')].filter(b=>b.offsetParent!==null);
  function ckPaint(){const cur=cCur;ckItems().forEach(b=>b.classList.toggle('pk-cur',cShown&&b===cur));}
  function ckFocus(b,scroll){cCur=b;cShown=true;ckPaint();if(scroll&&b)try{b.scrollIntoView({block:'nearest'});}catch(e){}}
  function ckMove(dx,dy){
    const L=ckItems();if(!L.length)return;
    if(!cShown||!cCur||!L.includes(cCur)){ckFocus(L[0]);return;}
    const r0=cCur.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    let best=null,bd=Infinity;
    L.forEach(b=>{if(b===cCur)return;const r=b.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<4)return;const d=along+Math.max(0,side-r.height*.5)*2.2;
      if(d<bd){bd=d;best=b;}});
    if(best)ckFocus(best,true);
  }
  function ckPress(){
    const L=ckItems();if(!L.length)return;
    if(!cShown||!cCur||!L.includes(cCur)){ckFocus(L[0]);return;}
    cCur.click();
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!ckUp()||e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const k=e.code||e.key;
    if(/^Arrow/.test(k)){e.preventDefault();e.stopImmediatePropagation();
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];ckMove(d[0],d[1]);return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)ckPress();}
  },true);
  {const ck=$('cockpitView');
   if(ck)new MutationObserver(()=>{if(!ckUp()){cShown=false;cCur=null;ckPaint();}}).observe(document.body,{attributes:true,attributeFilter:['class']});}
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&cShown){cShown=false;ckPaint();}},true);

  // ── 9) THE FUSEBOX (shop) ON KEYS / CONTROLLER (v0.2.258) ──
  //  Arrows walk every buyable card on the shop page, SPACE buys it. On a computer the shop is the right-hand sidebar, so
  //  this only answers while that sidebar is open (and never while another panel owns the keyboard).
  let shCur=null,shShown=false;
  const stgUp=()=>{const p=$('settingsPanel');return !!p&&p.classList.contains('open');};
  // v0.2.272: the shop only answers the keyboard while the pointer is over it (computers) or the Fusebox page is open
  //   (phones). Before this, the always-open desktop sidebar quietly armed its own ring on any arrow key and then ate SPACE,
  //   so pressing SPACE stopped activating things in the game.
  let shopHover=false;
  {const sv0=$('storeView');if(sv0){const on=()=>{shopHover=true;},off=()=>{shopHover=false;};sv0.addEventListener('mouseenter',on);sv0.addEventListener('pointerenter',on);sv0.addEventListener('mouseleave',off);sv0.addEventListener('pointerleave',off);}}
  const shopUp=()=>{
    if(stgUp())return false;
    const b=document.body.classList;
    if(b.contains('cockpit-open')||b.contains('vault-open'))return false;
    const vm=$('vaultModal');if(vm&&vm.classList.contains('open'))return false;
    const nm=$('alienNameModal');if(nm&&nm.classList.contains('open'))return false;
    const sv=$('storeView');if(!sv)return false;
    if(b.contains('fuse-locked'))return false;
    if(b.contains('desktop-mode'))return shopHover&&!sv.classList.contains('sidebar-collapsed');
    return b.contains('store-open');
  };
  const shopItems=()=>{
    const sel='#storeView button,#storeView .drum-buy-btn,#storeView .alien-store-card,#storeView .lock-btn,#storeView .vault-card';
    const seen=new Set(),out=[];
    document.querySelectorAll(sel).forEach(e=>{
      if(seen.has(e)||e.offsetParent===null||e.disabled)return;
      seen.add(e);out.push(e);
    });
    return out;
  };
  function shPaint(){const cur=shCur;shopItems().forEach(b=>b.classList.toggle('pk-cur',shShown&&b===cur));}
  function shFocus(b,scroll){shCur=b;shShown=true;shPaint();if(scroll&&b)try{b.scrollIntoView({block:'nearest'});}catch(e){}}
  function shMove(dx,dy){
    const L=shopItems();if(!L.length)return;
    if(!shShown||!shCur||!L.includes(shCur)){shFocus(L[0]);return;}
    const r0=shCur.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    let best=null,bd=Infinity;
    L.forEach(b=>{if(b===shCur)return;const r=b.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<4)return;const d=along+Math.max(0,side-r.height*.5)*2.2;
      if(d<bd){bd=d;best=b;}});
    if(best)shFocus(best,true);
  }
  function shPress(){
    const L=shopItems();if(!L.length)return;
    if(!shShown||!shCur||!L.includes(shCur)){shFocus(L[0]);return;}
    shCur.click();
    // v0.2.272: one SPACE per arming. The ring only takes SPACE after the arrows have picked something, and it hands SPACE
    //   straight back afterwards, so the next press is the game's own unlock instead of another shop card.
    shShown=false;shPaint();
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!shopUp()||e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const k=e.code||e.key;
    if(/^Arrow/.test(k)){e.preventDefault();e.stopImmediatePropagation();
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];shMove(d[0],d[1]);return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)shPress();}
  },true);
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&shShown){shShown=false;shPaint();}},true);

  // ── 10) SETTINGS ON KEYS / CONTROLLER (v0.2.258) ──
  //  Arrows walk the rows, SPACE presses the control in the row (a switch flips, a button clicks), and LEFT / RIGHT nudge
  //  a slider that has the ring. The ring is drawn round the whole row, so the little controls are easy to see.
  let stCur=null,stShown=false;
  const stItems=()=>{
    const box=$('settingsBox');if(!box)return [];
    return [...box.querySelectorAll('button,input[type=checkbox],input[type=range],select')].filter(e=>e.offsetParent!==null&&!e.disabled);
  };
  const stRow=el=>(el&&el.closest&&(el.closest('.settings-row')||el.closest('.sb-row')))||el;
  function stPaint(){const cur=stCur;stItems().forEach(el=>{const r=stRow(el);if(r)r.classList.toggle('pk-cur',stShown&&el===cur);});}
  function stFocus(el,scroll){stCur=el;stShown=true;stPaint();const r=stRow(el);if(scroll&&r)try{r.scrollIntoView({block:'nearest'});}catch(e){}}
  function stMove(dx,dy){
    const L=stItems();if(!L.length)return;
    if(!stShown||!stCur||!L.includes(stCur)){stFocus(L[0]);return;}
    const a0=stRow(stCur),r0=(a0||stCur).getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    let best=null,bd=Infinity;
    L.forEach(el=>{if(el===stCur)return;const row=stRow(el)||el,r=row.getBoundingClientRect();
      const x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<4)return;const d=along+Math.max(0,side-r.height*.5)*2.2;
      if(d<bd){bd=d;best=el;}});
    if(best)stFocus(best,true);
  }
  function stPress(){
    const L=stItems();if(!L.length)return;
    if(!stShown||!stCur||!L.includes(stCur)){stFocus(L[0]);return;}
    const el=stCur;
    if(el.type==='range')return;                      // a slider is nudged with LEFT / RIGHT
    if(el.tagName==='SELECT'){try{el.focus();}catch(e){}return;}
    el.click();
  }
  function stNudge(dir){
    const el=stCur;if(!el||el.type!=='range')return false;
    const min=+el.min||0,max=+el.max||1,step=+el.step||.05;
    const v=Math.max(min,Math.min(max,(+el.value||0)+dir*Math.max(step,(max-min)/20)));
    el.value=String(Math.round(v*1000)/1000);
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
    return true;
  }
  document.addEventListener('keydown',e=>{
    if(eggUp()||!stgUp()||e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&t.type!=='checkbox'&&t.type!=='range'))return;
    const k=e.code||e.key;
    if(k==='ArrowLeft'||k==='ArrowRight'){if(stNudge(k==='ArrowRight'?1:-1)){e.preventDefault();e.stopImmediatePropagation();}return;}
    if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)stMove(0,k==='ArrowDown'?1:-1);return;}
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)stPress();}
  },true);
  document.addEventListener('pointerdown',e=>{if(e.pointerType&&stShown){stShown=false;stPaint();}},true);

  const ecss=document.createElement('style');ecss.textContent=`
.pk-cur{outline:0;box-shadow:inset 0 0 0 3px #7fffd0,inset 0 0 18px 3px rgba(0,255,170,.35),inset 0 0 0 1px rgba(255,255,255,.25);}
#eggReveal .er-cur{outline:3px solid #f7ffb0;outline-offset:-3px;box-shadow:inset 0 0 22px 4px rgba(247,255,176,.35);border-radius:12px;}
#padKeys{display:none;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:.55rem;width:100%;}
#padKeys button{font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.02em;padding:.45rem 0;border-radius:8px;
  border:1px solid #234;background:#0b141a;color:#9fe8c8;cursor:pointer;touch-action:manipulation;}
#padKeys button:nth-last-child(2){border-color:#4a2a2a;color:#ff9f9f;}
#padKeys button:last-child{border-color:#2a5a3a;color:#66ffb0;grid-column:span 2;}
#padKeys button.pk-cur{outline:0;box-shadow:inset 0 0 0 2px #7fffd0,inset 0 0 14px 2px rgba(0,255,170,.35);color:#fff;}
/* v0.2.268: the name box itself when the ring is on it */
#alienNameModal #bdyTagField.pk-cur{box-shadow:inset 0 0 0 3px #7fffd0,0 0 16px rgba(127,255,208,.35);border-color:#7fffd0;}
`;
  document.head.appendChild(ecss);

  const pcss=document.createElement('style');pcss.textContent=`
#padAssignList{padding:2px 6px;}
#padAssignList .pa-item.pa-cur{outline:0;box-shadow:inset 0 0 0 3px #7fffd0,inset 0 0 20px 3px rgba(0,255,170,.34);position:relative;z-index:2;}
#padAssignList .pa-item.pa-cur:not(.active){animation:paPulse 1.2s ease-in-out infinite;}
@keyframes paPulse{50%{box-shadow:inset 0 0 0 3px #ffffff,inset 0 0 26px 6px rgba(0,255,170,.52);}}
#padAssignList .pa-item.pa-bump{animation:paBump .25s ease-in-out;}
@keyframes paBump{30%{transform:translateY(-3px);}70%{transform:translateY(3px);}}
#padKeybindDisplay.pa-cur{box-shadow:inset 0 0 0 3px #7fffd0,inset 0 0 18px 3px rgba(0,255,170,.32);}
#padAssignList .pa-item.pa-hit{animation:paHit .46s ease-out;}
@keyframes paHit{
  0%{box-shadow:inset 0 0 0 2px rgba(255,255,255,.85),inset 0 0 34px 10px rgba(120,255,200,.6);background:#0f2a1e;}
  100%{box-shadow:inset 0 0 0 0 rgba(255,255,255,0),inset 0 0 0 0 rgba(120,255,200,0);}
}`;
  document.head.appendChild(pcss);

  // ── 2) controllers → keys ──
  if(!navigator.getGamepads)return;
  const MAP={0:'Space',1:'Escape',2:'Enter',3:'Space',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};
  const KEY={Space:' ',Escape:'Escape',Enter:'Enter',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight'};
  const held={};   // code → {t: next repeat time}
  let polling=false;
  function send(type,code,repeat){
    const ev=new KeyboardEvent(type,{key:KEY[code],code,bubbles:true,cancelable:true,repeat:!!repeat});
    try{Object.defineProperty(ev,'fromPad',{value:true});}catch(e){}
    (document.activeElement&&document.activeElement!==document.body?document.activeElement:document).dispatchEvent(ev);
  }
  function poll(){
    const pads=navigator.getGamepads?navigator.getGamepads():[];let any=false;
    const want={};
    for(const p of pads){if(!p||!p.connected)continue;any=true;
      p.buttons.forEach((b,i)=>{if(MAP[i]&&(b.pressed||b.value>.5))want[MAP[i]]=1;});
      const ax=p.axes[0]||0,ay=p.axes[1]||0;
      if(ax<-.55)want.ArrowLeft=1;else if(ax>.55)want.ArrowRight=1;
      if(ay<-.55)want.ArrowUp=1;else if(ay>.55)want.ArrowDown=1;}
    const now=performance.now();
    Object.keys(want).forEach(c=>{
      if(!held[c]){held[c]={t:now+380};send('keydown',c,false);}
      else if(/^Arrow/.test(c)&&now>=held[c].t){held[c].t=now+130;send('keydown',c,true);}});   // arrows repeat while held
    Object.keys(held).forEach(c=>{if(!want[c]){delete held[c];send('keyup',c,false);}});
    if(any&&!document.hidden)requestAnimationFrame(poll);else{polling=false;Object.keys(held).forEach(c=>{delete held[c];send('keyup',c,false);});}
  }
  function start(){if(!polling){polling=true;requestAnimationFrame(poll);}}
  addEventListener('gamepadconnected',start);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){try{if([...navigator.getGamepads()].some(p=>p&&p.connected))start();}catch(e){}}});
  window.__padSend=send;   // test hook
})();
