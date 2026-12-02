// ══════════════════════════════════════════════
//  THE POWER TRAILS (v0.2.295)
//  The last five Fusebox cards, on the skill tree: MULTI-CLICK, ALIEN POWER, DRUMPAD DOTS, SEQUENCER DOTS and
//  SEQUENCER MULTI-CLICK. They fan out south of the Tucana Core, paid in energy, so they are available the moment the
//  galaxies open instead of hiding behind a deep hub.
//
//  Each trail is UNLOCK plus six levels (seven for the two dots and the step multiplier, which is the count the shop
//  already allowed). Every purchase calls the same function the Fusebox card called, so the counters, the effects and
//  the save fields behave exactly as before. Nothing here applies an effect of its own.
// ══════════════════════════════════════════════
(function(){
  if(typeof SKILL_TREE_NODES==='undefined'||typeof SKILL_MAP==='undefined')return;

  // one row per trail. cost(n) / lvlName(n) / lvlDesc(n) take the shop's own zero based level number.
  const MULT=[
    {k:'mc', pref:'mc_lvl_', parent:'kr_tremolo', levels:6, icon:'👆', art:'score', branchName:'Multi-Click',
     unlockName:'Multi-Click',
     unlockCost:()=>UNLOCK_COST,
     unlockDesc:'Each tap starts counting as more than one click. Paid in energy.',
     cost:n=>multiClickUpgradeAt(n).cost,
     lvlName:n=>multiClickUpgradeAt(n).effectMain,
     lvlDesc:n=>multiClickUpgradeAt(n).effectSub+'. Paid in energy.',
     unlock:()=>unlockMultiClick(), next:()=>buyMultiClickNext(),
     have:()=>(typeof shop!=='undefined'&&shop.multiClickUnlocked)?Math.min(7,(shop.multiClickLevel||0)+2):0},

    {k:'ab', pref:'ab_lvl_', parent:'kr_tremolo', levels:6, icon:'💠', art:'i:gem', branchName:'Alien Power',
     unlockName:'Alien Power',
     unlockCost:()=>ALIEN_POWER_UNLOCK_COST,
     unlockDesc:'Makes every alien buddy in your file worth more energy per second. Paid in energy.',
     cost:n=>alienBoostUpgradeAt(n).cost,
     lvlName:n=>alienBoostUpgradeAt(n).effectMain,
     lvlDesc:n=>alienBoostUpgradeAt(n).effectSub+'. Paid in energy.',
     unlock:()=>unlockAlienBoost(), next:()=>buyAlienBoostNext(),
     have:()=>(typeof shop!=='undefined'&&shop.alienBoostUnlocked)?Math.min(7,(shop.alienBoostLevel||0)+2):0},

    {k:'dd', pref:'dd_lvl_', parent:'kr_tremolo', levels:7, icon:'🥁', art:'drum', branchName:'Drum Dots',
     unlockName:'Drum Dots',
     unlockCost:()=>DOT_UNLOCK_COST,
     unlockDesc:'The dot rows over your pads climb in bigger steps: x3 instead of x2, and up from there. Paid in energy.',
     cost:n=>dotUpgradeCost(n),
     lvlName:n=>'Drum Dots L'+(n+1),
     lvlDesc:n=>'The dot rows over your pads climb in bigger steps. Paid in energy.',
     unlock:()=>unlockDrumDots(), next:()=>buyDrumMult(),
     have:()=>(typeof shop!=='undefined'&&shop.drumDotsUnlocked)?Math.min(8,(shop.multLevel||0)+2):0},

    {k:'sd', pref:'sd_lvl_', parent:'sf_lvl_5', levels:7, icon:'🎛', art:'steps', branchName:'Sequencer Dots',
     unlockName:'Sequencer Dots',
     unlockCost:()=>DOT_UNLOCK_COST,
     unlockDesc:'The dot rows along the sequencer climb in bigger steps. Needs a sequencer track first. Paid in energy.',
     cost:n=>dotUpgradeCost(n),
     lvlName:n=>'Step Dots L'+(n+1),
     lvlDesc:n=>'The dot rows along the sequencer climb in bigger steps. Paid in energy.',
     unlock:()=>unlockSeqDots(), next:()=>buySeqMult(),
     have:()=>(typeof shop!=='undefined'&&shop.seqDotsUnlocked)?Math.min(8,(shop.seqMultLevel||0)+2):0},

    {k:'sm', pref:'sm_lvl_', parent:'kr_tremolo', levels:7, icon:'🎚', art:'steps', branchName:'Step Multi-Click',
     unlockName:'Step Multi-Click',
     unlockCost:()=>SEQ_MC_UNLOCK_COST,
     unlockDesc:'Every sequencer step starts counting as more than one click. Needs a sequencer track first. Paid in energy.',
     cost:n=>seqMultiClickUpgradeAt(n).cost,
     lvlName:n=>seqMultiClickUpgradeAt(n).effectMain,
     lvlDesc:n=>seqMultiClickUpgradeAt(n).effectSub+'. Paid in energy.',
     unlock:()=>unlockSeqMultiClick(), next:()=>buySeqMultiClickNext(),
     have:()=>(typeof shop!=='undefined'&&shop.seqMultiClickUnlocked)?Math.min(8,(shop.seqMultiClickLevel||0)+2):0}
  ];

  // ── the map: a fan pointing south from the core ──
  const core=SKILL_MAP['core']||{x:0,y:0};
  MULT.forEach((T,i)=>{
    const ang=(68+i*11)*Math.PI/180;      // 68 to 112 degrees: a gentle fan straight down
    let r=330+i*70;
    const spot=()=>{const p={x:Math.round(core.x+Math.cos(ang)*r),y:Math.round(core.y+Math.sin(ang)*r)};r+=104;return p;};
    const first=spot();
    const n1={
      id:T.pref+'1', icon:T.icon, name:T.unlockName, desc:T.unlockDesc, cost:T.unlockCost(),
      requires:[T.parent||'core'], x:first.x, y:first.y, branch:'points', mult:0, gemMult:0, pay:'j', mulGear:T.k
    };
    SKILL_TREE_NODES.push(n1);SKILL_MAP[n1.id]=n1;
    let prev=n1.id;
    for(let n=0;n<T.levels;n++){
      const p=spot();
      const node={
        id:T.pref+(n+2), icon:T.icon, name:T.lvlName(n), desc:T.lvlDesc(n), cost:T.cost(n),
        requires:[prev], x:p.x, y:p.y, branch:'points', mult:0, gemMult:0, pay:'j', mulGear:T.k
      };
      SKILL_TREE_NODES.push(node);SKILL_MAP[node.id]=node;
      prev=node.id;
    }
  });

  // ── the tree asks this file to buy, so js/20 stays generic ──
  window.stBuyMultGear=function(id){
    const node=SKILL_MAP[id];if(!node||!node.mulGear)return;
    const T=MULT.find(t=>t.k===node.mulGear);if(!T)return;
    const want=parseInt(String(id).slice(T.pref.length),10);
    const before=T.have();
    if(before>=want){unlockedSkills[id]=true;renderSkillTree();autoSave();return;}
    if(before!==want-1){showToast('Build the level before it first.');return;}
    if(typeof score!=='number'||score<skillCost(node)){showToast('Not enough energy!');return;}
    if(want===1)T.unlock();else T.next();
    if(T.have()<=before){showToast('That upgrade is not ready yet.');return;}
    unlockedSkills[id]=true;
    if(typeof updateGemDisplays==='function')updateGemDisplays();
    renderSkillTree();if(typeof updateSkillTreeBtn==='function')updateSkillTreeBtn();
    if(typeof renderUI==='function')renderUI();
    autoSave();
    showToast('✨ '+node.name+' unlocked!');
  };

  // ── tell the sync/retire pass about them ──
  if(typeof GEAR_TRAILS!=='undefined'){
    MULT.forEach(T=>GEAR_TRAILS.push({
      kind:T.k,pref:T.pref,max:T.levels+1,start:1,parent:'core',
      cardBtn:{mc:'multiClickNextBtn',ab:'alienBoostNextBtn',dd:'drumMultBtn',sd:'seqMultBtn',sm:'seqMultiClickNextBtn'}[T.k],
      have:T.have
    }));
  }
})();
