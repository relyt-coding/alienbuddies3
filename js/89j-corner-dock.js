// ══════════════════════════════════════════════════════════════════════════════
//  TOP RIGHT CORNER DOCK (v0.2.343)
//  Tyler: on a phone the top right corner is only the Fusebox, the disco ball
//  (Alien Party) and the Vault once it is unlocked. The gem counter moved to the
//  bottom right in v0.2.342, so this fills the corner with those three.
//  It only appears on a phone: on a computer the same three live in the sidebars.
//  Every button just presses the real one that already exists (openStoreBtn,
//  partyBtn, tipsBtn), so nothing about those screens is duplicated here.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const B=document.body.classList;
  const css=document.createElement('style');css.textContent=`
#cornerDock{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:10px;z-index:67;display:none;flex-direction:column;align-items:flex-end;gap:6px;}
body.game-active:not(.desktop-mode) #cornerDock{display:flex;}
body.store-open #cornerDock,body.bunker-open #cornerDock,body.cockpit-open #cornerDock,body.vault-open #cornerDock,body.bestbuddy-open #cornerDock,body.intro-run #cornerDock{display:none!important;}
#cornerDock button{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;padding:0;
  border:1px solid rgba(90,180,140,.35);background:rgba(6,18,13,.88);color:#8ff0c8;cursor:pointer;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;box-shadow:0 4px 12px -6px rgba(0,0,0,.9);
  transition:transform .12s,border-color .2s,color .2s,box-shadow .2s;}
#cornerDock button:active{transform:scale(.92);border-color:#4dff9e;color:#eafff3;}
#cornerDock button.off{display:none;}
#cornerDock #cdFuse{display:none!important;}   /* v0.2.351: the Fusebox page is gone (v0.2.323), so its cart button goes too */
#cornerDock button svg{width:20px;height:20px;display:block;}
#cornerDock #cdParty{border-color:rgba(255,120,200,.4);color:#ffa8d8;}
#cornerDock #cdParty:active{border-color:#ff6fb5;color:#ffe4f2;}
#cornerDock #cdVault{border-color:rgba(230,200,90,.4);color:#e8d27a;}
#cornerDock #cdVault:active{border-color:#e8c45a;color:#fff4c2;}`;
  document.head.appendChild(css);

  const dock=document.createElement('div');dock.id='cornerDock';
  dock.innerHTML=
    '<button id="cdFuse" type="button" title="Fusebox" aria-label="Fusebox">'
    +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
    +'<path d="M4 5h16l-1.6 8.2a2 2 0 0 1-2 1.6H8.2a2 2 0 0 1-2-1.6z"/><path d="M4 5 3 2.6"/><circle cx="9" cy="19.6" r="1.5" fill="currentColor" stroke="none"/><circle cx="16.4" cy="19.6" r="1.5" fill="currentColor" stroke="none"/></svg></button>'
    +'<button id="cdParty" type="button" title="Alien Party" aria-label="Alien Party">'
    +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="5.4" fill="currentColor" fill-opacity=".25"/><path d="M12 3.2v2M12 18.8v2M3.2 12h2M18.8 12h2M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M18.1 5.9l-1.4 1.4M7.3 16.7l-1.4 1.4"/></svg></button>'
    +'<button id="cdVault" type="button" title="Vault" aria-label="Vault">'
    +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
    +'<rect x="4.2" y="3.6" width="15.6" height="16.8" rx="2.4"/><circle cx="12" cy="12" r="3.6"/><path d="M12 8.4v-1.8M12 17.4v-1.8M8.4 12H6.6M17.4 12h-1.8"/></svg></button>';
  document.body.appendChild(dock);

  const fuse=dock.querySelector('#cdFuse'), party=dock.querySelector('#cdParty'), vault=dock.querySelector('#cdVault');

  function press(id){
    const b=document.getElementById(id);
    if(b&&b.offsetParent!==null){b.click();return true;}
    if(b){b.click();return true;}   // hidden but wired: click it anyway
    return false;
  }
  fuse.addEventListener('click',e=>{e.stopPropagation();if(!press('openStoreBtn')&&typeof openStore==='function')openStore();});
  party.addEventListener('click',e=>{e.stopPropagation();if(!press('partyBtn')){if(typeof toggleParty==='function')toggleParty();}});
  vault.addEventListener('click',e=>{e.stopPropagation();if(!press('tipsBtn')&&typeof openVaultPage==='function')openVaultPage();});

  function tick(){
    const playing=B.contains('game-active')&&!B.contains('desktop-mode');
    if(!playing)return;
    const hasParty=typeof shop!=='undefined'&&(shop.partyLevel||0)>=1;
    party.classList.toggle('off',!hasParty);
    const hasVault=typeof vaultUnlocked!=='undefined'&&!!vaultUnlocked;
    vault.classList.toggle('off',!hasVault);
  }
  setInterval(tick,500);
  setTimeout(tick,0);
  window.cornerDockTick=tick;
})();
