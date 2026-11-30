// ══════════════════════════════════════════════
//  "WHAT'S YOUR NAME?" (v0.2.191)
//  When an unnamed save file first reaches 25 J, a small card slides up from the bottom: "Oh, by the way… what's your
//  name?" Typing a name and tapping OK names the save slot (setSlotName, shown on the file select). It never pauses or
//  covers the pads' music (design rule: no pop-ups that break the music): it's a small card, and LATER / ✕ dismiss it.
//  It asks once per slot (localStorage ab2_nameAsked_N), so it never nags. The text box is only focused by the player's
//  own tap (iPhone shows the keyboard only for a focus inside a tap).
// ══════════════════════════════════════════════
(function(){
  const AT=250000;   // 25 J in internal units (0.1 mJ each)
  const key=()=>(typeof TEST_MODE!=='undefined'&&TEST_MODE?'ab2t_':'ab2_')+'nameAsked_'+activeSlot;
  const card=document.createElement('div');card.id='nameAsk';
  card.innerHTML='<button class="na-x" aria-label="Close">✕</button><div class="na-q">OH, BY THE WAY…<br><b>WHAT\'S YOUR NAME?</b></div><div class="na-row"><input id="naInput" maxlength="16" autocomplete="off" spellcheck="false" placeholder="YOUR NAME"><button id="naOk">OK</button></div><button class="na-later">LATER</button>';
  document.body.appendChild(card);
  const inp=card.querySelector('#naInput');
  function close(){card.classList.remove('on');try{inp.blur();}catch(e){}}
  function done(){const v=inp.value.trim().toUpperCase().slice(0,16);if(!v){inp.focus();return;}
    if(typeof setSlotName==='function')setSlotName(activeSlot,v);
    {const st=document.getElementById('slotSubtitle');if(st)st.textContent=v;}   // v0.2.204: the name under the title updates right away
    close();if(typeof showToast==='function')showToast('Nice to meet you, '+v+'!');}
  card.querySelector('#naOk').addEventListener('click',done);
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')done();});
  card.querySelector('.na-x').addEventListener('click',close);card.querySelector('.na-later').addEventListener('click',close);
  // ── keyboard / controller (v0.2.276) ──
  //  Arrows pick the three things on the card (the name box · OK · LATER). SPACE starts typing in the box; once you are
  //  typing, SPACE again accepts the name — or, when nothing has been typed, lets the card slide away. ENTER does the same,
  //  ESC closes. The card is only 16 characters of name, so LEFT / RIGHT inside the box stay with the caret.
  {const st=document.createElement('style');
   st.textContent='#nameAsk .na-cur{outline:2px solid #00ff88;outline-offset:3px;border-radius:10px;}#nameAsk button.na-cur{box-shadow:0 0 14px -2px #00ff88;}';
   document.head.appendChild(st);}
  let naSel=0;
  const naItems=()=>[inp,card.querySelector('#naOk'),card.querySelector('.na-later')];
  function naPaint(){const A=naItems();A.forEach((el,i)=>el&&el.classList.toggle('na-cur',card.classList.contains('on')&&i===naSel));}
  function naFocusInput(){naSel=0;try{inp.focus({preventScroll:true});}catch(e){try{inp.focus();}catch(e2){}}naPaint();}
  function naLeaveInput(d){naSel=Math.max(0,Math.min(2,naSel+d));try{inp.blur();}catch(e){}naPaint();}
  function naPress(){const el=naItems()[naSel];if(!el)return;if(el===inp)naFocusInput();else if(el.id==='naOk')done();else close();}
  document.addEventListener('keydown',e=>{
    if(!card.classList.contains('on'))return;
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code||e.key,typing=document.activeElement===inp;
    if(typing){
      if(k==='ArrowLeft'||k==='ArrowRight')return;                                        // the caret
      if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();e.stopImmediatePropagation();naLeaveInput(k==='ArrowDown'?1:-1);return;}
      if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){
        e.preventDefault();e.stopImmediatePropagation();
        if(inp.value.trim())done();else close();                                          // typed → accept; empty → slide away
        return;
      }
      if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
      return;
    }
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)naPress();return;}
    if(k==='ArrowUp'||k==='ArrowDown'||k==='ArrowLeft'||k==='ArrowRight'){
      e.preventDefault();e.stopImmediatePropagation();
      const d=(k==='ArrowDown'||k==='ArrowRight')?1:-1;naSel=(naSel+d+3)%3;naPaint();return;
    }
    if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
  },true);
  new MutationObserver(()=>{if(card.classList.contains('on')){naSel=0;naPaint();setTimeout(naPaint,0);}else naPaint();}).observe(card,{attributes:true,attributeFilter:['class']});
  setInterval(()=>{
    if(card.classList.contains('on')||typeof activeSlot==='undefined'||activeSlot<0||!document.body.classList.contains('game-active'))return;
    if(typeof score!=='number'||score<AT||document.body.classList.contains('intro-run'))return;
    let asked=false;try{asked=!!localStorage.getItem(key());}catch(e){}
    if(asked||(typeof getSlotName==='function'&&getSlotName(activeSlot)))return;
    if(typeof overlayUp==='function'&&overlayUp())return;
    if(['store-open','bunker-open','vault-open','cockpit-open','race-open','egg-page-open'].some(c=>document.body.classList.contains(c)))return;   // only on the pads screen   // wait until nothing covers the pads
    try{localStorage.setItem(key(),'1');}catch(e){}
    inp.value='';card.classList.add('on');
  },1500);
})();
