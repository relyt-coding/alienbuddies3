// ══════════════════════════════════════════════════════════════════════════════
//  ONE-SENTENCE CARDS FOR A NEW UNLOCK (v0.2.311)
//
//  Some jobs in the tuning script (js/89g) are not obvious from the thing that
//  appears: switching 16 steps to 32, what the ARRANGEMENT tab is for, what SONG
//  does. When one of those lands, a small card says it in one sentence with a
//  picture of the thing, and goes away with one tap. Shown once, at the moment of
//  the unlock, exactly as Tyler asked.
//
//  There is deliberately no card for the party and buddy keys: those already have
//  their own big reveal (the dancing, the keyboard rising), and a card on top of
//  that would just be in the way. Simple track additions get one card at track 2.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const G='#00ff88', D='#0d2a1e', P='#a0a8ff', Y='#ffd23f';

  // ── the pictures: small, drawn, and about the size of a postage stamp ─────
  function art(kind){
    const box=s=>'<svg viewBox="0 0 132 64" width="132" height="64" aria-hidden="true">'+s+'</svg>';
    const cell=(x,y,w,h,fill,op)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${fill}" opacity="${op==null?1:op}"/>`;
    if(kind==='steps'){
      let s='';for(let i=0;i<16;i++)s+=cell(8+i*7.3,12,5,9,G,i%4===0?.95:.45);
      for(let i=0;i<16;i++)s+=cell(8+i*7.3,30,5,9,G,i%4===0?.95:.45);
      for(let i=0;i<16;i++)s+=cell(8+i*7.3,48,5,9,G,i%4===0?.95:.18);
      return box(s+'<rect x="7" y="44" width="118" height="17" rx="4" fill="none" stroke="'+G+'" stroke-opacity=".55" stroke-dasharray="4 3"/>');
    }
    if(kind==='bpm'){
      return box('<text x="24" y="42" font-family="Bebas Neue,sans-serif" font-size="34" fill="'+P+'">−</text>'
        +'<text x="98" y="42" font-family="Bebas Neue,sans-serif" font-size="34" fill="'+P+'">+</text>'
        +'<text x="66" y="34" font-family="Bebas Neue,sans-serif" font-size="17" fill="#cfd3ff" text-anchor="middle">100 BPM</text>'
        +cell(30,42,72,4,'#2a2a4a')+cell(30,42,34,4,P));
    }
    if(kind==='arr'){
      let s='';for(let i=0;i<3;i++)s+=cell(10+i*20,20,16,12,D)+`<rect x="${10+i*20}" y="20" width="16" height="12" rx="3" fill="none" stroke="${G}" stroke-opacity=".8"/>`;
      s+='<path d="M74 26h14" stroke="'+G+'" stroke-width="2"/><path d="M88 26l-5-4v8z" fill="'+G+'"/>';
      for(let i=0;i<4;i++)s+=cell(92+i*9,20,7,12,G,i%2?.45:.9);
      return box(s+'<text x="66" y="52" font-family="Bebas Neue,sans-serif" font-size="11" fill="#5d8f74" text-anchor="middle">PATTERNS → ONE PART</text>');
    }
    if(kind==='song'){
      let s='';const rows=[[10,1],[10,3],[26,2]];rows.forEach((r,i)=>{for(let k=0;k<r[1]+i;k++)s+=cell(24+k*(78/(r[1]+i)),14+i*16,78/(r[1]+i)-3,11,G,i===0?.85:i===1?.6:.4);});
      return box(s+'<text x="14" y="46" font-family="Bebas Neue,sans-serif" font-size="11" fill="#5d8f74">SONG</text>');
    }
    if(kind==='tracks'){
      let s='';for(let r=0;r<3;r++)for(let i=0;i<8;i++)s+=cell(14+i*13,12+r*16,10,11,G,r===0?.8:.35);
      return box(s+`<rect x="12" y="44" width="108" height="3" rx="1.5" fill="${G}" opacity=".35"/>`);
    }
    if(kind==='vault'){
      return box(`<rect x="34" y="12" width="64" height="42" rx="5" fill="${D}" stroke="${Y}" stroke-width="1.6"/>`
        +`<path d="M66 12v42" stroke="${Y}" stroke-width="1.6" opacity=".8"/>`
        +`<path d="M44 24h14M44 32h14M74 24h14M74 32h14" stroke="${Y}" stroke-width="2" opacity=".55"/>`
        +`<circle cx="98" cy="16" r="6" fill="${Y}" opacity=".9"/>`);
    }
    if(kind==='wifi'){
      return box(`<circle cx="66" cy="46" r="5" fill="${G}"/>`
        +`<path d="M52 36a20 20 0 0 1 28 0" fill="none" stroke="${G}" stroke-width="3" stroke-linecap="round" opacity=".85"/>`
        +`<path d="M42 25a35 35 0 0 1 48 0" fill="none" stroke="${G}" stroke-width="3" stroke-linecap="round" opacity=".5"/>`
        +`<path d="M32 14a50 50 0 0 1 68 0" fill="none" stroke="${G}" stroke-width="3" stroke-linecap="round" opacity=".28"/>`);
    }
    return box('');
  }

  // ── the words: one sentence each, no jargon ──────────────────────────────
  const CARDS={
    trk2:  {t:'A SECOND TRACK',   s:'Every track is another row of instruments in your beat.', art:'tracks'},
    bpm:   {t:'BPM CONTROL',      s:'Use the − and + either side of the tempo to speed the beat up or slow it down.', art:'bpm'},
    s32:   {t:'32 STEPS',         s:'Press STEPS to switch your loop between 16 and 32. The notes you already placed stay where they are.', art:'steps'},
    s64:   {t:'64 STEPS',         s:'STEPS now offers 64 as well, which is four bars, so a part can be twice as long again.', art:'steps'},
    arr:   {t:'ARRANGEMENT',      s:'The ARR tab is where you chain saved patterns together into a longer part of a song.', art:'arr'},
    song:  {t:'SONG',             s:'The SONG tab lines your arrangements up in order, so one part follows another.', art:'song'},
    vault: {t:'THE VAULT',        s:'Tap the book in the top right corner. Reading a card there gives a small permanent boost.', art:'vault'},
    wifi:  {t:'WIFI SIGNAL',      s:'Something new is in the top right corner now: your account, with save codes inside.', art:'wifi'}
  };

  const css=document.createElement('style');css.textContent=`
#tuneCardWrap{position:fixed;inset:0;z-index:520;display:none;align-items:center;justify-content:center;padding:1.1rem;
  background:rgba(0,0,0,.72);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);}
#tuneCardWrap.on{display:flex;}
#tuneCardWrap .tc{width:100%;max-width:330px;border-radius:18px;padding:1rem 1.1rem .9rem;text-align:center;
  background:linear-gradient(165deg,#0b1a14,#050d09);border:1px solid rgba(0,255,136,.4);
  box-shadow:0 0 40px -14px rgba(0,255,136,.7),0 18px 46px rgba(0,0,0,.7);
  animation:tcIn .22s cubic-bezier(.34,1.2,.64,1);}
#tuneCardWrap .tc-art{display:flex;align-items:center;justify-content:center;margin:.15rem 0 .5rem;
  border-radius:12px;background:rgba(0,255,136,.05);border:1px dashed rgba(0,255,136,.22);padding:.35rem;}
#tuneCardWrap .tc-t{font-family:'Bebas Neue',sans-serif;font-size:1.25rem;letter-spacing:.14em;color:#d8ffe9;
  text-shadow:0 0 14px rgba(0,255,136,.5);}
#tuneCardWrap .tc-s{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:.95rem;line-height:1.45;
  color:#a9c7b8;margin:.4rem .2rem .85rem;}
#tuneCardWrap .tc-ok{width:100%;font-family:'Bebas Neue',sans-serif;font-size:1rem;letter-spacing:.14em;padding:.55rem;
  border-radius:11px;border:1px solid #00ff88;background:#0a2015;color:#00ff88;cursor:pointer;
  touch-action:manipulation;transition:background .15s;}
#tuneCardWrap .tc-ok:hover{background:#0d2c1c;}
@keyframes tcIn{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}`;
  document.head.appendChild(css);

  const wrap=document.createElement('div');wrap.id='tuneCardWrap';
  wrap.innerHTML='<div class="tc"><div class="tc-art"></div><div class="tc-t"></div>'
    +'<div class="tc-s"></div><button type="button" class="tc-ok">GOT IT</button></div>';
  document.body.appendChild(wrap);
  wrap.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();close();});
  function close(){wrap.classList.remove('on');}

  function show(id){
    const c=CARDS[id];if(!c)return false;
    wrap.querySelector('.tc-art').innerHTML=art(c.art);
    wrap.querySelector('.tc-t').textContent=c.t;
    wrap.querySelector('.tc-s').textContent=c.s;
    wrap.classList.add('on');
    return true;
  }

  // the tuning script calls this after the spark has landed and the thing is on
  window.tuneCard=show;
  window.tuneCardIds=Object.keys(CARDS);
})();
