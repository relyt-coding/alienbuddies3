// ══════════════════════════════════════════════
//  THE CARD DECK (v0.2.290): the Vault's first reading chapter
//  Three cards about the thing you are already touching: the drum pad. A little carousel, not a quiz.
//
//  HOW IT FITS TOGETHER
//   • the cards are written ONCE, here. js/20 carries the same three as nodes in the Musical Toolkit branch
//     (pad_what / pad_hard / pad_kit) and each node's `card` id points back here, so a fact is never typed twice.
//   • the Vault's DRUM PADS tab lists the chapter and opens this deck. Swipe, use the arrows, or press SPACE.
//   • the first time a card is shown it is remembered (deckRead, saved in js/02) and pays ×1.02 tap boost for good.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const esc=s=>String(s==null?'':s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

  // ── the chapters ──
  const CHAPTERS=[{
    id:'pads101', tab:'pads', col:'#a0a8ff', name:'DRUM PADS 101',
    cards:[
      {id:'cd_what', node:'pad_what', title:'WHAT IS A DRUM PAD?',
        text:'A drum pad is a square of rubber you hit with your finger, and a drum sound comes out. There is no drum skin and no stick, just a pad that listens for your tap and answers with a sound. Every beat in this game starts with one little hit.'},
      {id:'cd_hard', node:'pad_hard', title:'HOW IT KNOWS HOW HARD YOU HIT',
        text:'Under every pad sits a thin disc of brass with a layer of crystal-like ceramic on it. Squeeze the ceramic and it makes a tiny spark of electricity. Tap lightly and the spark is small, hit hard and it is big. The machine measures the spark and plays the sound at that strength.'},
      {id:'cd_kit', node:'pad_kit', title:'ONE SQUARE, A WHOLE KIT',
        text:'Real pad controllers put their pads in a square of four by four, because that is how many sounds two hands can reach without looking. Kick under one thumb, snare under the other, hi-hat up top. One small square holds a whole drum kit.'}
    ]
  }];
  window.CARD_CHAPTERS=CHAPTERS;

  const BOOST=1.02;
  const readList=()=>(typeof deckRead!=='undefined'?deckRead:[]);
  const isRead=id=>readList().indexOf(id)>=0;
  // reading pays once, the first time the card is on screen
  function markRead(id){
    if(isRead(id))return false;
    readList().push(id);
    if(typeof vaultRecalcMult==='function')try{vaultRecalcMult();}catch(e){}
    if(typeof renderUI==='function')try{renderUI();}catch(e){}
    if(typeof autoSave==='function')try{autoSave();}catch(e){}
    return true;
  }

  // v0.2.382: the chapter row is on screen before any deck was opened, so its look can't wait for build()
  {const cs=document.createElement('style');cs.textContent=`/* the chapter row at the top of the Vault's DRUM PADS tab */
.cd-chapter{display:flex;align-items:center;gap:.7rem;width:100%;text-align:left;cursor:pointer;
  border:1px solid var(--c);border-radius:14px;background:linear-gradient(135deg,#15151f,#0b0b11);padding:.75rem .9rem;
  box-shadow:0 0 18px -8px var(--c);}
.cd-chapter .cdc-k{flex:1;font-family:'Bebas Neue',sans-serif;font-size:1.2rem;letter-spacing:.1em;color:var(--c);}
.cd-chapter .cdc-b{font-family:'Bebas Neue',sans-serif;font-size:.82rem;letter-spacing:.12em;color:#7a7a8a;white-space:nowrap;}
.cd-chapter .cdc-go{font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.1em;color:#fff;white-space:nowrap;}
.cd-chapter:active{transform:scale(.985);}`;document.head.appendChild(cs);}
  let cur=null,idx=0,built=false;
  function build(){
    if(built)return;built=true;
    const css=document.createElement('style');css.textContent=`
#cardDeck{position:fixed;inset:0;z-index:100100;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.82);
  -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding:1.1rem;--c:#a0a8ff;}
#cardDeck.on{display:flex;}
#cardDeck .cdb{position:relative;width:100%;max-width:370px;max-height:92vh;overflow-y:auto;background:linear-gradient(165deg,#141420,#0a0a10);
  border:1px solid var(--c);border-radius:20px;padding:.85rem 1rem 1rem;box-shadow:0 0 40px -12px var(--c),0 18px 50px rgba(0,0,0,.7);
  animation:cdbIn .26s cubic-bezier(.3,1.35,.5,1);touch-action:pan-y;}
@keyframes cdbIn{from{opacity:0;transform:translateY(14px) scale(.96);}to{opacity:1;transform:none;}}
#cardDeck .cdb-top{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-bottom:.35rem;}
#cardDeck .cdb-k{font-family:'Bebas Neue',sans-serif;font-size:.9rem;letter-spacing:.2em;color:var(--c);opacity:.85;}
#cardDeck .cdb-x{font-family:'Bebas Neue',sans-serif;font-size:1rem;line-height:1;background:transparent;border:1px solid #2a2a38;color:#8a8a9a;
  border-radius:8px;padding:.28rem .5rem;cursor:pointer;}
#cardDeck .cdb-art{display:flex;align-items:center;justify-content:center;height:132px;margin:.15rem 0 .2rem;}
#cardDeck .cdb-art img{width:128px;height:128px;display:block;filter:drop-shadow(0 6px 18px rgba(0,0,0,.55));}
#cardDeck .cdb-t{font-family:'Bebas Neue',sans-serif;font-size:1.45rem;line-height:1.05;letter-spacing:.06em;color:#fff;text-align:center;margin:.1rem 0 .5rem;}
#cardDeck .cdb-p{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:1rem;line-height:1.5;color:#cdcdd8;margin:0 0 .7rem;}
#cardDeck .cdb-boost{font-family:'Bebas Neue',sans-serif;font-size:.85rem;letter-spacing:.16em;color:#6f6f80;text-align:center;min-height:1.1rem;}
#cardDeck .cdb-boost.fresh{color:#8dffd8;}
#cardDeck .cdb-nav{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-top:.7rem;}
#cardDeck .cdb-prev,#cardDeck .cdb-next{font-family:'Bebas Neue',sans-serif;font-size:1rem;letter-spacing:.1em;border-radius:9px;padding:.42rem .8rem;cursor:pointer;
  border:1px solid #2a2a38;background:#15151f;color:#c8c8d8;}
#cardDeck .cdb-next{background:var(--c);border-color:var(--c);color:#0a0a10;}
#cardDeck .cdb-prev:disabled{opacity:.3;cursor:default;}
#cardDeck .cdb-dots{display:flex;gap:.35rem;}
#cardDeck .cdb-dot{width:9px;height:9px;padding:0;border-radius:50%;border:1px solid #3a3a4a;background:#191922;cursor:pointer;}
#cardDeck .cdb-dot.read{border-color:var(--c);background:transparent;box-shadow:inset 0 0 0 2px var(--c);}
#cardDeck .cdb-dot.on{background:var(--c);border-color:var(--c);}
`;
    document.head.appendChild(css);
    const d=document.createElement('div');d.id='cardDeck';
    d.innerHTML='<div class="cdb">'+
      '<div class="cdb-top"><span class="cdb-k"></span><button class="cdb-x" type="button" aria-label="Close">✕</button></div>'+
      '<div class="cdb-art"><img alt=""></div>'+
      '<div class="cdb-t"></div><p class="cdb-p"></p><div class="cdb-boost"></div>'+
      '<div class="cdb-nav"><button class="cdb-prev" type="button">←</button><div class="cdb-dots"></div><button class="cdb-next" type="button">NEXT →</button></div>'+
      '</div>';
    document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target===d)close();});
    d.querySelector('.cdb-x').addEventListener('click',close);
    d.querySelector('.cdb-prev').addEventListener('click',()=>step(-1));
    d.querySelector('.cdb-next').addEventListener('click',()=>step(1));
    let sx=null;
    d.addEventListener('pointerdown',e=>{sx=e.clientX;},{passive:true});
    d.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>42)step(dx<0?1:-1);},{passive:true});
  }
  function paint(){
    const d=$('cardDeck');if(!d||!cur)return;
    const c=cur.cards[idx];
    d.style.setProperty('--c',cur.col);
    d.querySelector('.cdb-k').textContent=cur.name;
    d.querySelector('.cdb-t').textContent=c.title;
    d.querySelector('.cdb-p').textContent=c.text;
    const img=d.querySelector('.cdb-art img');
    const art=(typeof stIconURL==='function')?stIconURL(c.node):'';
    if(art){img.src=art;img.style.display='block';}else img.style.display='none';
    const dots=d.querySelector('.cdb-dots');dots.innerHTML='';
    cur.cards.forEach((k,n)=>{
      const b=document.createElement('button');b.type='button';
      b.className='cdb-dot'+(n===idx?' on':'')+(isRead(k.id)?' read':'');
      b.title=k.title;b.addEventListener('click',()=>{idx=n;paint();});
      dots.appendChild(b);
    });
    d.querySelector('.cdb-prev').disabled=(idx===0);
    d.querySelector('.cdb-next').textContent=(idx<cur.cards.length-1)?'NEXT →':'DONE';
    const fresh=markRead(c.id);
    const boost=d.querySelector('.cdb-boost');
    boost.textContent=fresh?('×'+BOOST.toFixed(2)+' TAP BOOST · SAVED'):'READ';
    boost.classList.toggle('fresh',!!fresh);
  }
  function step(dir){
    if(!cur)return;
    const n=idx+dir;
    if(n<0)return;
    if(n>=cur.cards.length){close();return;}
    idx=n;paint();
  }
  function open(id,start){
    build();
    cur=CHAPTERS.find(c=>c.id===id)||CHAPTERS[0];
    idx=Math.max(0,Math.min(cur.cards.length-1,start||0));
    const d=$('cardDeck');if(!d)return;
    d.classList.add('on');
    paint();
  }
  function close(){const d=$('cardDeck');if(d)d.classList.remove('on');cur=null;try{decorate();}catch(e){}}
  window.openCardDeck=open;
  window.closeCardDeck=close;

  // the deck owns the keyboard while it is up (it registers before js/91, 92, 98 and 99, so it wins the capture phase)
  addEventListener('keydown',e=>{
    const d=$('cardDeck');if(!d||!d.classList.contains('on'))return;
    const k=e.code||e.key;
    if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
    if(k==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();step(-1);return;}
    if(k==='ArrowRight'||k==='Space'||k==='Enter'||k==='NumpadEnter'){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)step(1);return;}
  },true);

  // ── the Vault shows the chapter at the top of its tab ──
  function decorate(){
    const body=$('vaultBody');if(!body)return;
    const tab=(typeof vaultTab!=='undefined')?vaultTab:null;if(!tab)return;
    const list=CHAPTERS.filter(c=>c.tab===tab);if(!list.length)return;
    body.querySelectorAll('.cd-chapter').forEach(e=>e.remove());
    const grid=body.querySelector('.vb-grid');
    list.forEach(c=>{
      const n=c.cards.filter(k=>isRead(k.id)).length;
      const b=document.createElement('button');b.type='button';b.className='cd-chapter';b.style.setProperty('--c',c.col);
      b.innerHTML='<span class="cdc-k">'+esc(c.name)+'</span>'+
        '<span class="cdc-b">'+c.cards.length+' CARDS · '+n+' / '+c.cards.length+' READ</span>'+
        '<span class="cdc-go">OPEN →</span>';
      b.addEventListener('click',()=>open(c.id,0));
      if(grid)body.insertBefore(b,grid);else body.appendChild(b);
    });
    const ph=body.querySelector('.vb-locked');
    if(ph&&/NOTHING HERE/i.test(ph.textContent))ph.remove();
  }
  if(typeof renderVault==='function'){
    const _rv=renderVault;
    window.renderVault=function(){const r=_rv.apply(this,arguments);try{decorate();}catch(e){}return r;};
  }
  // a tab holding a chapter is never empty, even before anything in it is unlocked
  if(typeof vaultTabShown==='function'){
    const _vts=vaultTabShown;
    window.vaultTabShown=function(id){
      if(CHAPTERS.some(c=>c.tab===id)&&typeof vaultTabOpen==='function'&&vaultTabOpen(id))return true;
      return _vts.apply(this,arguments);
    };
  }
})();
