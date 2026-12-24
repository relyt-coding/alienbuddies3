
// ══════════════════════════════════════════════
//  PURCHASES
// ══════════════════════════════════════════════
function flashBuy(c='#e8ff00'){const el=document.createElement('div');el.className='unlock-flash';el.style.background=c;document.body.appendChild(el);setTimeout(()=>el.remove(),400);}

// Drum: buy next pad
function buyNextPad(){
  const idx=drum.pads;if(idx>=8)return;
  const cost=PAD_COSTS[idx];if(score<cost)return;
  score-=cost;drum.pads++;
  visiblePads=drum.pads; // always show new pad on unlock
  // Set default sound for this pad (null for pads 3+, since idx is 0-based and 3/4 = 4th/5th pad)
  padSounds[idx]=PAD_DEFAULT_SOUNDS[idx]||null;
  // v0.2.209: a new pad comes filled with a sound that's on none of your pads yet (your buddies' sounds included)
  if(!padSounds[idx]||padSounds.slice(0,idx).includes(padSounds[idx])){
    const used=padSounds.slice(0,idx);padSounds[idx]=(typeof unlockedSounds==='function'?unlockedSounds():[]).find(id=>SOUND_MAP[id]&&!used.includes(id))||null;}
  if(!playUnlockPreview(padSounds[idx]))playSfxPurchase();flashBuy('#a0a8ff');
  rebuildPadGrid();
  updateSoundboardUnlocked();
  updateBouncerToggleVisibility();
  if(!padSounds[idx])showToast('New pad! Tap it to pick a sound.');
  // v0.2.385: no multiplier message over the sequencer any more: the new pad bursts into colour instead
  {const np=padEls[idx];if(np){np.classList.add('pad-new');setTimeout(()=>np.classList.remove('pad-new'),900);}}
  renderUI();autoSave();
}

// Drum: buy next sound
// buying a sound plays that sound instead of the usual chime: a little sample of what you just unlocked
function playUnlockPreview(id,delay){
  if(typeof sfxOn!=='undefined'&&!sfxOn)return false;
  if(!id||!SOUND_MAP[id])return false;
  setTimeout(()=>{try{getCtx();playSound(id);}catch(e){}},delay||0);
  return true;
}
function buyNextSound(){
  const idx=drum.extraSounds;if(idx>=EXTRA_SOUNDS_ORDER.length)return;
  const cost=soundLibCost(idx);if(score<cost)return;
  score-=cost;drum.extraSounds++;
  if(!playUnlockPreview(EXTRA_SOUNDS_ORDER[idx]))playSfxPurchase();flashBuy('#a0a8ff');
  const newId=EXTRA_SOUNDS_ORDER[idx-1]||EXTRA_SOUNDS_ORDER[0];
  updateSoundboardUnlocked();
  updateBouncerToggleVisibility();
  showToast(`${(SOUND_MAP[EXTRA_SOUNDS_ORDER[idx]]||{name:'Sound'}).name} unlocked — your Drum Multiplier increased by ×1.2!`);
  renderUI();autoSave();
}

// Drum: buy sequencer track
function partyGate(){return typeof runFile!=='undefined'&&runFile?1:3;}   // tracks you can own before the party
function buySeqTrack(free){
  const tracks=drum.seqTracks;if(tracks>=MAX_SEQ_TRACKS)return;
  // v0.2.336: the order is track 1, then the ALIEN PARTY (disco ball), then tracks 2 and 3 and the rest
  // v0.2.388 (Tyler): the party drops on the full beat now: tracks 1-3, then the party, then track 4. A New Game+ run keeps the old order.
  if(tracks>=partyGate()&&!(typeof shop!=='undefined'&&(shop.partyLevel||0)>0)){
    if(typeof showToast==='function')showToast('Unlock the ALIEN PARTY (the disco ball) first, then come back for track '+(tracks+1)+'!');
    return;
  }
  const cost=seqTrackCost(tracks);if(!free){if(score<cost)return;score-=cost;}drum.seqTracks++;
  if(tracks===0&&typeof seqMuteHum==='function')seqMuteHum();   // the hum fades out as the sequencer arrives
  playSfxPurchase();flashBuy('#33ff99');
  if(tracks===0){
    // First track — unlock sequencer, auto-show it
    seqEnergy=SEQ_ENERGY_MAX;
    seqHidden=false;
    rebuildSeqUI();
    // it starts with a beat already in it (hi-hats on every other step), so it demos itself
    // (v0.2.177: no extra hit on the last step: an even 8th-note pulse is easier to play along with)
    {const L0=seqLayers[0];if(L0&&!L0.steps.some(Boolean))(window.SEQ_STARTER_STEPS||[0,2,4,6,8,10,12,14]).forEach(i=>{L0.steps[i]=true;L0.vols[i]=100;
      [L0.stepEls[i],L0.fullStepEls&&L0.fullStepEls[i]].forEach(el=>{if(el){el.classList.add('on');el.style.opacity='1';}});});}
    applySeqView();
    // the sequencer boots up on screen first, then starts playing
    // (the functions are picked up now, so a quiet test-mode buy stays quiet)
    if(typeof playSeqUnlockFx==='function'){const st=startSeq,toast=showToast;let go=false;
      const start=()=>{if(go)return;go=true;if(!seqPlaying&&drum.seqTracks>0)st();};
      playSeqUnlockFx(start);setTimeout(start,3500);}
    else startSeq();
    // (the background hum keeps playing; the old ♪ groove was removed in v0.2.157)
    applyAmbienceLock();
    if(typeof playSeqUnlockFx!=='function')showToast('🎛 Sequencer unlocked — every step now makes energy! Click steps to set beats.');
  }else{
    // Add another track — auto-add it immediately, no button press needed
    const defaults=['hihat','snare','kick','clap','sub','chord'];
    const st=typeof window.starterTrack==='function'?window.starterTrack():null;   // v0.2.387: kick, then snare, with their beat (js/66b)
    if(st)addSeqLayer(st.id,st.steps);else addSeqLayer(defaults[drum.seqTracks-1]||unlockedSounds()[0]);
    updateSeqAddBtn();
    // (v0.2.386: no message: the new row lights up in the sequencer)
    {const L=seqLayers[seqLayers.length-1],r=L&&L.stepEls&&L.stepEls[0]&&L.stepEls[0].closest('.seq-layer-row');if(r){r.classList.add('seq-row-in');setTimeout(()=>r.classList.remove('seq-row-in'),1000);}}
  }
  renderUI();autoSave();
}

function unlockDrumDots(){
  if(shop.drumDotsUnlocked||score<DOT_UNLOCK_COST)return;
  score-=DOT_UNLOCK_COST;shop.drumDotsUnlocked=true;
  playSfxTierUnlock(4);flashBuy('#e8ff00');renderUI();autoSave();
}
function unlockSeqDots(){
  if(drum.seqTracks<1){showToast('Unlock the sequencer first!');return;}
  if(shop.seqDotsUnlocked||score<DOT_UNLOCK_COST)return;
  score-=DOT_UNLOCK_COST;shop.seqDotsUnlocked=true;
  playSfxTierUnlock(5);flashBuy('#4488ff');renderUI();autoSave();
}
function buyDrumMult(){
  if(!(shop.drumDotsUnlocked||shop.multLevel>=0))return;
  if(shop.multLevel>=DOT_MAX_LEVEL)return;
  const cost=dotUpgradeCost(shop.multLevel+1);
  if(score<cost)return;
  score-=cost;shop.multLevel++;
  playSfxPurchase();flashBuy('#e8ff00');refreshTierBadges();
  showToast(`DRUMPAD dots upgraded — multipliers now climb in ×${dotBase(shop.multLevel)}s!`);
  renderUI();autoSave();
}
function buySeqMult(){
  if(drum.seqTracks<1){showToast('Unlock the sequencer first!');return;}
  if(!(shop.seqDotsUnlocked||shop.seqMultLevel>=0))return;
  if(shop.seqMultLevel>=DOT_MAX_LEVEL)return;
  const cost=dotUpgradeCost(shop.seqMultLevel+1);
  if(score<cost)return;
  score-=cost;shop.seqMultLevel++;
  playSfxPurchase();flashBuy('#4488ff');refreshTierBadges();
  showToast(`SEQUENCER dots upgraded — multipliers now climb in ×${dotBase(shop.seqMultLevel)}s!`);
  renderUI();autoSave();
}
function unlockMultiClick(){if(score<UNLOCK_COST||shop.multiClickUnlocked)return;score-=UNLOCK_COST;shop.multiClickUnlocked=true;playSfxTierUnlock(2);flashBuy('#cc88ff');renderUI();autoSave();}
function unlockAlienBoost(){if(score<ALIEN_POWER_UNLOCK_COST||shop.alienBoostUnlocked)return;score-=ALIEN_POWER_UNLOCK_COST;shop.alienBoostUnlocked=true;playSfxTierUnlock(3);flashBuy('#00ccff');renderUI();autoSave();}
function buyAlienBoostNext(){if(!shop.alienBoostUnlocked)return;const lvl=shop.alienBoostLevel+1,up=alienBoostUpgradeAt(lvl);if(score<up.cost)return;score-=up.cost;shop.alienBoostLevel=lvl;playSfxPurchase();flashBuy('#00ccff');showToast(`${up.effectMain} — your Alien Boost Multiplier increased!`);renderUI();autoSave();}
function buyMultiClickNext(){if(!shop.multiClickUnlocked)return;const lvl=shop.multiClickLevel+1,up=multiClickUpgradeAt(lvl);if(score<up.cost)return;score-=up.cost;shop.multiClickLevel=lvl;playSfxPurchase();flashBuy('#cc88ff');showToast(`${up.effectMain} — each tap now counts as ${lvl+2} clicks!`);renderUI();autoSave();}
function unlockSeqMultiClick(){
  if(drum.seqTracks<1){showToast('Unlock the sequencer first!');return;}
  if(shop.seqMultiClickUnlocked||score<SEQ_MC_UNLOCK_COST)return;
  score-=SEQ_MC_UNLOCK_COST;shop.seqMultiClickUnlocked=true;playSfxTierUnlock(6);flashBuy('#ff88cc');renderUI();autoSave();
}
function buySeqMultiClickNext(){
  if(!shop.seqMultiClickUnlocked)return;
  const lvl=shop.seqMultiClickLevel+1;if(lvl>SEQ_MC_MAX_LEVEL)return;
  const up=seqMultiClickUpgradeAt(lvl);if(score<up.cost)return;
  score-=up.cost;shop.seqMultiClickLevel=lvl;playSfxPurchase();flashBuy('#ff88cc');
  showToast(`${up.effectMain} — each sequencer step now counts as ${lvl+2} clicks!`);renderUI();autoSave();
}
function buyAlien(){
  updateBouncerToggleVisibility&&updateBouncerToggleVisibility();if(totalAliens>=(typeof bunkerCapacity==='function'?bunkerCapacity():BUNKER_SIZE))return;const cost=alienCost(totalAliens);if(score<cost)return;score-=cost;totalAliens++;
  // pick this buddy's design at random from the ones you don't have yet (10% chance of a special)
  const _ni=totalAliens-1;while(alienData.length<totalAliens)alienData.push({name:'',color:getAlienColor(alienData.length)});
  if(typeof buddyPickFor==='function'&&!alienData[_ni].base){alienData[_ni].base=buddyPickFor(_ni);alienData[_ni].color=getAlienColor(_ni);}
  if(typeof bunkerAssign==='function')bunkerAssign(_ni);
  const _hatch=typeof alienHatches==='function'&&alienHatches(_ni);if(_hatch)window._hatchingIdx=_ni;
  bouncerOnNewAlien();window._hatchingIdx=null;
  if(_hatch&&typeof openEggReveal==='function')setTimeout(()=>openEggReveal(_ni),120);updateMatchingBtn();viewingBunker=typeof bunkerOf==='function'?bunkerOf(_ni):Math.max(0,Math.floor((totalAliens-1)/BUNKER_SIZE));playSfxAlienBuy();
  // v0.2.233: no purchase flash / sparkle under a hatching egg: the hatch screen opens 120 ms later and covers it,
  //   which read as a stray particle flash in the corner
  if(!_hatch)flashBuy(totalAliens%BUNKER_SIZE===0?'#00ff88':'#00cc66');renderUI();
  // Always update bunker sidebar on desktop
  if(document.body.classList.contains('desktop-mode'))renderBunkerView();
  autoSave();}

function addEP(id,fn){const el=document.getElementById(id);if(!el)return;el.addEventListener('click',fn);el.addEventListener('touchend',e=>{e.preventDefault();fn();});}
addEP('padButtonsBtn',buyNextPad);
addEP('soundLibBtn',buyNextSound);
addEP('seqBtn',buySeqTrack);
// (32 / 64 steps moved to the skill tree: Musical Toolkit → 32 Steps / 64 Steps)
addEP('drumDotsUnlockBtn',unlockDrumDots);
addEP('seqDotsUnlockBtn',unlockSeqDots);
addEP('drumMultBtn',buyDrumMult);
addEP('seqMultBtn',buySeqMult);
addEP('multiClickUnlockBtn',unlockMultiClick);
addEP('alienBoostUnlockBtn',unlockAlienBoost);
addEP('alienBoostNextBtn',buyAlienBoostNext);
addEP('multiClickNextBtn',buyMultiClickNext);
addEP('seqMultiClickUnlockBtn',unlockSeqMultiClick);
addEP('seqMultiClickNextBtn',buySeqMultiClickNext);
addEP('alienBuyBtn',buyAlien);
