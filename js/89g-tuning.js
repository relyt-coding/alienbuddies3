// ══════════════════════════════════════════════════════════════════════════════
//  THE TUNING SCRIPT (v0.2.305)
//
//  You are tuning up your ship, and every job lets you make better music. One dotted
//  outline sits on the drum pads screen and names exactly ONE thing: the next job,
//  with its price and a bar that fills as you save. Press it, energy runs from the
//  fusebox to the spot, and that thing switches on. Then the outline moves on.
//
//  THE ORDER IS FIXED (Tyler's list, v0.2.305). The prices are one smooth curve:
//  step 1 is 25 J and every step is x4, so each one is a real step and never a wall
//  followed by a freebie (the old ladders jumped 25 J -> 25 kJ -> 250 J -> 2.5 TJ).
//
//  WHERE IT SITS IN THE FLOW: the script starts once the sequencer exists (track 1
//  is still the old seqTeaser), and the wifi signal is the last step: switching it
//  on is what brings up the ACCOUNT button in the top right (js/89f).
//
//  HOW "NEXT" IS WORKED OUT: every step has a have() that reads the real game state,
//  not a step counter. So a file that already has things (or bought them from the
//  skill tree before this build) skips straight past them, and nothing can get out
//  of sync. The skill tree still sells these for now; it is retired in the next build.
//
//  The tuning script pays for each job itself (score -= cost) and then calls the buy
//  function with free=true, so the two can never charge twice.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const B=document.body.classList;

  // ── prices: 25 J x4 per step (score units are 0.1 mJ) ─────────────────────
  const P0=250000;
  const price=i=>Math.round(P0*Math.pow(4,i));

  // ── the script ────────────────────────────────────────────────────────────
  const PARTY_NAMES=['ALIEN PARTY','DISCO ORBIT','CONGA LINE'];
  const STEPS=[
    {id:'trk2',  name:'TRACK 2',      sub:'A second sequencer track',        have:()=>drum.seqTracks>=2,  buy:()=>buySeqTrack(true)},
    {id:'trk3',  name:'TRACK 3',      sub:'A third sequencer track',         have:()=>drum.seqTracks>=3,  buy:()=>buySeqTrack(true)},
    {id:'party1',name:'ALIEN PARTY',  sub:'Your buddies dance to the beat',  have:()=>(shop.partyLevel||0)>=1, buy:()=>window.buyPartyNext(true)},
    {id:'trk4',  name:'TRACK 4',      sub:'A fourth sequencer track',        have:()=>drum.seqTracks>=4,  buy:()=>buySeqTrack(true)},
    {id:'trk5',  name:'TRACK 5',      sub:'A fifth sequencer track',         have:()=>drum.seqTracks>=5,  buy:()=>buySeqTrack(true)},
    {id:'bpm',   name:'BPM CONTROL',  sub:'Speed the beat up or down',       have:()=>seqFeatHas('bpm'),     buy:()=>tuneGrantFeat('bpm')},
    {id:'arr',   name:'ARRANGEMENT',  sub:'Chain patterns into a song part', have:()=>seqFeatHas('arrange'), buy:()=>tuneGrantFeat('arrange')},
    {id:'song',  name:'SONG TAB',     sub:'Line arrangements up into a song',have:()=>seqFeatHas('song'),    buy:()=>tuneGrantFeat('song')},
    {id:'keys',  name:'BUDDY KEYS',   sub:'Your buddies sing the notes',     have:()=>(shop.keysLevel||0)>=1, buy:()=>window.buyNextKeyVoice(true)},
    {id:'s32',   name:'32 STEPS',     sub:'A two-bar loop',                  have:()=>seqFeatHas('steps32'), buy:()=>tuneGrantFeat('steps32')},
    // v0.2.308: the Vault is its own job, right after 32 STEPS (Tyler). Free: it is the reward step,
    // and the little book appears in the corner the moment it is pressed.
    {id:'vault', name:'THE VAULT',    sub:'Lessons, words and boosts',       free:true,
     have:()=>typeof vaultUnlocked!=='undefined'&&!!vaultUnlocked,
     buy:()=>{vaultUnlocked=true;if(typeof syncVault==='function')syncVault();}},
    {id:'party2',name:PARTY_NAMES[1], sub:'A new party style',               have:()=>(shop.partyLevel||0)>=2, buy:()=>window.buyPartyNext(true)},
    {id:'s64',   name:'64 STEPS',     sub:'A full four-bar loop',            have:()=>seqFeatHas('steps64'), buy:()=>tuneGrantFeat('steps64')},
    {id:'trk6',  name:'TRACK 6',      sub:'A sixth sequencer track',         have:()=>drum.seqTracks>=6,  buy:()=>buySeqTrack(true)},
    {id:'trk7',  name:'TRACK 7',      sub:'A seventh sequencer track',       have:()=>drum.seqTracks>=7,  buy:()=>buySeqTrack(true)},
    {id:'trk8',  name:'TRACK 8',      sub:'An eighth sequencer track',       have:()=>drum.seqTracks>=8,  buy:()=>buySeqTrack(true)},
    {id:'party3',name:PARTY_NAMES[2], sub:'A new party style',               have:()=>(shop.partyLevel||0)>=3, buy:()=>window.buyPartyNext(true)},
    {id:'trk9',  name:'TRACK 9',      sub:'A ninth sequencer track',         have:()=>drum.seqTracks>=9,  buy:()=>buySeqTrack(true)},
    {id:'trk10', name:'TRACK 10',     sub:'The tenth and last track',        have:()=>drum.seqTracks>=10, buy:()=>buySeqTrack(true)},
  ];
  STEPS.forEach((s,i)=>{s.cost=s.free?0:price(i);});

  // the last job: the wifi signal. Free, and it is what brings the ACCOUNT button up.
  const WIFI={id:'wifi',name:'WIFI SIGNAL',sub:'Sign in and keep your files',cost:0};

  // ── look ─────────────────────────────────────────────────────────────────
  const css=document.createElement('style');css.textContent=`
#tuneNext{display:none;width:100%;max-width:520px;margin:0 auto;position:relative;overflow:hidden;
  border:1px dashed rgba(0,255,136,.34);border-radius:12px;background:rgba(4,14,10,.6);
  padding:.42rem .6rem .5rem;cursor:pointer;touch-action:manipulation;
  font-family:'Bebas Neue',sans-serif;letter-spacing:.1em;line-height:1;
  -webkit-tap-highlight-color:transparent;transition:border-color .2s,box-shadow .2s,background .2s;}
#tuneNext.on{display:block;}
/* v0.2.322: sitting inside the sequencer, between the last track and the SAVE / CLEAR / EXPORT row */
#tuneNext.in-seq{max-width:none;margin:3px 0 4px;}
#tuneNext .tn-row{display:flex;align-items:center;gap:.5rem;}
#tuneNext .tn-ico{font-size:1rem;line-height:1;filter:drop-shadow(0 0 6px rgba(0,255,136,.6));}
#tuneNext .tn-name{font-size:.95rem;color:#d8ffe9;}
#tuneNext .tn-sub{font-size:.6rem;color:#4f8f74;margin-top:.1rem;letter-spacing:.12em;}
#tuneNext .tn-price{margin-left:auto;font-size:.95rem;color:#8fe3b0;white-space:nowrap;}
#tuneNext .tn-bar{display:block;height:3px;margin-top:.42rem;border-radius:2px;background:#0c2018;overflow:hidden;}
#tuneNext .tn-bar i{display:block;height:100%;width:0;border-radius:2px;background:linear-gradient(90deg,#00ff88,#8affc9);transition:width .35s;}
#tuneNext.ready{border-color:#00ff88;background:rgba(6,32,20,.7);box-shadow:0 0 22px -6px rgba(0,255,136,.75);}
#tuneNext.ready .tn-name{color:#fff;text-shadow:0 0 12px rgba(0,255,136,.8);}
#tuneNext.ready .tn-price{color:#00ff88;}
#tuneNext.nope{animation:tnNope .35s ease-in-out;}
@keyframes tnNope{25%{transform:translateX(-5px)}65%{transform:translateX(4px)}}
#tuneSpark{position:fixed;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;z-index:80;pointer-events:none;
  background:#c9ffe4;box-shadow:0 0 10px 3px #00ff88,0 0 26px 8px rgba(0,255,136,.55);}`;
  document.head.appendChild(css);

  const card=document.createElement('div');
  card.id='tuneNext';card.setAttribute('role','button');
  card.innerHTML='<div class="tn-row"><span class="tn-ico">⚡</span>'
    +'<span><span class="tn-name"></span><div class="tn-sub"></div></span>'
    +'<span class="tn-price"></span></div><span class="tn-bar"><i></i></span>';

  function host(){
    // v0.2.322: the card belongs INSIDE the sequencer, between the last track row and the SAVE / CLEAR /
    // EXPORT row, so it reads as "the next row you will get". Falls back to under the sequencer teaser if
    // the sequencer is not on screen.
    const pv=$('seqPatternView');
    const row=pv&&pv.querySelector('.seq-bottom-row');
    const sa=$('seqArea');
    const seqOn=!!(sa&&sa.classList.contains('visible'));
    if(seqOn&&row&&row.parentNode===pv)return{parent:pv,before:row};
    const tz=$('seqTeaser');if(tz&&tz.parentNode)return{parent:tz.parentNode,after:tz};
    const ap=document.querySelector('#gameView .app');if(ap)return{parent:ap,after:null};
    return null;
  }
  function mount(){
    const h=host();if(!h)return false;
    if(h.before){
      if(card.parentNode!==h.parent||card.nextSibling!==h.before)h.parent.insertBefore(card,h.before);
    }else if(card.parentNode!==h.parent){
      if(h.after&&h.after.nextSibling)h.parent.insertBefore(card,h.after.nextSibling);else h.parent.appendChild(card);
    }
    card.classList.toggle('in-seq',!!h.before);
    return true;
  }

  // ── which job is next ────────────────────────────────────────────────────
  function nextJob(){
    if(typeof drum==='undefined'||typeof shop==='undefined')return null;
    for(const s of STEPS){let has=false;try{has=!!s.have();}catch(e){has=true;}if(!has)return s;}
    return tuneWifi?null:WIFI;
  }

  // ── the spark: energy runs from the fusebox to the outline ───────────────
  function spark(done){
    const fu=$('fuseTeaser');
    const a=fu&&fu.getBoundingClientRect().width?fu.getBoundingClientRect():{left:innerWidth-40,top:40,width:0,height:0};
    const b=card.getBoundingClientRect();
    const x0=a.left+a.width/2,y0=a.top+a.height/2,x1=b.left+b.width/2,y1=b.top+b.height*.5;
    const dot=document.createElement('div');dot.id='tuneSpark';document.body.appendChild(dot);
    const t0=performance.now(),DUR=620;
    const step=now=>{
      const p=Math.min(1,(now-t0)/DUR),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
      const x=x0+(x1-x0)*e,y=y0+(y1-y0)*e-Math.sin(e*Math.PI)*34;   // a small arc
      dot.style.left=x+'px';dot.style.top=y+'px';
      if(p<1)requestAnimationFrame(step);
      else{dot.style.transform='scale(2.2)';dot.style.opacity='0';dot.style.transition='transform .18s,opacity .18s';
        setTimeout(()=>dot.remove(),200);if(done)done();}
    };
    requestAnimationFrame(step);
  }

  // ── press ────────────────────────────────────────────────────────────────
  let busy=false;
  function press(){
    if(busy)return;
    const s=nextJob();if(!s)return;
    if(typeof score==='number'&&score<(s.cost||0)){
      card.classList.remove('nope');void card.offsetWidth;card.classList.add('nope');
      if(typeof showToast==='function')showToast('Save '+fmtJh(s.cost)+' first');
      return;
    }
    busy=true;
    if(s.cost)score-=s.cost;
    if(typeof autoSave==='function')autoSave();
    spark(()=>{
      try{
        if(s===WIFI){tuneWifi=true;if(typeof autoSave==='function')autoSave();
          if(typeof showToast==='function')showToast('📶 Wifi signal on. Your account is in the top right.');}
        else if(typeof s.buy==='function')s.buy();
        // v0.2.311: the jobs that are not obvious get one sentence with a picture, once, right here
        if(typeof window.tuneCard==='function')setTimeout(()=>window.tuneCard(s.id),260);
      }catch(e){}
      busy=false;paint();
      if(typeof autoSave==='function')autoSave();
    });
  }
  card.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();press();});

  // ── paint ────────────────────────────────────────────────────────────────
  function paint(){
    const s=nextJob();
    const playing=B.contains('game-active');
    // the script starts once the sequencer exists: track 1 is still the old seqTeaser's job (js/66)
    const started=typeof drum!=='undefined'&&drum.seqTracks>=1;
    if(!mount()||!s||!playing||!started){card.classList.remove('on','ready');return;}
    card.classList.add('on');
    card.querySelector('.tn-name').textContent=s.name;
    card.querySelector('.tn-sub').textContent=s.sub;
    card.querySelector('.tn-price').innerHTML=s.cost?fmtJh(s.cost):'FREE';
    const p=s.cost?Math.max(0,Math.min(1,(typeof score==='number'?score:0)/s.cost)):1;
    card.querySelector('.tn-bar i').style.width=(p*100).toFixed(1)+'%';
    card.classList.toggle('ready',p>=1);
    card.querySelector('.tn-ico').textContent=s===WIFI?'📶':'⚡';
  }
  setInterval(paint,320);
  setTimeout(paint,0);
  window.tuneRefresh=paint;
  window.tuneNextJob=nextJob;
  window.tunePress=press;          // v0.2.324: the corner fusebox presses the same button the card does

  // ── RETIRED FROM THE SKILL TREE (v0.2.309) ───────────────────────────────
  //  The tuning script hands these out now, so the tree stops selling them: no bubbles, no silhouettes,
  //  no way to buy. The nodes stay in SKILL_TREE_NODES on purpose, because the old Fusebox cards are
  //  retired by asking which tree node owned their ladder (GEAR_TRAILS in js/20). Deleting the nodes
  //  would make those cards come back, which is exactly what happened when the shop moved to the tree.
  const RETIRED_TREE=/^(seq_lvl_|sf_lvl_|key_lvl_|party_lvl_)/;
  if(typeof SKILL_TREE_NODES!=='undefined')SKILL_TREE_NODES.forEach(n=>{if(RETIRED_TREE.test(n.id))n.retired=true;});

  // ── THE VAULT: its own job, right after 32 STEPS (v0.2.308) ───────────────
  //  It used to be a 450 J card in the Fusebox. Now it is one of the tuning jobs (free, in the script
  //  just after 32 STEPS), and a little book appears in the top right the moment it is pressed. That
  //  icon is its home until the ACCOUNT panel exists (the wifi step), and then the Vault lives in
  //  there too and can be put on a side tab with the usual right-click menu.
  const vcss=document.createElement('style');vcss.textContent=`
#vaultBtn{position:fixed;top:52px;right:12px;z-index:66;display:none;align-items:center;justify-content:center;
  width:34px;height:30px;border-radius:11px;border:1px solid #3a3a1a;background:rgba(18,15,6,.86);
  color:#ffe9a8;font-size:1rem;line-height:1;cursor:pointer;backdrop-filter:blur(4px);
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:top .25s,border-color .2s;}
#vaultBtn.on{display:inline-flex;}
#vaultBtn:active{transform:scale(.95);}
#vaultBtn .vb-dot{position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:50%;
  background:#ffd23f;box-shadow:0 0 6px #ffd23f;display:none;}
#vaultBtn.new .vb-dot{display:block;}
body.desktop-mode #vaultBtn{top:56px;width:38px;height:33px;}
/* the corner reads top to bottom in the order things arrive: gems, Vault, account.
   Once the account is up the Vault lives inside it, so the book puts itself away. */
body.explore-docked #vaultBtn{right:calc(min(34vw,470px) + 12px);}`;
  document.head.appendChild(vcss);

  const vb=document.createElement('button');
  vb.id='vaultBtn';vb.type='button';vb.title='Knowledge Vault';
  vb.setAttribute('aria-label','Knowledge Vault');
  vb.innerHTML='📖<span class="vb-dot"></span>';
  document.body.appendChild(vb);
  vb.addEventListener('click',e=>{e.stopPropagation();if(typeof openVault==='function')openVault();});

  function vaultTick(){
    if(typeof vaultUnlocked==='undefined')return;
    if(!vaultUnlocked){vb.classList.remove('on','new');return;}
    const playing=B.contains('game-active');
    // v0.2.312: once the account exists the Vault lives inside it, so the corner book goes away
    vb.classList.toggle('on',playing&&!(typeof tuneWifi!=='undefined'&&tuneWifi));
    B.toggle('tune-wifi',!!(typeof tuneWifi!=='undefined'&&tuneWifi));
    try{vb.classList.toggle('new',playing&&typeof vaultAnyNew==='function'&&vaultAnyNew());}catch(e){}
  }
  setInterval(vaultTick,500);
  setTimeout(vaultTick,0);
})();
