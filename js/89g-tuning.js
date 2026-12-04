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
//  WHERE IT SITS IN THE FLOW: the script starts once the sequencer exists (track 1 is still the old seqTeaser),
//  and THE VAULT is the last step (v0.2.327). After that the corner fusebox goes and the Vault's book takes that
//  corner, and everything still to buy is bought on the skill tree instead.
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
  //  v0.2.327 (Tyler): this line ENDS at the Vault. It is the last job the drum screen ever names: once the Vault is
  //  in, the corner fusebox goes and the Vault's book takes that corner for good. Everything that used to come after
  //  it (the later party styles, 64 steps, tracks 6-10) is bought on the skill tree now, where it is also shown.
  // v0.2.352: ALIEN PARTY comes FIRST. Since v0.2.336 buySeqTrack refuses track 2 until the party is bought, so with
  //   the old order the TRACK 2 job took your joules and nothing switched on.
  const STEPS=[
    {id:'party1',name:'ALIEN PARTY',  sub:'Your buddies dance to the beat',  have:()=>(shop.partyLevel||0)>=1, buy:()=>window.buyPartyNext(true)},
    {id:'trk2',  name:'TRACK 2',      sub:'A second sequencer track',        have:()=>drum.seqTracks>=2,  buy:()=>buySeqTrack(true)},
    {id:'trk3',  name:'TRACK 3',      sub:'A third sequencer track',         have:()=>drum.seqTracks>=3,  buy:()=>buySeqTrack(true)},
    {id:'trk4',  name:'TRACK 4',      sub:'A fourth sequencer track',        have:()=>drum.seqTracks>=4,  buy:()=>buySeqTrack(true)},
    {id:'trk5',  name:'TRACK 5',      sub:'A fifth sequencer track',         have:()=>drum.seqTracks>=5,  buy:()=>buySeqTrack(true)},
    {id:'bpm',   name:'BPM CONTROL',  sub:'Speed the beat up or down',       have:()=>seqFeatHas('bpm'),     buy:()=>tuneGrantFeat('bpm')},
    {id:'arr',   name:'ARRANGEMENT',  sub:'Chain patterns into a song part', have:()=>seqFeatHas('arrange'), buy:()=>tuneGrantFeat('arrange')},
    {id:'song',  name:'SONG TAB',     sub:'Line arrangements up into a song',have:()=>seqFeatHas('song'),    buy:()=>tuneGrantFeat('song')},
    {id:'keys',  name:'BUDDY KEYS',   sub:'Your buddies sing the notes',     have:()=>(shop.keysLevel||0)>=1, buy:()=>window.buyNextKeyVoice(true)},
    {id:'s32',   name:'32 STEPS',     sub:'A two-bar loop',                  have:()=>seqFeatHas('steps32'), buy:()=>tuneGrantFeat('steps32')},
    // v0.2.325: the Vault costs joules like every other job now (Tyler). It is the LAST one (v0.2.327).
    {id:'vault', name:'THE VAULT',    sub:'Lessons, words and boosts',
     have:()=>typeof vaultUnlocked!=='undefined'&&!!vaultUnlocked,
     buy:()=>{vaultUnlocked=true;if(typeof syncVault==='function')syncVault();}},
  ];
  STEPS.forEach((s,i)=>{s.cost=s.free?0:price(i);});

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
/* v0.2.326: one line only (Tyler): the bare job name and its price, so the outline is a thin row, not a card.
   The picture and the little sentence under the name are gone. */
#tuneNext .tn-row{display:flex;align-items:center;gap:.5rem;}
#tuneNext .tn-name{font-size:.95rem;color:#d8ffe9;}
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
  // v0.2.326: just the next row's name and price (no picture, no second line), so it reads like the row you get
  card.innerHTML='<div class="tn-row"><span class="tn-name"></span>'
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
    // v0.2.327: the Vault is the end of the line. Once it is in, the drum screen has nothing left to name — every
    //   later thing (styles, 64 steps, tracks 6-10) is bought on the skill tree.
    if(typeof vaultUnlocked!=='undefined'&&vaultUnlocked)return null;
    for(const s of STEPS){let has=false;try{has=!!s.have();}catch(e){has=true;}if(!has)return s;}
    return null;
  }
  const isTrack=s=>!!s&&/^trk/.test(s.id||'');

  // ── the spark: energy runs from the corner activator to the thing it switches on ─────────
  function spark(done){
    const sq=e=>{const r=e&&e.getBoundingClientRect();return r&&r.width?r:null;};
    // the start: whichever activator is in the corner, the little fusebox or the disco ball (js/69)
    const a=sq($('fuseTeaser'))||sq($('partyTeaser'))||{left:innerWidth-40,top:40,width:0,height:0};
    // the landing: the outline when it is on screen (track rows), otherwise the thing the job brings in
    const b=(card.classList.contains('on')&&sq(card))||sq($('partyBtn'))||{left:innerWidth*.5,top:innerHeight*.6,width:0,height:0};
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
        if(typeof s.buy==='function')s.buy();
        // v0.2.352: if the job did not actually switch on, give the joules back (never pay for nothing)
        if(typeof s.have==='function'&&!s.have()){if(s.cost)score+=s.cost;busy=false;paint();if(typeof autoSave==='function')autoSave();return;}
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
    // v0.2.326: the outline IS the next row you will get, so it only lives inside the sequencer when the next job
    //   is a sequencer track. For every other job (the party, BPM, the Vault, the wifi) it stays away until the line
    //   comes back to a track: the corner activator (fusebox, or the disco ball for the party) carries the price,
    //   the fill and the press instead.
    // v0.2.358 (Tyler): the corner fusebox is gone, so the outline names EVERY job except the party (the disco ball's)
    if(!s||/^party/.test(s.id||'')||!playing||!started||!mount()){card.classList.remove('on','ready');return;}
    card.classList.add('on');
    card.querySelector('.tn-name').textContent=s.name;
    card.querySelector('.tn-price').innerHTML=s.cost?fmtJh(s.cost):'FREE';
    const p=s.cost?Math.max(0,Math.min(1,(typeof score==='number'?score:0)/s.cost)):1;
    card.querySelector('.tn-bar i').style.width=(p*100).toFixed(1)+'%';
    card.classList.toggle('ready',p>=1);
  }
  setInterval(paint,320);
  setTimeout(paint,0);
  window.tuneRefresh=paint;
  window.tuneNextJob=nextJob;
  window.tunePress=press;          // v0.2.324: the corner fusebox presses the same button the card does

  // ── RETIRED FROM THE SKILL TREE (v0.2.309) ───────────────────────────────
  //  v0.2.327 (Tyler): the tree sells these now — the drum screen's line stops at the Vault, so the pads, tracks,
  //  sequencer features, buddy keys and party styles have to be buyable on the map again. Nothing is retired.

  // ── THE VAULT: the LAST job on the line (v0.2.327) ───────────────────────
  //  It used to be a 450 J card in the Fusebox, then one of the tuning jobs. Now it is the last one: once it is in,
  //  the corner fusebox goes away and the book takes that corner for good (Tyler). The account lives beside it.
  const vcss=document.createElement('style');vcss.textContent=`
#vaultBtn{position:fixed;top:52px;right:12px;z-index:66;display:none;align-items:center;justify-content:center;
  width:34px;height:30px;border-radius:11px;border:1px solid #3a3a1a;background:rgba(18,15,6,.86);
  color:#ffe9a8;font-size:1rem;line-height:1;cursor:pointer;backdrop-filter:blur(4px);
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:border-color .2s;}
#vaultBtn.on{display:inline-flex;}
#vaultBtn:active{transform:scale(.95);}
#vaultBtn .vb-dot{position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:50%;
  background:#ffd23f;box-shadow:0 0 6px #ffd23f;display:none;}
#vaultBtn.new .vb-dot{display:block;}`;
  document.head.appendChild(vcss);

  const vb=document.createElement('button');
  vb.id='vaultBtn';vb.type='button';vb.title='Knowledge Vault';
  vb.setAttribute('aria-label','Knowledge Vault');
  vb.innerHTML='📖<span class="vb-dot"></span>';
  document.body.appendChild(vb);
  vb.addEventListener('click',e=>{e.stopPropagation();if(typeof openVault==='function')openVault();});

  // the book sits in the corner the little fusebox used to hang in (js/89 cornerSpotR), just under the gem pill so
  //   the two never cover each other: gems, then the Vault, then the account, top to bottom.
  function vaultPlace(){
    const w=vb.offsetWidth||34,h=vb.offsetHeight||30;
    const p=typeof cornerSpotR==='function'?cornerSpotR(w,h):{x:innerWidth-w-12,y:12};
    const gp=document.getElementById('gemPill');
    const gq=gp&&gp.getBoundingClientRect();
    let y=(gq&&gq.width&&gq.bottom>0&&Math.abs(gq.right-(p.x+w))<80)?Math.round(gq.bottom+8):p.y;
    // the gem ring (js/71) also lives in this corner; if it is up, the book sits under it rather than on it
    const ring=document.getElementById('gemRing');
    const rq=ring&&ring.classList.contains('on')?ring.getBoundingClientRect():null;
    if(rq&&rq.width&&rq.bottom>0&&Math.abs(rq.right-(p.x+w))<100)y=Math.max(y,Math.round(rq.bottom+6));
    vb.style.left=p.x+'px';vb.style.top=y+'px';vb.style.right='auto';
    // and the account reads below whichever of the two is lowest (js/89f)
    const ac=document.getElementById('accountBtn');
    if(ac&&ac.classList.contains('on'))ac.style.top=(y+h+8)+'px';
  }
  addEventListener('resize',()=>{if(vb.classList.contains('on'))vaultPlace();});

  function vaultTick(){
    if(typeof vaultUnlocked==='undefined')return;
    const playing=B.contains('game-active');
    if(!vaultUnlocked||!playing){vb.classList.remove('on','new');return;}
    if(!vb.classList.contains('on')){vb.classList.add('on');vaultPlace();setTimeout(vaultPlace,60);}
    // the explore panel can dock or move under it, so the book keeps checking where the corner is
    if((++vbTick)%2===0)vaultPlace();
    try{vb.classList.toggle('new',typeof vaultAnyNew==='function'&&vaultAnyNew());}catch(e){}
  }
  let vbTick=0;
  setInterval(vaultTick,500);
  setTimeout(vaultTick,0);
})();
