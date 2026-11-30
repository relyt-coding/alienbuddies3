// ══════════════════════════════════════════════
//  EFFECTS ON THE KEYBOARD (v0.2.277)
//  Every sound effect the skill tree unlocks lives in one of a few panels (the MORE window's EFFECTS and KEY sections,
//  the VOX / AUTO / ROLL sequencer views, the chop editor). Rather than teach each one its own keys, this is one layer
//  that works in all of them, using the same grammar as the rest of the game:
//
//    arrow keys      walk a glowing ring over whatever the panel has: buttons, switches, sliders and dropdowns
//    SPACE / ENTER   press the ringed thing (a button clicks, a switch flips, a dropdown moves on)
//    LEFT / RIGHT    on a slider: nudge it down / up · SHIFT = a big step · CTRL = a fine step
//    ESC             close the panel (its own close button, so it behaves exactly like a click)
//
//  It only listens while one of these panels is actually open and on screen, so SPACE keeps its normal meaning everywhere
//  else. A mouse click hides the ring again, like every other keyboard layer here.
// ══════════════════════════════════════════════
(function(){
  if(!document.body)return;
  const $=id=>document.getElementById(id);
  const vis=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2;};
  // the panels that hold effects, most modal first
  const PANELS=[()=>$('fxModal'),()=>$('keyModal'),()=>$('rollPickModal'),()=>$('buddyDesigner'),()=>$('voxView'),()=>$('autoView'),()=>$('chopPanel'),()=>$('seqRollGrid')];
  function activePanel(){
    for(const f of PANELS){const el=f();if(el&&vis(el))return el;}
    if($('seqRollGrid')&&$('seqRollBar')&&$('seqRollBar').style.display!=='none')return $('seqRollGrid');
    return null;
  }
  const CTRL='button, input[type=range], input[type=checkbox], select';
  // v0.2.289: the VOX / AUTO / ROLL views sit ON the playing screen, so an unarmed SPACE / ENTER there is still the
  //   game's (hatch, unlock, play). Only an ARROW arms their ring. The more-menu modals cover the game, so they keep the
  //   old rule: SPACE arms their ring.
  const VIEWS=new Set(['voxView','autoView','seqRollGrid']);
  function controls(p){
    return [...p.querySelectorAll(CTRL)].filter(e=>e.offsetParent!==null&&!e.disabled&&e.type!=='hidden');
  }
  // the ring starts on the first real control, not on BACK / ✕
  function firstControl(L){return L.find(e=>!/✕|close|back/i.test((e.textContent||'')+(e.id||'')+(e.className||'')))||L[0];}
  let cur=null,shown=false;
  function paint(){const t=activePanel();if(t)controls(t).forEach(e=>e.classList.toggle('fire-cur',shown&&e===cur));}
  function focus(e,scroll){cur=e;shown=true;if(!activePanel()){cur=null;shown=false;}paint();if(scroll&&e&&e.scrollIntoView)try{e.scrollIntoView({block:'nearest'});}catch(err){}}
  function isRange(e){return !!e&&e.tagName==='INPUT'&&e.type==='range';}
  function nudge(e,dir,big,fine){
    const min=+e.min||0,max=+e.max||1,st=+e.step||(max-min)/100;
    let step=st*(big?10:fine?.2:1);
    const v=Math.max(min,Math.min(max,(+e.value||0)+dir*step));
    e.value=String(Math.round(v*10000)/10000);
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function cycle(e,dir){
    const n=e.options.length;if(!n)return;
    e.selectedIndex=(e.selectedIndex+dir+n)%n;e.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function press(e){
    if(!e)return;
    if(isRange(e))return;                       // a slider is moved with LEFT / RIGHT
    e.click();
  }
  function move(dx,dy){
    const p=activePanel();if(!p)return;
    const L=controls(p);if(!L.length)return;
    if(!shown||!cur||!L.includes(cur)){focus(firstControl(L),true);return;}
    const r0=cur.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
    let best=null,bd=Infinity;
    L.forEach(b=>{if(b===cur)return;const r=b.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
      const along=dx?x*dx:y*dy,side=dx?Math.abs(y):Math.abs(x);
      if(along<2)return;const d=along+Math.max(0,side-r.height*.5)*2.2;
      if(d<bd){bd=d;best=b;}});
    if(best)focus(best,true);
  }
  document.addEventListener('keydown',e=>{
    const p=activePanel();if(!p)return;
    if(e.ctrlKey&&!['ArrowLeft','ArrowRight'].includes(e.code||e.key))return;
    if(e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA)$/.test(t.tagName)&&t.type!=='range'&&t.type!=='checkbox'))return;
    const k=e.code||e.key,L=controls(p);
    if(!L.length)return;
    if(k==='Escape'){
      const close=[...p.querySelectorAll('button')].find(b=>/✕|close|back/i.test((b.textContent||'')+(b.id||'')+(b.className||'')));
      if(close){e.preventDefault();e.stopImmediatePropagation();close.click();}return;
    }
    if(/^Arrow/.test(k)){
      e.preventDefault();e.stopImmediatePropagation();
      const onRange=isRange(cur);
      if(onRange&&(k==='ArrowLeft'||k==='ArrowRight')){nudge(cur,k==='ArrowRight'?1:-1,e.shiftKey,e.ctrlKey);return;}
      if(!shown||!cur||!L.includes(cur)){focus(firstControl(L),true);return;}
      if(onRange&&(k==='ArrowUp'||k==='ArrowDown')){nudge(cur,k==='ArrowUp'?1:-1,e.shiftKey,e.ctrlKey);return;}
      move({ArrowLeft:-1,ArrowRight:1,ArrowUp:0,ArrowDown:0}[k],{ArrowUp:-1,ArrowDown:1,ArrowLeft:0,ArrowRight:0}[k]);
      return;
    }
    if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key===' '){
      if(!shown&&VIEWS.has(p.id))return;       // v0.2.289: no ring armed yet on a playing-screen view: the game has SPACE
      if(!shown||!cur||!L.includes(cur)){e.preventDefault();e.stopImmediatePropagation();focus(firstControl(L),true);return;}
      if(isRange(cur))return;                    // leave the slider alone: SPACE stays the panel's own key if it needs it
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)press(cur);
      return;
    }
  },true);
  // any click or tap hides the ring (the mouse has taken over)
  document.addEventListener('pointerdown',e=>{if(e.pointerType){shown=false;paint();}},true);
  const css=document.createElement('style');css.textContent=`
.fire-cur{outline:0;box-shadow:inset 0 0 0 2px #7fffd0,0 0 16px -2px #7fffd0 !important;border-radius:8px;}
button.fire-cur,input.fire-cur,select.fire-cur{position:relative;z-index:3;}`;
  document.head.appendChild(css);
})();
