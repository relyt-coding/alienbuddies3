// v0.2.197: after a full-screen list closes on finger-DOWN, the browser still sends that tap's "click" a moment later, to
// whatever is now under the finger (it pressed the drum dots' ACTIVATE button). swallowTaps(ms) eats clicks for that long.
let _swallowTapsUntil=0;
function swallowTaps(ms){_swallowTapsUntil=Math.max(_swallowTapsUntil,performance.now()+(ms||400));}
document.addEventListener('click',e=>{if(performance.now()<_swallowTapsUntil){e.stopPropagation();e.preventDefault();}},true);
// (a finger held down longer still sends its click when it lifts: the guard stretches to just after that lift)
document.addEventListener('pointerup',()=>{if(performance.now()<_swallowTapsUntil)_swallowTapsUntil=performance.now()+350;},true);

// ══════════════════════════════════════════════
//  PAD GRID
// ══════════════════════════════════════════════
const padGridEl=document.getElementById('padGrid');
const padEls=[];

// ── Edit Pads Mode ──
let padEditMode=false;
const padEditBtn=document.getElementById('padEditBtn');
padEditBtn&&padEditBtn.addEventListener('click',()=>togglePadEditMode());

const editModeBadge=document.getElementById('editModeBadge');
editModeBadge&&editModeBadge.addEventListener('click',()=>togglePadEditMode());
const padEditToggleBtn=document.getElementById('padEditToggleBtn');
padEditToggleBtn&&padEditToggleBtn.addEventListener('click',()=>togglePadEditMode());
function togglePadEditMode(){
  padEditMode=!padEditMode;
  if(padEditBtn){padEditBtn.classList.toggle('active',padEditMode);padEditBtn.textContent=padEditMode?'✓ DONE':'Edit Pads';}
  padEls.forEach(el=>el.classList.toggle('edit-mode',padEditMode));
  if(padEditToggleBtn){padEditToggleBtn.classList.toggle('active',padEditMode);padEditToggleBtn.textContent=padEditMode?'✓ DONE':'Edit Pads';}
  const sel=document.getElementById('padCountSelector');
  if(sel){sel.style.display=padEditMode?'flex':'none';}
  if(padEditMode)buildPadCountSelector();
  const rem=document.getElementById('editModeReminder');
  if(rem){
    rem.style.display=padEditMode?'flex':'none';
    if(padEditMode){
      const sel=document.getElementById('padCountSelector');
      if(sel){
        const r=sel.getBoundingClientRect();
        rem.style.alignItems='flex-start';
        rem.style.justifyContent='center';
        rem.style.paddingTop=(r.top-56)+'px';
      }
    }
  }
}

// tapping the "PRESS DONE TO RETURN TO PLAY MODE" bubble is the same as pressing DONE
(function(){
  const rem=document.getElementById('editModeReminder');
  const bub=rem&&rem.firstElementChild;
  if(!bub)return;
  bub.style.pointerEvents='auto';bub.style.cursor='pointer';bub.style.touchAction='manipulation';
  bub.addEventListener('click',e=>{e.stopPropagation();if(padEditMode)togglePadEditMode();});
})();

function exitPadEditMode(){
  if(!padEditMode)return;
  padEditMode=false;
  if(padEditBtn){padEditBtn.classList.remove('active');padEditBtn.textContent='Edit Pads';}
  if(padEditToggleBtn){padEditToggleBtn.classList.remove('active');padEditToggleBtn.textContent='Edit Pads';}
  padEls.forEach(el=>el.classList.remove('edit-mode'));
  const sel=document.getElementById('padCountSelector');
  if(sel)sel.style.display='none';
}

function buildPadCountSelector(){
  const sel=document.getElementById('padCountSelector');
  if(!sel)return;
  sel.innerHTML='';
  for(let i=1;i<=8;i++){
    const btn=document.createElement('button');
    btn.className='pad-count-btn'+(i===visiblePads?' active':'')+(i>drum.pads?' locked':'');
    btn.textContent=i;
    btn.disabled=i>drum.pads;
    if(i<=drum.pads){
      const n=i;
      btn.addEventListener('click',()=>{
        visiblePads=n;
        buildPadCountSelector();
        rebuildPadGrid();
        // re-enter edit mode after rebuild
        padEditMode=true;
        padEls.forEach(el=>el.classList.add('edit-mode'));
        if(padEditToggleBtn){padEditToggleBtn.classList.add('active');padEditToggleBtn.textContent='✓ DONE';}
      });
    }
    sel.appendChild(btn);
  }
}

function rebuildPadGrid(){
  padGridEl.innerHTML='';padEls.length=0;
  padEditMode=false;
  if(padEditBtn){padEditBtn.classList.remove('active');padEditBtn.textContent='Edit Pads';}  editModeBadge&&editModeBadge.classList.remove('show');
  const _showPads=Math.min(visiblePads,drum.pads);
  // Pad 2 (the kick) shows up as a dim "ghost" pad next to pad 1 until it's bought for 10 pts
  // Pad 3 (the snare) does the same once pad 2 is owned, so the way forward is always visible
  // v0.2.160: with 2 or 3 pads owned, BOTH the snare (3rd) and the 4th pad show as outlines, so the grid is a roomy 2×2
  //   instead of three small pads in a row (three in a row now only happens if you pick 3 in EDIT PADS)
  // v0.2.201: past 4 pads the outlines keep coming, around the 2×2: 5th bottom-right, 6th top-right, 7th bottom-left, 8th top-left
  //   (two at a time, like the 3rd + 4th, so the grid always has whole columns)
  const _ghost=((drum.pads>=1&&drum.pads<=7)&&visiblePads>=drum.pads);
  const _ghostN=!_ghost?0:drum.pads===1?1:drum.pads<=3?4-drum.pads:drum.pads<=5?6-drum.pads:8-drum.pads;
  padGridEl.setAttribute('data-pads',_showPads+_ghostN);
  for(let i=0;i<_showPads;i++){
    const sndId=padSounds[i];
    const snd=sndId?SOUND_MAP[sndId]:null;
    const col=snd?snd.color:'#553333';
    const el=document.createElement('div');
    el.className='pad'+(snd?'':' no-sound');
    el.style.setProperty('--pc',col);
    el.innerHTML=`<div class="pad-rip"></div><div class="pad-dot"></div>`+
      `<div class="pad-edit-hint">✏</div>`+
      `<div class="pad-name">${snd?snd.name:'NO SOUND'}</div><div class="pad-key" data-pad="${i}">${keyHintFor(i)}</div>`+
      `<div class="pad-sub${snd?'':' empty'}">${snd?snd.tag:'tap to assign'}</div>`+
      (i===0?'<div class="pad-click-hint" id="padClickHint" style="display:none;">'+(document.body.classList.contains('desktop-mode')?'CLICK':'TAP')+' FOR ENERGY</div>':'');
    const idx=i;
    el.addEventListener('pointerdown',e=>{
      e.preventDefault();
      if(hatchPadSing())return;   // v0.2.331: a just-hatched buddy gets the press, not the drum
      // v0.2.213: the hotkey badge is a button: it opens this pad's edit window (sound + hotkey) instead of playing the pad
      if(e.target&&e.target.closest&&e.target.closest('.pad-key:not(.ghost-key)')){e.stopPropagation();openPadPicker(idx);return;}
      if(e.pointerType==='touch'&&!padEditMode&&sndId){padTouchFire(idx,e,'ptr');return;}   // one hit per finger (see below)
      if(padEditMode){
        // In edit mode: always open picker regardless of whether sound assigned
        openPadPicker(idx);
      } else if(sndId){
        firePad(idx,e);
      } else {
        openPadPicker(idx);
      }
    });
    padEls.push(el);
    padGridEl.appendChild(el);
  }
  for(let k=0;k<_ghostN;k++){
    const g=document.createElement('div');
    const _gi=drum.pads+k,_gs=SOUND_MAP[PAD_DEFAULT_SOUNDS[_gi]];
    g.className='pad ghost-pad'+(k?' ghost-later':'');g.id=k?'ghostPad'+(k+1):'ghostPad';
    g.style.setProperty('--pc',_gi===1?'#ff7a50':((_gs&&_gs.color)||'#ffcc44'));
    // v0.2.206: the NEXT pad (not the dim one after it) shows its key on computers; pressing that key unlocks it
    const _gk=k?'':keyHintFor(_gi);
    g.innerHTML=`<div class="pad-name">${(_gs&&_gs.name)||'NEW PAD'}</div><div class="ghost-cost"${k?'':' id="ghostPadSub"'}>${fmtJh(PAD_COSTS[_gi])}</div>`+(_gk?`<div class="pad-key ghost-key" data-pad="${_gi}">${_gk}</div>`:'')+(k?'':'<div class="spb gp-bar"><i></i></div>');   // v0.2.210: energy bar on the next pad
    // the next one buys; a later one just shakes (pads unlock in order)
    g.addEventListener('pointerdown',e=>{e.preventDefault();if(!k){unlockGhostPad();return;}g.classList.remove('nope');void g.offsetWidth;g.classList.add('nope');});
    padGridEl.appendChild(g); // not added to padEls, so pad indexes stay correct
  }
  // place pads 1–4 as the middle 2×2 and 5–8 around it (bottom-right, top-right, bottom-left, top-left)
  const _tot=_showPads+_ghostN;
  if(_tot>=5&&_showPads>=4){
    const c0=_tot>=7?1:0,POS=[[1,1+c0],[1,2+c0],[2,1+c0],[2,2+c0],[2,3+c0],[1,3+c0],[2,1],[1,1]];
    [...padGridEl.children].forEach((el,i)=>{const p=POS[i];if(p){el.style.gridRow=String(p[0]);el.style.gridColumn=String(p[1]);}});
  }
  // v0.2.224: in the one-row DAW layout the pads go column by column of that same shape (8 7 1 3 2 4 6 5),
  //   so their keys read E D R F U J I K left to right, like the keyboard
  const WIDE_ORDER=[2,4,3,5,7,6,1,0];
  [...padGridEl.children].forEach((el,i)=>{el.style.order=i<8?String(WIDE_ORDER[i]):'';});
  if(_ghostN)updateGhostPad();
  if(typeof fitPadAreaSoon==='function')fitPadAreaSoon(); // keep the grid inside the free vertical space
  updatePadClickHint();
}
// "CLICK FOR ENERGY" only shows on a brand-new save with just the hi-hat pad and 0 points
function updatePadClickHint(){
  const hint=document.getElementById('padClickHint');
  if(hint)hint.style.display=(score===0&&drum.pads<=1&&!(typeof seqPlaying!=='undefined'&&seqPlaying))?'flex':'none';
}
function unlockGhostPad(){
  if(drum.pads<1||drum.pads>7)return;
  const cost=PAD_COSTS[drum.pads];
  if(score<cost){const g=document.getElementById('ghostPad');if(g){g.classList.remove('nope');void g.offsetWidth;g.classList.add('nope');}return;}   // v0.2.385: a shake (its price and bar are right there), no message
  buyNextPad();
}
function updateGhostPad(){
  const g=document.getElementById('ghostPad');
  if(!g)return;
  const c=PAD_COSTS[drum.pads],ok=score>=c;
  g.classList.toggle('affordable',ok);
  const b=g.querySelector('.gp-bar');if(b){b.firstChild.style.width=(Math.min(1,Math.max(0,score/c))*100).toFixed(1)+'%';b.classList.toggle('full',ok);}
}
setInterval(()=>{if(document.getElementById('ghostPad'))updateGhostPad();},250);   // v0.2.210: keep the next pad's bar filling as energy comes in

// ── Pad Assign Modal ──
let padAssignIdx=null;
let paFilter='all';
const padAssignModal=document.getElementById('padAssignModal');
const padAssignFiltersEl=document.getElementById('padAssignFilters');
const padAssignListEl=document.getElementById('padAssignList');
const padAssignClose=document.getElementById('padAssignClose');

// ── Sound picker organisation ──
// Row 1: SOURCE  (ALL · SPACESHIP (the shop sounds; key 'tucana') · each planet you have unlocked sounds on)
// Row 2: depends on row 1 — a planet shows its CONTINENTS, TUCANA shows sound TYPES (drums, synth…)
// The list below is grouped under headers, and a search box narrows it further.
const PA_PLANET_NAMES={mantra:'MANTRA',hyphae:'HYPHAE',timbra:'TIMBRA',alloy:'ALLOY','808':'808',zephyr:'ZEPHYR'};
const PA_CONT_NAMES={om:'OM',sohum:'SO HUM',manas:'MANAS',floww:'FLOWW',enoki:'ENOKI',morel:'MOREL',porcini:'PORCINI',oyster:'OYSTER',reishi:'REISHI',bella:'BELLA',
  rosewood:'ROSEWOOD',bamboo:'BAMBOO',oak:'OAK',ebony:'EBONY',cedar:'CEDAR',chrome:'CHROME',cobalt:'COBALT',titan:'TITAN',nickel:'NICKEL',bronze:'BRONZE',
  subquake:'SUBQUAKE',claptrap:'CLAPTRAP',hatstack:'HATSTACK',tomtom:'TOMTOM',cowbella:'COWBELLA',fluterra:'FLUTERRA',clarion:'CLARION',reedwood:'REEDWOOD',saxony:'SAXONY',windlands:'WINDLANDS'};
function paPlanetName(p){return PA_PLANET_NAMES[p]||String(p).toUpperCase();}
function paContName(c){return PA_CONT_NAMES[c]||String(c).toUpperCase();}
let paSub='';      // continent (for a planet) or sound type tag (for tucana); '' = all of the source
let paSearch='';
function paAvail(){return unlockedSounds().map(id=>SOUND_MAP[id]).filter(Boolean);}
function paTotalFor(planet,cont){ // how many sounds exist (locked or not) so chips can show 2/5
  if(typeof PLANET_SOUND_DEFS==='undefined')return 0;
  return PLANET_SOUND_DEFS.filter(d=>d.planet===planet&&(!cont||d.continent===cont)).length;
}
function paChip(parent,label,on,onClick,extraClass){
  const ch=document.createElement('div');ch.className='pa-filter-chip'+(on?' on':'')+(extraClass?' '+extraClass:'');
  ch.textContent=label;ch.addEventListener('click',onClick);parent.appendChild(ch);return ch;
}
function paRow(label){
  const row=document.createElement('div');row.className='pa-frow';
  const l=document.createElement('span');l.className='pa-flabel';l.textContent=label;row.appendChild(l);
  padAssignFiltersEl.appendChild(row);return row;
}
function buildPaFilters(){
  padAssignFiltersEl.innerHTML='';
  const avail=paAvail();
  const tucana=avail.filter(x=>!x.planet);
  const planets=[...new Set(avail.filter(x=>x.planet).map(x=>x.planet))];
  if(paFilter!=='all'&&paFilter!=='tucana'&&!planets.includes(paFilter)){paFilter='all';paSub='';}
  // row 1: source
  const r1=paRow('SOURCE');
  paChip(r1,'ALL ('+avail.length+')',paFilter==='all',()=>setPaFilter('all'));
  if(planets.length)paChip(r1,'SPACESHIP ('+tucana.length+')',paFilter==='tucana',()=>setPaFilter('tucana'));
  planets.forEach(p=>{
    const n=avail.filter(x=>x.planet===p).length,t=paTotalFor(p);
    paChip(r1,'🪐 '+paPlanetName(p)+' ('+n+(t>n?'/'+t:'')+')',paFilter===p,()=>setPaFilter(p),'pa-planet');
  });
  // row 2: sub filter
  if(paFilter==='tucana'||(paFilter==='all'&&!planets.length)){
    const tags=[...new Set(tucana.map(x=>x.tag))];
    if(tags.length>1){
      const r2=paRow('TYPE');
      paChip(r2,'ALL',paSub==='',()=>setPaSub(''));
      tags.forEach(t=>paChip(r2,t.toUpperCase()+' ('+tucana.filter(x=>x.tag===t).length+')',paSub===t,()=>setPaSub(t)));
    }
  } else if(paFilter!=='all'){
    const inPlanet=avail.filter(x=>x.planet===paFilter);
    const conts=[...new Set(inPlanet.map(x=>x.continent))];
    const r2=paRow('CONTINENT');
    paChip(r2,'ALL '+paPlanetName(paFilter),paSub==='',()=>setPaSub(''));
    conts.forEach(c=>{
      const n=inPlanet.filter(x=>x.continent===c).length,t=paTotalFor(paFilter,c);
      paChip(r2,paContName(c)+' ('+n+(t>n?'/'+t:'')+')',paSub===c,()=>setPaSub(c),'pa-cont');
    });
  }
  // search (only worth showing once there is a decent number of sounds)
  if(avail.length>8){
    const r3=document.createElement('div');r3.className='pa-frow';
    const inp=document.createElement('input');inp.type='search';inp.id='paSearch';inp.className='pa-search';inp.placeholder='SEARCH SOUNDS…';inp.value=paSearch;
    inp.autocomplete='off';inp.setAttribute('autocapitalize','off');
    inp.addEventListener('input',()=>{paSearch=inp.value.trim().toLowerCase();buildPaList();});
    ['pointerdown','click','keydown','keyup'].forEach(ev=>inp.addEventListener(ev,e=>e.stopPropagation()));
    r3.appendChild(inp);padAssignFiltersEl.appendChild(r3);
  }
}

function setPaFilter(tag){
  if(paFilter!==tag)paSub='';
  paFilter=tag;
  if(tag==='all'&&!paAvail().some(x=>x.planet)){/* keep type filter when only Tucana sounds exist */}
  else if(tag==='all'){paSub='';}
  buildPaFilters();
  buildPaList();
}
function setPaSub(v){
  paSub=v;
  buildPaFilters();
  buildPaList();
}

function paGroupHeader(text,count,color){
  const h=document.createElement('div');h.className='pa-group';
  h.innerHTML='<span></span><em></em>';
  h.firstChild.textContent=text;h.lastChild.textContent=count;
  if(color)h.firstChild.style.color=color;
  padAssignListEl.appendChild(h);
}
// v0.2.256: a quick glow on a sound row whenever it is previewed (the ▶ button, SHIFT, or picking it), so you can see
//   that the press landed even with the sound off / muted
function paFlashItem(item){
  if(!item)return;
  item.classList.remove('pa-hit');void item.offsetWidth;item.classList.add('pa-hit');
  clearTimeout(item._hitT);
  item._hitT=setTimeout(()=>item.classList.remove('pa-hit'),460);
}
function buildPaList(){
  padAssignListEl.innerHTML='';
  const avail=paAvail();
  let shown=avail;
  if(paFilter==='tucana'||(paFilter==='all'&&!avail.some(x=>x.planet)))shown=avail.filter(x=>!x.planet&&(!paSub||x.tag===paSub));
  else if(paFilter!=='all')shown=avail.filter(x=>x.planet===paFilter&&(!paSub||x.continent===paSub));
  if(paSearch)shown=shown.filter(x=>(x.name+' '+(x.desc||'')+' '+x.tag+' '+(x.planet||'')+' '+(x.continent?paContName(x.continent):'')).toLowerCase().includes(paSearch));
  if(!shown.length){
    const e=document.createElement('div');e.className='pa-empty';
    e.textContent=paSearch?'NO SOUNDS MATCH "'+paSearch.toUpperCase()+'"':'NOTHING HERE YET';
    padAssignListEl.appendChild(e);return;
  }
  // group under headers: ALL -> Tucana / planet·continent;  planet -> continent;  single continent / tucana type -> no header
  const groupKey=x=>x.planet?(paPlanetName(x.planet)+' · '+paContName(x.continent)):'SPACESHIP';
  const keys=[...new Set(shown.map(groupKey))];
  const useHeaders=keys.length>1;
  let lastKey=null;
  const ordered=useHeaders?keys.flatMap(k=>shown.filter(x=>groupKey(x)===k)):shown;
  ordered.forEach(snd=>{
    if(useHeaders){
      const k=groupKey(snd);
      if(k!==lastKey){lastKey=k;paGroupHeader(k==='SPACESHIP'?k:'🪐 '+k,ordered.filter(x=>groupKey(x)===k).length,snd.planet?snd.color:'');}
    }
    if(soundVols[snd.id]===undefined)soundVols[snd.id]=defaultSoundVol(snd.id);
    const currentSnd=padAssignIdx!==null?padSounds[padAssignIdx]:null;
    const item=document.createElement('div');item.className='pa-item'+(currentSnd===snd.id?' active':'');item.dataset.snd=snd.id;
    const dot=document.createElement('div');dot.className='pa-dot';dot.style.background=snd.color;
    const info=document.createElement('div');info.className='pa-info';
    const name=document.createElement('div');name.className='pa-name';name.style.color=snd.color;name.textContent=snd.name;
    const desc=document.createElement('div');desc.className='pa-desc';desc.textContent=snd.desc||snd.tag;
    info.appendChild(name);info.appendChild(desc);
    const volWrap=document.createElement('div');volWrap.className='pa-vol-wrap';
    const vol=document.createElement('input');vol.type='range';vol.className='pa-vol-slider';vol.min=0;vol.max=1;vol.step=.01;vol.value=soundVols[snd.id];
    const volNum=document.createElement('input');volNum.type='number';volNum.className='pa-vol-num';volNum.min=0;volNum.max=100;volNum.step=1;volNum.value=Math.round(soundVols[snd.id]*100);
    vol.addEventListener('input',e=>{e.stopPropagation();soundVols[snd.id]=parseFloat(vol.value);volNum.value=Math.round(parseFloat(vol.value)*100);});
    vol.addEventListener('pointerdown',e=>e.stopPropagation());
    volNum.addEventListener('change',e=>{e.stopPropagation();const v=Math.min(100,Math.max(0,parseInt(volNum.value)||0));volNum.value=v;soundVols[snd.id]=v/100;vol.value=v/100;});
    volNum.addEventListener('pointerdown',e=>e.stopPropagation());
    volNum.addEventListener('click',e=>e.stopPropagation());
    const preview=document.createElement('div');preview.className='pa-preview';preview.textContent='▶';
    preview.addEventListener('pointerdown',e=>{e.stopPropagation();getCtx();playSound(snd.id);paFlashItem(item);});
    volWrap.appendChild(vol);volWrap.appendChild(volNum);volWrap.appendChild(preview);
    item.appendChild(dot);item.appendChild(info);item.appendChild(volWrap);
    item.addEventListener('pointerdown',e=>{
      if(e.target===preview||e.target===vol)return;
      getCtx();playSound(snd.id);paFlashItem(item);
      if(padAssignIdx!==null){
        padSounds[padAssignIdx]=snd.id;
        const wasEdit=padEditMode;
        closePadAssignModal();
        rebuildPadGrid();
        if(wasEdit)togglePadEditMode();
      }
    });
    padAssignListEl.appendChild(item);
  });
}

function openPadPicker(padIdx){
  // v0.2.265: never open the sound list for a pad that is not unlocked yet — pads unlock in order and buying is what
  //   unlocks them, so a list for pad 5 on a one-pad save is a door with nothing behind it.
  if(!(padIdx>=0&&padIdx<drum.pads))return;
  padAssignIdx=padIdx;
  const currentSnd=padSounds[padIdx];
  document.getElementById('padAssignTitle').textContent=currentSnd?`REASSIGN PAD ${padIdx+1}`:`ASSIGN SOUND TO PAD ${padIdx+1}`;
  paSearch='';paSub='';
  setPaFilter('all');
  // Show keybind row on desktop only
  const row=document.getElementById('padKeybindRow');
  if(row){
    const isDesktop=document.body.classList.contains('desktop-mode');
    row.style.display=isDesktop?'flex':'none';
    if(isDesktop) updateKeybindDisplay(padIdx);
  }
  padAssignModal.classList.add('open');
  try{updateOnboardingArrows();}catch(e){}   // v0.2.197: the ACTIVATE arrow hides the moment the list opens
  const _rem=document.getElementById('editModeReminder');
  if(_rem)_rem.style.visibility='hidden';
}
function closePadAssignModal(){
  padAssignModal.classList.remove('open');
  swallowTaps(1500);   // v0.2.197: the list closes on finger-down, so the tap's click must not land on what was underneath (it pressed ACTIVATE)
  const _rem=document.getElementById('editModeReminder');
  if(_rem)_rem.style.visibility='';
  padAssignIdx=null;
}
padAssignClose&&padAssignClose.addEventListener('click',closePadAssignModal);
padAssignModal&&padAssignModal.addEventListener('pointerdown',e=>{if(e.target===padAssignModal)closePadAssignModal();});

// ── KEY / MOUSE BINDINGS FOR PADS (desktop only) ──
let padBindings = {}; // { padIdx: { key: 'KeyA', label: 'A' } or { mouse: 2, label: 'Mouse 3' } }
let bindingListenActive = false;
let bindingForPad = null;

function loadPadBindings(){
  let saved=null;
  try{ saved=localStorage.getItem('ab2_pad_bindings'); if(saved) padBindings=JSON.parse(saved); }catch(e){}
  // Defaults (all changeable) follow the keyboard's shape (v0.2.224). With all 8 pads the grid is 4 across × 2 rows
  //   (js/05 rebuildPadGrid: pads 1–4 the middle 2×2, 5 BR, 6 TR, 7 BL, 8 TL), so by position on screen:
  //     top row    E R U I        → pads 8 1 2 6
  //     bottom row D F J K        → pads 7 3 4 5   (fingers rest on the home row, reach up for the top row)
  //   4 pads = R U / F J (both index fingers); 6 pads add I / K; 8 add E / D.
  const DEFAULT_KEYS=['R','U','F','J','K','I','D','E'];
  const defaults={};DEFAULT_KEYS.forEach((k,i)=>defaults[i]={key:'Key'+k,label:k});
  const mk=keys=>{const o={};keys.forEach((k,i)=>o[i]={key:'Key'+k,label:k});return JSON.stringify(o);};
  const OLD3=mk(['J','F','D']),OLD8=mk(['J','F','D','K','R','E','U','I']),OLD8B=mk(['D','F','J','K','C','V','N','M']);
  if(!saved||[OLD3,OLD8,OLD8B].includes(JSON.stringify(padBindings))){padBindings=defaults;savePadBindings();}
}
function savePadBindings(){
  try{ localStorage.setItem('ab2_pad_bindings',JSON.stringify(padBindings)); }catch(e){}
}
loadPadBindings();

// Short on-pad display for a binding: letters as-is, special keys as their usual symbols
const KEY_SYMBOLS={Space:'␣',Enter:'↵',NumpadEnter:'↵',Tab:'⇥',Backspace:'⌫',Delete:'⌦',ShiftLeft:'⇧',ShiftRight:'⇧',ControlLeft:'⌃',ControlRight:'⌃',AltLeft:'⌥',AltRight:'⌥',MetaLeft:'⌘',MetaRight:'⌘',CapsLock:'⇪',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Escape:'⎋'};
const MOUSE_SYMBOLS={1:'MMB',2:'RMB',3:'M4',4:'M5'};
function keyHintFor(padIdx){
  const b=padBindings[padIdx];
  if(!b)return '';
  if(b.key)return KEY_SYMBOLS[b.key]||b.label||b.key.replace('Key','').replace('Digit','');
  if(b.mouse!==undefined)return MOUSE_SYMBOLS[b.mouse]||b.label;
  return b.label||'';
}
function refreshPadKeyHints(){
  document.querySelectorAll('.pad .pad-key[data-pad]').forEach(el=>{
    const t=keyHintFor(+el.dataset.pad);
    el.textContent=t;el.style.display=t?'':'none';
  });
}

function updateKeybindDisplay(padIdx){
  const row=document.getElementById('padKeybindRow');
  const disp=document.getElementById('padKeybindDisplay');
  if(!row||!disp) return;
  const b=padBindings[padIdx];
  if(b){ disp.textContent=b.label; disp.style.color='#00ff88'; disp.style.borderColor='#1a3a2a'; }
  else { disp.textContent='CLICK TO BIND'; disp.style.color='#a0a8ff'; disp.style.borderColor='#2a2a4a'; }
}

// v0.2.255: the listeners a binding session adds have to come off again — cancelling with Escape used to leave them
//   attached, so the NEXT key anybody pressed (anywhere) silently became that pad's key
let _bindOff=null;
function startBindingListen(padIdx){
  const disp=document.getElementById('padKeybindDisplay');
  if(!disp) return;
  if(_bindOff)_bindOff();
  bindingListenActive=true;
  bindingForPad=padIdx;
  disp.textContent='PRESS ANY KEY OR MOUSE BUTTON…';
  disp.style.color='#e8ff00';
  disp.style.borderColor='#e8ff00';
  // Listen for key
  const off=()=>{window.removeEventListener('keydown',onKey,true);window.removeEventListener('mousedown',onMouse,true);_bindOff=null;};
  const onKey=(e)=>{
    e.preventDefault();e.stopPropagation();
    if(e.code==='Escape'){off();cancelBinding();return;}
    // arrow keys are saved for zooming / scrolling timelines (VOX, automation), so they can't fire a pad
    if(/^Arrow/.test(e.code)){disp.textContent='ARROW KEYS ARE SAVED FOR ZOOM · PICK ANOTHER KEY';return;}
    const label=e.key.length===1?e.key.toUpperCase():e.code.replace('Key','').replace('Digit','');
    padBindings[padIdx]={key:e.code,label};
    savePadBindings();
    finishBinding(padIdx);
    off();
  };
  // Listen for mouse button (1=middle, 2=right, 3=back, 4=forward)
  const onMouse=(e)=>{
    if(e.button===0) return; // ignore left click (used for UI)
    e.preventDefault();e.stopPropagation();
    const labels={1:'Middle Click',2:'Right Click',3:'Mouse Back',4:'Mouse Fwd'};
    const label=labels[e.button]||`Mouse ${e.button+1}`;
    padBindings[padIdx]={mouse:e.button,label};
    savePadBindings();
    finishBinding(padIdx);
    off();
  };
  _bindOff=off;
  window.addEventListener('keydown',onKey,true);
  window.addEventListener('mousedown',onMouse,true);
}

function cancelBinding(){
  if(_bindOff)_bindOff();
  bindingListenActive=false;
  if(bindingForPad!==null) updateKeybindDisplay(bindingForPad);
  bindingForPad=null;
}

function finishBinding(padIdx){
  bindingListenActive=false;
  bindingForPad=null;
  try{refreshPadKeyHints();}catch(e){}
  updateKeybindDisplay(padIdx);
}

document.getElementById('padKeybindDisplay')&&document.getElementById('padKeybindDisplay').addEventListener('click',e=>{
  e.stopPropagation();
  if(padAssignIdx!==null) startBindingListen(padAssignIdx);
});
document.getElementById('padKeybindClear')&&document.getElementById('padKeybindClear').addEventListener('click',e=>{
  e.stopPropagation();
  if(padAssignIdx!==null){
    delete padBindings[padAssignIdx];
    savePadBindings();
    try{refreshPadKeyHints();}catch(e){}
    updateKeybindDisplay(padAssignIdx);
  }
});



// v0.2.331 (Tyler): while a buddy is hatching, or while that buddy is being named, the drum pads belong to HIM: a pad
//   press plays his sound (and makes him react) instead of hitting a drum. Once naming is finished the drums come back.
//   Returns true when it took the press.
function hatchPadSing(){
  const er=document.getElementById('eggReveal');
  const nm=document.getElementById('alienNameModal');
  const reveal=!!er&&er.classList.contains('on');
  const naming=!!nm&&nm.classList.contains('open');
  if(!reveal&&!naming){window.__hatchBuddy=null;return false;}
  if(reveal&&typeof window.eggRevealTap==='function'){window.eggRevealTap();return true;}
  const idx=window.__hatchBuddy;
  if(idx!=null&&typeof buddyVoice==='function'){try{buddyVoice(idx,1);}catch(e){}}
  return true;
}

// Global keydown handler to fire pads via bound keys — ignore held-down repeats
window.addEventListener('keydown',e=>{
  if(e.repeat) return; // block turbo from holding key
  if(bindingListenActive) return;
  if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;
  if(!document.body.classList.contains('game-active')) return;
  if(padAssignModal&&padAssignModal.classList.contains('open')) return;   // the sound list has the keyboard while it is open
  Object.entries(padBindings).forEach(([idx,b])=>{
    if(b.key&&e.code===b.key){
      e.preventDefault();
      if(hatchPadSing())return;   // a just-hatched buddy gets the press, not the drum
      const i=parseInt(idx);
      // pads unlock in order: only the NEXT pad answers a key, and its key buys it (v0.2.206). A pad further along is not
      // yours yet, so its key does nothing at all (v0.2.265 — before this, a key for an unowned pad opened its sound list).
      if(i>=drum.pads){
        if(i===drum.pads&&i<visiblePads+1){const g=document.getElementById('ghostPad');
          if(g){if(score>=PAD_COSTS[i])unlockGhostPad();else{g.classList.remove('nope');void g.offsetWidth;g.classList.add('nope');}}}
        return;
      }
      // v0.2.249: a pad with no sound yet: its key opens the sound list so you can pick one (arrow keys + Space)
      // v0.2.250: SHIFT + the pad's key opens that pad's sound list even when it already has a sound
      if(e.shiftKey||!padSounds[i]){openPadPicker(i);return;}
      firePad(i,e);
    }
  });
},false);

// Global mousedown handler for mouse button bindings
window.addEventListener('mousedown',e=>{
  if(bindingListenActive) return;
  if(e.button===0) return;
  if(!document.body.classList.contains('game-active')) return;
  if(padAssignModal&&padAssignModal.classList.contains('open')) return;
  Object.entries(padBindings).forEach(([idx,b])=>{
    if(b.mouse!==undefined&&e.button===b.mouse){
      e.preventDefault();
      if(hatchPadSing())return;   // a just-hatched buddy gets the press, not the drum
      firePad(parseInt(idx),e);
    }
  });
},false);

// Fast rolls (1/16 hats) must never lose or merge hits. If the page is busy, several taps can arrive in one go and
// would all sound at the same instant (two hats at once = one hat you hear). Each tap's real time (the event's
// timestamp) keeps its spacing on the audio clock (at most 60 ms late, easing back right away), so every tap is heard.
let _padLastTap=null;
function padTapTime(ev){
  const c=getCtx(),now=c.currentTime;let t=now;
  const ts=ev&&ev.timeStamp?ev.timeStamp:performance.now();
  if(_padLastTap){const gap=(ts-_padLastTap.ts)/1000;
    if(gap>0&&gap<.5){const lead=_padLastTap.at+gap-now;
      if(lead>0)t=now+Math.min(.06,lead*.75);                        // keep the real spacing, easing back toward "now" each tap
      t=Math.max(t,_padLastTap.at+Math.min(gap*.5,.015));}}           // never two taps on the same instant
  _padLastTap={ts,at:t};return t;
}
function firePad(idx,ev){
  const sndId=padSounds[idx];if(!sndId)return;
  if(document.body.classList.contains('keys-on'))return;   // Buddy Keys are showing instead of the pads
  getCtx();{const tt=padTapTime(ev);playSound(sndId,undefined,typeof window.earlySnap==='function'?window.earlySnap(tt,idx):tt);}   // v0.2.386: js/66b
  window._lastPadHit=performance.now();   // floating buddies hold still while you drum
  if(typeof addSeqEnergy==='function')addSeqEnergy(SEQ_ENERGY_PER_TAP); // every pad hit recharges the sequencer energy meter
  const el=padEls[idx];
  el.classList.remove('lit');void el.offsetWidth;el.classList.add('lit');
  setTimeout(()=>el.classList.remove('lit'),130);
  // Use the pad element's position so particles spawn from the pad
  const _padEl=padEls[idx];
  const _padPos=_padEl?_padEl.getBoundingClientRect():null;
  const _px=_padPos?_padPos.left+_padPos.width/2:window.innerWidth/2;
  const _py=_padPos?_padPos.top+_padPos.height/2:window.innerHeight/2;
  const _snd=SOUND_MAP[sndId];
  doTap({x:_px,y:_py,hex:_snd&&_snd.color}); // score popup takes the pressed pad's colour
}

// iOS: stop double-tap zoom, the text magnifier and selection from swallowing quick repeated taps on the pads
// (pointerdown still fires first, so every tap is played)
if(padGridEl)['touchstart','touchend','dblclick','selectstart'].forEach(n=>padGridEl.addEventListener(n,e=>{if(e.cancelable&&!padEditMode)e.preventDefault();},{passive:false}));
// Every finger fires a touchstart, even when iOS thinks two fingers might be a pinch (that's when pointer events
// get cancelled and taps were lost). So on touchscreens the pads play from touchstart, one hit per new finger.
// A finger landing sends both a pointerdown and a touchstart (in either order, or only the touchstart when iOS
// cancels the pointer for a possible pinch). Whichever arrives first plays the pad; the other one, a few ms later,
// is the same finger and is skipped.
// Pairing: a finger's touchstart and pointerdown arrive within a few ms of each other, so a pointerdown is skipped
// only when a touchstart just played that pad (and the other way round). Two different fingers / two quick taps on
// the same pad both play: touchstart never blocks another touchstart.
// Light touches: a tap that lands in the gap between pads (or just off the edge of the grid) plays the nearest pad.
const _padPend={touch:[],ptr:[]};   // per pad: times of hits from one source still waiting for their twin
function padTouchFire(idx,e,src){
  src=src||(e&&e.type==='touchstart'?'touch':'ptr');const other=src==='touch'?'ptr':'touch',now=performance.now();
  const q=(_padPend[other][idx]||[]).filter(t=>now-t<80);
  if(q.length){q.shift();_padPend[other][idx]=q;return;}        // this is the twin of a hit that already played
  _padPend[other][idx]=q;const mine=(_padPend[src][idx]||[]).filter(t=>now-t<80);mine.push(now);_padPend[src][idx]=mine;
  firePad(idx,e);
}
const PAD_REACH=26;   // px: how far outside a pad a touch still counts for it
function padAt(x,y,target){
  let el=target&&target.closest?target.closest('.pad'):null;
  if(!el){const hit=document.elementFromPoint(x,y);el=hit&&hit.closest?hit.closest('.pad'):null;}
  if(el)return padEls.indexOf(el);
  let best=-1,bd=PAD_REACH;
  padEls.forEach((p,i)=>{if(!padSounds[i])return;const r=p.getBoundingClientRect(),dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=Math.hypot(dx,dy);if(d<bd){bd=d;best=i;}});
  return best;
}
function padTouches(e){
  if(padEditMode||document.body.classList.contains('pad-edit'))return;
  for(const tch of e.changedTouches){const idx=padAt(tch.clientX,tch.clientY,tch.target);if(idx<0||!padSounds[idx])continue;padTouchFire(idx,e,'touch');}
}
if(padGridEl)padGridEl.addEventListener('touchstart',padTouches,{passive:false});
// just outside the grid: only on the bare game screen (never steals taps from buttons, menus or other pages)
document.addEventListener('touchstart',e=>{
  if(!padGridEl||padGridEl.contains(e.target))return;const t=e.target;
  if(t.closest&&t.closest('button,a,input,select,textarea,[role=button],.modal,[id$="Modal"],.view:not(#gameView),.bouncer,#seqPanel,.seq-panel'))return;
  const b=document.body.classList;if(b.contains('store-open')||b.contains('bunker-open')||b.contains('cockpit-open')||b.contains('bestbuddy-open'))return;
  // v0.2.216: only touches that land on the game screen itself: full-screen layers on top (the egg hatch, cutscenes,
  //   the Vault door, minigames…) live outside #gameView, so tapping them never reaches a pad underneath
  const gv=document.getElementById('gameView');if(!gv||!gv.contains(t))return;
  if(typeof overlayUp==='function'&&overlayUp())return;
  const r=padGridEl.getBoundingClientRect();
  for(const tch of e.changedTouches){if(tch.clientX<r.left-PAD_REACH||tch.clientX>r.right+PAD_REACH||tch.clientY<r.top-PAD_REACH||tch.clientY>r.bottom+PAD_REACH)continue;
    const idx=padAt(tch.clientX,tch.clientY,null);if(idx>=0&&padSounds[idx])padTouchFire(idx,e,'touch');}
},{passive:true});
// iOS: never let a two-finger touch on the pads turn into a page zoom
['gesturestart','gesturechange'].forEach(n=>document.addEventListener(n,e=>{if(e.target&&e.target.closest&&e.target.closest('#padGrid'))e.preventDefault();},{passive:false}));
