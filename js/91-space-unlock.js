// ══════════════════════════════════════════════
//  SPACE = UNLOCK THE NEXT THING (v0.2.210, computers)
//  Press the space bar and the game presses the cheapest thing on screen you can afford right now: the dot trackers'
//  ACTIVATE, the egg (level-1 egg / corner egg), the sequencer teaser, the fusebox, the disco ball.
//  Nothing affordable yet: the cheapest one on screen gives its usual "not yet" shake.
//  On the hatch screen Space taps the egg (and once it's out, presses AWESOME!). v0.2.215: the Vault card counts too;
//  with nothing affordable and a matching-game level ready, Space starts it; on its win screen Space claims the prize.
//  Each thing is pressed through its own normal handler (pointerdown or click), so it behaves exactly like a tap.
//  Minigames that use Space themselves (Buddy Race, Planet Hop) are left alone, and so are text boxes.
// ══════════════════════════════════════════════
(function(){
  const B=document.body.classList,$=id=>document.getElementById(id);
  const vis=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.2)return false;
    const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;};
  // v0.2.233: the fake press carries the element's real centre. Without it clientX/clientY were 0, so the
  //   purchase sparkle (js/25 reads the last pointer position) burst in the top-left corner before a hatch.
  const press=(e,how)=>{if(!e)return;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(how==='down')e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'mouse',button:0,clientX:x,clientY:y}));else e.click();};
  // [element, cost, how it's pressed]
  function candidates(){
    const L=[],n=typeof totalAliens==='number'?totalAliens:0,aCost=typeof alienCost==='function'?alienCost(n):Infinity;
    const add=(el,cost,how)=>{if(vis(el)&&isFinite(cost))L.push({el,cost,how});};
    if(typeof drumTrackerActive!=='undefined'&&!drumTrackerActive)add($('drumTrackerActivateBtn'),DRUM_TRACKER_COST,'click');
    if(typeof seqTrackerActive!=='undefined'&&!seqTrackerActive)add($('seqTrackerActivateBtn'),typeof SEQ_TRACKER_COST!=='undefined'?SEQ_TRACKER_COST:Infinity,'click');
    // (v0.2.218: drum pads are NOT on Space: each new pad is bought with its own hotkey, so it's a choice)
    add($('padEgg'),aCost,'down');
    add(document.querySelector('.cornerEgg:not(.full)'),aCost,'down');
    add($('alienBuyBtn'),aCost,'click');   // v0.2.228: the Fusebox's HATCH ALIEN BUDDY card counts too when it's on screen
    if(typeof drum!=='undefined'&&drum.seqTracks===0)add($('seqTeaser'),typeof seqTrackCost==='function'?seqTrackCost(0):Infinity,'down');
    // v0.2.326: the corner activator (the fusebox, or the disco ball when the next job is a party step) carries
    //   the tuning script's next price, so Space must read that price, not the old 15-joule breaker card
    const tuneCost=(function(){try{const j=typeof window.tuneNextJob==='function'?window.tuneNextJob():null;return j&&isFinite(j.cost)?j.cost:Infinity;}catch(e){return Infinity;}})();
    add($('fuseTeaser'),tuneCost,'click');
    // v0.2.358: once the party is bought the disco ball opens a menu instead, and the dotted outline carries every other job
    if(!(typeof shop!=='undefined'&&(shop.partyLevel||0)>=1))add($('partyTeaser'),tuneCost,'click');
    add($('tuneNext'),tuneCost,'down');
    // v0.2.215: the Vault card in the Fusebox counts even when it's scrolled out of view
    const vc=$('vaultBuyCard');
    if(vc&&vc.offsetParent!==null&&typeof vaultUnlocked!=='undefined'&&!vaultUnlocked&&typeof VAULT_COST!=='undefined')L.push({el:vc,cost:VAULT_COST,how:'click'});
    // v0.2.224: one unlock per press, and a big unlock (sequencer, Fusebox, disco ball, Vault) goes before an egg
    L.forEach(c=>{c.big=/^(seqTeaser|fuseTeaser|partyTeaser|vaultBuyCard|tuneNext)$/.test(c.el.id||'');});
    return L.sort((a,b)=>a.cost-b.cost);
  }
  // v0.2.223: the press that closes the hatch screen never also starts the matching game: it waits for the NEXT press
  let hatchClosedAt=-1e9;
  // v0.2.271: holding SPACE (or ENTER) on the egg taps it, like holding a finger on it — at most one tap every 180 ms
  let eggTapAt=-1e9;
  // v0.2.271: "Planet Hop has new levels" — a level it lets you play that has not been cleared (the same test js/44 uses to
  //   make the card flash), so Space only offers it when there is actually something new to play.
  // v0.2.276: it also counts while the game is still LOCKED but affordable — the button's own click buys it and opens it,
  //   which is exactly what "activate Planet Hop" means when the card reads UNLOCK 5/5.
  function phFresh(){
    const b=$('planetHopBtn');if(!b||!vis(b)||!b.classList.contains('ph-glow'))return false;
    if(typeof mgPhOn==='function'&&!mgPhOn())return true;
    if(typeof phLevelOpen!=='function'||typeof phProgress==='undefined')return false;
    for(let L=1;L<=11;L++)if(phLevelOpen(L)&&!(phProgress.best[L]||{}).cleared)return true;
    return false;
  }
  document.addEventListener('egg-reveal-closed',()=>{hatchClosedAt=performance.now();});
  document.addEventListener('keydown',e=>{
    // v0.2.252: ENTER does everything Space does (keyboard and controller players expect either)
    const _kc=e.code||e.key;
    if(!(_kc==='Space'||_kc==='Enter'||_kc==='NumpadEnter')||e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    if(!B.contains('game-active'))return;
    // v0.2.335 (Tyler): remember when the last Space/Enter landed. Planet Hop is only offered when this press is at
    //   least 2 seconds after the previous one, so the press that closes an overlay never also starts a level.
    const prevSpaceAt=window.__abSpaceAt||-1e9;
    window.__abSpaceAt=performance.now();
    // v0.2.333 (Tyler): the matching game's win screen claims on Space / Enter. This has to be checked BEFORE the
    //   cockpit guard, because the game is usually opened from the Cockpit and the body keeps `cockpit-open` the whole
    //   time it is on screen, which used to make Space do nothing at all on the VICTORY card.
    if(e.__abSpace1)return;
    const mm=$('matchingModal');
    if(mm&&getComputedStyle(mm).display!=='none'){
      e.__abSpace1=1;e.preventDefault();try{e.stopImmediatePropagation();}catch(_){}
      const mv=$('matchVictory'),cl=$('matchVictoryClose');
      if(mv&&getComputedStyle(mv).display!=='none'&&cl)cl.click();
      return;
    }
    if(document.querySelector('#raceOverlay.on')||B.contains('cockpit-open'))return;   // the other minigames use Space themselves
    // v0.2.331 (Tyler): ONE thing per press. Once something has acted on this key press, the rest of the game stands down,
    //   and if a keyboard ring is showing (the arrows picked something) the ring is the one that gets it.
    if(document.querySelector('.pk-cur,.seq-cur,.bk-cur,.fire-cur,.mk-cur,.vk-cur,.er-cur,.na-cur,.cs-cur,.pad-ui-cur,.shop-cur,.rng-cur,.st-cur,.ph-cur'))return;
    // the action point: from here on this press belongs to this layer, and no other Space handler may also fire
    const take=()=>{e.__abSpace1=1;e.preventDefault();try{e.stopImmediatePropagation();}catch(_){}};
    // the hatch screen: tap the egg, then AWESOME!
    const er=$('eggReveal');
    if(er&&er.classList.contains('on')){take();
      if(er.classList.contains('show-btns')){if(!e.repeat){const ok=$('erOk');ok&&ok.click();}return;}
      if(er.classList.contains('open-burst'))return;   // already cracked: the card's buttons arrive in a moment
      const now=performance.now();
      // separate presses always count; only a HELD key is throttled (holding Space taps the egg about five times a second)
      if(!e.repeat||now-eggTapAt>180){eggTapAt=now;const cv=$('erCanvas');cv&&press(cv,'down');}
      return;}
    if(e.repeat)return;
    // v0.2.348 (Tyler): the Bunker branch has to come BEFORE the overlay guard, because an open Bunker counts as an
    //   overlay. With it after, Space was dead whenever the Bunker was the thing on screen.
    const bv=$('bunkerView');
    const bunkerUp=B.contains('bunker-open')||(B.contains('desktop-mode')&&!!bv&&!bv.classList.contains('sidebar-collapsed'));
    if(bunkerUp&&!B.contains('intro-run')){
      const mb=$('matchingGameBtn');
      // only if the game actually has a level to play: a locked card ("3 MORE ALIENS") must not eat the press, or
      // Space stops hatching the buddy in the egg at the top of the Bunker.
      const playable=mb&&mb.classList.contains('match-glow')&&!(typeof mgBought!=='undefined'&&!mgBought.match);
      if(playable){take();press(mb,'click');return;}
    }
    if(B.contains('intro-run')||(typeof overlayUp==='function'&&overlayUp()))return;
    // something is already unlocking (the egg lamp warming up, the Fusebox switch flipping): wait for it
    if(document.querySelector('.cornerEgg.lit,#fuseTeaser.flipped')){e.preventDefault();return;}
    const L=candidates();
    const can=L.filter(c=>typeof score==='number'&&score>=c.cost);
    const afford=can.find(c=>c.big)||can[0];
    // nothing to unlock right now, but a minigame level is ready: play it
    const mg=$('matchingGameBtn');
    // v0.2.220: only once the Bunker is unlocked AND showing (its button visible on screen, the first-buddy cutscene over)
    const mgReady=mg&&vis(mg)&&!B.contains('nav-locked')&&!B.contains('buddy-hold')&&typeof totalAliens==='number'&&totalAliens>=1;
    // v0.2.228: minigames are Space's LAST choice: never while a buddy can be hatched (even if its egg isn't on screen yet)
    const buddyCan=typeof totalAliens==='number'&&totalAliens<99&&typeof alienCost==='function'&&typeof score==='number'&&score>=alienCost(totalAliens);
    // v0.2.271: PLANET HOP first when it has a level open and uncleared — its levels are shorter and easier than a matching
    //   board, so it sits one step above it. Everything else is the matching game's rules: a visible glowing button, no
    //   buddy waiting to hatch, and never on the same press that closed the hatch screen.
    const quiet=!afford&&!buddyCan&&performance.now()-hatchClosedAt>700&&!document.querySelector('.cornerEgg.lit');
    if(quiet){
      if(phFresh()&&performance.now()-prevSpaceAt>2000){
        take();
        const owned=typeof mgPhOn==='function'&&mgPhOn(),b=$('planetHopBtn');
        // owned: open the levels straight away. locked but affordable: press the card, which buys it and opens it.
        if(owned&&typeof openPlanetHop==='function')openPlanetHop();
        else if(b)b.click();
        return;
      }
      if(mgReady&&mg.classList.contains('match-glow')&&typeof openMatchingGame==='function'){take();openMatchingGame();return;}
    }
    if(!L.length)return;
    take();   // (also stops Space from pressing whatever button has focus)
    const pick=afford||L[0];   // nothing affordable: the cheapest shakes "not yet"
    press(pick.el,pick.how);
  });
})();
