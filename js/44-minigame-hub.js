// ══════════════════════════════════════════════
//  MINIGAME HUB — how the minigames unlock, what they pay, and the COCKPIT page
//  · In the bunker from the start: the MATCHING GAME, free (v0.2.146). The bunker itself only opens once your first
//    buddy hatches, and the matching game's button glows until you've played level 1.
//  · v0.2.219: PLANET HOP is bought in the bunker for 5 Alien Gems (levels 1–3), right under the matching game.
//  · The skill tree's minigame path: Cockpit (a page left of the bunker that holds every minigame, and opens
//    PLANET HOP levels 4–5) → Ice Planet (Planet Hop 6–10) → Worm Whack (levels 1–5) → Magmora (Planet Hop 11–15)
//    → Beat Defense, and a later planet,
//    the Wyrm Moon, with a side trail that opens Worm Whack 5 levels at a time.
//  · Rewards: the Matching Game gives point multipliers. Planet Hop, Worm Whack and Beat Defense boost ALIEN GEMS:
//    +0.5× for every level cleared, +1× for a perfect clear (all stardust / 3 stars / no damage). Added, not multiplied.
// ══════════════════════════════════════════════
let mgBought={ph:false,match:true,wwAll:false};   // bunker purchases (+ wwAll: saves from before v0.2.111 keep every Worm Whack level)
let bdProgress={best:{}};                            // Beat Defense: best[L] = {cleared, flawless}
const MG_PRICE={match:0,ph:5};   // the matching game is free; v0.2.219: PLANET HOP is bought in the bunker for 5 Alien Gems (levels 1–3)
const MG_WW_NODES=[[5,'ww_moon'],[10,'ww_deep'],[15,'ww_t1'],[20,'ww_t2'],[25,'ww_t3'],[30,'ww_t4']];
const _mgTest=()=>typeof TEST_MODE!=='undefined'&&TEST_MODE;
const _mgHas=id=>typeof unlockedSkills!=='undefined'&&!!unlockedSkills[id];

// which levels you have access to (you still clear them in order)
// Planet Hop arrives with the Cockpit (saves that bought it in the bunker before v0.2.114 keep it)
function mgPhOn(){return !!mgBought.ph||_mgHas('mg_cockpit');}
function mgPhAccess(L,real){if(!real&&_mgTest())return true;   // (real: the test-mode bot plays by the normal rules)
  return L<=3?mgPhOn():L<=7?_mgHas('ph_ice'):_mgHas('ph_magma');}   // v0.2.238: Bunker = 1–3, Ice Planet = 4–7, Magmora = 8–11
function mgPhLockMsg(L){return L<=3?'Unlock Planet Hop in the Bunker for 5 Alien Gems':L<=7?'Unlock the Ice Planet in the skill tree':'Unlock Magmora in the skill tree';}
function mgWwAccess(L,real){if((!real&&_mgTest())||mgBought.wwAll)return true;const n=MG_WW_NODES.find(([top])=>L<=top);return !!n&&_mgHas(n[1]);}
function mgWwLockMsg(L){const n=MG_WW_NODES.find(([top])=>L<=top);const nm={ww_moon:'Worm Whack',ww_deep:'the Wyrm Moon',ww_t1:'Wyrm Trail I',ww_t2:'Wyrm Trail II',ww_t3:'Wyrm Trail III',ww_t4:'Wyrm Trail IV'};return 'Unlock '+(n?nm[n[1]]:'it')+' in the skill tree';}
function mgCockpitOn(){return _mgTest()||_mgHas('mg_cockpit');}

// Alien Gem bonus from the minigames (added together, then multiplies the gem rate)
function mgGemParts(){
  let ph=0,ww=0,bd=0;
  if(typeof phProgress!=='undefined')Object.entries(phProgress.best||{}).forEach(([k,b])=>{ph+=typeof phGemVal==='function'?phGemVal(b,k):(b&&b.cleared?((b.dust||0)>=.999?1:.5):0);});
  if(typeof wormProgress!=='undefined')Object.values(wormProgress.best||{}).forEach(b=>{if(b&&(b.stars||0)>=1)ww+=b.stars>=3?1:.5;});
  Object.values(bdProgress.best||{}).forEach(b=>{if(b&&b.cleared)bd+=b.flawless?1:.5;});
  return{ph,ww,bd};
}
function mgGemBonus(){const p=mgGemParts();return 1+p.ph+p.ww+p.bd;}
function mgFmtX(v){return '×'+(Math.round(v*100)/100);}
// the gem bonus a level gives, for result screens
function mgLevelGemText(perfectWord){return '+0.5× Alien Gems for the clear · +1× in total for '+perfectWord;}

// ── saves ──
function mgLoad(data){
  mgBought=Object.assign({ph:false,match:false,wwAll:false},data.mgBought||{});
  mgBought.match=true;   // free since v0.2.146 (saves that never paid the gem get it too)
  bdProgress=(data.bdProgress&&data.bdProgress.best)?data.bdProgress:{best:{}};
  if(!data.mgBought&&typeof unlockedSkills!=='undefined'){
    // first load on v0.2.111+: keep everything the player already had
    const had=data.score>0||data.totalAliens>0;
    if(unlockedSkills.planet_hop||Object.keys((data.phProgress||{}).best||{}).length)mgBought.ph=true;
    if((data.matchLevelsCompleted!=null&&data.matchLevelsCompleted>=0)||data.matchSavedState)mgBought.match=true;
    if(unlockedSkills.worm_whack){['ph_ice','mg_cockpit','ww_moon'].forEach(k=>unlockedSkills[k]=true);mgBought.wwAll=true;mgBought.ph=true;}
    if(unlockedSkills.planet_hop){['ph_ice','mg_cockpit','ww_moon','ph_magma'].forEach(k=>unlockedSkills[k]=true);mgBought.ph=true;}
    let refund=0;if(unlockedSkills.memory_boost)refund+=250;
    ['memory_boost','worm_whack','planet_hop'].forEach(k=>delete unlockedSkills[k]);
    if(refund&&typeof alienGems!=='undefined'){alienGems+=refund;setTimeout(()=>{if(typeof showToast==='function')showToast('🃏 Memory Boost left the skill tree: you got '+refund+' gems back!');},3200);}
    if(had&&(mgBought.ph||mgBought.match))setTimeout(()=>{if(typeof showToast==='function')showToast('🎮 Minigames got a new home: your unlocks are kept, and Planet Hop / Worm Whack wins now boost Alien Gems!');},4400);
  }
  // the old intro's "how it works" card is gone: a save sitting on it counts the intro as won
  if(typeof matchSavedState!=='undefined'&&matchSavedState&&matchSavedState.infoStage){
    matchSavedState=null;if(matchLevelsCompleted<0){matchLevelsCompleted=0;if(typeof matchRewardForLevel==='function')matchingMultiplier*=matchRewardForLevel(0);}
  }
  setTimeout(mgRefresh,0);
}

// ── the minigame list: lives in the bunker until the cockpit is unlocked, then moves into the cockpit ──
(function(){
  const $=id=>document.getElementById(id);
  // cockpit page
  const ck=document.createElement('div');ck.className='view';ck.id='cockpitView';
  ck.innerHTML=`
    <div class="page-header">
      <div class="page-title-wrap"><div class="page-title" style="color:#7fe8ff">COCKPIT</div><div class="page-sub" id="ckSub">MINIGAMES</div></div>
      <button class="back-btn" id="closeCockpitBtn">BACK</button>
    </div>
    <div class="ck-window" aria-hidden="true"><div class="ck-stars"></div><div class="ck-planet p1"></div><div class="ck-planet p2"></div><div class="ck-planet p3"></div><div class="ck-dash"><i></i><i></i><i></i><i></i><i></i></div></div>
    <div class="ck-bonus" id="ckBonus"></div>
    <div class="ck-list" id="ckList"></div>
    <div class="ck-soon" id="ckSoon"></div>
    <button class="ck-switch" id="ckToBunker" type="button" style="display:none"><span>◀</span> BUNKER</button>`;
  const host=$('gameScreen')||document.body;host.appendChild(ck);
  // the bunker's COCKPIT button (shown once the cockpit is unlocked): a proper way across, not a hint
  const gb=document.createElement('button');gb.id='mgGamesBtn';gb.type='button';
  gb.innerHTML='<span class="mgb-ico" id="mgGamesIco"></span><span class="mgb-txt"><b>COCKPIT</b><small>EVERY MINIGAME</small></span><span class="mgb-go">›</span>';
  gb.style.display='none';
  const list=$('mgList');if(list)list.after(gb);
  gb.addEventListener('click',openCockpitPage);
  if(typeof window.mgIconTag==='function'){const gi=document.getElementById('mgGamesIco');if(gi)gi.innerHTML=window.mgIconTag('bd','mgb-pic');}
  $('closeCockpitBtn').addEventListener('click',()=>{if(document.body.classList.contains('desktop-mode'))closeCockpit();else if(typeof swipeNavGo==='function')swipeNavGo(2,-1);else closeCockpit();});
  const ckb=document.getElementById('ckToBunker');if(ckb)ckb.addEventListener('click',()=>closeCockpit());
  // close the cockpit whenever another page opens (buttons, swipes, keyboard)
  new MutationObserver(()=>{const b=document.body.classList;if(b.contains('cockpit-open')&&(b.contains('bunker-open')||b.contains('store-open'))&&!b.contains('desktop-mode'))b.remove('cockpit-open');}).observe(document.body,{attributes:true,attributeFilter:['class']});
  addEventListener('keydown',e=>{if(e.code==='Escape'&&document.body.classList.contains('cockpit-open')&&document.body.classList.contains('desktop-mode')){closeCockpit();}});
})();
function openCockpit(){
  // v0.2.347 (Tyler): on a computer the cockpit is a PANEL now, sitting in the Bunker's column instead of a window
  //   over the drum page. It goes inside #gameScreen so it takes the same grid cell, and the Bunker steps aside.
  const desk=document.body.classList.contains('desktop-mode');
  const ck=document.getElementById('cockpitView');
  const host=document.getElementById('gameScreen')||document.body;
  if(ck&&ck.parentElement!==host)host.appendChild(ck);
  if(desk){const bv=document.getElementById('bunkerView');if(bv)bv.classList.remove('sidebar-collapsed');}
  document.body.classList.add('cockpit-open');mgRefresh();
  // v0.2.349: the side tab says COCKPIT while the cockpit is up, and there is a BUNKER button at the bottom to swap back
  const bv0=document.getElementById('bunkerView');
  if(typeof updateCollapseBtn==='function')try{updateCollapseBtn('bunker',!!(bv0&&bv0.classList.contains('sidebar-collapsed')));}catch(e){}
  const tab0=document.getElementById('collapseBunkerBtn');
  if(tab0&&tab0.textContent.indexOf('BUNKER')>=0)tab0.textContent=tab0.textContent.replace('BUNKER','COCKPIT');
  const cb=document.getElementById('ckToBunker');
  if(cb)cb.style.display='';
  // the layout code can rename the tab a moment later; one more pass settles it
  setTimeout(()=>{if(typeof mgRefresh==='function')try{mgRefresh();}catch(e){}},260);
}
function closeCockpit(){
  document.body.classList.remove('cockpit-open');
  const bv1=document.getElementById('bunkerView');
  if(typeof updateCollapseBtn==='function')try{updateCollapseBtn('bunker',!!(bv1&&bv1.classList.contains('sidebar-collapsed')));}catch(e){}
  const tab1=document.getElementById('collapseBunkerBtn');
  if(tab1&&tab1.textContent.indexOf('COCKPIT')>=0)tab1.textContent=tab1.textContent.replace('COCKPIT','BUNKER');
  // v0.2.347: put the minigame list back in the Bunker, or the panel comes back with an empty middle
  if(typeof mgRefresh==='function')try{mgRefresh();}catch(e){}
}
function openCockpitPage(){
  if(document.body.classList.contains('desktop-mode')||typeof swipeNavGo!=='function'){openCockpit();return;}
  swipeNavGo(4,1);
}

// buy a bunker minigame with Alien Gems
function mgBuy(k){
  const price=MG_PRICE[k];
  if(mgBought[k])return true;
  if((typeof alienGems!=='undefined'?alienGems:0)<price){
    const need=price===1?'1 Alien Gem':price+' Alien Gems';
    showToast(totalAliens>0?'💎 Need '+need+' (your aliens make gems every minute)':'💎 Need '+need+' · buy an Alien Buddy in the Fusebox to start making gems');
    return false;
  }
  alienGems-=price;mgBought[k]=true;
  try{playSfxPurchase&&playSfxPurchase();}catch(e){}
  showToast(k==='ph'?'PLANET HOP unlocked! Levels 1–3 · every win boosts your Alien Gems for good':'MATCHING GAME unlocked! Each level gives a permanent energy multiplier');
  if(typeof autoSave==='function')autoSave();if(typeof renderUI==='function')renderUI();
  mgRefresh();return false;   // (the matching game then opens straight away: see openMatchingGame)
}

// put every minigame button in the right place, with the right label
function mgRefresh(){
  const $=id=>document.getElementById(id);
  const list=$('mgList'),ckList=$('ckList'),gb=$('mgGamesBtn');if(!list)return;
  const inCk=mgCockpitOn();
  // v0.2.349: the side tab names the panel it will show, and holds that name (this runs every tick, so nothing
  //   downstream can quietly put it back to BUNKER while the cockpit is up)
  {const tab=document.getElementById('collapseBunkerBtn');
   if(tab){const bv=document.getElementById('bunkerView'),col=!!(bv&&bv.classList.contains('sidebar-collapsed'));
     const open=document.body.classList.contains('cockpit-open');
     const want=open?'COCKPIT':'BUNKER';
     const txt=(col?'':'◀ ')+want+(col?' ▶':'');
     if(tab.textContent!==txt)tab.textContent=txt;}}
  if(inCk&&list.parentElement!==ckList)ckList.appendChild(list);
  if(!inCk&&list.parentElement===ckList){const anchor=$('mgGamesBtn');anchor.before(list);}
  if(gb)gb.style.display=inCk?'':'none';
  // order: Planet Hop · Matching · Worm Whack · Beat Defense
  const ph=$('planetHopBtn'),mb=$('matchingGameBtn'),ml=$('matchingGameLock'),ww=$('wormGameBtn'),bd=$('beatDefenseBtn');
  // v0.2.219: Planet Hop sits UNDER the matching game (it's the gem-grinding game, bought for 💎 5)
  if(ph&&ml&&ml.nextElementSibling!==ph)ml.after(ph);
  if(ww&&ph&&ph.nextElementSibling!==ww)ph.after(ww);
  if(bd){const last=ww||ml;if(last&&last.nextElementSibling!==bd)last.after(bd);}
  // v0.2.349 (Tyler): no emojis in the cockpit, and no "win alien gems" sign. Every game shows its own drawn picture.
  const ico=(k,c)=>(typeof window.mgIconTag==='function')?window.mgIconTag(k,c):'';
  if(ph){ph.style.display='';const on=mgPhOn()||_mgTest();ph.classList.toggle('mg-locked',!on);
    // v0.2.234: show your gem count against the price (3/5) so it's obvious when you can play
    const have=typeof alienGems!=='undefined'?Math.max(0,Math.floor(alienGems)):0;
    const h=ico('ph')+'<span>PLANET HOP</span>'+(on?'':'<span class="mg-price">💎 '+Math.min(have,MG_PRICE.ph)+'/'+MG_PRICE.ph+'</span>');
    if(ph._h!==h){ph._h=h;ph.innerHTML=h;}
    // v0.2.225: it flashes (like the matching game) when you can afford to unlock it, or a level is open that you haven't cleared yet
    let fresh=false;if(on&&typeof phLevelOpen==='function'&&typeof phProgress!=='undefined')for(let L=1;L<=11;L++)if(phLevelOpen(L)&&!(phProgress.best[L]||{}).cleared){fresh=true;break;}
    ph.classList.toggle('ph-glow',on?fresh:(typeof alienGems!=='undefined'&&alienGems>=MG_PRICE.ph));}
  // the other two games get their drawn pictures too
  [['wormGameBtn','ww','WORM WHACK'],['beatDefenseBtn','bd','BEAT DEFENSE']].forEach(([id,k,label])=>{
    const b=$(id);if(!b)return;const tag=ico(k);
    if(b._ico!==tag){b._ico=tag;b.innerHTML=tag+'<span>'+label+'</span>';}
  });
  // v0.2.273: crystals you have won sit right under PLANET HOP in the Bunker, until the crystal hall takes over
  let cr=$('phCrystalChips');
  if(ph&&!cr){cr=document.createElement('div');cr.id='phCrystalChips';ph.insertAdjacentElement('afterend',cr);}
  if(cr){const have=[];for(let i=0;i<3;i++){try{const info=typeof phCrystalInfo==='function'?phCrystalInfo(i):null;if(info&&info.earned)have.push({n:info.world,m:info.mult,c:info.col,t:info.tier});}catch(e){}}
    if(!have.length){cr.style.display='none';}
    else{cr.style.display='flex';cr.innerHTML=have.map(c=>'<span title="'+c.n+' crystal · '+['','BLUE','VIOLET','GOLD'][c.t]+'" style="display:inline-flex;align-items:center;gap:.3rem;font-family:\'Bebas Neue\',sans-serif;font-size:.78rem;letter-spacing:.08em;color:'+c.c+';border:1px solid '+c.c+'55;background:'+c.c+'14;border-radius:999px;padding:.1rem .45rem">◆ '+c.n+' ×'+(+c.m.toFixed(2))+'</span>').join('');}}
  if(typeof updateMatchingBtn==='function')updateMatchingBtn();
  // the matching card is relabelled by its own code, so its picture goes back on afterwards
  const mbn=$('matchingGameBtn');
  if(mbn&&typeof window.mgIconTag==='function'&&!mbn.querySelector('img.mg-ico'))mbn.insertAdjacentHTML('afterbegin',window.mgIconTag('match'));
  // cockpit header + bonus + coming-soon cards
  const p=mgGemParts(),tot=1+p.ph+p.ww+p.bd;
  const cb=$('ckBonus');if(cb)cb.innerHTML=`Minigame gem bonus: <b>${mgFmtX(tot)}</b> Alien Gems`+(p.ph||p.ww||p.bd?` <small>(Planet Hop +${p.ph} · Worm Whack +${p.ww} · Beat Defense +${p.bd})</small>`:'');
  const soon=$('ckSoon');if(soon){const locked=[];
    if(!_mgHas('ph_ice')&&!_mgTest())locked.push(['ph','PLANET HOP 4–7','next in the skill tree: the Ice Planet']);
    if(!_mgHas('ph_magma')&&!_mgTest())locked.push(['ph','PLANET HOP 8–11','deeper in the skill tree: Magmora']);
    if(!_mgHas('ww_moon')&&!mgBought.wwAll&&!_mgTest())locked.push(['ww','WORM WHACK',_mgHas('ph_ice')?'next in the skill tree':'after the Ice Planet']);
    if(!_mgHas('beat_defense')&&!_mgTest())locked.push(['bd','BEAT DEFENSE','deeper in the skill tree']);
    soon.innerHTML=locked.map(([k,n,w])=>`<div class="ck-soon-card">${ico(k,'ck-ico')}<b>${n}</b><small>${ico('lock','ck-lock')} ${w}</small></div>`).join('');}
}
setInterval(()=>{if(document.body.classList.contains('game-active'))mgRefresh();},1500);

// a nudge toward the first purchase: once you can afford the Matching Game
setInterval(()=>{
  if(!document.body.classList.contains('game-active')||typeof shownHints==='undefined'||_mgTest())return;
  // wait until nothing else is up (shop, minigames, the egg hatch, the naming card…) so it never covers them
  if(typeof overlayUp==='function'&&overlayUp())return;
  if(!mgBought.match&&!shownHints.matchingIntro&&(typeof alienGems!=='undefined'&&alienGems>=1)&&typeof showHintModal==='function'){
    shownHints.matchingIntro=true;shownHints.matchingGame=true;if(typeof autoSave==='function')autoSave();
    showHintModal('🃏','Your aliens made an Alien Gem! Spend it in the Bunker to unlock the MATCHING GAME and earn Point Multipliers.');
  }
},4000);

// ── lead the way to the Matching Game ──
setInterval(()=>{
  if(typeof mgBought==='undefined'||typeof alienGems==='undefined')return;
  // v0.2.146: the MATCHING GAME button glows from the moment the bunker opens until level 1 has been played
  const on=typeof matchLevelsCompleted!=='undefined'&&matchLevelsCompleted<0&&typeof totalAliens!=='undefined'&&totalAliens>=1&&!(typeof TEST_MODE!=='undefined'&&TEST_MODE);
  const bb=document.getElementById('openBunkerBtn'),mb=document.getElementById('matchingGameBtn');
  if(bb)bb.classList.remove('lead-glow');   // (the bunker button has its own "come visit" glow: js/66)
  if(mb)mb.classList.toggle('lead-glow',on);
},500);


// ── v0.2.328 (Tyler): the Matching Game and Planet Hop's first world light up on the skill tree by themselves ──
//  They are the two games every player already has by the time a Quad Sun is affordable, so they are the first
//  two bubbles on the Minigame branch (the Cockpit is the third). They are never sold there: this only marks them.
(function(){
  const SYNC=[['mg_matching',()=>typeof totalAliens!=='undefined'&&totalAliens>=1],
              ['ph_luna',()=>typeof mgPhOn==='function'&&mgPhOn()]];
  function tick(){
    if(typeof unlockedSkills==='undefined')return;
    let changed=false;
    SYNC.forEach(([id,fn])=>{try{if(!unlockedSkills[id]&&fn()){unlockedSkills[id]=true;changed=true;}}catch(e){}});
    if(changed&&document.getElementById('skillTreeInner'))try{renderSkillTree();}catch(e){}
  }
  setInterval(tick,1200);setTimeout(tick,1500);
})();
