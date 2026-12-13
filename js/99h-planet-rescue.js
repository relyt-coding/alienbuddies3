// ════════════════════════════════════════════════════════════════════════
//  PLANET RESCUE (v0.2.377, Tyler: "let's build them all")
//  Every continent you unlock on the Planet Atlas (Quad Sun II) has an alien buddy hiding on it. Owning the continent
//  is not enough: you rescue its buddy with a short music game, and that buddy hatches into your bunker (free).
//  Each planet has its own game, so each world feels different and teaches something:
//    Mantra  → ECHO        the buddy sings a phrase on the continent's sounds, you play it back (listening, memory)
//    Hyphae  → FIX THE BEAT the buddy is stuck in a broken loop: fill in the ghost steps (sequencing)
//    Timbra  → TUNE IN     turn the dial until your tone matches the buddy's call, three notes = a chord (pitch)
//    Alloy   → WARM IT UP  play the continent's sounds in time with the pulse to hatch its egg (steady time)
//    808     → FIX THE BEAT (more tracks, faster)
//    Zephyr  → ECHO        (longer phrases, all four sounds)
//  Later continents on a planet and later planets are harder (`diff` 0..1). Following Tyler's rules for rhythm games:
//  nothing is ever judged out loud, the beat never stops, a wrong answer just means "again". Every sound also has a
//  visual (pads light, waves line up, the egg glows) because Tyler plays muted.
//  Where it shows: an owned continent with a buddy still out there gets a pulsing signal on the skill-tree map
//  (drawn through js/99c's `stDrawExtras` hook) and a RESCUE button on its card (js/20 openStDetail is wrapped).
//  Saved: `planetRescued` {cont_id: 1 home | 'wait' rescued but the bunker is full} (js/06 + js/02).
//  The rescued buddy keeps a planet look (`alienData[i].look`), the continent's first sound (`.snd`) and `.planet`.
//  Hooks: openPlanetRescue(contId), window.__pr (test).
// ════════════════════════════════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id),TAU=Math.PI*2;
  const ORDER=['planet_mantra','planet_hyphae','planet_timbra','planet_alloy','planet_808','planet_zephyr'];
  const GAME={planet_mantra:'echo',planet_hyphae:'beat',planet_timbra:'tune',planet_alloy:'warm',planet_808:'beat',planet_zephyr:'echo'};
  const GNAME={echo:'ECHO',beat:'FIX THE BEAT',tune:'TUNE IN',warm:'WARM IT UP'};
  // a short cue for each game (new mechanic, so one line is allowed)
  const GHINT={echo:'Listen, then play it back',beat:'Fill in the ghost steps',tune:'Turn the dial until the waves match',warm:'Tap along with the pulse'};
  const LOOK={   // body colours per continent + shared parts, from each planet's colours (js/35 PLANET_LOOK)
    planet_mantra:{bodies:['#4fd8e0','#2fb3c6','#8ff0f6','#1b9fb0'],eye:'#04202e',mouth:'#ffd23f',stem:'#e8fbff',tip:'#ffe14d',foot:'#147080',fx:['#ffffff','#8ff0f6','#7ff0e6']},
    planet_hyphae:{bodies:['#c46ad8','#e08ad0','#9a4ab8','#f0a4e4','#b05ac0','#d87ab8'],eye:'#170820',mouth:'#9dff3f',stem:'#ffe6f6',tip:'#ff9ad5',foot:'#5a2070',fx:['#ffd6f4','#ff9ad5','#c46ad8']},
    planet_timbra:{bodies:['#8fbf4a','#a8d060','#6f9a3a','#c0d880','#7fa848'],eye:'#141a06',mouth:'#ff8a3d',stem:'#e8d8a8',tip:'#cfe08a',foot:'#7a5230',fx:['#f4ffd0','#bfff8a','#8fbf4a']},
    planet_alloy:{bodies:['#aab6c8','#c8d2e0','#8a98ae','#e0e8f2','#9aa8bc'],eye:'#10151e',mouth:'#3fe6ff',stem:'#eef4fb',tip:'#9fe6ff',foot:'#4a5568',fx:['#ffffff','#9fe6ff','#c8d2e0']},
    planet_808:{bodies:['#ff6a4a','#e84a3a','#ff8a5a','#ffa06a','#d83a2a'],eye:'#240604',mouth:'#ffe14d',stem:'#ffc27a',tip:'#ffe14d',foot:'#5a1a10',fx:['#ffe6b0','#ff8a4a','#ff4a2a']},
    planet_zephyr:{bodies:['#8ec8f0','#b0dcf8','#6aaee0','#d0ecff','#7ab8e8'],eye:'#081c30',mouth:'#ff9ad5',stem:'#ffffff',tip:'#d8f4ff',foot:'#2f6fa8',fx:['#ffffff','#d8f4ff','#8ec8f0']},
  };
  const PAD_COLS=['#ff5f8f','#ffd23f','#3fe6ff','#9dff3f'];
  const save=()=>{if(typeof autoSave==='function')autoSave();};
  const toast=m=>{if(typeof showToast==='function')showToast(m);};
  const R=()=>(typeof planetRescued!=='undefined'&&planetRescued)?planetRescued:(window.planetRescued={});
  const owned=id=>typeof unlockedSkills!=='undefined'&&!!unlockedSkills[id];

  // ── the continents and what they carry ──
  function contsOf(pid){return(typeof SKILL_TREE_NODES!=='undefined'?SKILL_TREE_NODES:[]).filter(n=>/^cont_/.test(n.id)&&n.requires&&n.requires[0]===pid);}
  function info(cid){
    const n=typeof SKILL_MAP!=='undefined'&&SKILL_MAP[cid];if(!n||!/^cont_/.test(cid))return null;
    const pid=n.requires&&n.requires[0];const pi=ORDER.indexOf(pid);if(pi<0||!GAME[pid])return null;
    const list=contsOf(pid),ci=Math.max(0,list.findIndex(c=>c.id===cid));
    const snds=(n.sounds||[]).filter(s=>typeof SOUND_MAP!=='undefined'&&SOUND_MAP[s]);
    const name=String(n.name||cid).replace(/^Continent:\s*/,'');
    const diff=Math.min(1,(pi/(ORDER.length-1))*.7+(list.length>1?ci/(list.length-1):0)*.3);
    return{id:cid,node:n,pid,pi,ci,game:GAME[pid],snds,name,diff};
  }
  function lookFor(I){
    const L=LOOK[I.pid];return{name:I.name.toUpperCase(),body:L.bodies[I.ci%L.bodies.length],eye:L.eye,mouth:L.mouth,stem:L.stem,tip:L.tip,foot:L.foot,
      fx:{sheen:L.fx,spark:'#ffffff',ring:L.fx[1]}};
  }
  const waiting=cid=>{const I=info(cid);return !!I&&owned(cid)&&!R()[cid]&&I.snds.length>0;};
  function waitingList(){return(typeof SKILL_TREE_NODES!=='undefined'?SKILL_TREE_NODES:[]).filter(n=>/^cont_/.test(n.id)&&waiting(n.id)).map(n=>n.id);}
  window.planetRescueWaiting=waitingList;

  // ── a rescued buddy comes home (free; the hatch screen celebrates it) ──
  function room(){try{return totalAliens<(typeof bunkerCapacity==='function'?bunkerCapacity():BUNKER_SIZE);}catch(e){return false;}}
  function bringHome(cid){
    const I=info(cid);if(!I)return false;
    if(!room()){R()[cid]='wait';save();return false;}
    const i=totalAliens;totalAliens++;
    while(alienData.length<totalAliens)alienData.push({name:'',color:''});
    const a=alienData[i];
    if(typeof buddyPickFor==='function'&&!a.base)a.base=buddyPickFor(i);
    a.look=lookFor(I);a.snd=I.snds[0];a.planet=cid;a.name=I.name.toUpperCase().slice(0,12);
    try{a.color=getAlienColor(i);}catch(e){}
    if(typeof bunkerAssign==='function')bunkerAssign(i);
    R()[cid]=1;
    window._hatchingIdx=i;try{bouncerOnNewAlien();}catch(e){}window._hatchingIdx=null;
    try{if(typeof viewingBunker!=='undefined'&&typeof bunkerOf==='function')viewingBunker=bunkerOf(i);}catch(e){}
    if(typeof openEggReveal==='function')setTimeout(()=>openEggReveal(i),150);
    try{if(typeof renderUI==='function')renderUI();if(typeof updateMatchingBtn==='function')updateMatchingBtn();}catch(e){}
    save();return true;
  }
  // buddies rescued while the bunker was full come home on their own as soon as there is room
  setInterval(()=>{
    const r=R();for(const k in r){if(r[k]==='wait'&&room()&&document.body.classList.contains('game-active')&&!document.body.classList.contains('pr-open')){bringHome(k);break;}}},4000);

  // ── audio helpers ──
  const ctx=()=>{try{return getCtx();}catch(e){return null;}};
  const now=()=>{const c=ctx();return c?c.currentTime:performance.now()/1000;};
  function snd(id,vel,when){try{if(typeof playSound==='function')playSound(id,vel==null?1:vel,when);}catch(e){}}
  let seqWasOn=false;

  // ── the window ──
  const css=document.createElement('style');
  css.textContent=`
#prView{position:fixed;top:0;right:0;bottom:0;left:0;z-index:380;display:none;flex-direction:column;background-color:#04060d;background-image:radial-gradient(ellipse at 50% 30%,var(--pr-glow,#123) 0%,#04060d 70%);
  color:#e8f0ff;font-family:'Bebas Neue',sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none;}
#prView.on{display:flex;}
#prView .pr-top{display:flex;align-items:center;gap:.8rem;padding:max(12px,env(safe-area-inset-top,0px)) 14px 6px;}
#prView .pr-back{font-family:inherit;font-size:1.15rem;letter-spacing:.12em;color:#e8ff3a;background:#14161d;border:1px solid #3a3f4a;border-radius:10px;padding:.35rem .9rem;cursor:pointer;}
#prView .pr-ttl{flex:1;min-width:0;}
#prView .pr-ttl b{display:block;font-weight:400;font-size:1.45rem;letter-spacing:.14em;color:var(--pr-acc,#7dffc2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#prView .pr-ttl i{display:block;font-style:normal;font-size:.95rem;letter-spacing:.16em;color:#8a96b8;}
#prView .pr-pips{display:flex;gap:6px;}
#prView .pr-pips span{width:14px;height:14px;border-radius:50%;border:2px solid var(--pr-acc,#7dffc2);opacity:.55;}
#prView .pr-pips span.on{background:var(--pr-acc,#7dffc2);opacity:1;box-shadow:0 0 10px var(--pr-acc,#7dffc2);}
#prView .pr-stage{flex:1;min-height:0;position:relative;}
#prView canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;}
#prView .pr-cue{text-align:center;font-size:1.25rem;letter-spacing:.2em;color:#c8d4f0;min-height:1.6rem;padding:2px 10px;}
#prView .pr-ctl{max-width:760px;width:100%;margin:0 auto;box-sizing:border-box;padding:8px 14px max(16px,env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;align-items:stretch;}
#prView .pr-pads{display:grid;gap:10px;grid-template-columns:repeat(var(--n,4),1fr);}
#prView .pr-pad{height:clamp(64px,13vh,110px);border-radius:16px;border:2px solid var(--c);background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(0,0,0,.25)),#0c0f1a;
  color:var(--c);font-family:inherit;font-size:clamp(.85rem,3.4vw,1.05rem);letter-spacing:.08em;cursor:pointer;padding:6px;line-height:1.1;transition:transform .06s,box-shadow .12s,background .12s;}
#prView .pr-pad.lit{background:var(--c);color:#0a0c14;box-shadow:0 0 26px var(--c);transform:scale(.97);}
#prView .pr-pad.ok{box-shadow:0 0 0 3px #fff inset,0 0 22px var(--c);}
#prView .pr-pad.off{opacity:.45;}
#prView .pr-grid{display:grid;gap:5px;}
#prView .pr-row{display:grid;grid-template-columns:clamp(70px,22vw,130px) repeat(var(--s,8),1fr);gap:5px;align-items:center;}
#prView .pr-lab{font-size:clamp(.75rem,3vw,.95rem);letter-spacing:.06em;color:var(--c);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#prView .pr-cell{aspect-ratio:1;max-height:46px;border-radius:8px;border:2px solid rgba(255,255,255,.1);background:#0c0f1a;cursor:pointer;padding:0;}
#prView .pr-cell.ghost{border:2px dashed var(--c);}
#prView .pr-cell.on{background:var(--c);border-color:var(--c);box-shadow:0 0 10px var(--c);}
#prView .pr-cell.head{outline:2px solid rgba(255,255,255,.55);outline-offset:1px;}
#prView .pr-dial{width:100%;height:56px;-webkit-appearance:none;appearance:none;background:transparent;}
#prView .pr-dial::-webkit-slider-runnable-track{height:14px;border-radius:7px;background:linear-gradient(90deg,#1d2440,#3a4570,#1d2440);}
#prView .pr-dial::-webkit-slider-thumb{-webkit-appearance:none;width:44px;height:44px;margin-top:-15px;border-radius:50%;background:var(--pr-acc,#7dffc2);border:3px solid #fff;box-shadow:0 0 16px var(--pr-acc,#7dffc2);}
#prView .pr-dial::-moz-range-track{height:14px;border-radius:7px;background:#2a3358;}
#prView .pr-dial::-moz-range-thumb{width:40px;height:40px;border-radius:50%;background:var(--pr-acc,#7dffc2);border:3px solid #fff;}
#prView .pr-btn{font-family:inherit;font-size:1.2rem;letter-spacing:.14em;padding:.6rem 1rem;border-radius:12px;border:1px solid var(--pr-acc,#7dffc2);
  background:rgba(10,20,30,.8);color:var(--pr-acc,#7dffc2);cursor:pointer;}
body.pr-open .gem-fly{display:none!important;}
#stRescueBtn{font-family:'Bebas Neue',sans-serif;font-size:1.1rem;letter-spacing:.12em;padding:.55rem .8rem;border-radius:10px;cursor:pointer;
  border:1px solid #7dffc2;background:linear-gradient(180deg,#0f2a22,#08160f);color:#7dffc2;box-shadow:0 0 14px -3px rgba(125,255,194,.7);animation:prBtn 1.6s ease-in-out infinite;}
#stRescueBtn.done{animation:none;opacity:.6;cursor:default;box-shadow:none;}
@keyframes prBtn{50%{box-shadow:0 0 22px 0 rgba(125,255,194,.85);}}
`;
  document.head.appendChild(css);
  let V=null,cv=null,g=null,raf=0,G=null,W=0,H=0,DPR=1;
  function build(){
    if(V)return;
    V=document.createElement('div');V.id='prView';
    V.innerHTML='<div class="pr-top"><button type="button" class="pr-back">‹ BACK</button><div class="pr-ttl"><b></b><i></i></div><div class="pr-pips"></div></div>'+
      '<div class="pr-stage"><canvas></canvas></div><div class="pr-cue"></div><div class="pr-ctl"></div>';
    document.body.appendChild(V);
    cv=V.querySelector('canvas');g=cv.getContext('2d');
    V.querySelector('.pr-back').addEventListener('click',close);
  }
  const ctl=()=>V.querySelector('.pr-ctl');
  const cue=t=>{const c=V&&V.querySelector('.pr-cue');if(c&&c.textContent!==t)c.textContent=t;};
  function pips(n,done){const p=V.querySelector('.pr-pips');p.innerHTML='';for(let k=0;k<n;k++){const s=document.createElement('span');if(k<done)s.className='on';p.appendChild(s);}}
  function size(){const r=cv.getBoundingClientRect();DPR=Math.min(window.devicePixelRatio||1,2);W=Math.max(10,r.width);H=Math.max(10,r.height);
    const w=Math.round(W*DPR),h=Math.round(H*DPR);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}}

  // ── drawing helpers ──
  let sing=0,hop=0,shake=0,near=0;   // the buddy: singing mouth, hop, "no" shake, how close it has come (0..1)
  function drawBuddyAt(x,y,sz,t,alpha){
    if(!G)return;g.save();g.globalAlpha=alpha==null?1:alpha;
    const hx=Math.sin(t*28)*shake*10,hy=-Math.abs(Math.sin(t*9))*hop*sz*.18;
    try{drawBuddy(g,x+hx,y+hy,sz,{look:G.lookB,view:'turn',angle:Math.sin(t*1.3)*14,t,lite:true,antenna:1,A:null,sing:sing});}
    catch(e){g.fillStyle=G.look.body;g.beginPath();g.arc(x,y,sz*.4,0,TAU);g.fill();}
    g.restore();
  }
  function bg(t){
    g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
    // the planet's horizon
    const L=LOOK[G.I.pid],hy=H*.86;
    const gr=g.createRadialGradient(W/2,hy+W*1.2,W*1.1,W/2,hy+W*1.2,W*1.3);gr.addColorStop(0,L.bodies[0]);gr.addColorStop(1,'rgba(0,0,0,0)');
    g.globalAlpha=.35;g.fillStyle=gr;g.fillRect(0,0,W,H);g.globalAlpha=1;
    g.fillStyle='#070a14';g.beginPath();g.ellipse(W/2,hy+W*1.2,W*1.2,W*1.2,0,0,TAU);g.fill();
    g.strokeStyle=L.fx[1];g.globalAlpha=.6;g.lineWidth=2;g.beginPath();g.ellipse(W/2,hy+W*1.2,W*1.2,W*1.2,0,Math.PI*1.25,Math.PI*1.75);g.stroke();g.globalAlpha=1;
    // slow stars
    for(let k=0;k<40;k++){const x=(k*97.3+t*4*(k%3+1))%W,y=((k*53.7)%(H*.7));g.fillStyle='rgba(255,255,255,'+(.2+.3*((k*7)%5)/5)+')';g.fillRect(x,y,1.5,1.5);}
  }

  // ════════ GAME 1: ECHO ════════
  function echoGame(){
    const I=G.I,d=I.diff,nP=Math.min(I.snds.length,d<.3?3:4),rounds=3,beat=.62-.18*d;
    const lens=[3,4,5].map(x=>x+Math.round(d*1.5));
    let round=0,phrase=[],pos=0,mode='listen',t0=0,lit=[],litUntil=[];
    const box=ctl();box.innerHTML='<div class="pr-pads" style="--n:'+nP+'"></div>';
    const pads=[];for(let k=0;k<nP;k++){const b=document.createElement('button');b.type='button';b.className='pr-pad';b.style.setProperty('--c',PAD_COLS[k]);
      b.textContent=(SOUND_MAP[I.snds[k]]&&SOUND_MAP[I.snds[k]].name)||I.snds[k];b.addEventListener('pointerdown',e=>{e.preventDefault();press(k);});box.firstChild.appendChild(b);pads.push(b);}
    function flash(k,ms,cls){const b=pads[k];if(!b)return;b.classList.add(cls||'lit');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove(cls||'lit'),ms);}
    function newPhrase(){const L=lens[round];phrase=[];for(let k=0;k<L;k++){let p;do{p=Math.floor(Math.random()*nP);}while(k>1&&p===phrase[k-1]&&p===phrase[k-2]);phrase.push(p);}}
    function sing_(){mode='listen';pos=0;pads.forEach(b=>b.classList.add('off'));cue('LISTEN');
      const c=now()+.45;phrase.forEach((p,k)=>{const at=c+k*beat;snd(I.snds[p],1,at);
        setTimeout(()=>{if(!G||G.kind!=='echo')return;flash(p,beat*800);sing=1;setTimeout(()=>sing=0,beat*600);},(at-now())*1000);});
      setTimeout(()=>{if(!G||G.kind!=='echo')return;mode='you';pads.forEach(b=>b.classList.remove('off'));cue('YOUR TURN');},(.45+phrase.length*beat+.15)*1000);}
    function press(k){
      if(mode!=='you'){snd(I.snds[k],.6);flash(k,160);return;}
      snd(I.snds[k],1);flash(k,220);
      if(k===phrase[pos]){pos++;hop=.5;setTimeout(()=>hop=0,180);
        if(pos>=phrase.length){mode='wait';round++;near=round/rounds;pips(rounds,round);hop=1;setTimeout(()=>hop=0,500);cue('');
          if(round>=rounds){setTimeout(win,900);return;}
          setTimeout(()=>{newPhrase();sing_();},1100);}
      }else{mode='wait';shake=1;setTimeout(()=>shake=0,420);cue('AGAIN');setTimeout(sing_,1000);}
    }
    G.key=k=>{if(k>=0&&k<nP)press(k);};G.dbg=()=>({phrase,pos,mode,round});
    G.draw=t=>{bg(t);const s=Math.min(W,H)*(.32+.3*near);drawBuddyAt(W/2,H*.52,s,t);
      // notes rising while it sings
      if(sing>0){g.fillStyle=G.look.body;g.font='bold '+(s*.22).toFixed(0)+'px sans-serif';g.textAlign='center';g.globalAlpha=.8;g.fillText('♪',W/2+s*.45,H*.52-s*.55-(t*40%20));g.globalAlpha=1;}};
    pips(rounds,0);newPhrase();setTimeout(sing_,700);
  }

  // ════════ GAME 2: FIX THE BEAT ════════
  function beatGame(){
    const I=G.I,d=I.diff,rounds=2;let round=0;
    const steps=8,bpm=96+Math.round(d*24),stepT=60/bpm/2;
    let tracks=0,target=[],mine=[],head=-1,timer=0,nextT=0,sIdx=0,solved=false;
    const box=ctl();
    function make(){
      tracks=Math.min(I.snds.length,(d<.45?2:3)+round);
      const T=[[0,4],[0,3,4],[0,5],[0,2,4,6],[0,3,6]],S=[[2,6],[4],[2,5],[6],[2,6,7]],H8=[[1,3,5,7],[0,2,4,6],[1,2,5,6],[3,7],[1,5]];
      const pick=a=>a[Math.floor(Math.random()*a.length)].slice();
      target=[];for(let r=0;r<tracks;r++){const set=r===0?pick(T):r===1?pick(S):pick(H8);const row=Array(steps).fill(0);set.forEach(s=>row[s]=1);target.push(row);}
      // the first row starts half filled in, so you can hear where it's going
      mine=target.map((row,r)=>row.map((v,s)=>r===0&&v&&s===0?1:0));
      solved=false;render();
    }
    let cells=[];
    function render(){
      box.innerHTML='';const grid=document.createElement('div');grid.className='pr-grid';cells=[];
      for(let r=0;r<tracks;r++){const row=document.createElement('div');row.className='pr-row';row.style.setProperty('--s',steps);row.style.setProperty('--c',PAD_COLS[r]);
        const lab=document.createElement('div');lab.className='pr-lab';lab.textContent=(SOUND_MAP[I.snds[r]]&&SOUND_MAP[I.snds[r]].name)||I.snds[r];row.appendChild(lab);
        cells[r]=[];for(let s=0;s<steps;s++){const c=document.createElement('button');c.type='button';c.className='pr-cell';
          c.addEventListener('pointerdown',e=>{e.preventDefault();if(solved)return;mine[r][s]=mine[r][s]?0:1;if(mine[r][s])snd(I.snds[r],.8);paint();check();});
          row.appendChild(c);cells[r][s]=c;}
        grid.appendChild(row);}
      box.appendChild(grid);paint();
    }
    function paint(){for(let r=0;r<tracks;r++)for(let s=0;s<steps;s++){const c=cells[r][s];c.classList.toggle('ghost',!!target[r][s]&&!mine[r][s]);c.classList.toggle('on',!!mine[r][s]);c.classList.toggle('head',s===head);}}
    function check(){if(solved)return;for(let r=0;r<tracks;r++)for(let s=0;s<steps;s++)if(!!mine[r][s]!==!!target[r][s])return;
      solved=true;round++;near=round/rounds;pips(rounds,round);cue('');hop=1;
      setTimeout(()=>{hop=0;if(!G||G.kind!=='beat')return;if(round>=rounds){win();return;}make();},2200);}
    function tick(){
      if(!G||G.kind!=='beat')return;
      const c=now();if(!nextT||nextT<c-.2)nextT=c+.05;
      while(nextT<c+.12){const s=sIdx%steps,at=nextT;let any=0;
        for(let r=0;r<tracks;r++)if(mine[r]&&mine[r][s]){snd(I.snds[r],r===0?1:.75,at);any=1;}
        setTimeout(()=>{head=s;if(cells.length)paint();if(any){sing=1;hop=Math.max(hop,.45);setTimeout(()=>{sing=0;if(!solved)hop=0;},stepT*700);}},Math.max(0,(at-now())*1000));
        sIdx++;nextT+=stepT;}
      timer=setTimeout(tick,25);
    }
    G.stop=()=>clearTimeout(timer);
    G.draw=t=>{bg(t);const filled=target.reduce((a,row,r)=>a+row.reduce((b,v,s)=>b+(v&&mine[r]&&mine[r][s]?1:0),0),0),all=target.reduce((a,row)=>a+row.reduce((b,v)=>b+v,0),0)||1;
      const s=Math.min(W,H)*(.36+.22*near);
      // the loop's cage: bars that fade as the beat comes together
      const k=solved?1:filled/all;drawBuddyAt(W/2,H*.55,s,t);
      if(k<1){g.save();g.strokeStyle='rgba(180,200,255,'+(.75*(1-k)).toFixed(2)+')';g.lineWidth=4;const n=7,w=s*1.15;
        for(let b=0;b<n;b++){const x=W/2-w/2+b*w/(n-1);g.beginPath();g.moveTo(x,H*.55-s*.62);g.lineTo(x,H*.55+s*.5);g.stroke();}
        g.beginPath();g.ellipse(W/2,H*.55-s*.62,w/2,s*.08,0,0,TAU);g.stroke();g.restore();}
    };
    G.key=k=>{};G.dbg=()=>({target,mine,round,cells});
    pips(rounds,0);make();tick();
  }

  // ════════ GAME 3: TUNE IN ════════
  function tuneGame(){
    const I=G.I,d=I.diff,rounds=3,tolC=32-14*d;
    const roots=[220,246.94,261.63,196],root=roots[I.ci%roots.length];
    const chord=[0,4,7].map(x=>root*Math.pow(2,x/12));   // a major chord: root, third, fifth
    let round=0,lock=0,cur=0,osc=null,og=null,lastHum=0,locked=[];
    const box=ctl();
    box.innerHTML='<input class="pr-dial" type="range" min="0" max="1000" step="1"><button type="button" class="pr-btn">HEAR THE CALL</button>';
    const dial=box.querySelector('.pr-dial'),hear=box.querySelector('.pr-btn');
    const lo=()=>chord[round]/Math.pow(2,9/12),hi=()=>chord[round]*Math.pow(2,9/12);
    const fOf=v=>lo()*Math.pow(hi()/lo(),v/1000);
    function setStart(){let v;do{v=Math.random()*1000;}while(Math.abs(v-vOf(chord[round]))<260);dial.value=Math.round(v);cur=fOf(+dial.value);lock=0;}
    const vOf=f=>1000*Math.log(f/lo())/Math.log(hi()/lo());
    function tone(on){const c=ctx();if(!c)return;
      if(on&&!osc){osc=c.createOscillator();og=c.createGain();osc.type='triangle';osc.frequency.value=cur;og.gain.value=0;og.gain.setTargetAtTime(.16,c.currentTime,.03);
        osc.connect(og);og.connect(typeof masterGainNode!=='undefined'&&masterGainNode?masterGainNode:c.destination);osc.start();}
      if(!on&&osc){const o=osc,gg=og;osc=null;og=null;try{gg.gain.setTargetAtTime(0,c.currentTime,.04);o.stop(c.currentTime+.3);}catch(e){}}}
    function hum(f,len){const c=ctx();if(!c)return;const o=c.createOscillator(),gg=c.createGain(),t=c.currentTime;o.type='sine';o.frequency.value=f;
      gg.gain.setValueAtTime(0,t);gg.gain.linearRampToValueAtTime(.18,t+.05);gg.gain.setTargetAtTime(0,t+len,.12);
      o.connect(gg);gg.connect(typeof masterGainNode!=='undefined'&&masterGainNode?masterGainNode:c.destination);o.start(t);o.stop(t+len+.6);
      sing=1;setTimeout(()=>sing=0,len*1000);}
    dial.addEventListener('input',()=>{cur=fOf(+dial.value);if(osc)try{osc.frequency.setTargetAtTime(cur,ctx().currentTime,.02);}catch(e){}});
    dial.addEventListener('pointerdown',()=>tone(true));
    ['pointerup','pointercancel','blur'].forEach(ev=>dial.addEventListener(ev,()=>tone(false)));
    hear.addEventListener('click',()=>{hum(chord[round],.9);lastHum=performance.now();});
    G.stop=()=>tone(false);G.dbg=()=>({round,lock,cur,f:chord[round],v:vOf(chord[round]),dial});
    G.key=k=>{if(k===-1){dial.value=Math.max(0,+dial.value-12);dial.dispatchEvent(new Event('input'));}if(k===-2){dial.value=Math.min(1000,+dial.value+12);dial.dispatchEvent(new Event('input'));}};
    let lastT=performance.now();
    G.draw=t=>{bg(t);const ms=performance.now(),dt=Math.min(.1,(ms-lastT)/1000);lastT=ms;
      if(round>=rounds){drawBuddyAt(W/2,H*.5,Math.min(W,H)*.6,t);return;}
      const cents=1200*Math.log2(cur/chord[round]),off=Math.min(1,Math.abs(cents)/400);
      if(Math.abs(cents)<tolC){lock=Math.min(1,lock+dt/1.1);}else lock=Math.max(0,lock-dt*1.5);
      if(lock>=1){locked.push(chord[round]);round++;near=round/rounds;pips(rounds,round);hop=1;setTimeout(()=>hop=0,500);tone(false);
        // play the chord so far: you are building it note by note
        locked.forEach((f,k)=>setTimeout(()=>hum(f,1.1-k*.15),k*180));
        if(round>=rounds){cue('');setTimeout(win,1600);return;}
        setTimeout(()=>{if(G&&G.kind==='tune'){setStart();hum(chord[round],.9);}},1300);lock=0;return;}
      if(ms-lastHum>4200){lastHum=ms;hum(chord[round],.7);}
      // two waves: the buddy's call (its colour) and yours (white); they lie on top of each other when you're in tune
      const midY=H*.3,amp=Math.min(H*.09,40),bx=W*.08,bw=W*.84,base=6;
      const wave=(f,col,lw,ph)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();for(let x=0;x<=bw;x+=3){const y=midY+Math.sin((x/bw)*TAU*base*(f/chord[round])+ph)*amp;x?g.lineTo(bx+x,y):g.moveTo(bx+x,y);}g.stroke();};
      g.save();g.globalAlpha=.9;wave(chord[round],G.look.body,6,t*3);wave(cur,'#ffffff',2.5,t*3);g.restore();
      // static over the signal: thin scan lines that clear as you get close (no dots)
      g.save();g.globalAlpha=off*.55;g.fillStyle='#c8d4ff';for(let k=0;k<26;k++){const y=midY-amp*1.6+Math.random()*amp*3.2;g.fillRect(bx+Math.random()*bw*.6,y,bw*(.1+Math.random()*.4),1.2);}g.restore();
      // the lock ring around the buddy
      const s=Math.min(W,H)*(.3+.2*near),by=H*.66;drawBuddyAt(W/2,by,s,t,.4+.6*(1-off));
      g.strokeStyle=G.look.body;g.lineWidth=5;g.globalAlpha=.9;g.beginPath();g.arc(W/2,by-s*.08,s*.62,-Math.PI/2,-Math.PI/2+TAU*lock);g.stroke();g.globalAlpha=1;
      cue(Math.abs(cents)<tolC?'HOLD IT…':cents<0?'HIGHER ›':'‹ LOWER');};
    pips(rounds,0);setStart();setTimeout(()=>hum(chord[0],.9),600);lastHum=performance.now();
  }

  // ════════ GAME 4: WARM IT UP ════════
  function warmGame(){
    const I=G.I,d=I.diff,nP=Math.min(4,I.snds.length),bpm=92+Math.round(d*16),bt=60/bpm,decay=.03+.03*d;
    let heat=0,glow=0,beat0=now()+.4,won=false,lastT=performance.now(),cracks=0;
    const box=ctl();box.innerHTML='<div class="pr-pads" style="--n:'+nP+'"></div>';
    const pads=[];for(let k=0;k<nP;k++){const b=document.createElement('button');b.type='button';b.className='pr-pad';b.style.setProperty('--c',PAD_COLS[k]);
      b.textContent=(SOUND_MAP[I.snds[k]]&&SOUND_MAP[I.snds[k]].name)||I.snds[k];b.addEventListener('pointerdown',e=>{e.preventDefault();press(k);});box.firstChild.appendChild(b);pads.push(b);}
    function press(k){if(won)return;snd(I.snds[k],1);const b=pads[k];b.classList.add('lit');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('lit'),140);
      const ph=((((now()-beat0)/bt)%1)+1)%1,off=Math.min(ph,1-ph)*bt;   // seconds from the nearest beat
      const add=off<.11?.09:off<.2?.04:.012;heat=Math.min(1,heat+add);if(off<.11)glow=1;if(heat>=.985)heat=1.001;}
    G.key=k=>{if(k>=0&&k<nP)press(k);};G.dbg=()=>({heat,ph:((now()-beat0)/bt)%1,bt});
    pips(1,0);cue(GHINT.warm.toUpperCase());
    G.draw=t=>{bg(t);const ms=performance.now(),dt=Math.min(.1,(ms-lastT)/1000);lastT=ms;
      if(!won&&heat<1){heat=Math.max(0,heat-decay*dt);glow=Math.max(0,glow-dt*3);}
      const ph=((((now()-beat0)/bt)%1)+1)%1,pulse=Math.pow(1-ph,3);
      const cx=W/2,cy=H*.56,eh=Math.min(W*1.1,H)*.42,ew=eh*.66;
      // the beat ring: it closes on the egg every beat
      g.save();g.strokeStyle=G.look.body;g.globalAlpha=.25+.5*pulse;g.lineWidth=3+5*pulse;g.beginPath();g.ellipse(cx,cy,ew*(.8+.6*ph),eh*(.8+.6*ph),0,0,TAU);g.globalAlpha=.6*(1-ph);g.stroke();g.restore();
      // warm light under it
      const wg=g.createRadialGradient(cx,cy+eh*.4,0,cx,cy+eh*.4,eh*1.2);wg.addColorStop(0,'rgba(255,170,60,'+(.15+.5*heat+.25*glow).toFixed(2)+')');wg.addColorStop(1,'rgba(255,120,40,0)');
      g.fillStyle=wg;g.fillRect(0,0,W,H);
      // the egg
      const wob=won?0:Math.sin(t*(6+heat*20))*heat*.08;g.save();g.translate(cx,cy+eh*.45);g.rotate(wob);
      const eg=g.createLinearGradient(-ew,-eh,ew,0);eg.addColorStop(0,'#ffffff');eg.addColorStop(.5,G.look.body);eg.addColorStop(1,LOOK[I.pid].foot);
      // an egg: a tall half-ellipse on top of a short one
      g.fillStyle=eg;g.beginPath();g.ellipse(0,-eh*.38,ew*.62,eh*.62,0,Math.PI,TAU);g.ellipse(0,-eh*.38,ew*.62,eh*.38,0,0,Math.PI);g.closePath();g.fill();g.save();g.clip();
      // a wavy band (no dots)
      g.strokeStyle=LOOK[I.pid].fx[1];g.lineWidth=eh*.05;g.beginPath();for(let x=-ew*.7;x<=ew*.7;x+=4){const y=-eh*.42+Math.sin(x/ew*9)*eh*.04;x===-ew*.7?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();
      // cracks at 35 / 65 / 90 %
      const cr=heat>.9?3:heat>.65?2:heat>.35?1:0;if(cr>cracks){cracks=cr;}
      g.strokeStyle='#1a1020';g.lineWidth=2.5;for(let c=0;c<cracks;c++){const x0=(c-1)*ew*.28;g.beginPath();g.moveTo(x0,-eh*.99+c*eh*.04);g.lineTo(x0+ew*.1,-eh*.8);g.lineTo(x0-ew*.06,-eh*.68);g.lineTo(x0+ew*.08,-eh*.56);g.stroke();}
      g.restore();g.restore();
      // heat bar
      const bw=W*.6,bx=(W-bw)/2,by=H*.08;g.fillStyle='rgba(255,255,255,.12)';g.fillRect(bx,by,bw,10);
      const hg=g.createLinearGradient(bx,0,bx+bw,0);hg.addColorStop(0,'#ffd23f');hg.addColorStop(1,'#ff5a2a');g.fillStyle=hg;g.fillRect(bx,by,bw*heat,10);
      if(heat>=1&&!won){won=true;heat=1;pips(1,1);cue('');hop=1;setTimeout(win,900);}
    };
  }

  // ── open / close / win ──
  function open(cid){
    const I=info(cid);if(!I||!I.snds.length)return;
    if(R()[cid]==='wait'){if(room())bringHome(cid);else toast('Your bunker is full. This buddy will come home as soon as there is room.');return;}
    if(R()[cid])return;
    build();try{getCtx();}catch(e){}
    try{if(typeof closeStDetail==='function')closeStDetail();}catch(e){}
    seqWasOn=typeof seqPlaying!=='undefined'&&seqPlaying;if(seqWasOn&&typeof stopSeq==='function')stopSeq();
    G={I,kind:I.game,look:lookFor(I),draw:null,key:null,stop:null};try{G.lookB=makeBuddyLook(G.look);}catch(e){G.lookB=null;}sing=0;hop=0;shake=0;near=0;
    V.style.setProperty('--pr-acc',G.look.body);V.style.setProperty('--pr-glow',LOOK[I.pid].fx[2]+'33');
    V.querySelector('.pr-ttl b').textContent=I.name.toUpperCase()+' · '+GNAME[I.game];
    V.querySelector('.pr-ttl i').textContent=GHINT[I.game].toUpperCase();
    cue('');V.classList.add('on');document.body.classList.add('pr-open');
    size();
    ({echo:echoGame,beat:beatGame,tune:tuneGame,warm:warmGame})[I.game]();
    if(!raf)raf=requestAnimationFrame(loop);
  }
  function loop(){raf=0;if(!G||!V.classList.contains('on'))return;raf=requestAnimationFrame(loop);size();const t=performance.now()/1000;try{G.draw&&G.draw(t);}catch(e){console.warn('rescue',e);}}
  function close(){
    if(!V||!V.classList.contains('on'))return;
    try{G&&G.stop&&G.stop();}catch(e){}
    G=null;V.classList.remove('on');document.body.classList.remove('pr-open');
    if(seqWasOn){seqWasOn=false;setTimeout(()=>{try{if(!seqPlaying)startSeq();}catch(e){}},150);}
    try{if(typeof window.stCanvasKick==='function')window.stCanvasKick();}catch(e){}
  }
  function win(){
    if(!G)return;const cid=G.I.id;close();
    if(!bringHome(cid))toast('Your bunker is full. Your new buddy waits on its planet until there is room.');
    try{if(typeof window.stCanvasKick==='function')window.stCanvasKick();}catch(e){}
  }
  window.openPlanetRescue=open;window.closePlanetRescue=close;
  window.__pr={info,waiting:waitingList,win:()=>win(),open,bringHome,state:()=>G&&{kind:G.kind,diff:G.I.diff},dbg:()=>G&&G.dbg&&G.dbg()};

  // keys while it's open: 1-4 / D F J K = the pads, arrows nudge the dial, Escape = back. Nothing reaches the game underneath.
  addEventListener('keydown',e=>{
    if(!V||!V.classList.contains('on'))return;
    e.stopImmediatePropagation();
    if(e.key==='Escape'){e.preventDefault();close();return;}
    const map={Digit1:0,Digit2:1,Digit3:2,Digit4:3,KeyD:0,KeyF:1,KeyJ:2,KeyK:3,ArrowLeft:-1,ArrowDown:-1,ArrowRight:-2,ArrowUp:-2};
    if(e.code in map&&(!e.repeat||map[e.code]<0)){e.preventDefault();G&&G.key&&G.key(map[e.code]);}
  },true);

  // ── the continent card: a RESCUE button ──
  if(typeof openStDetail==='function'){
    const _o=openStDetail;
    window.openStDetail=openStDetail=function(id){
      const r=_o.apply(this,arguments);
      try{
        let b=$('stRescueBtn');const I=info(id);
        if(!I||!owned(id)||!I.snds.length){if(b)b.style.display='none';return r;}
        if(!b){b=document.createElement('button');b.id='stRescueBtn';b.type='button';const buy=$('stDetailBuyBtn');buy.parentNode.insertBefore(b,buy);
          b.addEventListener('click',()=>{const cid=b.dataset.cid;if(cid&&!b.classList.contains('done'))open(cid);});}
        b.dataset.cid=id;b.style.display='';
        const st=R()[id];
        b.classList.toggle('done',st===1);
        b.textContent=st===1?'✓ BUDDY RESCUED':st==='wait'?'BRING YOUR BUDDY HOME':'📡 A BUDDY IS CALLING · '+GNAME[I.game];
      }catch(e){}
      return r;
    };
  }
  // ── the map: a signal pulsing over every owned continent whose buddy is still out there ──
  window.stDrawExtras=function(g2,drawn,t){
    if(!drawn||!drawn.length)return false;let any=false;const T=performance.now()/1000;
    // the continent itself if it's on screen; otherwise its planet (worlds you haven't flown into); otherwise Quad Sun II
    const Wt=waitingList();if(!Wt.length)return false;
    const ids=new Set(drawn.map(d=>d.o&&d.o.id)),pidOf=c=>{const I=info(c);return I&&I.pid;};
    for(const d of drawn){const id=d.o&&d.o.id;if(!id)continue;let pid=null;
      if(/^cont_/.test(id)){if(!Wt.includes(id))continue;pid=pidOf(id);}
      else if(ORDER.includes(id)){if(!Wt.some(c=>pidOf(c)===id&&!ids.has(c)))continue;pid=id;}
      else if(id==='sun_planets'){if(ORDER.some(p=>ids.has(p))||Wt.every(c=>ids.has(c)))continue;pid=pidOf(Wt[0]);}
      else continue;
      any=true;
      const col=LOOK[pid].fx[1],x=d.X,y=d.Y-d.R*1.05;
      g2.save();g2.lineCap='round';
      for(let k=0;k<3;k++){const p=((T*.9+k/3)%1),r=d.R*(.45+p*1.05);g2.strokeStyle=col;g2.globalAlpha=(1-p)*.95;g2.lineWidth=Math.max(2.5,d.R*.1);
        g2.beginPath();g2.arc(x,y,r,-Math.PI*.8,-Math.PI*.2);g2.stroke();}
      g2.globalAlpha=1;g2.fillStyle=col;g2.beginPath();g2.arc(x,y,Math.max(3,d.R*.09),0,TAU);g2.fill();
      g2.restore();}
    return any;
  };
})();
