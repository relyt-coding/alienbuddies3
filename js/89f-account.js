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
#accountBtn{position:fixed;top:94px;right:12px;z-index:66;display:none;align-items:center;gap:.35rem;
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
body.desktop-mode #accountBtn{top:98px;}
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
#accountModal .am-row[type=button]{cursor:pointer;text-align:left;width:100%;color:inherit;}
#accountModal .am-row[type=button]:hover{border-color:#2a4a5e;background:#0d1922;}
#accountModal .am-row[type=button] span{color:#7fe3c0;}
#acctSheet{position:fixed;inset:0;z-index:430;display:none;align-items:center;justify-content:center;padding:1.1rem;background:rgba(0,0,0,.85);}
#acctSheet.on{display:flex;}
#acctSheet .as{width:100%;max-width:420px;max-height:88vh;overflow-y:auto;border-radius:18px;padding:1rem;
  background:#0b1218;border:1px solid #2a4a5e;}
#acctSheet .as-t{font-family:'Bebas Neue',sans-serif;font-size:1.25rem;letter-spacing:.12em;color:#9fe4ff;margin-bottom:.35rem;}
#acctSheet p{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:.92rem;line-height:1.45;color:#9aa8b4;margin:.2rem 0 .6rem;}
#acctSheet textarea{width:100%;min-height:120px;font-family:ui-monospace,Consolas,monospace;font-size:.72rem;line-height:1.35;
  background:#060a0e;color:#bfe6ff;border:1px solid #1b2733;border-radius:10px;padding:.5rem;resize:vertical;}
#acctSheet .as-row{display:flex;gap:.4rem;margin-top:.55rem;}
#acctSheet .as-btn{flex:1;font-family:'Bebas Neue',sans-serif;font-size:1rem;letter-spacing:.12em;border-radius:10px;padding:.45rem .6rem;
  border:1px solid #26343f;background:#0d141b;color:#9fb4c2;cursor:pointer;}
#acctSheet .as-btn.go{border-color:#7fe3c0;background:#7fe3c0;color:#08110d;}
#acctSheet .as-msg{font-family:'Bebas Neue',sans-serif;font-size:.85rem;letter-spacing:.1em;color:#ff9a6b;min-height:1rem;margin-top:.4rem;}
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
      '<p class="am-sub">Your file, your name and your Vault, all in one place. Carry the file to another device with a save code.</p>'+
      '<button class="am-row" type="button" id="amSaveCode"><b>SAVE CODE</b><span>COPY →</span></button>'+
      '<button class="am-row" type="button" id="amRestore"><b>RESTORE A SAVE</b><span>PASTE →</span></button>'+
      '<button class="am-row" type="button" id="amVault"><b>THE VAULT</b><span>OPEN →</span></button>'+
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
    // v0.2.327: the wifi step is gone (the tuning line ends at the Vault), so all four Quad Suns are the trigger now;
    //   a file that already bought the wifi signal keeps it.
    const show=(tuneWifi||allSuns())&&document.body.classList.contains('game-active');
    {const home=(!document.body.classList.contains('desktop-mode')&&$('gameScreen'))||document.body;if(b.parentNode!==home)home.appendChild(b);}   // v0.2.382: under pop-ups on phones, like the gem pill
    b.classList.toggle('on',!!show);
    b.classList.toggle('new',!!show&&!accountSeen);
  }
  setInterval(paint,700);
  setTimeout(paint,300);
  window.accountOpen=open;

  // ── save codes: the whole file as one copyable string, no server needed ──
  const PREFIX='AB3-';
  const enc=s=>btoa(unescape(encodeURIComponent(s)));
  const dec=s=>decodeURIComponent(escape(atob(s)));
  function codeOf(){
    try{
      if(typeof activeSlot==='undefined'||activeSlot<0)return '';
      if(typeof autoSave==='function')autoSave();     // make sure the slot on disk is this moment
      const raw=localStorage.getItem(SAVE_KEYS[activeSlot]);
      return raw?PREFIX+enc(raw):'';
    }catch(e){return '';}
  }
  let sheet=null;
  function buildSheet(){
    if(sheet)return;
    sheet=document.createElement('div');sheet.id='acctSheet';
    sheet.innerHTML='<div class="as"><div class="as-t"></div><p class="as-p"></p>'+
      '<textarea spellcheck="false"></textarea><div class="as-msg"></div>'+
      '<div class="as-row"><button class="as-btn" type="button" data-x="close">CLOSE</button>'+
      '<button class="as-btn go" type="button" data-x="go"></button></div></div>';
    document.body.appendChild(sheet);
    sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.classList.remove('on');});
    sheet.querySelector('[data-x=close]').addEventListener('click',()=>sheet.classList.remove('on'));
  }
  function openExport(){
    buildSheet();
    const code=codeOf();
    sheet.querySelector('.as-t').textContent='SAVE CODE';
    sheet.querySelector('.as-p').textContent='This is your whole file as text. Copy all of it and keep it somewhere private. Anyone holding it can play your file.';
    const ta=sheet.querySelector('textarea');ta.value=code;ta.readOnly=true;
    const msg=sheet.querySelector('.as-msg');msg.textContent=code?'':'Open a save file first.';
    const go=sheet.querySelector('[data-x=go]');go.textContent='COPY';
    go.onclick=async()=>{
      try{await navigator.clipboard.writeText(code);msg.style.color='#7fe3c0';msg.textContent='COPIED · '+(code.length/1024).toFixed(1)+' KB';}
      catch(e){ta.focus();ta.select();msg.style.color='#ffd23f';msg.textContent='Press Ctrl+C to copy the selected text.';}
    };
    sheet.classList.add('on');
  }
  function openRestore(){
    buildSheet();
    sheet.querySelector('.as-t').textContent='RESTORE A SAVE';
    sheet.querySelector('.as-p').textContent='Paste a save code and press RESTORE. Your current file is kept as a backup first, and the game reloads.';
    const ta=sheet.querySelector('textarea');ta.value='';ta.readOnly=false;
    const msg=sheet.querySelector('.as-msg');msg.textContent='';msg.style.color='#ff9a6b';
    const go=sheet.querySelector('[data-x=go]');go.textContent='RESTORE';go.dataset.armed='';   // v0.2.382: always asks twice, every time
    go.onclick=()=>{
      if(go.dataset.armed!=='1'){go.dataset.armed='1';go.textContent='REPLACE MY FILE?';msg.textContent='Press again to replace the file you are playing.';return;}
      applyCode(ta.value,msg);
    };
    sheet.classList.add('on');
  }
  // v0.2.382: a save code can come from anyone, so nothing in it may be able to turn into HTML
  function clean(v,k,d){
    if(d>40)return null;
    if(typeof v==='string')return /colou?r$/i.test(k)&&!/^#[0-9a-f]{3,8}$/i.test(v)?'#a0a8ff':v.replace(/[<>"`]/g,'');
    if(Array.isArray(v))return v.map(x=>clean(x,k,d+1));
    if(v&&typeof v==='object'){const o={};Object.keys(v).forEach(q=>{if(q!=='__proto__')o[q.replace(/[<>"`]/g,'')]=clean(v[q],q,d+1);});return o;}
    return v;
  }
  function applyCode(code,msg){
    code=String(code||'').replace(/\s+/g,'');
    if(code.indexOf(PREFIX)!==0){msg.textContent='That is not a save code.';return false;}
    let data=null;
    try{data=JSON.parse(dec(code.slice(PREFIX.length)));}catch(e){msg.textContent='That code is damaged.';return false;}
    if(!data||typeof data.score!=='number'||!data.drum||typeof data.totalAliens!=='number'){msg.textContent='That code is not one of our files.';return false;}
    if(typeof activeSlot==='undefined'||activeSlot<0){msg.textContent='Open a save file first.';return false;}
    data=clean(data,'',0);
    try{
      const cur=localStorage.getItem(SAVE_KEYS[activeSlot]);
      if(cur)localStorage.setItem('ab2_restoreBackup_'+activeSlot,cur);
      localStorage.setItem(SAVE_KEYS[activeSlot],JSON.stringify(Object.assign({},data,{ts:Date.now()})));
      saveFrozen=true;   // v0.2.382: the autosave on page close used to write the OLD file back over the restored one
    }catch(e){msg.textContent='Could not write the save.';return false;}
    msg.style.color='#7fe3c0';msg.textContent='RESTORED · reloading';
    setTimeout(()=>location.reload(),500);
    return true;
  }
  document.addEventListener('click',e=>{
    const row=e.target&&e.target.closest?e.target.closest('.am-row'):null,rid=row?row.id:'';   // v0.2.382: the words inside a row count as the row (tapping them did nothing)
    if(rid==='amSaveCode')openExport();
    if(rid==='amRestore')openRestore();
    // v0.2.312: the Vault lives in here now (it keeps its corner book until the account exists)
    if(rid==='amVault'){close();if(typeof openVault==='function')openVault();}
  });
})();
