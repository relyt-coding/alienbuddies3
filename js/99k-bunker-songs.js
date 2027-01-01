// ══════════════════════════════════════════════
//  BUNKER SONGS + THE SEQUENCER FLOOR (v0.2.394, Tyler: "you can make a song for each bunker you have as its song, or even a
//  playlist, and the floor is a circular view of the sequencer")
//
//  PLAYLIST: bunkerMeta[v].songs = up to 12 entries:
//    {k:'beat',name,color,x,p:{stepCount,layers,roll}}   a copy of the beat you were playing (the bunker owns it)
//    {k:'pat'|'arr'|'song',u,name,x}                     something from your library, found by its .uid (given when it's added,
//                                                        so deleting or sorting the library never points at the wrong one)
//    x = how many times a beat / pattern goes round before the next entry (arrangements and songs play once through).
//  PLAYING: nothing is started or stopped. js/06 seqRunStep asks bunkerSongStep(at) each step; true = "I made the sound", and the
//    sequencer carries on silently underneath, so income, energy and the beat are untouched. Changes of music (walking in or out,
//    another bunker, another entry) wait for the next bar line, so the beat never breaks.
//    Phones: a bunker's music starts when you walk in. Computers keep the bunker open next to the pads, so there it waits for ▶.
//  FLOOR: seqFloor() tells js/99j what is sounding right now: one ring per track (first track outside), 16 steps a turn, step 1
//    at the back, clockwise. Longer loops turn the page every bar.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id),B=document.body,MAX=12;
  const desk=()=>B.classList.contains('desktop-mode'),view=()=>Math.max(0,viewingBunker|0);
  const save=()=>{if(typeof autoSave==='function')autoSave();};
  const meta=v=>{while(bunkerMeta.length<=v)bunkerMeta.push({});return bunkerMeta[v]||(bunkerMeta[v]={});};
  const songsOf=v=>{const m=bunkerMeta[v];return m&&Array.isArray(m.songs)?m.songs:[];};
  const LIB={pat:()=>savedPatterns,arr:()=>savedArrangements,song:()=>savedSongs},WORD={beat:'BEAT',pat:'PATTERN',arr:'ARRANGEMENT',song:'SONG'};
  const find=e=>e.k==='beat'?e.p:(LIB[e.k]()||[]).find(o=>o&&o.uid===e.u)||null;
  const nameOf=e=>{const o=e.k==='beat'?null:find(e);return(o&&o.name)||e.name||WORD[e.k];};
  const colorOf=e=>{const o=e.k==='beat'?e:find(e),c=o&&o.color;return/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'#b48aff';};

  // an entry as a flat list of bars: [{pat, fit, len}]
  const up16=n=>Math.max(16,Math.ceil(n/16)*16);
  function arrBars(a){const o=[];for(let i=0;i<(a.bars||0);i++){const p=arrPat((a.arrangement||[])[i]);o.push({pat:p,fit:(a.fit||[])[i],len:up16(arrBarLen(p))});}return o;}
  function barsOf(e){
    const o=find(e);if(!o)return[];
    if(e.k==='beat'||e.k==='pat')return Array.from({length:Math.max(1,e.x||1)},()=>({pat:o,len:up16(patLen(o))}));
    if(e.k==='arr')return arrBars(o);
    let out=[];(o.slots||[]).forEach(s=>{const a=savedArrangements[s.arrIdx];if(a)out=out.concat(arrBars(a));});return out;
  }

  // ── playing ──
  let on=!desk(),cur=null;               // cur = {v, i, bars, b, st}
  const here=()=>desk()?!!$('bunkerView')&&!$('bunkerView').classList.contains('sidebar-collapsed'):B.classList.contains('bunker-open');
  const wanted=()=>on&&here()&&!(typeof voxIsRecording==='function'&&voxIsRecording())&&songsOf(view()).some(e=>barsOf(e).length);
  function enter(v,i){   // the first entry from i on that can play
    const L=songsOf(v);for(let k=0;k<L.length;k++){const j=(i+k)%L.length,bars=barsOf(L[j]);if(bars.length)return{v,i:j,e:L[j],bars,b:0,st:0};}return null;
  }
  let jump=null;
  const modeStep=()=>seqMode==='arrange'?arrBarStep:seqMode==='song'?songArrBarStep:seqStep;
  const marks=[];                        // what sounds when: the floor shows the newest one whose time has come
  const mark=(at,pat,st)=>{if(!seen())return;marks.push({at,pat,st});if(marks.length>12)marks.shift();};
  const seen=()=>!!(window.__room&&__room.on);
  window.bunkerSongStep=function(at,quiet){
    const w=wanted();
    if(modeStep()%16===0){               // bar line: the only place the music may change
      if(!w)cur=null;
      else if(!cur||cur.v!==view())cur=enter(view(),jump||0);
      else if(jump!=null)cur=enter(view(),jump);
      else if(!songsOf(cur.v).includes(cur.e))cur=enter(cur.v,cur.i);
      if(w||!cur)jump=null;
    }
    if(!cur){if(!quiet){const p=livePat();mark(at,p.pat,p.st);}return false;}
    const bar=cur.bars[cur.b];
    if(!quiet){arrPlayBar(bar.pat,cur.st,bar.fit,at);mark(at,bar.pat,cur.st);}
    if(++cur.st>=bar.len){cur.st=0;if(++cur.b>=cur.bars.length){const v=cur.v,n=songsOf(v).length;cur=n?enter(v,(cur.i+1)%n):null;}}
    return true;
  };
  function livePat(){
    if(seqMode==='arrange')return{pat:arrPat(arrangement[arrBar]),st:arrBarStep};
    if(seqMode==='song'){const s=songSlots[songSlotIdx],a=s&&savedArrangements[s.arrIdx];return{pat:a?arrPat(a.arrangement[songArrBar]):null,st:songArrBarStep};}
    return{pat:curPatObj(),st:seqStep};
  }

  // ── the floor ──
  window.seqFloor=function(now,playing){
    let pat=null,st=-1;
    if(playing&&marks.length&&audioCtx){const t=audioCtx.currentTime;let m=marks[0];for(const k of marks)if(k.at<=t+.005)m=k;pat=m.pat;st=m.st;}
    else{marks.length=0;const e=on&&here()?songsOf(view()).find(x=>barsOf(x).length):null;pat=e?barsOf(e)[0].pat:livePat().pat;}
    if(!pat||!pat.layers)return null;
    const L=patLen(pat),page=st<0?0:Math.floor((st%up16(L))/16)*16,tr=pat.layers.filter(l=>l&&!l.muted&&SOUND_MAP[l.soundId]);
    if(!tr.length)return null;
    const keep=tr.length>8?tr.filter(l=>Array.prototype.some.call(l.steps,Boolean)).slice(0,8):tr;
    return{step:st<0?-1:st%16,rows:keep.map(l=>({c:SOUND_MAP[l.soundId].color||'#b48aff',on:i=>{const k=arrStepOf(pat,page+i,'loop');return!!l.steps[k];}}))};
  };

  // ── the pill in the room ──
  const css=document.createElement('style');css.textContent=`
#bkSong{position:absolute;left:9px;top:9px;z-index:1;display:none;align-items:stretch;height:2.25rem;max-width:calc(100% - 11.2rem);border-radius:12px;overflow:hidden;
  border:1px solid rgba(200,170,255,.55);background:rgba(24,10,54,.82);color:#e9dcff;font-family:'Bebas Neue',sans-serif;letter-spacing:.08em;line-height:1;}
#bkSong.show{display:flex;}
#bkSong button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}
#bkSong button:focus-visible{box-shadow:inset 0 0 0 2px #ffe14d;}
#bkSong #bkSongPlay{flex:none;width:2.3rem;justify-content:center;border-right:1px solid rgba(200,170,255,.3);}
#bkSong #bkSongPlay svg{width:1rem;height:1rem;}
#bkSong #bkSongName{min-width:0;padding:0 .7rem;font-size:1rem;}
#bkSongName span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
#bkSong:not(.has) #bkSongPlay#bkSongPlay{display:none;}
body.phone-land #bkSong{left:auto;right:10.2rem;max-width:14rem;}
#bkSongModal{position:fixed;top:0;right:0;bottom:0;left:0;z-index:345;display:none;align-items:center;justify-content:center;background:rgba(5,0,20,.8);padding:.8rem;box-sizing:border-box;}
#bkSongModal.open{display:flex;}
.bks-box{width:100%;max-width:25rem;max-height:100%;display:flex;flex-direction:column;box-sizing:border-box;border-radius:20px;border:2px solid #7a55b8;background:#170b2e;padding:1rem;font-family:'Bebas Neue',sans-serif;letter-spacing:.06em;color:#efe6ff;}
.bks-title{font-size:1.7rem;line-height:1;text-align:center;margin-bottom:.8rem;letter-spacing:.1em;}
.bks-list{overflow:auto;-webkit-overflow-scrolling:touch;min-height:0;flex:0 1 auto;padding:2px;}
.bks-sec{font-size:1rem;letter-spacing:.16em;color:#b79be8;margin:.9rem 0 .35rem;}
.bks-row{display:flex;align-items:stretch;gap:.4rem;margin:.4rem 0;}
.bks-row button,.bks-act{font-family:inherit;letter-spacing:inherit;line-height:1.05;color:inherit;background:#26144a;border:1px solid #59408c;border-radius:12px;min-height:2.9rem;cursor:pointer;touch-action:manipulation;}
.bks-main{flex:1 1 0;min-width:0;text-align:left;padding:.35rem .7rem;border-left:6px solid var(--c)!important;font-size:1.15rem;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
.bks-main small{display:block;font-size:.9rem;letter-spacing:.1em;color:#b79be8;margin-top:.1rem;}
.bks-row.now .bks-main{background:#3d2175;box-shadow:inset 0 0 0 2px var(--c);}
.bks-sq{flex:none;width:2.9rem;font-size:1.15rem;padding:0;}
.bks-sq:disabled{opacity:.3;}
.bks-act{width:100%;font-size:1.15rem;margin-top:.5rem;padding:.3rem;}
.bks-act.go{background:#6b3fd0;border-color:#a98aff;}
.bks-box button:focus-visible{outline:none;box-shadow:inset 0 0 0 2px #ffe14d;}`;
  document.head.appendChild(css);
  const room=$('playRoom');if(!room)return;
  const PLAY='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5v15l12-7.5z" fill="currentColor"/></svg>',PAUSE='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3h4v14H4zM12 3h4v14h-4z" fill="currentColor"/></svg>';
  const pill=document.createElement('div');pill.id='bkSong';
  pill.innerHTML='<button type="button" id="bkSongPlay"></button><button type="button" id="bkSongName"><span></span></button>';room.appendChild(pill);
  const playB=$('bkSongPlay'),nameB=$('bkSongName'),nameT=nameB.firstChild;
  let pk='';
  function paint(){
    const L=songsOf(view()),has=L.length>0,sounding=on&&seqPlaying,e=has?(cur&&cur.v===view()?cur.e:L[0]):null;
    const k=[drum.seqTracks>=3||has,has,sounding,e?nameOf(e)+colorOf(e):''].join('|');if(k===pk)return;pk=k;
    pill.classList.toggle('show',drum.seqTracks>=3||has);pill.classList.toggle('has',has);
    playB.innerHTML=sounding?PAUSE:PLAY;playB.setAttribute('aria-label',sounding?'Pause the bunker song':'Play the bunker song');
    nameT.textContent=has?nameOf(e):'ADD A SONG';nameB.style.color=has?colorOf(e):'';
    if(modal.classList.contains('open'))render();
  }
  playB.addEventListener('click',()=>{if(on&&seqPlaying)on=false;else{on=true;try{getCtx();}catch(e){}if(!seqPlaying)startSeq();}paint();});
  nameB.addEventListener('click',()=>{getCtx();open();});
  // walking in starts the music (phones)
  let was=false;new MutationObserver(()=>{const o=B.classList.contains('bunker-open');if(o&&!was&&!desk())on=true;was=o;}).observe(B,{attributes:true,attributeFilter:['class']});

  // ── the playlist window ──
  const modal=document.createElement('div');modal.id='bkSongModal';modal.innerHTML='<div class="bks-box" role="dialog" aria-label="Bunker playlist"></div>';document.body.appendChild(modal);
  const box=modal.firstChild;let lib=false;
  const el=(t,c,txt)=>{const n=document.createElement(t);if(c)n.className=c;if(txt!=null)n.textContent=txt;if(t==='button')n.type='button';return n;};
  function open(){lib=false;modal.classList.add('open');render();}
  function close(){modal.classList.remove('open');paint();}
  modal.addEventListener('click',e=>{if(e.target===modal)close();});
  function put(e){const m=meta(view());if(!Array.isArray(m.songs))m.songs=[];if(m.songs.length>=MAX){if(typeof showToast==='function')showToast('This playlist is full.');return;}
    m.songs.push(e);if(!desk())on=true;save();render();paint();}
  function addBeat(){
    const c=curPatObj(),used=c.layers.filter(l=>Array.prototype.some.call(l.steps,Boolean));
    const L=songsOf(view());let n=1;while(L.some(e=>e.name==='BEAT '+n))n++;
    put({k:'beat',name:'BEAT '+n,color:(SOUND_MAP[(used[0]||{}).soundId]||{}).color||'#b48aff',x:4,
      p:{stepCount:STEPS,layers:used.filter(l=>!l.muted).map(l=>({soundId:l.soundId,steps:Array.from(l.steps).slice(0,STEPS).map(Boolean),vols:Array.from(l.vols).slice(0,STEPS),muted:false})),
        roll:typeof rollSlice==='function'&&typeof musicHas==='function'&&musicHas('mt_piano')?rollSlice(pianoRoll,0,STEPS):undefined}});
  }
  const canBeat=()=>seqLayers.some(l=>!l.muted&&Array.prototype.some.call(l.steps.slice(0,STEPS),Boolean));
  const newUid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  function render(){
    const v=view(),L=songsOf(v),foc=document.activeElement&&box.contains(document.activeElement)?[...box.querySelectorAll('button')].indexOf(document.activeElement):-1,top=(box.querySelector('.bks-list')||{}).scrollTop||0;
    box.innerHTML='';box.appendChild(el('div','bks-title',lib?'YOUR LIBRARY':(typeof bunkerName==='function'?bunkerName(v):'BUNKER')+' PLAYLIST'));
    const list=el('div','bks-list');box.appendChild(list);
    if(lib){
      ['pat','arr','song'].forEach(k=>{const I=(LIB[k]()||[]).filter(Boolean);if(!I.length)return;list.appendChild(el('div','bks-sec',WORD[k]+'S'));
        I.forEach(o=>{const r=el('div','bks-row'),b=el('button','bks-main',o.name||WORD[k]);b.style.setProperty('--c',/^#[0-9a-f]{3,8}$/i.test(o.color||'')?o.color:'#b48aff');
          b.addEventListener('click',()=>{if(!o.uid)o.uid=newUid();lib=false;put({k,u:o.uid,name:String(o.name||'').slice(0,28),x:k==='pat'?4:1});});r.appendChild(b);list.appendChild(r);});});
      const bk=el('button','bks-act','BACK');bk.addEventListener('click',()=>{lib=false;render();});box.appendChild(bk);
    }else{
      L.forEach((e,i)=>{
        const r=el('div','bks-row'+(cur&&cur.e===e&&on?' now':'')),b=el('button','bks-main',nameOf(e));r.style.setProperty('--c',colorOf(e));
        const gone=!barsOf(e).length;b.appendChild(el('small','',gone?'DELETED':WORD[e.k]));
        b.addEventListener('click',()=>{if(gone)return;jump=i;on=true;if(!seqPlaying)startSeq();paint();});r.appendChild(b);
        if(e.k==='beat'||e.k==='pat'){const x=el('button','bks-sq','×'+(e.x||1));x.setAttribute('aria-label','Times it repeats: '+(e.x||1));x.addEventListener('click',()=>{e.x={1:2,2:4,4:8,8:1}[e.x||1]||4;if(cur&&cur.e===e){cur.bars=barsOf(e);cur.b=Math.min(cur.b,cur.bars.length-1);}save();render();});r.appendChild(x);}
        if(L.length>1){const u=el('button','bks-sq','▲');u.setAttribute('aria-label','Move up');u.disabled=i===0;u.addEventListener('click',()=>{L.splice(i-1,0,L.splice(i,1)[0]);if(cur)cur.i=Math.max(0,L.indexOf(cur.e));save();render();});r.appendChild(u);}
        const d=el('button','bks-sq','✕');d.setAttribute('aria-label','Remove from the playlist');d.addEventListener('click',()=>{L.splice(i,1);save();render();paint();});r.appendChild(d);
        list.appendChild(r);});
      if(L.length<MAX){
        if(canBeat()){const a=el('button','bks-act go','+ MY CURRENT BEAT');a.addEventListener('click',addBeat);box.appendChild(a);}
        if(['pat','arr','song'].some(k=>(LIB[k]()||[]).length)){const a=el('button','bks-act','+ FROM MY LIBRARY');a.addEventListener('click',()=>{lib=true;render();});box.appendChild(a);}
      }
      const d=el('button','bks-act','DONE');d.addEventListener('click',close);box.appendChild(d);
    }
    list.scrollTop=top;if(foc>=0){const q=box.querySelectorAll('button');(q[Math.min(foc,q.length-1)]||box).focus();}
  }
  // keyboard / controller: arrows walk the buttons, SPACE / ENTER press, ESC closes
  window.addEventListener('keydown',e=>{
    if(!modal.classList.contains('open'))return;const k=e.code||e.key;
    if(!/^(Arrow|Space|Enter|NumpadEnter|Escape)/.test(k))return;e.preventDefault();e.stopImmediatePropagation();
    if(k==='Escape'){if(lib){lib=false;render();}else close();return;}
    const q=[...box.querySelectorAll('button:not(:disabled)')],i=q.indexOf(document.activeElement);
    if(/^Arrow/.test(k)){const d=/Left|Up/.test(k)?-1:1;(q[i<0?0:(i+d+q.length)%q.length]||box).focus();}
    else if(!e.repeat&&i>=0)q[i].click();
  },true);

  setInterval(()=>{if(B.classList.contains('game-active'))paint();},250);
  if(typeof loadFromSave==='function'){const f=window.loadFromSave;window.loadFromSave=function(){cur=null;jump=null;marks.length=0;pk='';on=!desk();modal.classList.remove('open');return f.apply(this,arguments);};}
  window.__bks={get cur(){return cur;},get on(){return on;},set on(v){on=v;},songsOf,addBeat,marks,barsOf,put,open,close};
})();
