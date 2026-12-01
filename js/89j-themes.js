// ══════════════════════════════════════════════════════════════════════════════
//  COLOUR STYLES FROM THE QUAD SUNS (v0.2.312)
//
//  Each Quad Sun opens one colour style, and the one you are using is picked from
//  the VIEW menu (one row that cycles, so the little menu does not fill with four
//  more lines). The green you know is always there and is the default.
//
//    GREEN  (always)        the game as it has always looked
//    GOLD   Quad Sun I      points / musical toolkit
//    VIOLET Quad Sun II     planets
//    EMBER  Quad Sun III    minigames
//    ICE    Quad Sun IV     aliens
//
//  It only repaints the accents, never the art: titles, buttons, the wordmark, the
//  active sequencer bits and the tuning card. Everything else keeps its own colour.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const SUNS={'gold':'sun_points','violet':'sun_planets','ember':'sun_minigames','ice':'sun_aliens'};
  const NAMES={green:'GREEN',gold:'GOLD',violet:'VIOLET',ember:'EMBER',ice:'ICE'};
  const ORDER=['green','gold','violet','ember','ice'];

  let theme='green';try{theme=localStorage.getItem('ab2_theme')||'green';}catch(e){}
  if(ORDER.indexOf(theme)<0)theme='green';

  const palettes=`
body.th-gold  {--th:#ffd23f;--th-2:rgba(255,210,63,.45);--th-bg:#1a1503;--th-glow:rgba(255,210,63,.5);
  --th-grad:linear-gradient(180deg,#fffdf2 0%,#ffe9a8 32%,#ffc93a 60%,#b98a00 84%,#ffd23f 100%);}
body.th-violet{--th:#b79cff;--th-2:rgba(183,156,255,.45);--th-bg:#150f26;--th-glow:rgba(183,156,255,.55);
  --th-grad:linear-gradient(180deg,#fbf7ff 0%,#e2d6ff 32%,#b79cff 60%,#6c49c9 84%,#c9b4ff 100%);}
body.th-ember {--th:#ff8a6a;--th-2:rgba(255,138,106,.45);--th-bg:#20100b;--th-glow:rgba(255,138,106,.5);
  --th-grad:linear-gradient(180deg,#fff8f4 0%,#ffd9c8 32%,#ff8a6a 60%,#b23c1e 84%,#ffb59a 100%);}
body.th-ice   {--th:#7fe3ff;--th-2:rgba(127,227,255,.45);--th-bg:#061a20;--th-glow:rgba(127,227,255,.5);
  --th-grad:linear-gradient(180deg,#f6feff 0%,#c9f4ff 32%,#7fe3ff 60%,#1f8fb8 84%,#b6ecff 100%);}`;

  const css=document.createElement('style');css.textContent=palettes+`
/* accents only: same layout, different colour */
body.th-on .game-title,
body.th-on .nav-btn.alien-btn,
body.th-on .home-slots-label .tn-name,
body.th-on #soundboardBtn.unlocked,
body.th-on .multiplier,
body.th-on .seq-bpm-display,
body.th-on .seq-mode-pill.active,
body.th-on .tiers-col-label,
body.th-on .spb.ab-bar i,
body.th-on .home-logo-sub{color:var(--th);}
body.th-on .nav-btn.alien-btn{border-color:var(--th-2);background:var(--th-bg);}
body.th-on .seq-mode-pill.active{background:var(--th-bg);}
body.th-on .slot-card.has-save{border-left-color:var(--th);}
body.th-on .slot-card.has-save:active{border-color:var(--th);box-shadow:0 0 22px var(--th-2);}
body.th-on .slot-name{color:var(--th);}
body.th-on .ab-buddies{background:var(--th-grad);}
body.th-on .ab-halo{background:radial-gradient(circle,var(--th-2) 0%,rgba(0,0,0,0) 70%);}
body.th-on #tuneNext{border-color:var(--th-2);}
body.th-on #tuneNext.ready{border-color:var(--th);box-shadow:0 0 22px -6px var(--th-glow);}
body.th-on #tuneNext.ready .tn-name{text-shadow:0 0 12px var(--th-glow);}
body.th-on #tuneNext .tn-bar i{background:linear-gradient(90deg,var(--th),#ffffff);}
body.th-on #tuneNext .tn-price,body.th-on #tuneNext.ready .tn-price{color:var(--th);}`;
  document.head.appendChild(css);

  function apply(){
    const b=document.body.classList;
    ORDER.forEach(t=>b.remove('th-'+t));
    b.add('th-'+theme);
    b.toggle('th-on',theme!=='green');
  }

  const unlocked=()=>Object.keys(SUNS).filter(k=>{
    try{return typeof unlockedSkills!=='undefined'&&!!unlockedSkills[SUNS[k]];}catch(e){return false;}
  });

  // one row in the VIEW menu (js/56 copies it into Settings > VIEW by itself)
  const vm=$('viewMenu');
  let row=null;
  if(vm){
    row=document.createElement('button');
    row.type='button';row.className='vm-row';row.setAttribute('data-th','cycle');
    row.innerHTML='<span class="vm-check"></span><span class="th-lbl">THEME</span>';
    vm.appendChild(row);
    row.addEventListener('click',e=>{
      e.stopPropagation();
      const can=['green'].concat(unlocked());
      let i=can.indexOf(theme);i=i<0?0:(i+1)%can.length;
      theme=can[i];
      try{localStorage.setItem('ab2_theme',theme);}catch(e2){}
      apply();paint();
      if(typeof showToast==='function')showToast('Colour style: '+NAMES[theme]);
    });
  }

  function paint(){
    apply();
    if(!row)return;
    const can=unlocked();
    row.style.display=can.length?'':'none';        // nothing to choose until a sun is lit
    row.querySelector('.th-lbl').textContent='THEME: '+NAMES[theme];
    const chk=row.firstChild;
    chk.textContent=theme!=='green'?'✓':'';
  }
  setInterval(paint,900);
  setTimeout(paint,0);
  window.themeApply=apply;
  window.themeGet=()=>theme;
})();
