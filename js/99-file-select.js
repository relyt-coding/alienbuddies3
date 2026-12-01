// ══════════════════════════════════════════════════════════════════════════════
//  FILE SELECT — the title screen (v0.2.278)
//  Deep space behind the wordmark, three random buddies drifting past, and save
//  cards built like game boxes: your own buddy, your energy, buddies found, gems
//  and when you last played. One NEW GAME card while a slot is free, never more.
//
//  This file REPLACES buildHomeScreen() from js/10-home-screen.js — that version
//  only knew how to draw grey bars. Everything the rest of the game leans on is
//  kept: .slot-card on each card, the card's FIRST CHILD being the tap-to-start
//  area (js/92 walks these with a keyboard/controller and clicks firstElementChild),
//  the pencil, the ✕, confirmDelete(), the legacy box, the version line, the
//  update check and the run notice inserted before the slots container.
//  If you change the card's outer shape, re-read js/92 section 7 first.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const homeScreen=document.getElementById('homeScreen');
  const slotsContainer=document.getElementById('slotsContainer');
  if(!homeScreen||!slotsContainer)return;

  // ── drawing helpers ───────────────────────────────────────────────────────
  // buddyLook()/drawBuddy() read the live global alienData, so while we paint a
  // slot's buddy we point it at THAT slot's aliens and put it back afterwards.
  // Without this the card shows whatever colour the variant cache happened to
  // hold instead of the buddy actually sitting in that file.
  function withAlienData(arr,fn){
    const prev=alienData;
    try{alienData=arr||[];return fn();}
    finally{alienData=prev;}
  }
  function bestIdx(data){
    const n=(data&&data.totalAliens)|0;
    if(!n)return -1;
    let i=(data.buddyExtras&&data.buddyExtras.best)|0;
    if(!(i>=0)||i>=n)i=n-1;           // a file that never picked a favourite: its first buddy
    return i;
  }
  function eggCanvas(px){
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const cv=document.createElement('canvas');
    const w=Math.round(px*.9),h=px;
    cv.width=w*dpr;cv.height=h*dpr;cv.style.width=w+'px';cv.style.height=h+'px';
    const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
    const cx=w/2,cy=h*.54,rw=w*.30,rh=h*.36;
    const grd=g.createRadialGradient(cx-rw*.4,cy-rh*.5,rw*.2,cx,cy,rw*1.5);
    grd.addColorStop(0,'rgba(0,255,136,.30)');grd.addColorStop(1,'rgba(0,255,136,0)');
    g.fillStyle=grd;g.beginPath();g.arc(cx,cy,rw*1.7,0,6.2832);g.fill();
    const body=g.createLinearGradient(cx,cy-rh,cx,cy+rh);
    body.addColorStop(0,'#cfe6d6');body.addColorStop(.55,'#8fb8a0');body.addColorStop(1,'#4d6f5a');
    g.fillStyle=body;
    g.beginPath();g.ellipse(cx,cy+rh*.1,rw*.8,rh,0,0,6.2832);g.fill();
    g.fillStyle='rgba(0,60,35,.45)';
    for(let i=0;i<7;i++){const a=i*.9,rr=rw*.42*(1+((i*37)%50)/90);
      g.beginPath();g.arc(cx+Math.cos(a)*rr,cy+rh*.1+Math.sin(a)*rr*.8,1.15,0,6.2832);g.fill();}
    return cv;
  }
  function buddyCanvas(data,px){
    const idx=bestIdx(data);
    if(idx<0)return eggCanvas(px);
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const w=Math.round(px*1.15),h=px;
    const cv=document.createElement('canvas');
    cv.width=w*dpr;cv.height=h*dpr;cv.style.width=w+'px';cv.style.height=h+'px';
    const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
    try{
      withAlienData((data&&data.alienData)||[],function(){
        const B=buddyLook(idx);
        drawBuddy(g,w/2,h*.56,h*.76,{look:B,view:'turn',angle:18,t:1,lite:px<60});
      });
    }catch(e){}
    return cv;
  }
  function drifterCanvas(idx,px){
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const cv=document.createElement('canvas');
    cv.width=cv.height=Math.round(px*dpr);
    cv.style.width=cv.style.height=px+'px';
    const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
    try{
      // no save is loaded on the title screen — draw the plain variant so the
      // same index always looks the same, whoever is playing
      withAlienData([],function(){
        const B=buddyLook(idx);
        drawBuddy(g,px/2,px/2,px*.60,{look:B,view:'float',m:buddyTumble.random(),lite:true,antenna:1.15,A:null});
      });
    }catch(e){}
    return cv;
  }

  // ── the space behind everything (built once, drifters rebuilt each visit) ──
  let space=null,starCanvas=null,driftLayer=null;
  function paintStars(){
    if(!starCanvas)return;
    const W=window.innerWidth,H=window.innerHeight;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    starCanvas.width=Math.round(W*dpr);starCanvas.height=Math.round(H*dpr);
    starCanvas.style.width=W+'px';starCanvas.style.height=H+'px';
    const g=starCanvas.getContext('2d');
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const n=Math.max(60,Math.min(140,Math.round(W*H/5600)));
    for(let i=0;i<n;i++){
      const x=Math.random()*W,y=Math.random()*H;
      const r=Math.random()*1.25+.25;
      g.globalAlpha=Math.random()*.55+.12;
      g.fillStyle=(i%19===0)?'#a8ecff':(i%13===0?'#ffd9a8':'#ffffff');
      g.beginPath();g.arc(x,y,r,0,6.2832);g.fill();
    }
    g.globalAlpha=1;
  }
  function buildSpace(){
    if(!space){
      space=document.createElement('div');
      space.id='fsSpace';space.className='fs-space';space.setAttribute('aria-hidden','true');
      const neb=document.createElement('div');neb.className='fs-nebula';
      starCanvas=document.createElement('canvas');starCanvas.className='fs-stars';
      const planet=document.createElement('div');planet.className='fs-planet';
      driftLayer=document.createElement('div');driftLayer.className='fs-drifters';
      space.appendChild(neb);space.appendChild(starCanvas);space.appendChild(planet);space.appendChild(driftLayer);
      homeScreen.insertBefore(space,homeScreen.firstChild);
    }
    paintStars();
    // three different buddies every single visit
    driftLayer.innerHTML='';
    const used={},picks=[];
    while(picks.length<3){
      const i=Math.floor(Math.random()*VARIANTS_COUNT);
      if(used[i])continue;used[i]=1;picks.push(i);
    }
    for(let k=0;k<3;k++){
      const d=document.createElement('div');
      d.className='fs-drift fs-drift-'+k;
      const bob=document.createElement('div');bob.className='fs-bob';
      bob.appendChild(drifterCanvas(picks[k],k===0?66:(k===1?54:46)));
      d.appendChild(bob);driftLayer.appendChild(d);
    }
    // keep the real content above the sky
    for(let i=0;i<homeScreen.children.length;i++){
      const el=homeScreen.children[i];
      if(el!==space)el.classList.add('fs-content');
    }
  }
  const VARIANTS_COUNT=100;   // the 100 colour variants a buddy look can take

  // ── the wordmark ──────────────────────────────────────────────────────────
  function buildLogo(){
    const logo=homeScreen.querySelector('.home-logo');
    if(!logo)return;
    logo.innerHTML='<div class="ab-lockup">'
      +'<span class="ab-halo" aria-hidden="true"></span>'
      +'<span class="ab-alien">ALIEN</span>'
      +'<span class="ab-buddies">BUDDIES</span>'
      +'<span class="ab-rule" aria-hidden="true"></span>'
      +'</div>'
      +'<div class="home-logo-sub">PUBLISHED BY RELYT CITRUS</div>'
      +'<div class="home-logo-sub" id="homeVersion"></div>';
    const hv=document.getElementById('homeVersion');
    if(hv)hv.textContent='v'+(typeof GAME_VERSION!=='undefined'?GAME_VERSION:'');
    logo.classList.add('fs-content');
  }

  // ── one saved file ────────────────────────────────────────────────────────
  function savedCard(i,data){
    const sum=slotSummary(data);
    const card=document.createElement('div');
    card.className='slot-card has-save';
    const main=document.createElement('div');main.className='slot-main';
    const pic=document.createElement('div');pic.className='slot-pic';
    pic.appendChild(buddyCanvas(data,54));
    const info=document.createElement('div');info.className='slot-info';
    const nm=document.createElement('div');nm.className='slot-name';
    nm.textContent=getSlotName(i)||('SLOT '+(i+1));
    const stats=document.createElement('div');stats.className='slot-stats';
    const j=document.createElement('span');j.className='ss ss-j';j.innerHTML=fmtJh(sum.score);
    const a=document.createElement('span');a.className='ss ss-a';
    a.innerHTML='<i class="ss-dot"></i>'+sum.aliens+' ALIEN'+(sum.aliens===1?'':'S');
    const gm=document.createElement('span');gm.className='ss ss-g';
    gm.innerHTML='<i class="ss-dot"></i>'+(typeof fmtGems==='function'?fmtGems(data.alienGems||0):(data.alienGems||0))+' GEMS';
    stats.appendChild(j);stats.appendChild(a);stats.appendChild(gm);
    const date=document.createElement('div');date.className='slot-detail';
    date.textContent='Last played '+sum.date;
    info.appendChild(nm);info.appendChild(stats);info.appendChild(date);
    main.appendChild(pic);main.appendChild(info);
    main.addEventListener('click',function(){startGame(i);});
    card.appendChild(main);

    const actions=document.createElement('div');actions.className='slot-actions';
    const edit=document.createElement('button');
    edit.title='Rename file';edit.className='slot-edit-btn big';
    edit.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">'
      +'<path d="M4 20h4.2L19 9.2a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8V20z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'
      +'<path d="M13.6 6.8l3.6 3.6" stroke="currentColor" stroke-width="1.7"/></svg>';
    edit.addEventListener('click',function(e){e.stopPropagation();promptSlotRename(i,nm);});
    edit.addEventListener('touchend',function(e){e.preventDefault();e.stopPropagation();promptSlotRename(i,nm);});
    const del=document.createElement('button');
    del.className='slot-del-btn';del.textContent='\u2715';del.title='Delete file';
    del.addEventListener('click',function(e){e.stopPropagation();confirmDelete(i);});
    del.addEventListener('touchend',function(e){e.preventDefault();e.stopPropagation();confirmDelete(i);});
    actions.appendChild(edit);actions.appendChild(del);card.appendChild(actions);
    return card;
  }

  // ── the one free slot ─────────────────────────────────────────────────────
  function newCard(slotIdx){
    const card=document.createElement('div');
    card.className='slot-card new-file';
    const main=document.createElement('div');main.className='slot-main';
    const pic=document.createElement('div');pic.className='slot-pic new';pic.textContent='+';
    const info=document.createElement('div');info.className='slot-info';
    const nm=document.createElement('div');nm.className='slot-name new';nm.textContent='NEW GAME';
    const sub=document.createElement('div');sub.className='slot-detail';
    sub.textContent='START A NEW SAVE FILE';
    info.appendChild(nm);info.appendChild(sub);
    main.appendChild(pic);main.appendChild(info);
    main.addEventListener('click',function(){startGame(slotIdx);});
    card.appendChild(main);
    return card;
  }

  // ── build ─────────────────────────────────────────────────────────────────
  function buildFileSelect(){
    buildSpace();
    buildLogo();
    const lb=document.getElementById('legacyBox');
    if(lb)lb.style.display=hasLegacySaves()?'flex':'none';
    slotsContainer.innerHTML='';
    let saved=0,firstEmpty=-1;
    for(let i=0;i<3;i++){
      const data=readSlot(i);
      if(data){saved++;slotsContainer.appendChild(savedCard(i,data));}
      else if(firstEmpty<0)firstEmpty=i;
    }
    if(firstEmpty>=0)slotsContainer.appendChild(newCard(firstEmpty));
    const foot=homeScreen.lastElementChild;
    if(foot&&foot!==slotsContainer)foot.classList.add('fs-footer');
    const label=homeScreen.querySelector('.home-slots-label');
    if(label)label.textContent=saved?'- SELECT SAVE FILE -':'- WELCOME -';
    // the wrapper around the cards has a fixed 340px max-width in the page; desktop gets more room
    const wrap=slotsContainer.parentNode;
    if(wrap&&wrap!==homeScreen)wrap.style.maxWidth=(window.innerWidth>=900?'520px':'340px');
    slotsContainer.classList.add('fs-content');
    // the screen is complete: reveal it, then lift the loading layer that covered everything
    homeScreen.classList.add('fs-ready');
    bootDone();
  }

  // the boot screen in index.html hands over here and removes itself half a second later
  function bootDone(){
    const b=document.getElementById('bootScreen');
    if(!b)return;
    b.classList.add('boot-done');
    setTimeout(function(){if(b.parentNode)b.parentNode.removeChild(b);},700);
  }

  window.buildHomeScreen=buildFileSelect;
  buildFileSelect();

  // a phone turning on its side changes how many stars fit
  let rzT=0;
  window.addEventListener('resize',function(){
    clearTimeout(rzT);
    rzT=setTimeout(function(){
      if(!homeScreen.classList.contains('hidden')&&homeScreen.style.display!=='none')paintStars();
    },250);
  });
})();
