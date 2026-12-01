// ══════════════════════════════════════════════
//  MY ACCOUNT (v0.2.300)
//  Lighting all four Quad Suns is the game's "you have the whole toolkit" moment, so that is what opens the ACCOUNT
//  button in the top right corner. For now it is a placeholder: it shows what will live there (save code, restore,
//  the online things) and the build you are playing. The dot on the button stays until it has been opened once.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const SUNS=['sun_planets','sun_points','sun_minigames','sun_aliens'];
  const allSuns=()=>{
    if(typeof unlockedSkills==='undefined'||!unlockedSkills)return false;
    return SUNS.every(id=>!!unlockedSkills[id]);
  };

  const css=document.createElement('style');css.textContent=`
#accountBtn{position:fixed;top:10px;right:12px;z-index:66;display:none;align-items:center;gap:.35rem;
  padding:.3rem .6rem .3rem .45rem;border-radius:12px;border:1px solid #2a4a5e;background:rgba(6,14,20,.82);
  color:#9fe4ff;cursor:pointer;font-family:'Bebas Neue',sans-serif;letter-spacing:.1em;line-height:1;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;backdrop-filter:blur(4px);}
#accountBtn.on{display:inline-flex;}
#accountBtn .ab-ico{font-size:1.05rem;line-height:1;}
#accountBtn .ab-lbl{font-size:.85rem;}
#accountBtn:active{transform:scale(.96);}
#accountBtn .ab-dot{position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:#ff4d6a;
  box-shadow:0 0 6px #ff4d6a;display:none;}
#accountBtn.new .ab-dot{display:block;}
body.explore-docked #accountBtn{right:calc(min(34vw,470px) + 12px);}
body.desktop-mode #accountBtn{top:14px;}
#accountModal{position:fixed;inset:0;z-index:420;display:none;align-items:center;justify-content:center;padding:1.1rem;
  background:rgba(0,0,0,.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);}
#accountModal.on{display:flex;}
#accountModal .am{width:100%;max-width:380px;max-height:88vh;overflow-y:auto;border-radius:20px;padding:1rem 1.1rem 1.1rem;
  background:linear-gradient(165deg,#0f1720,#080b10);border:1px solid #2a4a5e;box-shadow:0 0 40px -12px #2a4a5e,0 18px 50px rgba(0,0,0,.7);}
#accountModal .am-head{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-bottom:.6rem;}
#accountModal .am-t{font-family:'Bebas Neue',sans-serif;font-size:1.4rem;letter-spacing:.12em;color:#9fe4ff;}
#accountModal .am-x{font-family:'Bebas Neue',sans-serif;font-size:.95rem;line-height:1;background:transparent;
  border:1px solid #26343f;color:#8a9aa8;border-radius:8px;padding:.25rem .5rem;cursor:pointer;}
#accountModal .am-sub{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:.95rem;line-height:1.45;color:#9aa8b4;margin:0 0 .8rem;}
#accountModal .am-row{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.55rem .7rem;
  border:1px solid #1b2733;border-radius:12px;background:#0b1218;margin-bottom:.45rem;}
#accountModal .am-row b{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:1.05rem;letter-spacing:.1em;color:#cfe6f5;}
#accountModal .am-row span{font-family:'Bebas Neue',sans-serif;font-size:.8rem;letter-spacing:.14em;color:#4f7f9a;}
#accountModal .am-foot{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-top:.8rem;
  font-family:'Bebas Neue',sans-serif;font-size:.8rem;letter-spacing:.12em;color:#3f5d70;}`;
  document.head.appendChild(css);

  const b=document.createElement('button');
  b.id='accountBtn';b.type='button';b.setAttribute('aria-label','My account');
  b.innerHTML='<span class="ab-ico">👤</span><span class="ab-lbl">ACCOUNT</span><i class="ab-dot"></i>';
  document.body.appendChild(b);

  let panel=null;
  function buildPanel(){
    if(panel)return;
    panel=document.createElement('div');panel.id='accountModal';
    panel.innerHTML=
      '<div class="am"><div class="am-head"><span class="am-t">MY ACCOUNT</span>'+
      '<button class="am-x" type="button">CLOSE</button></div>'+
      '<p class="am-sub">Four Quad Suns lit, four paths open. This is where your file will live once it can leave your own device.</p>'+
      '<div class="am-row"><b>SAVE CODE</b><span>SOON</span></div>'+
      '<div class="am-row"><b>RESTORE A SAVE</b><span>SOON</span></div>'+
      '<div class="am-row"><b>LEADERBOARDS</b><span>SOON</span></div>'+
      '<div class="am-row"><b>FRIENDS &amp; DAILY BEAT</b><span>SOON</span></div>'+
      '<div class="am-foot"><span class="am-ver"></span><span>PLACEHOLDER</span></div></div>';
    document.body.appendChild(panel);
    panel.addEventListener('click',e=>{if(e.target===panel)close();});
    panel.querySelector('.am-x').addEventListener('click',close);
    addEventListener('keydown',e=>{if(e.code==='Escape'&&panel.classList.contains('on')){e.preventDefault();e.stopImmediatePropagation();close();}},true);
  }
  function open(){
    buildPanel();
    const v=panel.querySelector('.am-ver');
    if(v)v.textContent='v'+(typeof GAME_VERSION!=='undefined'?GAME_VERSION:'?');
    panel.classList.add('on');
    if(!accountSeen){accountSeen=true;try{if(typeof autoSave==='function')autoSave();}catch(e){}}
    paint();
  }
  function close(){if(panel)panel.classList.remove('on');}
  b.addEventListener('click',()=>{if(panel&&panel.classList.contains('on'))close();else open();});

  function paint(){
    const show=allSuns()&&document.body.classList.contains('game-active');
    b.classList.toggle('on',!!show);
    b.classList.toggle('new',!!show&&!accountSeen);
  }
  setInterval(paint,700);
  setTimeout(paint,300);
  window.accountOpen=open;
})();
