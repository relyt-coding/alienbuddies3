// ══════════════════════════════════════════════
//  THE MAP ONLY SHOWS WHAT THE MAP SELLS (v0.2.384, Tyler)
//  "It was confusing to see things already unlocked when I was on there."
//
//  Everything you unlock on the drum pad screen (pads, sequencer tracks 1-5, BPM / ARR / SONG / 32 steps, Buddy Keys, the
//  party and its styles) and everything that arrives by itself (Matching Game, Planet Hop's first world, the first
//  Sequencer Dots) is `retired`: no bubble, no NEXT UP, no Explore row. The nodes stay in the data, quietly marked as
//  owned (stSyncGearNodes, js/20), because saves and their multipliers read them.
//
//  What used to hang off one of those bubbles gets
//    requires = the nearest thing you CAN see (the link that is drawn), and
//    needs    = the retired step it really waits for (checked by skillAvailable, js/20).
//  Runs after every file that adds nodes and before the layout / canvas map read them.
// ══════════════════════════════════════════════
(function(){
  if(typeof SKILL_TREE_NODES==='undefined'||typeof SKILL_MAP==='undefined')return;
  const OFF=/^(pad_lvl_\d+|seq_lvl_[1-5]|sf_lvl_[1-4]|key_lvl_1|party_lvl_\d+|sd_lvl_1|mg_matching|ph_luna)$/;
  SKILL_TREE_NODES.forEach(n=>{if(OFF.test(n.id))n.retired=true;});

  // new parents (the rest is found by walking up to the first visible one)
  const PARENT={
    seq_lvl_6:'sun_points', sf_lvl_5:'sun_points', kr_reverb:'sun_points',
    sd_lvl_2:'sf_lvl_5', buddy_designer:'sun_aliens'
  };
  const up=id=>{let n=SKILL_MAP[id],g=0;while(n&&n.retired&&g++<40)n=SKILL_MAP[(n.requires||[])[0]];return n?n.id:null;};
  SKILL_TREE_NODES.forEach(n=>{
    if(n.retired)return;
    const gone=(n.requires||[]).filter(r=>SKILL_MAP[r]&&SKILL_MAP[r].retired);
    if(!gone.length)return;
    n.needs=(n.needs||[]).concat(gone);
    const keep=n.requires.filter(r=>!gone.includes(r));
    const p=PARENT[n.id]||up(gone[0]);
    n.requires=p&&!keep.includes(p)?keep.concat(p):keep;
  });
  // the extra voices are found on a planet, but they are voices FOR the keyboard
  if(SKILL_MAP.key_lvl_2)SKILL_MAP.key_lvl_2.needs=['key_lvl_1'];

  // the keyboard's effects used to trail off behind ten voices; they start where the Buddy Keys bubble used to be
  {const k0=SKILL_MAP.key_lvl_1,r0=SKILL_MAP.kr_reverb;
   if(k0&&r0){const dx=k0.x-r0.x,dy=k0.y-r0.y;SKILL_TREE_NODES.forEach(n=>{if(/^kr_/.test(n.id)){n.x+=dx;n.y+=dy;}});}}

  // the bubbles that now stand at the front of their own little world read on their own
  const set=(id,o)=>{if(SKILL_MAP[id])Object.assign(SKILL_MAP[id],o);};
  set('seq_lvl_6',{hub:true,name:'More Tracks'});
  set('sf_lvl_5',{hub:true});
  set('kr_reverb',{hub:true,name:'Keys Reverb'});
  if(SKILL_MAP.seq_lvl_6)SKILL_MAP.seq_lvl_6.desc='Adds sequencer track 6, and opens the way to tracks 7 to 10: more sounds in the same loop. Your drum multiplier goes up ×1.2. Paid in energy.';
  if(SKILL_MAP.pad_kit)SKILL_MAP.pad_kit.desc=SKILL_MAP.pad_kit.desc.replace('Every pad you add hangs off this bubble: one more sound under your hands, and ×1.2 to your drum multiplier for each.','What the squares you tap really are and how they work, with the upgrades that make every tap count for more.');
})();
