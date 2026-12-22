// ══════════════════════════════════════════════════════════════════════════════
//  ONE GEM COUNTER, ONE PLACE (v0.2.312, moved and given a job in v0.2.338)
//
//  The gem count used to live in two page headers: the Fusebox one and the Bunker
//  one. Tyler: it wanders. Since v0.2.312 there is one pill.
//
//  v0.2.338 (Tyler): on a phone the pill sits in the BOTTOM RIGHT corner, and the
//  top right corner is left to the Fusebox, the disco ball and the Vault.
//  The pill is also how the Galaxies are opened now:
//    under 25 gems  -> a plain counter; tap it for your gem math
//    at 25 and up   -> it glows; PRESS AND HOLD to launch Explore the Galaxies
//  Once the Galaxies are bought the Explorer page stays unlocked, and a normal tap
//  opens the tree. On a computer the pill stays in the top right (the sidebars live
//  on the right, so the corner is free up there and busy down here).
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const B=document.body.classList;
  const HOLD_MS=650, COST=25;

  const css=document.createElement('style');css.textContent=`
#gemPill{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));top:auto;z-index:66;display:none;align-items:center;gap:.34rem;
  height:34px;padding:0 .6rem 0 .5rem;border-radius:999px;border:1px solid #1e4a3a;background:rgba(6,20,14,.9);
  color:#8ff0c8;font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.08em;line-height:1;
  cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;backdrop-filter:blur(4px);
  box-shadow:0 4px 14px -6px rgba(0,0,0,.9);overflow:hidden;transition:transform .12s,border-color .2s,box-shadow .2s,color .2s;}
#gemPill.on{display:inline-flex;}
#gemPill .gp-ico{font-size:.9rem;line-height:1;}
#gemPill:active{transform:scale(.95);}
body.desktop-mode #gemPill{top:14px;bottom:auto;right:12px;height:33px;}
/* 25 gems and up: the pill is the door to the Galaxies, so it says so */
#gemPill.ready{border-color:#3ddc84;color:#d6ffe6;box-shadow:0 0 16px -2px rgba(61,220,132,.8),0 4px 14px -6px rgba(0,0,0,.9);}
#gemPill.ready .gp-tag{display:inline;font-size:.72rem;letter-spacing:.14em;color:#7dffc2;margin-left:.15rem;opacity:.9;}
#gemPill .gp-tag{display:none;}
#gemPill.glow{animation:gemPillGlow 1.9s ease-in-out infinite;}
@keyframes gemPillGlow{0%,100%{box-shadow:0 0 12px -3px rgba(61,220,132,.6),0 4px 14px -6px rgba(0,0,0,.9);}50%{box-shadow:0 0 22px 1px rgba(61,220,132,.95),0 4px 14px -6px rgba(0,0,0,.9);}}
#gemPill .gp-hold{position:absolute;left:0;bottom:0;height:3px;width:0;background:#7dffc2;border-radius:3px;pointer-events:none;}
#gemPill.holding{border-color:#b8ffdc;color:#eafff3;}
#gemPill.nope{animation:gemPillNope .35s ease-in-out;}
@keyframes gemPillNope{0%,100%{translate:0 0;}25%{translate:-4px 0;}75%{translate:4px 0;}}
/* the two old in-panel counters stand down (their job is the pill now) */
#gemInfoShop,#gemCounterBunker{display:none!important;}
/* v0.2.351 (Tyler): on an upright phone the pill is the 4th button of the bottom row, the same size as BUNKER. It fills
   up towards the 25 gems; once they're spent on the Galaxies it is the EXPLORE button. */
body.thumb-nav #gemPill{left:var(--tn-x3);right:auto;bottom:calc(1.1rem + env(safe-area-inset-bottom,0px));width:var(--tn-w);height:2.6rem;
  box-sizing:border-box;justify-content:center;gap:.3rem;padding:0 .3rem;border-radius:14px;font-size:1.05rem;
  border-color:rgba(68,238,187,.45);background:linear-gradient(90deg,rgba(68,238,187,.2) var(--gp,0%),rgba(6,20,14,.92) var(--gp,0%));}
body.thumb-nav #gemPill.ready{border-color:#3ddc84;}
body.thumb-nav #gemPill.ex{background:linear-gradient(180deg,#12305e 0%,#0a1a38 55%,#071226 100%);border-color:rgba(90,170,255,.65);color:#8cc8ff;box-shadow:0 0 16px -4px rgba(90,170,255,.7),0 4px 14px -6px rgba(0,0,0,.9);}   /* v0.2.363 (Tyler): EXPLORE is blue */
body.thumb-nav #gemPill.ex .gp-n{display:none;}
body.thumb-nav #gemPill.ex .gp-tag{display:inline;font-size:1.05rem;letter-spacing:.08em;color:inherit;margin:0;opacity:1;}
body.thumb-nav #gemRing{display:none!important;}   /* the round counter: the bottom-row button does its job on an upright phone */
body.thumb-nav.nav-locked #gemPill,body.thumb-nav.buddy-hold #gemPill,body.intro-run #gemPill,body.thumb-nav.store-open #gemPill,body.thumb-nav.vault-open #gemPill,body.thumb-nav.cockpit-open #gemPill{display:none!important;}`;
  document.head.appendChild(css);

  const p=document.createElement('button');
  p.id='gemPill';p.type='button';p.title='Alien gems';
  p.innerHTML='<span class="gp-ico">💎</span><span class="gp-n">0</span><span class="gp-tag"></span><span class="gp-hold"></span>';
  document.body.appendChild(p);
  const num=p.querySelector('.gp-n'), bar=p.querySelector('.gp-hold'), tag=p.querySelector('.gp-tag');

  function gems(){return typeof alienGems==='number'?Math.floor(alienGems):0;}
  function unlocked(){return typeof skillTreeUnlocked!=='undefined'&&!!skillTreeUnlocked;}
  function ready(){return unlocked()||gems()>=COST;}

  // ── v0.2.370 (Tyler): ONE press unlocks Explore once you have 25 gems (no more hold-to-unlock).
  //    A long hold, any time, opens your gem math (the multiplier pop-up). After the unlock a tap opens the map.
  let holdTimer=0, didHold=false, t0=0;
  function stopHold(){
    if(holdTimer){clearInterval(holdTimer);holdTimer=0;}
    bar.style.width='0';p.classList.remove('holding');
  }
  function startHold(e){
    didHold=false;stopHold();
    if(e&&e.cancelable&&e.pointerType!=='mouse')e.preventDefault();
    t0=performance.now();
    holdTimer=setInterval(function(){
      const k=Math.min(1,(performance.now()-t0-120)/(HOLD_MS-120));
      if(k>0){p.classList.add('holding');bar.style.width=(k*100)+'%';}
      if(k>=1){ stopHold(); didHold=true; if(navigator.vibrate)try{navigator.vibrate(15);}catch(er){}
        if(typeof openGemStats==='function')openGemStats(); }
    },33);
  }
  function shake(){p.classList.remove('nope');void p.offsetWidth;p.classList.add('nope');setTimeout(()=>p.classList.remove('nope'),420);}
  p.addEventListener('pointerdown',startHold);
  p.addEventListener('pointerup',stopHold);
  p.addEventListener('pointercancel',stopHold);
  p.addEventListener('pointerleave',stopHold);
  p.addEventListener('contextmenu',e=>e.preventDefault());
  p.addEventListener('click',e=>{
    e.stopPropagation();
    if(didHold){didHold=false;return;}
    if(unlocked()){ if(typeof openSkillTree==='function')openSkillTree(); return; }
    if(gems()>=COST){ if(typeof window.doSkillTreeUnlock==='function')window.doSkillTreeUnlock(); return; }
    shake();
  });

  let last=-1;
  function tick(){
    // v0.2.382: on phones the pill lives inside #gameScreen like the other bottom buttons, so pop-ups cover it (from <body> it sat on their CLOSE)
    {const q=document.getElementById('gemPill'),home=(!document.body.classList.contains('desktop-mode')&&document.getElementById('gameScreen'))||document.body;if(q&&q.parentNode!==home)home.appendChild(q);}
    const playing=B.contains('game-active');
    const n=gems();
    const show=playing&&(n>0||(typeof totalAliens==='number'&&totalAliens>0));
    p.classList.toggle('on',!!show);
    // v0.2.370 (Tyler): before Explore is unlocked the button reads  n / 25
    const key=n+(unlocked()?'u':'l');
    if(show&&key!==last){ last=key; const f=typeof fmtGems==='function'?fmtGems(n):String(n); num.textContent=unlocked()?f:f+'/'+COST; }
    const r=ready()&&playing;
    p.classList.toggle('ready',r);
    p.classList.toggle('glow',r&&!unlocked());
    const ex=unlocked()&&B.contains('thumb-nav');p.classList.toggle('ex',ex);
    tag.textContent=ex?'EXPLORE':unlocked()?'GALAXY':'';
    p.style.setProperty('--gp',unlocked()?'0%':Math.min(100,n/COST*100).toFixed(1)+'%');
    p.title=unlocked()?'Open Explore the Galaxies':(n>=COST?'Press to explore the galaxies (hold: gem math)':'Alien gems (hold: gem math)');
  }
  setInterval(tick,400);
  setTimeout(tick,0);
  window.gemPillTick=tick;
})();
