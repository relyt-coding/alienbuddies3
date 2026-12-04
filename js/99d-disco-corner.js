// ══════════════════════════════════════════════════════════════════════════════
//  THE DISCO BALL CORNER (v0.2.358, Tyler)
//  The screen keeps four fixed spots: BUNKER bottom left, the egg top left, the disco ball top right, EXPLORE bottom
//  right. So everything else that used to hang in the top-right corner goes:
//    • the corner fusebox (js/89 FUSEBOX TEASER): its jobs are named by the dotted outline in the sequencer (js/89g)
//    • the GLOW party pill (#partyBtn.pb-corner, js/72): the disco ball opens the same menu (js/69)
//    • the round corner dock (js/89j) and the Vault book (#vaultBtn, js/89g): on a phone the Vault is a swipe page
//    • the Vault's door cutscene (js/89 playVaultScene): a newly bought Vault just opens
//  The disco ball itself lives in js/69 (tick / click): price until bought, then tap = menu, double tap / hold = show.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const css=document.createElement('style');css.textContent=`
#fuseTeaser{display:none!important;}
#partyBtn.pb-corner{display:none!important;}
#cornerDock{display:none!important;}
#vaultBtn{display:none!important;}
#partyTeaser.pt-land{animation:pbLand .7s cubic-bezier(.3,1.6,.5,1) both!important;}`;
  document.head.appendChild(css);
  window.playVaultScene=function(done){if(typeof done==='function')setTimeout(done,0);};
})();
