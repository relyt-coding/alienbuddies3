
// ══════════════════════════════════════════════
//  STORE UNLOCK LADDERS
//  ALIEN PARTY     — appears in the store once you first reach 5M points. Buying it adds the ALIEN PARTY
//                    button (Glow); every next level adds a party style, each ×10 the price.
//  🎚 SEQUENCER UPGRADES — under the Sequencer card once it's unlocked: BPM control → 32 steps → 64 steps
//                    → Arrangement tab → Song tab. (These used to be skill-tree nodes.)
// ══════════════════════════════════════════════
const PARTY_LADDER=[
  // v0.2.231: x5 (was 1e6) - players could afford it the moment the Fusebox showed it, so the disco ball had no job
  {style:'glow',  cost:5e6,  main:'ALIEN PARTY',        sub:'Adds the ALIEN PARTY button: your aliens glow and bounce to the beat · ×2 energy'},
  {style:'orbit', cost:5e7,  main:'DISCO ORBIT',      sub:'New party style: aliens spin in a ring around your score · ×1.5 energy'},
  {style:'conga', cost:5e8,  main:'CONGA LINE',       sub:'New party style: a figure-8 conga line, hopping on the beat · ×1.5 energy'},
  {style:'eq',    cost:5e9,  main:'EQ BARS',          sub:'New party style: aliens line up as a live EQ meter for your music · ×1.5 energy'},
  {style:'bounce',cost:5e10, main:'BOUNCE HOUSE',     sub:'New party style: each instrument gets its own aliens, who jump when it plays · ×1.5 energy'},
  {style:'galaxy',cost:5e11, main:'GALAXY',           sub:'New party style: a spinning spiral galaxy that breathes with the bar · ×1.5 energy'},
  {style:'hop',   cost:5e12, main:'PLANET HOP',       sub:'New party style: your aliens run along the sequencer, hopping on every beat and double jumping on beat 4 · ×1.5 energy'},
];
const PARTY_REVEAL_AT=1e6;   // (v0.2.149: the party is "level 3" at 1M, teased on screen by js/69)
const SEQ_FEATS=[
  {id:'bpm',    cost:1e7,   main:'BPM CONTROL',      sub:'Speed the sequencer up or slow it down (− / + next to play) · ×1.5 energy'},
  {id:'steps32',cost:3.2e7, main:'32 STEPS',         sub:'Double the loop to 2 bars · switch with the STEPS button · ×1.5 energy'},
  {id:'steps64',cost:6.4e7, main:'64 STEPS',         sub:'A full 4-bar loop · ×1.5 energy'},
  {id:'arrange',cost:1e10,  main:'ARRANGEMENT TAB',  sub:'Chain saved patterns into an arrangement (PAT / ARR switch)'},
  {id:'song',   cost:1e13,  main:'SONG TAB',         sub:'Line up whole arrangements into a song'},
];
// v0.2.194 STORE SALE: the party levels and sequencer features cost half too (SHOP_SALE, js/01)
PARTY_LADDER.forEach(x=>x.cost=Math.round(x.cost*SHOP_SALE));SEQ_FEATS.forEach(x=>x.cost=Math.round(x.cost*SHOP_SALE));
// v0.2.305: sequencer features are bought ONE AT A TIME by the tuning script (js/89g), in an order that is
// not the ladder order (BPM, then ARRANGEMENT, then SONG, and only later 32 and 64 steps). So each feature
// gets its own flag instead of "how many have you bought". Old saves convert from the counter on first read.
function seqFeatOn(){
  if(!shop.seqFeatOn||typeof shop.seqFeatOn!=='object'){
    const on={};(SEQ_FEATS||[]).forEach((f,i)=>{on[f.id]=(shop.seqFeat||0)>i;});
    shop.seqFeatOn=on;
  }
  return shop.seqFeatOn;
}
function seqFeatHas(id){return seqFeatOn()[id]===true;}
function bpmLocked(){return !seqFeatHas('bpm');}
// the tuning script pays for the unlock itself, so this only switches the feature on
function tuneGrantFeat(id){
  const on=seqFeatOn();on[id]=true;
  shop.seqFeat=Math.max(shop.seqFeat||0,(SEQ_FEATS||[]).filter(f=>on[f.id]).length);
  const toasts={bpm:'⚡ BPM control on: use − / + next to play.',steps32:'⚡ 32 steps on: switch with the STEPS button.',steps64:'⚡ 64 steps on: a full 4-bar loop.',arrange:'⚡ Arrangement tab on: PAT / ARR at the top of the sequencer.',song:'⚡ SONG tab on, next to PAT / ARR.'};
  if(typeof applyMusicUnlocks==='function')applyMusicUnlocks();
  if(typeof renderUI==='function')renderUI();
  if(typeof autoSave==='function')autoSave();
  return true;
}
window.seqFeatHas=seqFeatHas;window.seqFeatOn=seqFeatOn;window.tuneGrantFeat=tuneGrantFeat;
function partyOwnedStyles(){return PARTY_LADDER.slice(0,Math.max(0,shop.partyLevel||0)).map(l=>l.style);}

// ── v0.2.294: ALIEN PARTY on the skill tree ──
//  The party ladder lives on the aliens branch now, seven bubbles paid in energy. Every purchase runs buyPartyNext()
//  (defined below), which is the same code the Fusebox card runs, so the styles and the party button behave identically.
(function(){
  if(typeof SKILL_TREE_NODES==='undefined'||typeof SKILL_MAP==='undefined')return;
  let x=350,y=118;
  PARTY_LADDER.forEach((lvl,i)=>{
    const n=i+1;
    const node={
      id:'party_lvl_'+n, icon:'🪩',
      name:i===0?'Alien Party':lvl.main,
      desc:lvl.sub,
      cost:lvl.cost,
      requires:[i===0?'sun_aliens':'party_lvl_'+i],   // v0.2.368 (Tyler): one straight line, each style unlocks the next (was a split since v0.2.328)
      x:x,y:y,branch:'aliens',mult:0,gemMult:0,pay:'j',gear:'party'
    };
    SKILL_TREE_NODES.push(node);SKILL_MAP[node.id]=node;
    x+=108;y-=4;
  });
  if(typeof GEAR_TRAILS!=='undefined')GEAR_TRAILS.push({
    kind:'party',pref:'party_lvl_',max:PARTY_LADDER.length,start:1,parent:'sun_aliens',card:'partyStoreCard',always:true,
    have:()=>(typeof shop!=='undefined'&&shop.partyLevel)||0
  });

  // ── v0.2.296: SEQUENCER UPGRADES on the tree ──
  //  v0.2.328 (Tyler): the order is BPM → ARRANGEMENT → SONG → 32 STEPS → 64 STEPS, the way the musical branch reads,
  //  and every one is bought on its own bubble (the old ladder order used to force 32 steps before arrangement). The
  //  price is still that upgrade's own price from SEQ_FEATS, and the purchase still runs tuneGrantFeat, so the flags,
  //  the toasts and the save behave exactly as they did in the shop.
  const tail=SKILL_MAP['seq_lvl_1']||{x:0,y:0};
  let px=tail.x,py=tail.y;
  const SF_ORDER=['bpm','arrange','song','steps32','steps64'];
  SF_ORDER.forEach((fid,i)=>{
    const f=SEQ_FEATS.find(x=>x.id===fid);if(!f)return;
    px+=79;py-=79;
    const node={
      id:'sf_lvl_'+(i+1), icon:'🎚', name:f.main, desc:f.sub, cost:f.cost,
      requires:[i===0?'seq_lvl_1':('sf_lvl_'+i)],
      x:px,y:py,branch:'points',mult:0,gemMult:0,pay:'j',fixedCost:true,gear:'feat',featId:fid
    };
    SKILL_TREE_NODES.push(node);SKILL_MAP[node.id]=node;
  });
  // (no GEAR_TRAIL for the features: each one is matched by its own flag in stSyncGearNodes, js/20)
})();

(function(){
  const $=id=>document.getElementById(id);
  function card(id,title,sub){
    const d=document.createElement('div');d.className='drum-card store-ladder-card';d.id=id;
    d.innerHTML=`<div class="drum-card-header"><div class="drum-card-title">${title}</div><div class="drum-card-sub" id="${id}Sub">${sub}</div></div>
      <div class="drum-buy-btn" id="${id}Btn"><div class="drum-counter"><div class="drum-counter-num" id="${id}Num">0</div><div class="drum-counter-lbl" id="${id}Lbl"></div></div>
      <div class="upgrade-effect"><div class="upgrade-effect-main" id="${id}Main"></div><div class="upgrade-effect-sub" id="${id}Sub2"></div></div>
      <div class="drum-price" id="${id}Price"></div></div>`;
    return d;
  }
  // party card sits right beside PET ALIEN BUDDY, built the same way so the two line up (with a little disco ball);
  // sequencer upgrades right under the Sequencer card
  const partyCard=document.createElement('div');partyCard.className='alien-store-card party-store-card';partyCard.id='partyStoreCard';
  partyCard.innerHTML=`<span class="psc-ball" aria-hidden="true"></span>
    <div class="alien-card-info"><div class="alien-card-name">ALIEN PARTY</div>
      <div class="alien-card-stats">STYLES: <span id="partyStoreCardNum">0</span>/${PARTY_LADDER.length}</div>
      <div class="psc-next" id="partyStoreCardMain"></div></div>
    <div class="alien-card-price" id="partyStoreCardPrice"></div>`;
  // v0.2.336: the party card follows the SEQUENCER card now (Tyler's order: track 1, the disco ball, then tracks 2 and 3)
  const sc=$('seqCard'),ab=$('alienBuyBtn');
  if(sc)sc.after(partyCard);else if(ab)ab.after(partyCard);
  const seqUpCard=card('seqUpCard','🎚 SEQUENCER UPGRADES','New controls for your sequencer');
  partyCard.after(seqUpCard);

  function paint(pre,owned,total,lbl,next,maxMain,maxSub){
    $(pre+'Num').textContent=owned;$(pre+'Lbl').textContent=lbl;
    const btn=$(pre+'Btn'),pr=$(pre+'Price');
    if(!next){
      btn.className='drum-buy-btn maxed';$(pre+'Main').textContent=maxMain;$(pre+'Sub2').textContent=maxSub;pr.className='drum-price';pr.textContent='MAX';return;
    }
    const can=score>=next.cost;
    btn.className='drum-buy-btn '+(can?'buyable':'locked');
    $(pre+'Main').textContent=next.main;$(pre+'Sub2').textContent=next.sub;
    pr.className='drum-price'+(can?'':' cant-afford');
    pr.innerHTML=`${jHtml(next.cost)}`;
  }
  window.renderStoreUnlocks=function(){
    // ── party ──
    if(!shop.partySeen&&score>=PARTY_REVEAL_AT)shop.partySeen=true;
    const pl=shop.partyLevel||0;
    // v0.2.166: two ways in: the disco ball on the drum page, or this card (shown as soon as the sequencer is in)
    // v0.2.309: the tuning script (js/89g) sells the party ladder now, so this old card is retired for good
    const partyTreeTook=true;
    partyCard.style.display=(!partyTreeTook&&(shop.partySeen||pl>0||(typeof drum!=='undefined'&&drum.seqTracks>=1)))?'':'none';
    {const next=PARTY_LADDER[pl],can=!!next&&score>=next.cost;
      $('partyStoreCardNum').textContent=pl;
      $('partyStoreCardMain').textContent=!next?'EVERY STYLE':pl===0?'UNLOCK THE PARTY':'NEXT: '+next.main;
      partyCard.title=next?next.sub:'All '+PARTY_LADDER.length+' styles unlocked · pick one from the PARTY menu';
      partyCard.className='alien-store-card party-store-card '+(!next?'maxed':can?'buyable':'locked');
      const pr=$('partyStoreCardPrice');pr.className='alien-card-price'+(!next||can?'':' cant-afford');
      pr.innerHTML=next?`${jHtml(next.cost)}`:'MAX';}
    // ── sequencer ──
    const sf=shop.seqFeat||0;
    // v0.2.309: the tuning script hands these out now, so this old card stays retired
    const sfTreeTook=true;
    seqUpCard.style.display=(!sfTreeTook&&typeof drum!=='undefined'&&drum.seqTracks>0)?'':'none';
    paint('seqUpCard',sf,SEQ_FEATS.length,'UPGRADES',SEQ_FEATS[sf],'ALL UPGRADES','BPM, 32 / 64 steps, Arrangement and Song tabs');
  };

  function buyParty(free,quiet){
    const pl=shop.partyLevel||0,next=PARTY_LADDER[pl];if(!next)return;
    if(!free){if(score<next.cost)return;score-=next.cost;}
    shop.partyLevel=pl+1;
    if(typeof playSfxPurchase==='function')playSfxPurchase();if(typeof flashBuy==='function')flashBuy('#ff00cc');
    // v0.2.174: unlocking the party starts it right away in the GLOW style (the party button is how you change or stop it)
    if(pl===0){const go=()=>{try{if(typeof setPartyStyle==='function')setPartyStyle('glow');if(!partyMode&&typeof startParty==='function')startParty();if(typeof paintPartyBtn==='function')paintPartyBtn();}catch(e){}};
      if(typeof playPartyUnlockFx==='function'){const fx=playPartyUnlockFx;setTimeout(()=>fx(go),60);}else go();}
    else{if(!quiet)showToast(next.main+' unlocked! Pick it from the PARTY menu.');if(typeof setPartyStyle==='function'&&partyMode)setPartyStyle(next.style);}
    if(typeof refreshPartyAccess==='function')refreshPartyAccess();
    if(typeof renderUI==='function')renderUI();else renderStoreUnlocks();
    if(typeof autoSave==='function')autoSave();
  }
  window.buyPartyNext=buyParty;   // (the level 3 teaser on the drum pads screen buys through this too)
  window.buySeqFeatNext=buySeqFeat;   // v0.2.296: the skill tree buys the same ladder through this
  function buySeqFeat(){
    const sf=shop.seqFeat||0,next=SEQ_FEATS[sf];if(!next||score<next.cost)return;
    score-=next.cost;shop.seqFeat=sf+1;
    if(typeof playSfxPurchase==='function')playSfxPurchase();if(typeof flashBuy==='function')flashBuy('#a0a8ff');
    const toasts={bpm:'⏱ BPM control unlocked: use − / + next to play (double-tap the number to type one).',steps32:'🔢 32 steps unlocked! Your beat stays as it is. Use the STEPS button to switch.',steps64:'🔢 64 steps unlocked! Your beat stays as it is. Use the STEPS button to switch.',arrange:'🧩 Arrangement tab unlocked: PAT / ARR switch at the top of the sequencer.',song:'💿 SONG tab unlocked next to PAT / ARR.'};
    showToast(toasts[next.id]);
    if(typeof applyMusicUnlocks==='function')applyMusicUnlocks(next.id==='steps32'?'mt_steps32':next.id==='steps64'?'mt_steps64':null,true);
    if(typeof renderUI==='function')renderUI();else renderStoreUnlocks();
    if(typeof autoSave==='function')autoSave();
  }
  addEP('partyStoreCard',buyParty);
  addEP('seqUpCardBtn',buySeqFeat);
  renderStoreUnlocks();
})();
