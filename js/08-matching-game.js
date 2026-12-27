
// ══════════════════════════════════════════════
//  MATCHING GAME
// ══════════════════════════════════════════════
const MATCH_PATTERNS = [
  // Space/future themed emoji patterns — 50 unique
  '🚀','🛸','🌌','⭐','🪐','🌙','☄️','🌠',
  '👾','🤖','🔭','💫','🛰️','🌟','✨','⚡',
  '💎','🔮','🌀','🏆','🔯','🎇','🌈','🛡️',
  '🔋','🧬','👁️','🌊','🔴','🟣','🟡','🟢',
  '🎯','🧲','⚗️','🔬','🧪','🌡️','💡','🔭',
  '🏔️','🌋','🗺️','🧭','⚓','🔱','🌐','♾️',
  '🎴','🃏',
  // extra patterns so the biggest level (52 pairs) always has enough unique cards
  '🌑','🌕','🌗','🌘','🌒','🌖','🧿','🪂','🛩️','🔆','🪩','🧊','🌤️'
];

let matchCardEls=[];
let matchFlipped=[];
let matchMatched=[];
let matchLocked=false;
let matchPairs=0;
let matchCurrentLevel=1;
let matchTrial=false,matchTrialT0=0,matchTrialSecs=0;   // v0.2.237: time-trial replay (js/93)
window.__matchTrialInfo=()=>({on:matchTrial,t0:matchTrialT0,lvl:matchCurrentLevel,secs:matchTrial&&matchTrialT0?(performance.now()-matchTrialT0)/1000:0});
// Reward multiplier per level: intro=2, lvl1=2, lvl2=2, lvl3=3, lvl4=5, lvl5+=continues scaling
function matchRewardForLevel(lvl){
  if(lvl<=2)return 2;
  if(lvl===3)return 3;
  if(lvl===4)return 5;
  return 5+(lvl-4)*2; // lvl5=7, lvl6=9, etc.
}
let matchTotalPairs=4;
let matchSavedState=null; // saved mid-game progress

function aliensNeededForLevel(lvl){ return lvl*4; } // lvl1=4, lvl2=8, lvl3=12...
// Cards per game: intro = 4 cards (2 pairs), level 1 = 8, level 2 = 12 ... +4 cards each level
function matchPairsForLevel(lvl){ return 2*(lvl+1); }
let matchIntroInfoStage=false; // true while the intro's 'how it works' card is on screen

function updateMatchingBtn(){
  const btn=document.getElementById('matchingGameBtn');
  const lck=document.getElementById('matchingGameLock');
  if(!btn||!lck)return;
  const nextLvl=matchLevelsCompleted+1;
  const needed=aliensNeededForLevel(nextLvl);
  // (levels are shown from 1: the first board is 4 cards and free, then each level needs 4 more Alien Buddies)
  if(typeof mgBought!=='undefined'&&!mgBought.match&&!(typeof TEST_MODE!=='undefined'&&TEST_MODE)){
    btn.style.opacity='1';btn.style.borderColor='#1f6a3a';btn.style.color='#66cc88';btn.style.background='#03120a';btn.style.cursor='pointer';btn.style.boxShadow='none';btn.classList.remove('match-glow');
    btn.innerHTML='MATCHING GAME <span class="mg-price">UNLOCK · 💎 '+(typeof MG_PRICE!=='undefined'?MG_PRICE.match:1)+'</span>';lck.textContent='';
    btn.onclick=()=>openMatchingGame();return;   // one tap buys it AND starts level 1
  }
  if(nextLvl>0&&totalAliens<needed){
    btn.style.opacity='.5';
    btn.style.borderColor='#1a3a2a';
    btn.style.color='#336633';
    btn.style.background='#020d06';
    btn.style.cursor='default';
    btn.style.boxShadow='none';
    btn.classList.remove('match-glow');
    const left=needed-totalAliens;
    btn.textContent='MATCHING GAME · '+left+' MORE ALIEN'+(left===1?'':'S')+' TO UNLOCK LVL '+(nextLvl+1);
    lck.textContent='UNLOCKS AT '+needed+' ALIEN BUDDIES';
    btn.onclick=null;
  } else {
    btn.style.opacity='1';
    btn.style.borderColor='#00ff88';
    btn.style.color='#00ff88';
    btn.style.background='#041a0d';
    btn.style.cursor='pointer';
    btn.style.boxShadow='0 0 18px -4px rgba(0,255,136,.3)';
    btn.classList.toggle('match-glow',nextLvl<=25);
    if(nextLvl>25){
      btn.textContent='MATCHING GAME · ALL COMPLETE 🏆';
      lck.textContent='';
    } else {
      btn.textContent='MATCHING GAME · LVL '+(nextLvl+1);
      lck.textContent='';
    }
    btn.onclick=openMatchingGame;
  }
}

function openMatchingGame(){
  matchTrial=false;
  const nextLvl=matchLevelsCompleted+1;
  if(nextLvl>25){showToast('All 26 levels complete!');return;}
  const needed=aliensNeededForLevel(nextLvl);
  if(typeof mgBought!=='undefined'&&!mgBought.match&&!(typeof TEST_MODE!=='undefined'&&TEST_MODE)){mgBuy('match');if(!mgBought.match)return;}   // not enough gems → stop; bought → carry on into the game
  if(nextLvl>0&&totalAliens<needed){showToast('Need '+needed+' aliens for level '+(nextLvl+1));return;}
  const modal=document.getElementById('matchingModal');
  modal.style.display='flex';
  document.getElementById('matchTitle').textContent='MATCHING GAME';
  document.getElementById('matchVictory').style.display='none';
  initMatchStars();
  matchIntroInfoStage=false;
  // Intro won but the 'how it works' card wasn't finished: show that card again
  if(matchSavedState&&matchSavedState.level===nextLvl&&matchSavedState.pairs<matchSavedState.totalPairs){
    matchCurrentLevel=nextLvl;
    matchTotalPairs=matchSavedState.totalPairs;
    const lbl='LEVEL '+(matchCurrentLevel+1);
    document.getElementById('matchSubtitle').textContent=lbl+' · RESUMING — '+matchSavedState.pairs+'/'+matchTotalPairs+' PAIRS FOUND';
    document.getElementById('matchVictoryReward').textContent='PERMANENT ×'+matchRewardForLevel(matchCurrentLevel)+' MULTIPLIER EARNED';
    resumeMatchGrid(matchSavedState);
  } else {
    matchCurrentLevel=nextLvl;
    matchTotalPairs=matchPairsForLevel(matchCurrentLevel);
    const lbl='LEVEL '+(matchCurrentLevel+1);
    document.getElementById('matchSubtitle').textContent=lbl+' · FIND '+matchTotalPairs+' PAIRS ('+matchTotalPairs*2+' CARDS)';
    document.getElementById('matchVictoryReward').textContent='PERMANENT ×'+matchRewardForLevel(matchCurrentLevel)+' MULTIPLIER EARNED';
    buildMatchGrid();
  }
}

// v0.2.237: open one specific level (the level select's time trials, js/93)
window.openMatchingLevel=function(lvl,trial){
  const modal=document.getElementById('matchingModal');
  if(!modal)return;
  matchTrial=!!trial;matchTrialT0=0;matchTrialSecs=0;
  matchSavedState=null;matchIntroInfoStage=false;
  modal.style.display='flex';
  document.getElementById('matchTitle').textContent=matchTrial?'TIME TRIAL':'MATCHING GAME';
  document.getElementById('matchVictory').style.display='none';
  initMatchStars();
  matchCurrentLevel=lvl;matchTotalPairs=matchPairsForLevel(lvl);
  const lbl='LEVEL '+(matchCurrentLevel+1);
  document.getElementById('matchSubtitle').textContent=lbl+' · FIND '+matchTotalPairs+' PAIRS ('+matchTotalPairs*2+' CARDS)'+(matchTrial?' · TIME TRIAL':'');
  document.getElementById('matchVictoryReward').textContent=matchTrial?'':'PERMANENT ×'+matchRewardForLevel(matchCurrentLevel)+' MULTIPLIER EARNED';
  buildMatchGrid();
};

function buildLevel0Grid(){
  matchIntroInfoStage=true;
  document.getElementById('matchSubtitle').textContent='INTRO · FLIP THE CARD';
  const grid=document.getElementById('matchGrid');
  grid.innerHTML='';
  matchWrongPending=null;matchCardEls=[];matchFlipped=[];matchMatched=[];matchLocked=false;matchPairs=0;
  document.getElementById('matchPairsDisplay').textContent='FLIP THE CARD';
  document.getElementById('matchProgressBar').style.width='0%';
  grid.style.gridTemplateColumns='1fr';{const c=document.getElementById('matchCentre');if(c)c.textContent='';}   // one card on its own: no half-columns
  grid.style.gridAutoRows='';grid.style.justifyContent='';
  grid.style.gridTemplateRows='';
  grid.style.maxWidth=document.body.classList.contains('desktop-mode')?'360px':'290px';
  grid.style.margin='0 auto';
  const msg='Visit the bunker every time you buy 4 Alien Buddies to play the matching game. Finding all matches wins you Multipliers!';
  const card=document.createElement('div');
  card.className='match-card';
  const back=document.createElement('div');back.className='match-card-face match-card-back';back.innerHTML='<div class="mg-gal"><i></i></div>';
  const front=document.createElement('div');front.className='match-card-face match-card-front';
  front.style.cssText='background:linear-gradient(135deg,#041a0d,#0a2a18);border-color:#00ff88;font-size:'+(document.body.classList.contains('desktop-mode')?'1.9rem':'1.4rem')+';font-family:Bebas Neue,sans-serif;letter-spacing:.06em;color:#00ff88;line-height:1.3;padding:3rem 1rem 1.2rem;display:flex;align-items:center;justify-content:center;text-align:center;';
  front.textContent=msg;
  card.appendChild(back);card.appendChild(front);
  // X button that appears after flipping
  const xBtn=document.createElement('button');
  xBtn.textContent='✕ DONE';
  xBtn.style.cssText="position:absolute;top:calc(.7rem + 15px);right:calc(.7rem + 15px);font-family:'Bebas Neue',sans-serif;font-size:"+(IS_DESKTOP?'1.6rem':'1.2rem')+";letter-spacing:.12em;padding:.5rem 1.1rem;border-radius:10px;border:1px solid #00ff88;background:#041a0d;color:#00ff88;cursor:pointer;touch-action:manipulation;z-index:20;display:none;";
  xBtn.addEventListener('click',()=>{
    // Reward is applied once by the victory screen's button (matchVictoryClose)
    matchIntroInfoStage=false;
    matchSavedState=null;
    document.getElementById('matchVictory').style.display='flex';
    playMatchFanfare();
  });
  grid.style.position='relative';
  grid.appendChild(xBtn);

  card.addEventListener('click',()=>{
    if(card.classList.contains('flipped'))return;
    card.classList.add('flipped');
    playMatchDing();
    document.getElementById('matchPairsDisplay').textContent='READ THE CARD, THEN PRESS DONE';
    document.getElementById('matchProgressBar').style.width='100%';
    setTimeout(()=>{ xBtn.style.display='block'; },700);
  });
  grid.appendChild(card);
  matchCardEls.push(card);matchFlipped.push(false);matchMatched.push(false);
}

// ── Sound effects for matching game ──
const MATCH_SFX_VOL=0.12; // matching-game sounds play at 12% of their original volume (v0.2.72: turned down another 60%)
function playMatchDing(){
  try{
    getCtx();
    const c=audioCtx,t=c.currentTime;
    [[880,0],[1320,.07]].forEach(([freq,delay])=>{
      const o=c.createOscillator(),g=c.createGain();
      o.type='sine';o.frequency.value=freq;
      o.connect(g);g.connect(masterGainNode);
      g.gain.setValueAtTime(0,t+delay);
      g.gain.linearRampToValueAtTime(.35*MATCH_SFX_VOL,t+delay+.02);
      g.gain.exponentialRampToValueAtTime(.001,t+delay+.22);
      o.start(t+delay);o.stop(t+delay+.23);
    });
  }catch(e){}
}

function playMatchFanfare(){
  try{
    getCtx();
    const c=audioCtx,t=c.currentTime;
    const notes=[523,659,784,1047,1319];
    notes.forEach((freq,i)=>{
      const delay=i*.09;
      const o=c.createOscillator(),g=c.createGain();
      o.type='triangle';o.frequency.value=freq;
      o.connect(g);g.connect(masterGainNode);
      g.gain.setValueAtTime(0,t+delay);
      g.gain.linearRampToValueAtTime(.28*MATCH_SFX_VOL,t+delay+.04);
      g.gain.setValueAtTime(.28*MATCH_SFX_VOL,t+delay+.15);
      g.gain.exponentialRampToValueAtTime(.001,t+delay+.55);
      o.start(t+delay);o.stop(t+delay+.6);
      const o2=c.createOscillator(),g2=c.createGain();
      o2.type='sine';o2.frequency.value=freq*1.5;
      o2.connect(g2);g2.connect(masterGainNode);
      g2.gain.setValueAtTime(0,t+delay+.02);
      g2.gain.linearRampToValueAtTime(.12*MATCH_SFX_VOL,t+delay+.06);
      g2.gain.exponentialRampToValueAtTime(.001,t+delay+.4);
      o2.start(t+delay+.02);o2.stop(t+delay+.5);
    });
  }catch(e){}
}

// ── Resume grid from saved state ──
function resumeMatchGrid(saved){
  const grid=document.getElementById('matchGrid');
  grid.innerHTML='';
  matchWrongPending=null;matchCardEls=[];matchFlipped=[];matchMatched=[];matchLocked=false;matchPairs=saved.pairs;

  document.getElementById('matchPairsDisplay').textContent=matchPairs+' / '+matchTotalPairs+' PAIRS';
  document.getElementById('matchProgressBar').style.width=(matchPairs/matchTotalPairs*100)+'%';

  const total=saved.cards.length;
  layoutMatchGrid(grid,total);

  const frag=document.createDocumentFragment();
  saved.cards.forEach((cardData,idx)=>{
    const card=document.createElement('div');
    card.className='match-card';
    card.dataset.pattern=cardData.pattern;
    card.dataset.idx=idx;
    const back=document.createElement('div');back.className='match-card-face match-card-back';back.innerHTML='<div class="mg-gal"><i></i></div>';
    const front=document.createElement('div');front.className='match-card-face match-card-front';
    const hue=Math.floor(Math.random()*60)+180;
    front.style.background=`linear-gradient(135deg,hsl(${hue},60%,8%),hsl(${hue+40},70%,12%))`;
    front.style.borderColor=`hsl(${hue},60%,30%)`;
    front.style.fontSize='var(--mcard-font,1.6rem)';
    fillMatchFace(front,cardData.pattern);
    card.appendChild(back);card.appendChild(front);
    if(cardData.matched){
      card.classList.add('flipped','matched');
      matchMatched.push(true);matchFlipped.push(false);
    } else {
      matchMatched.push(false);matchFlipped.push(false);
      card.addEventListener('click',()=>onMatchCardClick(idx));
    }
    frag.appendChild(card);
    matchCardEls.push(card);
  });
  grid.appendChild(frag);paintMatchFaces();
}

// Half the pairs are space & science pictures, half are alien buddies from your bunker
function matchDeck(n){
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  if(typeof MATCH_ICONS==='undefined')return shuffle([...new Set(MATCH_PATTERNS)]).slice(0,n);
  const owned=shuffle([...Array(Math.max(0,totalAliens)).keys()]),nb=Math.min(Math.floor(n/2),owned.length);
  const icons=shuffle(MATCH_ICONS.slice()).slice(0,n-nb).map(k=>'i:'+k);
  while(icons.length<n-nb)icons.push('i:'+MATCH_ICONS[icons.length%MATCH_ICONS.length]+'#'+icons.length); // never runs short
  return shuffle(owned.slice(0,nb).map(i=>'b:'+i).concat(icons));
}
// A card face: drawn picture for 'i:'/'b:' patterns, old emoji (saved boards from before) as text
function fillMatchFace(front,pattern){
  if(/^[ib]:/.test(pattern)&&typeof drawMatchFace==='function'){front.textContent='';const cv=document.createElement('canvas');cv.className='match-face-art';front.appendChild(cv);front._art=pattern.split('#')[0];}
  else front.textContent=pattern;
}
function paintMatchFaces(){requestAnimationFrame(()=>matchCardEls.forEach(c=>{const f=c.querySelector('.match-card-front'),cv=f&&f.querySelector('canvas');if(cv)drawMatchFace(cv,f._art);}));}
function buildMatchGrid(){
  const grid=document.getElementById('matchGrid');
  grid.innerHTML='';
  matchWrongPending=null;matchCardEls=[];matchFlipped=[];matchMatched=[];matchLocked=false;matchPairs=0;
  document.getElementById('matchPairsDisplay').textContent='0 / '+matchTotalPairs+' PAIRS';
  document.getElementById('matchProgressBar').style.width='0%';

  // Pick patterns for this level
  const pool=matchDeck(matchTotalPairs);
  const cards=[...pool,...pool].sort(()=>Math.random()-.5);

  // Grid cols: 4 pairs=8 cards=4×2, 5=10=5×2, 6=12=4×3, 7=14=7×2, 8=16=4×4...
  const total=cards.length;
  layoutMatchGrid(grid,total);

  const frag=document.createDocumentFragment();
  cards.forEach((pattern,idx)=>{
    const card=document.createElement('div');
    card.className='match-card';
    card.dataset.pattern=pattern;
    card.dataset.idx=idx;

    const back=document.createElement('div');
    back.className='match-card-face match-card-back';back.innerHTML='<div class="mg-gal"><i></i></div>';

    const front=document.createElement('div');
    front.className='match-card-face match-card-front';
    // Space themed gradient bg
    const hue=Math.floor(Math.random()*60)+180; // blue-purple range
    front.style.background=`linear-gradient(135deg,hsl(${hue},60%,8%),hsl(${hue+40},70%,12%))`;
    front.style.borderColor=`hsl(${hue},60%,30%)`;
    front.style.fontSize='var(--mcard-font,1.6rem)';
    fillMatchFace(front,pattern);

    card.appendChild(back);card.appendChild(front);
    card.addEventListener('click',()=>onMatchCardClick(idx));
    frag.appendChild(card);
    matchCardEls.push(card);
    matchFlipped.push(false);
    matchMatched.push(false);
  });
  grid.appendChild(frag);paintMatchFaces();
}

// A wrong pair stays visible until its timer ends, but tapping any card ends it right away (no waiting)
let matchWrongPending=null;
function matchSettleWrong(){
  if(!matchWrongPending)return;
  const w=matchWrongPending;matchWrongPending=null;clearTimeout(w.t);
  matchFlipped[w.a]=false;matchFlipped[w.b]=false;
  matchCardEls[w.a].classList.remove('flipped','wrong');
  matchCardEls[w.b].classList.remove('flipped','wrong');
  matchLocked=false;
}
function onMatchCardClick(idx){
  if(matchWrongPending)matchSettleWrong();
  if(matchLocked)return;
  if(matchFlipped[idx]||matchMatched[idx])return;
  if(matchTrial&&!matchTrialT0)matchTrialT0=performance.now();   // the clock starts on the first flip
  // cards currently face-up and not yet matched
  const up=[];
  for(let i=0;i<matchFlipped.length;i++)if(matchFlipped[i]&&!matchMatched[i])up.push(i);
  if(up.length>=2)return;

  matchFlipped[idx]=true;
  matchCardEls[idx].classList.add('flipped');
  up.push(idx);
  if(up.length===2){
    matchLocked=true;
    const a=up[0],b=up[1];
    if(matchCardEls[a].dataset.pattern===matchCardEls[b].dataset.pattern){
      playMatchDing();
      setTimeout(()=>{
        matchMatched[a]=true;matchMatched[b]=true;
        matchFlipped[a]=false;matchFlipped[b]=false;
        matchCardEls[a].classList.add('matched');
        matchCardEls[b].classList.add('matched');
        matchPairs++;
        document.getElementById('matchPairsDisplay').textContent=matchPairs+' / '+matchTotalPairs+' PAIRS';
        document.getElementById('matchProgressBar').style.width=(matchPairs/matchTotalPairs*100)+'%';
        matchLocked=false;
        if(matchPairs>=matchTotalPairs){if(matchTrial&&matchTrialT0)matchTrialSecs=(performance.now()-matchTrialT0)/1000;setTimeout(showMatchVictory,400);}
      },260);
    } else {
      matchCardEls[a].classList.add('wrong');
      matchCardEls[b].classList.add('wrong');
      matchWrongPending={a,b,t:setTimeout(matchSettleWrong,700)};
    }
  }
}

function showMatchVictory(){
  const el=document.getElementById('matchVictoryReward');
  if(matchTrial){
    const r=typeof matchTrialResult==='function'?matchTrialResult(matchCurrentLevel,matchTrialSecs):null;
    const par=typeof matchPar==='function'?matchPar(matchCurrentLevel).toFixed(1)+'s':'';
    el.innerHTML=(r?r.html:'TIME '+matchTrialSecs.toFixed(1)+'s')+'<br><span style="font-size:.78em;opacity:.75">'+matchTrialSecs.toFixed(1)+'s · PAR '+par+'</span>';
  }else{
    const rewardMult=matchRewardForLevel(matchCurrentLevel);
    el.textContent='PERMANENT ×'+rewardMult+' MULTIPLIER EARNED!';
  }
  document.getElementById('matchVictory').style.display='flex';
  matchSavedState=null; // clear saved progress on win
  playMatchFanfare();
}

document.getElementById('matchVictoryClose')&&document.getElementById('matchVictoryClose').addEventListener('click',()=>{
  // v0.2.237: a time trial only saves the crystal; it never re-awards the level's multiplier
  if(matchTrial){
    matchTrial=false;matchTrialT0=0;
    document.getElementById('matchingModal').style.display='none';
    updateMatchingBtn();renderUI();autoSave();
    showToast('Crystal saved! Beat your time for a better one.');
    return;
  }
  // Apply reward
  matchingMultiplier*=matchRewardForLevel(matchCurrentLevel);
  matchLevelsCompleted=matchCurrentLevel;
  matchIntroInfoStage=false;
  document.getElementById('matchingModal').style.display='none';
  showToast('🏆 ×'+matchRewardForLevel(matchCurrentLevel)+' multiplier added to your tap score!');
  updateMatchingBtn();
  renderUI();
  autoSave();
});

document.getElementById('matchCloseBtn')&&document.getElementById('matchCloseBtn').addEventListener('click',()=>{
  // v0.2.237: leaving a time trial just closes it (no mid-game save, no progress change)
  if(matchTrial){matchTrial=false;matchTrialT0=0;document.getElementById('matchingModal').style.display='none';return;}
  // Save mid-game progress
  if(matchIntroInfoStage){
    matchSavedState={level:0,totalPairs:matchPairsForLevel(0),pairs:matchPairsForLevel(0),infoStage:true,cards:[]};
    matchIntroInfoStage=false;
    autoSave();
    showToast('Progress saved — resume anytime!');
  } else if(matchPairs<matchTotalPairs){
    matchSavedState={
      level:matchCurrentLevel,
      totalPairs:matchTotalPairs,
      pairs:matchPairs,
      cards:matchCardEls.map((c,i)=>({pattern:c.dataset.pattern,flipped:matchFlipped[i],matched:matchMatched[i]}))
    };
    autoSave();
    showToast('Progress saved — resume anytime!');
  } else {
    matchSavedState=null;
  }
  document.getElementById('matchingModal').style.display='none';
});

// matchingGameBtn click handled dynamically in updateMatchingBtn via btn.onclick

// Starfield canvas: ONE loop (never stacks on re-open), ~30fps, stars drawn in 4 batched brightness groups
let matchStarsRAF=0,matchStarsData=null;
function initMatchStars(){
  const canvas=document.getElementById('matchStarsCanvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  const W=canvas.width=window.innerWidth,H=canvas.height=window.innerHeight;
  const n=Math.max(60,Math.min(140,Math.round(W*H/9000)));
  const stars=[];
  for(let i=0;i<n;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.5+.3,o:Math.random()*.8+.2,sp:Math.random()*.0012+.0004});
  matchStarsData=stars;
  if(matchStarsRAF)return; // loop already running, it picks up the new stars
  let last=0;
  const mm=document.getElementById('matchingModal');
  function draw(ts){
    if(mm.style.display==='none'||document.hidden){matchStarsRAF=0;return;}
    matchStarsRAF=requestAnimationFrame(draw);
    if(ts-last<33)return;last=ts;
    const cw=canvas.width,ch=canvas.height;
    ctx.clearRect(0,0,cw,ch);
    const groups=[[],[],[],[]];
    for(const s of matchStarsData){
      s.o+=s.sp;if(s.o>1||s.o<.15)s.sp*=-1;
      groups[Math.min(3,(s.o*4)|0)].push(s);
    }
    for(let g=0;g<4;g++){
      ctx.fillStyle='rgba(255,255,255,'+(0.25+g*0.22)+')';
      ctx.beginPath();
      for(const s of groups[g]){ctx.moveTo(s.x+s.r,s.y);ctx.arc(s.x,s.y,s.r,0,6.2832);}
      ctx.fill();
    }
  }
  matchStarsRAF=requestAnimationFrame(draw);
}
document.addEventListener('visibilitychange',()=>{
  const mm=document.getElementById('matchingModal');
  if(!document.hidden&&mm&&mm.style.display!=='none'&&!matchStarsRAF)initMatchStars();
});

// Pick the column count that gives the BIGGEST cards for the screen (3:4 cards), and size the grid to fit.
// Desktop: uses most of the window. Phone: same as before (narrow column).
function layoutMatchGrid(grid,total){
  grid.dataset.total=total;
  const desktop=document.body.classList.contains('desktop-mode');
  const gap=6,pad=24;
  // phone: measure the room that is really left under the header (iOS toolbars make innerHeight unreliable)
  let availW=desktop?Math.min(window.innerWidth*0.92,1500):Math.min(520,grid.parentElement?grid.parentElement.clientWidth||window.innerWidth:window.innerWidth);
  let availH=desktop?Math.max(240,window.innerHeight-150):window.innerHeight*0.72;
  if(!desktop){
    const mm=document.getElementById('matchingModal');
    if(mm&&mm.offsetHeight>0){
      const room=mm.getBoundingClientRect().bottom-grid.getBoundingClientRect().top-24;
      if(room>120)availH=Math.min(availH,room);
    }
  }
  let best={cols:4,w:0};
  for(let c=2;c<=12;c++){
    const r=Math.ceil(total/c);
    const wByW=(availW-pad-(c-1)*gap)/c;
    const wByH=((availH-(r-1)*gap)/r)*3/4;
    const w=Math.floor(Math.min(wByW,wByH));
    if(w>best.w)best={cols:c,w};
  }
  // desktop: with only a few cards, don't let them balloon to fill the window — cap the card size and
  // use the most compact (fewest columns) arrangement that still reaches that size
  let capped=false;
  if(desktop){
    const ds=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds'))||1;
    const cap=Math.round(190*Math.max(ds,.9));
    if(best.w>cap){
      let pick=null;
      for(let c=2;c<=12;c++){
        const r=Math.ceil(total/c);
        const w=Math.floor(Math.min((availW-pad-(c-1)*gap)/c,((availH-(r-1)*gap)/r)*3/4));
        if(w>=cap){pick=c;break;}
      }
      best={cols:pick||best.cols,w:cap};capped=true;
    }
  }
  const cols=best.cols;
  // v0.2.389 (Tyler): a last row with fewer cards sits in the MIDDLE. Every column is two half-columns (a card spans both), so
  //   the leftover row can start half a card in when it has to. Same card size as before.
  const half='repeat('+cols*2+','+(best.w-gap)/2+'px)',extra=total%cols;
  let cen=document.getElementById('matchCentre');if(!cen){cen=document.createElement('style');cen.id='matchCentre';document.head.appendChild(cen);}
  cen.textContent='#matchGrid>.match-card{grid-column:span 2;}'+(extra?'#matchGrid>.match-card:nth-child('+(total-extra+1)+'){grid-column:'+(cols-extra+1)+' / span 2;}':'');
  if(desktop&&capped){grid.style.gridTemplateColumns=half;grid.style.gridAutoRows='';grid.style.justifyContent='center';}
  else if(desktop){grid.style.gridTemplateColumns='repeat('+cols*2+',1fr)';grid.style.gridAutoRows='';grid.style.justifyContent='';}
  else{ // phone: fixed card size so cards can never balloon to full width
    grid.style.gridTemplateColumns=half;
    grid.style.gridAutoRows=Math.round(best.w*4/3)+'px';
    grid.style.justifyContent='center';
  }
  grid.style.gridTemplateRows='';
  grid.style.alignContent='start';
  grid.style.margin=capped?'0 auto':'';
  grid.style.maxWidth=desktop?Math.min(availW,cols*best.w+(cols-1)*gap+pad)+'px':'520px';
  const fs=desktop?Math.max(1,best.w/46):1; // emoji/text scale with the card size
  const base=total<=8?2:total<=16?1.6:total<=32?1.2:total<=60?.9:.7;
  grid.style.setProperty('--mcard-font',(desktop?Math.max(base,Math.min(4.2,best.w/38)):base)+'rem');
}

let matchResizeRAF=0;
addEventListener('resize',()=>{if(matchResizeRAF)return;matchResizeRAF=requestAnimationFrame(()=>{matchResizeRAF=0;const g=document.getElementById('matchGrid'),m=document.getElementById('matchingModal');if(g&&m&&m.style.display!=='none'&&g.dataset.total)layoutMatchGrid(g,parseInt(g.dataset.total));});});

// aliens also bounce over the matching game (max 10): flag the body while the game is open and refresh the on-screen set
(function(){
  const mm=document.getElementById('matchingModal');if(!mm)return;
  let was=false;
  const upd=()=>{
    const open=mm.style.display!=='none'&&mm.style.display!=='';
    if(open===was)return;was=open;
    document.body.classList.toggle('match-open',open);
    if(typeof syncBouncers==='function')syncBouncers(false);
  };
  new MutationObserver(upd).observe(mm,{attributes:true,attributeFilter:['style']});
})();

// card sizes change with the window: repaint the drawn faces to stay crisp
let _mfT=0;addEventListener('resize',()=>{clearTimeout(_mfT);_mfT=setTimeout(()=>{if(matchCardEls.length&&document.body.classList.contains('match-open'))paintMatchFaces();},200);});

// ── Buddies over the cards: ON / OFF (v0.2.181) ──
// The buddies float over the matching game on purpose, but with lots of them it gets busy. The header button hides them
// while you play (the cards' own buddy art is unaffected). Remembered on this device.
(function(){
  const btn=document.getElementById('matchBuddyBtn');if(!btn)return;
  // v0.2.235: buddies are ON by default again. A new key is used, so an old "hide" from a past session no longer sticks.
  let on=true;try{on=localStorage.getItem('ab2_matchBuddiesOn')!=='0';}catch(e){}
  function paint(){document.body.classList.toggle('match-hide-buddies',!on);btn.textContent=on?'BUDDIES ON':'BUDDIES OFF';
    btn.setAttribute('aria-pressed',on?'true':'false');btn.style.color=on?'#33aa66':'#664444';btn.style.borderColor=on?'#1a3a2a':'#3a1a1a';}
  btn.addEventListener('click',()=>{on=!on;try{localStorage.setItem('ab2_matchBuddiesOn',on?'1':'0');}catch(e){}paint();});
  paint();

  // ── music: pause the sequencer while you play (v0.2.235) ──
  // (the sequencer loop keeps going under the matching game; this turns it off until you press PLAY)
  const music=document.createElement('button');music.id='matchMusicBtn';music.type='button';
  music.style.cssText="font-family:'Bebas Neue',sans-serif;font-size:1rem;letter-spacing:.1em;padding:.45rem .6rem;border-radius:10px;border:1px solid #1a3a2a;background:transparent;color:#33aa66;cursor:pointer;touch-action:manipulation;";
  btn.parentElement.insertBefore(music,btn.nextSibling);
  const hasSeq=()=>typeof drum!=='undefined'&&drum.seqTracks>=1;
  function paintMusic(){
    if(!hasSeq()){music.style.display='none';return;}
    music.style.display='';
    const playing=typeof seqPlaying!=='undefined'&&seqPlaying;
    music.textContent=playing?'PAUSE':'PLAY';
    music.title=playing?'Pause the sequencer music while you play':'Start the sequencer music again';
    music.setAttribute('aria-pressed',playing?'true':'false');
    music.style.color=playing?'#33aa66':'#335533';
  }
  music.addEventListener('click',()=>{
    if(!hasSeq())return;
    try{if(typeof seqPlaying!=='undefined'&&seqPlaying){stopSeq();}else{if(typeof getCtx==='function')getCtx();startSeq();}}catch(e){}
    setTimeout(paintMusic,30);
  });
  paintMusic();
  const modal=document.getElementById('matchingModal');
  if(modal)new MutationObserver(()=>{if(getComputedStyle(modal).display!=='none')paintMusic();}).observe(modal,{attributes:true,attributeFilter:['style']});
  const pp=document.getElementById('seqPlayPauseBtn');if(pp)pp.addEventListener('click',()=>setTimeout(paintMusic,30));
})();
