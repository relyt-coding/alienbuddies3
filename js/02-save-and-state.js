
// ══════════════════════════════════════════════
//  SAVE / LOAD
// ══════════════════════════════════════════════
const SAVE_KEYS=TEST_MODE?['ab2t_slot0','ab2t_slot1','ab2t_slot2']:['ab2_slot0','ab2_slot1','ab2_slot2']; // 0.2 uses fresh keys; 0.1 saves live under ab_slot0..2; test mode has its own
const SLOT_NAME_PREFIX=TEST_MODE?'ab2t_slot_name_':'ab2_slot_name_';
const LEGACY_SAVE_KEYS=['ab_slot0','ab_slot1','ab_slot2'];
let activeSlot=-1;

function defaultSave(){
  return{
    score:0,tiers:[],
    shop:{seqMultLevel:-1,multLevel:-1,alienBoostLevel:-1,multiClickLevel:-1,seqMultiClickLevel:-1,seqMultiClickUnlocked:false,dismissed:[],alienBoostUnlocked:false,multiClickUnlocked:false,drumDotsUnlocked:false,seqDotsUnlocked:false,seqStepsLevel:0,partyLevel:0,partySeen:false,seqFeat:0,keysLevel:0,keysSeen:false,keysOn:false,keysVoice:0,keysOct:0,keysV2:true},
    totalAliens:0,
    drum:{pads:1,extraSounds:0,seqTracks:0},
    ts:Date.now()
  };
}
function readSlot(i){try{const d=localStorage.getItem(SAVE_KEYS[i]);return d?JSON.parse(d):null;}catch(e){return null;}}
// v0.2.382: a failed write (storage full / blocked) is no longer silent: it says so, at most once a minute.
//   `saveFrozen` stops every save while a restored file waits for its reload (js/89f), or the closing page overwrote it.
let saveFrozen=false,_saveWarnAt=0;
function writeSlot(i,data){
  if(saveFrozen)return;
  try{localStorage.setItem(SAVE_KEYS[i],JSON.stringify({...data,run:OFFICIAL_RUN,ts:Date.now()}));}
  catch(e){if(Date.now()-_saveWarnAt>60000){_saveWarnAt=Date.now();try{showToast("Your game can't save right now. This device's storage may be full.");}catch(_){}}}
}
// ── THE OFFICIAL RUN (v0.2.182) ──
// Every save written from now on is stamped run:OFFICIAL_RUN. A 0.2 save without the stamp comes from the test period
// before the game settled (v0.2.0–181); it is moved to a hidden backup key (ab2_prerun_slotN, never shown, kept in case a
// file ever needs recovering) and its slot starts empty. 0.1 saves (ab_slot0..2) and test-mode saves are never touched,
// and device settings live in other keys. The file-select screen shows a one-time note when this happened.
const OFFICIAL_RUN=1;
(function startOfficialRun(){
  if(TEST_MODE)return;
  let moved=0;
  for(let i=0;i<SAVE_KEYS.length;i++){
    try{
      const raw=localStorage.getItem(SAVE_KEYS[i]);if(!raw)continue;
      let d=null;try{d=JSON.parse(raw);}catch(e){}
      if(d&&d.run>=OFFICIAL_RUN)continue;
      const bk='ab2_prerun_slot'+i;if(!localStorage.getItem(bk))localStorage.setItem(bk,raw);
      const nm=localStorage.getItem(SLOT_NAME_PREFIX+i);if(nm!=null&&!localStorage.getItem(bk+'_name'))localStorage.setItem(bk+'_name',nm);
      localStorage.removeItem(SAVE_KEYS[i]);localStorage.removeItem(SLOT_NAME_PREFIX+i);moved++;
    }catch(e){}
  }
  if(moved){try{localStorage.setItem('ab2_runNotice','1');}catch(e){}}
})();
// ── THE 0.2 WIPE (v0.2.246) ──
// 0.2 was never fully released, so every 0.2 file is retired as the New Game+ era starts: the three slots are copied to
// the hidden recovery keys (ab2_prerun_slotN, never shown) and then cleared. 0.1 saves (ab_slot0..2 — where the founder
// egg and any 0.1 bunker come from) are never touched, and neither are device settings. Older recovery copies are
// dropped first, so the archive left behind is the file being retired now.
const SAVE_ERA='0.2.246';
(function wipeGameTwo(){
  if(TEST_MODE)return;
  try{if(localStorage.getItem('ab2_saveEra')===SAVE_ERA)return;}catch(e){return;}
  try{
    for(let i=0;i<3;i++){localStorage.removeItem('ab2_prerun_slot'+i);localStorage.removeItem('ab2_prerun_slot'+i+'_name');}
    for(let i=0;i<3;i++){
      const raw=localStorage.getItem('ab2_slot'+i);if(!raw)continue;
      localStorage.setItem('ab2_prerun_slot'+i,raw);
      const nm=localStorage.getItem('ab2_slot_name_'+i);if(nm!=null)localStorage.setItem('ab2_prerun_slot'+i+'_name',nm);
      localStorage.removeItem('ab2_slot'+i);localStorage.removeItem('ab2_slot_name_'+i);
    }
    localStorage.setItem('ab2_saveEra',SAVE_ERA);
  }catch(e){}
})();
function getSlotName(i){try{return localStorage.getItem(SLOT_NAME_PREFIX+i)||'';}catch(e){return'';}}
function setSlotName(i,name){try{localStorage.setItem(SLOT_NAME_PREFIX+i,name);}catch(e){}}
function deleteSlot(i){try{localStorage.removeItem(SAVE_KEYS[i]);localStorage.removeItem(SLOT_NAME_PREFIX+i);}catch(e){}}
function slotSummary(data){
  if(!data)return null;
  const d=new Date(data.ts);
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const h=d.getHours(),ampm=h>=12?'PM':'AM',h12=h%12||12;
  const dateStr=`${months[d.getMonth()]} ${d.getDate()}, ${h12}:${String(d.getMinutes()).padStart(2,'0')} ${ampm}`;
  return{score:data.score||0,aliens:data.totalAliens||0,date:dateStr};
}
function autoSave(){
  if(activeSlot<0)return;
  // Snapshot current sequencer layers (steps only, no DOM refs)
  const seqLayersSnap=seqLayers.map(l=>({soundId:l.soundId,steps:[...l.steps],vols:[...l.vols],muted:l.muted}));
  writeSlot(activeSlot,{
    score,tiers,autoTiers,
    shop:{seqMultLevel:shop.seqMultLevel,multLevel:shop.multLevel,alienBoostLevel:shop.alienBoostLevel,multiClickLevel:shop.multiClickLevel,seqMultiClickLevel:shop.seqMultiClickLevel,seqMultiClickUnlocked:shop.seqMultiClickUnlocked,dismissed:shop.dismissed||[],alienBoostUnlocked:shop.alienBoostUnlocked,multiClickUnlocked:shop.multiClickUnlocked,drumDotsUnlocked:shop.drumDotsUnlocked,seqDotsUnlocked:shop.seqDotsUnlocked,seqStepsLevel:shop.seqStepsLevel||0,partyLevel:shop.partyLevel||0,partySeen:!!shop.partySeen,seqFeat:shop.seqFeat||0,seqFeatOn:shop.seqFeatOn||null,keysLevel:shop.keysLevel||0,keysSeen:!!shop.keysSeen,keysOn:!!shop.keysOn,keysVoice:shop.keysVoice||0,keysOct:shop.keysOct||0,keysV2:true},
    totalAliens,alienData,buddyPrice:window.buddyPrice||undefined,
    drum:{pads:drum.pads,extraSounds:drum.extraSounds,seqTracks:drum.seqTracks},
    matchLevelsCompleted,matchingMultiplier,matchSavedState,matchCrystals,wormMultiplier,wormProgress,phMultiplier,phProgress,phCrystals,bossShot,
    mgBought:(typeof mgBought!=='undefined')?mgBought:undefined,bdProgress:(typeof bdProgress!=='undefined')?bdProgress:undefined,tipsOwned,tipsSet,tipsMult,vaultSeen,vaultOwned,vaultKnown,vaultBadges,deckRead,tabFaces,accountSeen,tuneWifi,drumTrackerActive,seqTrackerActive,shopOpenCount,hasSeenSeqHint,
    savedPatterns,savedArrangements,songSlots,
    padSounds:[...padSounds],
    soundVols:{...soundVols},soundVolsV:3,
    visiblePads,
    seqBpm,seqSteps:STEPS,seqKey,seqKeyMinor,trackFx,
    seqEnergy,energyEmptyHints,
    seqMode,
    trailsOn,alienSpeed:alienSpeedMult,
    incEggs,incRacers,incLampsBought,incAllow,founderEggGiven,spliceCount,goldRecords,raceStats,bunkersOwned,bunkerMeta,vaultUnlocked,fuseboxOwned,
    arrangement:[...arrangement],arrFit:[...arrFit],arrSeeded,patFolders:[...patFolders],planetRescued:Object.assign({},planetRescued),joulesSeen,arrFolders:[...arrFolders],songFolders:[...songFolders],savedSongs,
    arrangeBars,
    seqLayersSnap,
    pianoRoll:(typeof pianoRoll!=='undefined')?{layers:pianoRoll.layers.map(L=>({soundId:L.soundId,muted:L.muted,notes:L.notes.map(n=>{const o={s:n.s,l:n.l,m:n.m};if(n.v!=null)o.v=n.v;return o;})}))}:undefined,
    bouncerMode:(typeof bouncerMode!=='undefined')?bouncerMode:'all',
    vocals:(typeof voxSave==='function')?voxSave():undefined,
    chops:(typeof chopsSave==='function')?chopsSave():undefined,
    automation:(typeof automationSave==='function')?automationSave():undefined,
    seqHasAutoMutedAmbience,
    musicOn,
    grooveV:1,
    shownHints,
    hasReceivedEgg,
    alienGems,
    skillTreeUnlocked,
    unlockedSkills,
    bouncerPicks
  });
}

// ══════════════════════════════════════════════
//  GAME STATE
// ══════════════════════════════════════════════
let score=0,tiers=[],autoTiers=[];
// multLevel = DRUMPAD ×3 dots (-1 / 0), seqMultLevel = SEQUENCER ×3 dots (-1 / 0)
const shop={seqMultLevel:-1,multLevel:-1,alienBoostLevel:-1,multiClickLevel:-1,seqMultiClickLevel:-1,seqMultiClickUnlocked:false,dismissed:[],alienBoostUnlocked:false,multiClickUnlocked:false,drumDotsUnlocked:false,seqDotsUnlocked:false,seqStepsLevel:0,partyLevel:0,partySeen:false,seqFeat:0,keysLevel:0,keysSeen:false,keysOn:false,keysVoice:0,keysOct:0,keysV2:true};
let totalAliens=0,viewingBunker=0;
let matchingLevel=0; // highest level unlocked (0=none, 1=level1 available, etc)
let matchingMultiplier=1; // permanent multiplier from wins
let matchLevelsCompleted=-1; // -1 = level 0 not yet seen
let matchCrystals={};   // v0.2.237: best time-trial crystal per matching level {level:{t:0-3,s:seconds}}
let phCrystals={};      // v0.2.240: Planet Hop world crystals {world:{t:0-3,a:average stardust}}
let bossShot=false;     // v0.2.241: the antenna energy shot, unlocked by beating the first Planet Hop boss (level 7)
let tipsOwned=0; // number of tips purchased
let tipsSet=[];  // which tips (0-based) are bought: they can be bought in any order
let tipsMult=1; // permanent ×1.5 per tip
let vaultSeen=[]; // Knowledge Vault entries already seen (js/68)
let vaultOwned=[]; // Knowledge Vault lessons / words bought with points (×1.05 each, js/68)
let vaultKnown=[]; // v0.2.263: Vault entries whose recall question was answered right (js/68)
let vaultBadges=[]; // v0.2.263: Vault tabs finished — every recallable entry known (×1.25 each, js/68)
let deckRead=[];     // v0.2.290: Vault reading cards opened at least once (×1.02 each, js/68b)
// v0.2.299: which room each of the two desktop tabs opens (js/89e). Phone tabs never change.
let tabFaces={left:'bunker',right:'explore'};
// v0.2.300: the ACCOUNT button appears once all four Quad Suns are lit; the dot clears the first time it is opened
let accountSeen=false;
// v0.2.305: the tuning script (js/89g) hands out the music features one at a time. The wifi signal is the
// last step, and switching it on is what brings up the ACCOUNT button.
let tuneWifi=false;
let vaultMult=1;
let trailsOn=true;      // v0.2.183 Alien Awakening: all buddy trails on/off (Alien Party menu, js/76)
let alienSpeedMult=1;
// v0.2.184 Egg Incubator (js/77): eggs (tray + lamps), hatched racers, shop lamps / allowance, the 0.1 founder egg flag
let incEggs=[],incRacers=[],incLampsBought=0,incAllow=0,founderEggGiven=false;
let spliceCount=0;
function bunkerMetaIn(m){   // a bunker's settings from a save; songs = its playlist (js/99k)
  const o={name:String(m.name||'').slice(0,14),theme:String(m.theme||'')},S=Array.isArray(m.songs)?m.songs:[];
  const ok=S.filter(e=>e&&(['pat','arr','song'].includes(e.k)?typeof e.u==='string':e.k==='beat'&&e.p&&Array.isArray(e.p.layers)&&e.p.layers.every(l=>l&&typeof l.soundId==='string'&&Array.isArray(l.steps)))).slice(0,12);
  ok.forEach(e=>{e.x=[1,2,4,8].includes(e.x)?e.x:4;e.name=String(e.name||'').slice(0,28);});if(ok.length)o.songs=ok;return o;}
let bunkersOwned=1,bunkerMeta=[];   // v0.2.188 extra bunkers (js/80): how many bunkers (1–10), [{name,theme}] per bunker; alienData[i].box = which bunker
let vaultUnlocked=false;   // v0.2.205: the Vault is bought in the Fusebox (js/89)
let fuseboxOwned=false;    // v0.2.208: the Fusebox is earned after the sequencer (js/89 teaser); older saves with the sequencer keep it
let goldRecords=0,raceStats={races:0,wins:0};   // v0.2.187 Buddy Race (js/79): GOLD RECORDS = the rare money, 1 per race won   // v0.2.186 DNA Splice (js/78): splices made on this file (each one costs more gems)  // v0.2.183: floating-buddy speed ×0.5 … ×3 (looks only, js/76 + js/11)
let drumTrackerActive=false; // normal games: always on (v0.2.246, see the loader); a New Game+ run buys it again
let runFile=false;           // v0.2.246: true while a New Game+ / NG++ run is loaded (its own file inside a file)
let runKind=1;               // v0.2.247: 1 = New Game+, 2 = New Game++ (a run that is timed)
let seqTrackerActive=false; // v0.2.162: the sequencer's dot tracker is its own 1 MW ACTIVATE (js/72)
let shopOpenCount=0;
let hasSeenSeqHint=false;
let shownHints={tips:false,matchingIntro:false,matchingGame:false};
let hasReceivedEgg=false;  // true once player claims their first egg
let hasShownEggReward=false; // prevent showing reward multiple times
let partyMode=false;

// Drum state
const drum={pads:1,extraSounds:0,seqTracks:0};
let visiblePads=1; // how many pads shown (can be <= drum.pads)
// padSounds[i] = soundId or null
let padSounds=['hihat',null,null,null,null];

// Volume state
let masterVol=1;
const soundVols={}; // soundId -> 0-1

// v0.2.342 (Tyler): the tier dots start on COOL colours, so nobody reads a puzzle into them matching the warm
// drum pads. v0.2.348: light blue first, then the darker blue, then purple, then the rest of the spectrum.
const TIER_COOL=[
  {hex:'#00ffee',rgb:'0,255,238'},
  {hex:'#00aaff',rgb:'0,170,255'},
  {hex:'#8f6bff',rgb:'143,107,255'},
  {hex:'#44ffcc',rgb:'68,255,204'},
  {hex:'#00ffbb',rgb:'0,255,187'}
];
const TIER_REST=[5,13,1,10,9,4,3,7,8,0,12].map(i=>COLORS[i]);
function color(i){ return i<5 ? TIER_COOL[i] : TIER_REST[(i-5)%TIER_REST.length]; }
// Custom tier multiplier progression: ×3, ×9, ×18, ×27, ×36, ×42, ×51, ×60
const TIER_MULT_BASE=[3,9,18,27,36,42,51,60];
// Dot-row multipliers scale with the owned level: level -1 = ×3 pattern, level 0 = ×4, 1 = ×5 ... up to ×10.
// Pattern per row = base × [1,3,6,9,12,14,17,20] (so ×4 gives 4,12,24,36,48,56,68,80).
const TIER_MULT_UNITS=[1,3,6,9,12,14,17,20];
function dotBase(level){return level<0?2:3+level;}   // v0.2.191: ×2 dots to start (was ×3), each shop upgrade +1
function tierMultValueFor(kind,i){
  const lvl=kind==='seq'?shop.seqMultLevel:shop.multLevel;
  const u=TIER_MULT_UNITS[i]||TIER_MULT_UNITS[TIER_MULT_UNITS.length-1];
  return dotBase(lvl)*u;
}
function tierMultValue(i){return tierMultValueFor('drum',i);}
function alienMultiplier(){const perAlien=1.1+(shop.alienBoostLevel>=0?(shop.alienBoostLevel+1)*0.3:0);if(totalAliens<=0)return 1;
  return Math.pow(perAlien,Math.min(totalAliens,99))*Math.pow(1.01,Math.max(0,totalAliens-99));}   // v0.2.188: buddies past the first bunker are ×1.01 each (990 buddies must never overflow)
function seqClicksPerStep(){return shop.seqMultiClickLevel>=0?shop.seqMultiClickLevel+2:1;}
function clicksPerTap(){return shop.multiClickLevel>=0?shop.multiClickLevel+2:1;}
function drumMultiplier(){
  // Each unlocked extra pad (beyond 1), each extra sound, each seq track = ×1.5
  const extraPads=Math.max(0,drum.pads-1);
  const total=extraPads+drum.extraSounds+drum.seqTracks+(shop.keysLevel||0); // v0.2.136: each Buddy Keys step (unlock + voices) is ×1.2 too
  return total>0?Math.pow(1.2,total):1;
}
// Shared boosts (aliens, drum upgrades, matching game, tips) apply to BOTH earning sources.
// (The skill tree only boosts Alien Gems, not points.)
function sharedMultiplier(){
  // (Planet Hop / Worm Whack / Beat Defense boost Alien Gems instead; the Matching Game and its crystals give point multipliers)
  return alienMultiplier()*drumMultiplier()*matchingMultiplier*tipsMult*vaultMult*shopLadderMult()*(typeof crystalMult==='function'?crystalMult():1);
}
// v0.2.175: every ALIEN PARTY level (unlock + each style) and the BPM / 32 STEPS / 64 STEPS upgrades are each ×1.5
// v0.2.208: the ALIEN PARTY itself is ×2 energy; each party style after it adds ×1.5 on top
function partyMult(){const l=typeof shop!=='undefined'?Math.max(0,shop.partyLevel||0):0;return l?2*Math.pow(1.5,l-1):1;}
function seqFeatMult(){return typeof shop!=='undefined'?Math.pow(1.5,Math.min(3,Math.max(0,shop.seqFeat||0))):1;}
function shopLadderMult(){return partyMult()*seqFeatMult();}
// Each tracker keeps its own tier multipliers: DRUMPAD (left) for pad taps, SEQUENCER (right) for sequencer steps.
function drumTierProduct(){return tiers.reduce((m,t,i)=>t.multiplierActive?m*tierMultValueFor('drum',i):m,1);}
function seqTierProduct(){return autoTiers.reduce((m,t,i)=>t.multiplierActive?m*tierMultValueFor('seq',i):m,1);}
function totalMultiplier(){return drumTierProduct()*sharedMultiplier();} // value of one pad tap
function seqStepMultiplier(){
  return seqTierProduct()*sharedMultiplier();
}
function highestActive(){let h=-1;tiers.forEach((t,i)=>{if(t.multiplierActive)h=i;});return h;}
function highestActiveSeq(){let h=-1;autoTiers.forEach((t,i)=>{if(t.multiplierActive)h=i;});return h;}
function updateSeqTrackerVisibility(){
  const col=document.getElementById('autoTiersCol'),dv=document.getElementById('tiersDivider');
  if(!col||!dv)return;
  const on=drum.seqTracks>=1;
  document.body.classList.toggle('seq-on',on);
  if(on){ensureAutoTiers(1);if(col.style.display!=='')col.style.display='';if(dv.style.display!=='')dv.style.display='';}
  else{col.style.display='none';dv.style.display='none';}
}
function refreshTierBadges(){
  tiers.forEach((_,i)=>{const r=document.getElementById(`tier-${i}`);const b=r&&r.querySelector('.tier-mult');if(b)b.textContent=`x${tierMultValueFor('drum',i).toLocaleString()}`;});
  autoTiers.forEach((_,i)=>{const r=document.getElementById(`auto-tier-${i}`);const b=r&&r.querySelector('.tier-mult');if(b)b.textContent=`x${tierMultValueFor('seq',i).toLocaleString()}`;});
}

// All unlocked sounds (starts with 3 default pads worth)
function unlockedSounds(){
  // Base sounds gated by how many pads you own (1=hihat, 2=kick, 3=snare, 4=trap kick in the library — the 4th pad itself starts blank)
  const base=['hihat','kick','snare','trapkick'].slice(0,drum.pads);
  if(drum.extraSounds>0&&!base.includes('trapkick'))base.push('trapkick'); // older saves that already owned Trap Kick keep it
  const extras=EXTRA_SOUNDS_ORDER.slice(0,drum.extraSounds);
  // Planet sounds unlocked via skill tree
  const planetSounds=(typeof PLANET_SOUND_DEFS!=='undefined')
    ?PLANET_SOUND_DEFS.filter(ps=>SOUND_MAP[ps.id]&&!SOUND_MAP[ps.id].locked).map(ps=>ps.id)
    :[];
  return [...base,...extras,...planetSounds];
}

function loadFromSave(data){
  // v0.2.247: a New Game+ / NG++ run is a normal save with a flag: it gets the ACTIVATE gate back (see the loader below)
  //   and everything else (the goal, the buddy pool, the parked main file) lives in js/97.
  //   data.ngp is 1 (New Game+) or 2 (New Game++); the main save uses ngpDone / ngppReady, never ngp itself.
  runFile=!!(data&&(data.ngp===1||data.ngp===2));
  runKind=data&&data.ngp===2?2:1;
  score=data.score||0;
  shop.seqMultLevel=data.shop?.seqMultLevel??-1;
  shop.multLevel=data.shop?.multLevel??-1;
  shop.alienBoostLevel=data.shop?.alienBoostLevel??-1;
  shop.multiClickLevel=data.shop?.multiClickLevel??-1;
  shop.alienBoostUnlocked=data.shop?.alienBoostUnlocked??false;
  shop.multiClickUnlocked=data.shop?.multiClickUnlocked??false;
  shop.seqMultiClickLevel=data.shop?.seqMultiClickLevel??-1;
  shop.seqMultiClickUnlocked=data.shop?.seqMultiClickUnlocked??false;
  shop.dismissed=Array.isArray(data.shop?.dismissed)?data.shop.dismissed.slice():[];
  shop.drumDotsUnlocked=data.shop?.drumDotsUnlocked??(shop.multLevel>=0);
  shop.seqDotsUnlocked=data.shop?.seqDotsUnlocked??(shop.seqMultLevel>=0);
  totalAliens=data.totalAliens||0;
  matchLevelsCompleted=data.matchLevelsCompleted!==undefined?data.matchLevelsCompleted:-1;
  // Restore shownHints and auto-mark matching hints if already played
  // Everything is reset to its default first, so a NEW file never inherits leftovers from the slot played before
  Object.keys(shownHints).forEach(k=>delete shownHints[k]);
  Object.assign(shownHints,{tips:false,matchingIntro:false,matchingGame:false});
  if(data.shownHints)Object.assign(shownHints,data.shownHints);
  hasReceivedEgg=!!data.hasReceivedEgg;hasShownEggReward=false;
  alienGems=data.alienGems||0;
  skillTreeUnlocked=!!data.skillTreeUnlocked;
  unlockedSkills=data.unlockedSkills?Object.assign({},data.unlockedSkills):{};
  // Tucana Core used to be free: anyone who already unlocked skills keeps the core
  if(Object.keys(unlockedSkills).length&&!unlockedSkills.core)unlockedSkills.core=true;
  // Store ladders (v0.2.92): Alien Party + Sequencer Upgrades
  shop.partyLevel=data.shop?.partyLevel||0;shop.partySeen=!!data.shop?.partySeen;shop.seqFeat=data.shop?.seqFeat||0;shop.seqFeatOn=data.shop?.seqFeatOn||null;
  shop.keysLevel=data.shop?.keysLevel||0;shop.keysSeen=!!data.shop?.keysSeen;shop.keysOn=!!data.shop?.keysOn;shop.keysVoice=data.shop?.keysVoice||0;shop.keysOct=data.shop?.keysOct||0;
  // v0.2.177: STARS became Buddy Keys' first voice; older saves keep every voice they had and get STARS on top
  if(shop.keysLevel>0&&!data.shop?.keysV2){shop.keysLevel++;shop.keysVoice++;}
  // 32 / 64 steps, Arrangement and Song moved from the skill tree to the store: anyone who bought them keeps them
  // (the store ladder is filled up to the furthest one they owned, BPM included) and gets those gems back
  {const OLD={mt_steps32:[2,8000],mt_steps64:[3,12000],mt_arrange:[4,15000],mt_song:[5,20000]};let lv=0,refund=0;
   // refund at roughly what they cost (music node prices grow ×1.2 per music node owned)
   const _owned=typeof musicOwnedCount==='function'?musicOwnedCount():0,_g=n=>Math.round(n*Math.pow(1.2,Math.max(0,_owned-1)));
   for(const k in OLD)if(unlockedSkills[k]){lv=Math.max(lv,OLD[k][0]);refund+=_g(OLD[k][1]);delete unlockedSkills[k];}
   if(lv>shop.seqFeat)shop.seqFeat=lv;
   if(refund){alienGems+=refund;setTimeout(()=>{if(typeof showToast==='function')showToast('🔢 Loop lengths, Arrangement and Song moved to the store (under the Sequencer). You keep them, and got '+refund.toLocaleString()+' gems back!');},2500);}}
  shop.seqStepsLevel=shop.seqFeat>=3?2:(shop.seqFeat>=2?1:0);
  // Re-add every skill-tree sound the player has bought (the unlocked flag lives in memory only, so it used to be lost on reload)
  if(typeof PLANET_SOUND_DEFS!=='undefined')PLANET_SOUND_DEFS.forEach(ps=>{if(SOUND_MAP[ps.id])SOUND_MAP[ps.id].locked=true;});
  if(typeof SKILL_TREE_NODES!=='undefined')SKILL_TREE_NODES.forEach(n=>{if(n.soundUnlock&&unlockedSkills[n.id]&&typeof unlockPlanetSound==='function')unlockPlanetSound(n.soundUnlock);});
  if(matchLevelsCompleted>=0){shownHints.matchingIntro=true;shownHints.matchingGame=true;}
  matchingMultiplier=data.matchingMultiplier||1;
  matchCrystals=(data.matchCrystals&&typeof data.matchCrystals==='object')?data.matchCrystals:{};
  if(typeof wormMultiplier!=='undefined'){wormMultiplier=data.wormMultiplier||1;wormProgress=(data.wormProgress&&data.wormProgress.best)?data.wormProgress:{best:{}};}
  if(typeof phMultiplier!=='undefined'){phMultiplier=data.phMultiplier||1;
    // v0.2.238: the 11-level restructure wipes old Planet Hop bests once (everything else is kept)
    phProgress=(data.phProgress&&data.phProgress.best&&data.phProgress.v===2)?data.phProgress:{best:{},v:2};
    phCrystals=(data.phCrystals&&typeof data.phCrystals==='object')?data.phCrystals:{};
    bossShot=!!data.bossShot;}
  matchSavedState=data.matchSavedState||null;
  if(typeof mgLoad==='function')mgLoad(data);   // minigame unlocks + v0.2.111 migration
  tipsOwned=data.tipsOwned||0;
  // older saves bought tips in order: tips 1..N
  tipsSet=Array.isArray(data.tipsSet)?data.tipsSet.filter(Number.isInteger):[...Array(tipsOwned).keys()];tipsOwned=tipsSet.length;
  tipsMult=data.tipsMult||1;
  vaultSeen=Array.isArray(data.vaultSeen)?data.vaultSeen.filter(x=>typeof x==='string'):[];
  vaultOwned=Array.isArray(data.vaultOwned)?data.vaultOwned.filter(x=>typeof x==='string'):[];
  // v0.2.263: recall marks + finished-tab badges (the Vault's mastery rings)
  vaultKnown=Array.isArray(data.vaultKnown)?data.vaultKnown.filter(x=>typeof x==='string'):[];
  vaultBadges=Array.isArray(data.vaultBadges)?data.vaultBadges.filter(x=>typeof x==='string'):[];
  // v0.2.290: reading cards (js/68b) — old saves simply have none
  deckRead=Array.isArray(data.deckRead)?data.deckRead.filter(x=>typeof x==='string'):[];
  // v0.2.299: the two desktop tab faces
  tabFaces={left:(data.tabFaces&&data.tabFaces.left)||'bunker',right:(data.tabFaces&&data.tabFaces.right)||'explore'};
  accountSeen=!!data.accountSeen;
  tuneWifi=!!data.tuneWifi;
  vaultMult=Math.pow(1.05,vaultOwned.length)*Math.pow(1.02,deckRead.length)*Math.pow(VAULT_BADGE_MULT,vaultBadges.length);
  incEggs=Array.isArray(data.incEggs)?data.incEggs.filter(e=>e&&typeof e==='object'):[];incRacers=Array.isArray(data.incRacers)?data.incRacers.filter(e=>e&&typeof e==='object'):[];
  incLampsBought=Math.max(0,Math.min(6,+data.incLampsBought||0));incAllow=Math.max(0,Math.min(3,+data.incAllow||0));founderEggGiven=!!data.founderEggGiven;spliceCount=Math.max(0,+data.spliceCount||0);goldRecords=Math.max(0,Math.floor(+data.goldRecords||0));vaultUnlocked=!!data.vaultUnlocked;fuseboxOwned=data.fuseboxOwned!==undefined?!!data.fuseboxOwned:!!(data.drum&&data.drum.seqTracks>=1);bunkersOwned=Math.max(1,Math.min(10,Math.floor(+data.bunkersOwned||1)));bunkerMeta=Array.isArray(data.bunkerMeta)?data.bunkerMeta.slice(0,10).map(m=>m&&typeof m==='object'?bunkerMetaIn(m):{}):[];raceStats=data.raceStats&&typeof data.raceStats==='object'?{races:+data.raceStats.races||0,wins:+data.raceStats.wins||0}:{races:0,wins:0};
  trailsOn=data.trailsOn!==false;alienSpeedMult=Math.min(3,Math.max(.5,+data.alienSpeed||1));
  // v0.2.246: the DRUMPAD dot tracker is simply ON in a normal game — dots start climbing with the very first tap and the
  //   player never faces a 1 mJ gate in front of the whole multiplier ladder. A New Game+ / NG++ run (runFile) is the
  //   exception: there the ACTIVATE button is back and its saved value is honoured.
  drumTrackerActive = runFile ? !!data.drumTrackerActive : true;
  seqTrackerActive=data.seqTrackerActive!==undefined?!!data.seqTrackerActive:((data.drum&&data.drum.seqTracks)||0)>=1;   // old saves that had it keep it
  shopOpenCount=data.shopOpenCount||0;
  hasSeenSeqHint=data.hasSeenSeqHint||false;
  setTimeout(()=>{updateTipsLabel();updateDrumTrackerOverlay();},0);
  drum.pads=data.drum?.pads||1;
  visiblePads=drum.pads;
  drum.extraSounds=data.drum?.extraSounds||0;
  drum.seqTracks=data.drum?.seqTracks||0;
  savedPatterns=data.savedPatterns||[];
  savedArrangements=data.savedArrangements||[];
  songSlots=data.songSlots||[];
  tiers=[];tiersContainer.innerHTML='';
  autoTiers=[];autoTiersContainer.innerHTML='';
  document.getElementById('autoTiersCol').style.display='none';
  document.getElementById('tiersDivider').style.display='none';
  bouncers.forEach(b=>b.el.remove());bouncers.length=0;
  if(data.tiers&&data.tiers.length){
    data.tiers.forEach((_,i)=>ensureTiers(i+1));
    data.tiers.forEach((t,i)=>{tiers[i].litDots=t.litDots||0;tiers[i].multiplierActive=t.multiplierActive||false;});
  }else{ensureTiers(1);}
  if(data.autoTiers&&data.autoTiers.length){
    data.autoTiers.forEach((_,i)=>ensureAutoTiers(i+1));
    data.autoTiers.forEach((t,i)=>{autoTiers[i].litDots=t.litDots||0;autoTiers[i].multiplierActive=t.multiplierActive||false;});
    document.getElementById('autoTiersCol').style.display='';
    document.getElementById('tiersDivider').style.display='';
  }
    alienData=data.alienData||[];
// Fill missing entries
for(let i=alienData.length;i<totalAliens;i++)alienData.push({name:'',color:getAlienColor(i)});
bouncerPicks=Array.isArray(data.bouncerPicks)?data.bouncerPicks.filter(Number.isInteger):null;
syncBouncers(false);
// Ensure names display correctly after load
if(typeof applyBouncerNameVisibility==='function')applyBouncerNameVisibility();
updateMatchingBtn();
  _seqDotAccum=0;updateSeqTrackerVisibility();refreshTierBadges();
  // Restore pad sounds
  // Restore pad sounds (use saved if available, else defaults)
  if(data.padSounds&&data.padSounds.length){
    padSounds=[...data.padSounds];
    // Ensure array is long enough
    while(padSounds.length<8)padSounds.push(null);
  }else{
    padSounds=[];
    for(let i=0;i<8;i++){const def=PAD_DEFAULT_SOUNDS[i];padSounds.push(i<drum.pads?def:null);}
  }
  // Restore sound volumes
  if(data.soundVols)Object.assign(soundVols,data.soundVols);
  // v0.2.170: every sound now sits at 75% by default (100% = a third louder). Older saves stored 100% = normal, so
  //   scale their settings to keep everything sounding exactly the same.
  if(data.soundVols&&!data.soundVolsV)for(const k in data.soundVols)soundVols[k]=Math.round(data.soundVols[k]*75)/100;
  // v0.2.326: the kicks start at 50% now, so a file whose kick is still on the old 75% default drops to the new one once.
  //   A kick someone moved (to anything but exactly 75%) is left alone.
  if((data.soundVolsV||0)<3){
    ['kick','trapkick'].forEach(k=>{if(soundVols[k]!=null&&Math.abs(soundVols[k]-.75)<.001)soundVols[k]=.5;});
  }
  // Restore visible pads
  if(data.visiblePads!==undefined)visiblePads=data.visiblePads;
  else visiblePads=drum.pads;
  // Restore sequencer state
  seqBpm=data.seqBpm||100;
  seqEnergy=(typeof data.seqEnergy==='number')?Math.max(0,Math.min(SEQ_ENERGY_MAX,data.seqEnergy)):SEQ_ENERGY_MAX; // energy meter (full on a fresh save)
  energyEmptyHints=(typeof data.energyEmptyHints==='number')?data.energyEmptyHints:0;
  _seqEnergyWait=false;
  seqMode=data.seqMode||'pattern';
  arrangement=data.arrangement?[...data.arrangement]:[];
  arrFit=Array.isArray(data.arrFit)?[...data.arrFit]:[];arrSeeded=!!data.arrSeeded;patFolders=Array.isArray(data.patFolders)?[...data.patFolders]:[];
  planetRescued=(data.planetRescued&&typeof data.planetRescued==='object')?Object.assign({},data.planetRescued):{};
  joulesSeen=!!data.joulesSeen||(+data.score||0)>=100000||(data.drum&&data.drum.seqTracks>3)||(+data.totalAliens||0)>6;   // older files are already past it
  arrFolders=Array.isArray(data.arrFolders)?[...data.arrFolders]:[];songFolders=Array.isArray(data.songFolders)?[...data.songFolders]:[];savedSongs=Array.isArray(data.savedSongs)?data.savedSongs:[];
  arrangeBars=data.arrangeBars||4;
  seqHasAutoMutedAmbience=!!data.seqHasAutoMutedAmbience;
  rebuildPadGrid();
  // Force synchronous render so desktop CSS constraints apply immediately
  renderUI();
  seqKey=(data.seqKey==null||data.seqKey===''||!(data.seqKey>=0&&data.seqKey<12))?null:data.seqKey;
  seqKeyMinor=!!data.seqKeyMinor;
  trackFx=Array.isArray(data.trackFx)?data.trackFx.map(f=>f&&typeof f==='object'?fxNormalize(f):null):[];
  if(typeof applyMasterFx==='function')applyMasterFx();
  // Rebuild sequencer with saved layers
  rebuildSeqUI();
  // Restore current sequencer layers into the editor after rebuild
  if(data.seqLayersSnap&&data.seqLayersSnap.length&&drum.seqTracks>0){
    seqLayersContainer.innerHTML='';seqLayers=[];
    data.seqLayersSnap.forEach(snap=>{
      if(seqLayers.length>=drum.seqTracks)return;
      addSeqLayer(snap.soundId,[...snap.steps],snap.vols?[...snap.vols]:null);
      const layer=seqLayers[seqLayers.length-1];
      if(snap.muted&&layer){
        layer.muted=true;
        const muteBtn=layer.el&&layer.el.querySelector('.seq-rc-btn');
        if(muteBtn)muteBtn.classList.add('muted');
      }
    });
    updateSeqAddBtn();
  }
  // step count (16 / 32 / 64) — only as long as it has been bought
  { const want=data.seqSteps; STEPS=([32,64].includes(want)&&shop.seqStepsLevel>=(want===32?1:2))?want:16; }
  applyStepCount();
  ensureAllTracks();
  if(typeof rollSanitize==='function'){pianoRoll=rollSanitize(data.pianoRoll);rollView=-1;}
  if(typeof voxLoad==='function')voxLoad(data.vocals);
  if(typeof applyBouncerMode==='function'){bouncerMode=['all','bunker','off'].includes(data.bouncerMode)?data.bouncerMode:'all';applyBouncerMode();}
  if(typeof automationLoad==='function')automationLoad(data.automation);
  if(typeof applyMusicUnlocks==='function')applyMusicUnlocks();
}
setInterval(()=>{if(activeSlot>=0)autoSave();},10000);
