// ════════════════════════════════════════════════════════════════════════
//  COMPACT DOT TRACKERS (v0.2.375, Tyler)
//  On an upright phone (body.thumb-nav) the DRUMPAD / SEQUENCER dot trackers under the score show only the row that is
//  filling right now (the newest one), so the sequencer below gets the room and shows more tracks (js/06 fitSeqScroll
//  already sizes the track list to whatever space is left).
//  Tap the trackers = a window with every row of both, live (the real #tiersWrap is moved into the window while it is
//  open and put back after), with a BACK button. Escape / tapping outside also closes it.
// ════════════════════════════════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const css=document.createElement('style');
  css.textContent=`
body.dots-compact:not(.dots-full) #scoreRow .tiers-container.dc-cap{max-height:var(--dc-h)!important;overflow:hidden!important;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 30%);mask-image:linear-gradient(to bottom,transparent 0,#000 30%);}
body.dots-compact #tiersWrap{cursor:pointer;}
#dotsFull{position:fixed;inset:0;z-index:240;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.78);
  -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);padding:16px;}
#dotsFull.on{display:flex;}
#dotsFull .df-box{position:relative;width:min(440px,100%);max-height:calc(100% - 20px);display:flex;flex-direction:column;gap:12px;
  background:#0b0d14;border:1px solid #2a3350;border-radius:16px;padding:14px 14px 18px;box-shadow:0 18px 50px rgba(0,0,0,.7);}
#dotsFull .df-head{display:flex;align-items:center;justify-content:space-between;gap:10px;}
#dotsFull .df-title{font-family:'Bebas Neue',sans-serif;font-size:1.5rem;letter-spacing:.16em;color:#7dffc2;}
#dotsFull .df-back{font-family:'Bebas Neue',sans-serif;font-size:1.2rem;letter-spacing:.12em;color:#e8ff3a;background:#14161d;border:1px solid #3a3f4a;
  border-radius:10px;padding:.35rem 1rem;cursor:pointer;}
#dotsFull .df-body{overflow:auto;min-height:0;padding:4px 2px;}
#dotsFull #tiersWrap{cursor:default;}
#dotsFull .tiers-container{max-height:none!important;overflow:visible!important;}
#dotsFull .tier-row{opacity:1!important;transform:none!important;animation:none!important;}
`;
  document.head.appendChild(css);

  let box=null,ph=null,home=null,next=null;
  function build(){
    if(box)return;
    box=document.createElement('div');box.id='dotsFull';
    box.innerHTML='<div class="df-box"><div class="df-head"><div class="df-title">MULTIPLIER DOTS</div><button type="button" class="df-back">BACK</button></div><div class="df-body"></div></div>';
    document.body.appendChild(box);
    box.querySelector('.df-back').addEventListener('click',close);
    box.addEventListener('click',e=>{if(e.target===box)close();});
  }
  function open(){
    const tw=$('tiersWrap');if(!tw||box&&box.classList.contains('on'))return;
    build();
    // keep the spot in the header so nothing below moves while the window is up
    home=tw.parentNode;next=tw.nextSibling;
    ph=document.createElement('div');ph.style.height=tw.offsetHeight+'px';ph.style.width='100%';home.insertBefore(ph,tw);
    box.querySelector('.df-body').appendChild(tw);
    document.body.classList.add('dots-full');box.classList.add('on');
    if(typeof swallowTaps==='function')swallowTaps(250);
  }
  function close(){
    if(!box||!box.classList.contains('on'))return;
    const tw=$('tiersWrap');
    if(tw&&home){if(ph&&ph.parentNode===home)home.replaceChild(tw,ph);else home.insertBefore(tw,next);}
    ph=null;box.classList.remove('on');document.body.classList.remove('dots-full');
    [$('tiersContainer'),$('autoTiersContainer')].forEach(c=>{if(c)c._rc=-1;});
    if(typeof fitSeqScroll==='function')setTimeout(fitSeqScroll,60);
  }
  window.openDotsFull=open;window.closeDotsFull=close;

  // v0.2.376 (Tyler): only once you buy extra sequencer tracks (2+), and never less than 2½ rows: the newest rows show,
  //   the third-newest peeks in half-faded at the top. Below that the trackers stay exactly as they were.
  function compactNow(){return document.body.classList.contains('thumb-nav')&&typeof drum!=='undefined'&&(drum.seqTracks||0)>=2;}
  function cap(){
    const on=compactNow();document.body.classList.toggle('dots-compact',on);
    [$('tiersContainer'),$('autoTiersContainer')].forEach(c=>{
      if(!c)return;const rows=c.querySelectorAll('.tier-row');
      if(!on||rows.length<3||document.body.classList.contains('dots-full')){c.classList.remove('dc-cap');return;}
      const a=rows[rows.length-1],b=rows[rows.length-2];if(!a.offsetHeight)return;
      const pitch=a.offsetTop-b.offsetTop||a.offsetHeight;
      c.style.setProperty('--dc-h',Math.ceil(pitch*2.5+6)+'px');c.classList.add('dc-cap');
      c.scrollTop=c.scrollHeight;
    });
  }
  setInterval(cap,400);
  document.addEventListener('click',e=>{
    if(!document.body.classList.contains('dots-compact'))return;
    const tw=e.target.closest&&e.target.closest('#tiersWrap');if(!tw||tw.closest('#dotsFull'))return;
    if(e.target.closest('button'))return;          // ACTIVATE buttons (New Game+) keep working
    open();
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&box&&box.classList.contains('on')){e.stopPropagation();close();}},true);
  // the layout changed: let the track list take the new room
  let was=null;
  setInterval(()=>{const n=document.body.classList.contains('thumb-nav');if(n!==was){was=n;if(typeof fitSeqScroll==='function')setTimeout(fitSeqScroll,60);}},500);
})();
