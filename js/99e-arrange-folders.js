// ══════════════════════════════════════════════════════════════════════════════
//  ARRANGEMENT + PATTERN FOLDERS (v0.2.367, Tyler)
//  • CURRENT: an arrangement bar can hold whatever is in the sequencer right now ('cur', read live by js/06's
//    arrPat). The first time the arrangement tab opens, all of its empty bars are CURRENT, so it plays straight away.
//  • Tapping a bar opens the picker: CURRENT, EMPTY, then your patterns as MAIN + folders. When the bar holds a
//    pattern shorter than the sequencer (16 in a 32/64, 32 in a 64) the top of the picker switches it between
//    LOOP (repeat to fill the bar, the default) and ONCE (play it once, then rest).
//  • Patterns live in MAIN or in a folder inside MAIN (pattern.folder = folder name, patFolders = the list).
//    The SAVE / LOAD PATTERN window gets + NEW FOLDER, folders that open and close, and a ⚙ per pattern to rename
//    it or move it to another folder. Deleting a folder moves its patterns back to MAIN.
//  v0.2.368 (Tyler): folders go 3 levels deep (MAIN › A › B › C; a folder is the path 'A/B/C'), and ARRANGEMENTS
//    and SONGS get the same library: SAVE/LOAD ARRANGEMENT (save, load into the grid, ⚙ name + folder, delete) and
//    a new SAVE/LOAD SONG on the song tab (savedSongs = {name,color,slots,folder}). The song's arrangement pickers
//    show the arrangement folders too. Deleting a folder moves everything in it up into the folder it sat in.
//  js/06 keeps the playing / saving side (arrPat, arrBarLen, arrStepOf, arrFit, patFolders).
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const save=()=>{try{if(typeof autoSave==='function')autoSave();}catch(e){}};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  const css=document.createElement('style');css.textContent=`
.seq-arr-bar-fit{font-family:'Bebas Neue',sans-serif;font-size:.62rem;letter-spacing:.12em;color:#8f97d8;opacity:.8;line-height:1;margin-top:2px;}
.pf-head{display:flex;align-items:center;gap:.45rem;padding:.5rem .6rem;margin:.15rem 0;border-radius:10px;border:1px solid #2a2f62;background:#0b0e24;
  color:#cfd4ff;font-family:'Bebas Neue',sans-serif;letter-spacing:.12em;font-size:1rem;cursor:pointer;user-select:none;-webkit-user-select:none;}
.pf-head .pf-car{display:inline-block;width:.8rem;transition:transform .15s;color:#8f97d8;}
.pf-head.open .pf-car{transform:rotate(90deg);}
.pf-head .pf-n{margin-left:auto;font-size:.8rem;color:#6d74b8;}
.pf-head .pf-x{border:1px solid #553040;background:#1a0b12;color:#e0485c;border-radius:7px;font-family:inherit;font-size:.8rem;padding:.1rem .45rem;cursor:pointer;}
.pf-head .pf-add{border:1px solid #3a3f7a;background:#0d1030;color:#a0a8ff;border-radius:7px;font-family:inherit;font-size:.8rem;padding:.1rem .45rem;cursor:pointer;}
.pf-head .pf-n+.pf-add,.pf-head .pf-n+.pf-x{margin-left:.1rem;}
.pf-kids{margin-left:.9rem;padding-left:.55rem;border-left:1px dashed #2a2f62;display:none;}
.pf-head.open+.pf-kids{display:block;}
.pf-sec{font-family:'Bebas Neue',sans-serif;letter-spacing:.3em;font-size:.72rem;color:#6d74b8;margin:.55rem 0 .15rem;}
.pf-row{display:flex;gap:.4rem;align-items:stretch;margin:.18rem 0;}
.pf-row>.confirm-btn{margin:0;}
.pf-gear{flex:0 0 auto;width:2.8rem;padding-left:0!important;padding-right:0!important;color:#a0a8ff!important;border-color:#3a3f7a!important;}
.pf-fit{display:flex;gap:.4rem;margin:.2rem 0 .6rem;}
.pf-fit button{flex:1;margin:0;font-size:.95rem;}
.pf-fit button.on{background:#0d2a1c!important;color:#00ff88!important;border-color:#00cc88!important;}
#patSetModal{position:fixed;inset:0;z-index:340;background:rgba(0,0,0,.85);display:none;align-items:center;justify-content:center;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}
#patSetModal input,#patSetModal select{width:100%;box-sizing:border-box;font-family:'Bebas Neue',sans-serif;font-size:1.25rem;letter-spacing:.08em;padding:.45rem .6rem;
  border-radius:8px;border:1px solid #2a2a5a;background:#0a0a1a;color:#cfd2ff;margin:.25rem 0 .6rem;}
#patSetModal label{display:block;text-align:left;font-family:'Bebas Neue',sans-serif;letter-spacing:.2em;font-size:.8rem;color:#6d74b8;}`;
  document.head.appendChild(css);

  // ── the very first visit to the arrangement tab: CURRENT in every empty bar ──
  window.arrSeedCurrent=function(){
    if(arrSeeded)return;
    try{ensureArrangement();
      if(arrangement.every(v=>v==null))for(let i=0;i<arrangement.length;i++)arrangement[i]='cur';
      arrSeeded=true;buildArrGrid();save();}catch(e){}
  };

  // ── folders: a folder is a path 'A/B/C' inside MAIN, at most 3 deep ─────────────────────────────────────────
  const MAXD=3;
  const K={
    pat:{word:'PATTERN',items:()=>savedPatterns,get:()=>patFolders,set:v=>{patFolders=v;}},
    arr:{word:'ARRANGEMENT',items:()=>savedArrangements,get:()=>arrFolders,set:v=>{arrFolders=v;}},
    song:{word:'SONG',items:()=>savedSongs,get:()=>songFolders,set:v=>{songFolders=v;}},
  };
  const depth=f=>f?f.split('/').length:0;
  const parentOf=f=>f.indexOf('/')<0?'':f.slice(0,f.lastIndexOf('/'));
  const leaf=f=>f.slice(f.lastIndexOf('/')+1);
  const pretty=f=>'MAIN'+(f?' › '+f.split('/').join(' › '):'');
  // every folder plus its parents (an old one-level list is already valid), sorted so parents come first
  function folders(k){const set=new Set();(K[k].get()||[]).forEach(f=>{if(!f)return;let q=String(f);while(q){set.add(q);q=parentOf(q);}});
    const out=[...set].filter(f=>depth(f)<=MAXD).sort();K[k].set(out);return out;}
  const where=(k,it)=>it&&it.folder&&folders(k).includes(it.folder)?it.folder:'';
  const openF=new Set();
  function tree(k,host,row,opts){
    opts=opts||{};const F=folders(k),items=K[k].items();
    const inSub=(f,g)=>g===f||g.indexOf(f+'/')===0;
    const count=f=>items.filter(it=>{const w=where(k,it);return w&&inSub(f,w);}).length;
    const sec=document.createElement('div');sec.className='pf-sec';sec.textContent='MAIN';host.appendChild(sec);
    const openFor=opts.openFor!=null&&items[opts.openFor]?where(k,items[opts.openFor]):'';
    function level(par,box){
      F.filter(f=>parentOf(f)===par).forEach(f=>{
        const key=k+':'+f,h=document.createElement('div');
        h.className='pf-head'+(openF.has(key)||(openFor&&inSub(f,openFor))?' open':'');
        h.innerHTML='<span class="pf-car">›</span><span>'+esc(leaf(f))+'</span><span class="pf-n">'+count(f)+'</span>';
        if(opts.manage){
          if(depth(f)<MAXD){const ad=document.createElement('button');ad.className='pf-add';ad.textContent='+';ad.setAttribute('aria-label','New folder inside '+leaf(f));
            ad.addEventListener('click',e=>{e.stopPropagation();openF.add(key);newFolder(k,f,()=>opts.rebuild&&opts.rebuild());});h.appendChild(ad);}
          const x=document.createElement('button');x.className='pf-x';x.textContent='✕';x.setAttribute('aria-label','Delete folder '+leaf(f));
          let armed=0,tm=0;x.addEventListener('click',e=>{e.stopPropagation();
            if(!armed){armed=1;x.textContent='DELETE?';tm=setTimeout(()=>{armed=0;x.textContent='✕';},2500);return;}
            clearTimeout(tm);const up=parentOf(f);
            items.forEach(it=>{const w=where(k,it);if(w&&inSub(f,w)){if(up)it.folder=up;else delete it.folder;}});
            K[k].set(F.filter(g=>!inSub(f,g)));save();opts.rebuild&&opts.rebuild();});
          h.appendChild(x);}
        const kids=document.createElement('div');kids.className='pf-kids';
        h.addEventListener('click',()=>{h.classList.toggle('open');if(h.classList.contains('open'))openF.add(key);else openF.delete(key);});
        box.appendChild(h);box.appendChild(kids);
        level(f,kids);
        const mine=items.map((it,i)=>i).filter(i=>where(k,items[i])===f);
        if(!mine.length&&!F.some(g=>parentOf(g)===f)){const e=document.createElement('div');e.className='confirm-sub';e.style.cssText='font-size:.8rem;opacity:.6;margin:.3rem 0;';e.textContent='Empty folder';kids.appendChild(e);}
        mine.forEach(i=>kids.appendChild(row(i)));
      });
    }
    level('',host);
    items.forEach((it,i)=>{if(!where(k,it))host.appendChild(row(i));});
    if(!items.length){const e=document.createElement('div');e.className='confirm-sub';e.style.fontSize='.85rem';e.textContent='No saved '+K[k].word.toLowerCase()+'s yet';host.appendChild(e);}
  }
  const btn=(txt,cls,css)=>{const b=document.createElement('button');b.className='confirm-btn '+(cls||'');b.type='button';b.textContent=txt;if(css)b.style.cssText=css;return b;};
  // a <select> of every folder (MAIN first); 'room' = only folders that can still hold a folder
  function folderSelect(k,pick,room,withNew){
    const sel=document.createElement('select');
    const F=folders(k).filter(f=>!room||depth(f)<MAXD);
    sel.innerHTML='<option value="">MAIN</option>'+F.map(f=>'<option value="'+esc(f)+'">'+esc(pretty(f))+'</option>').join('')+(withNew?'<option value="__new">+ NEW FOLDER…</option>':'');
    sel.value=F.includes(pick)?pick:'';return sel;
  }

  // ── the arrangement bar picker ──
  window.openArrBarPicker=function(i){
    const modal=$('arrBarPickerModal'),list=$('arrBarPickerList');if(!modal||!list)return;
    window.arrPickerBarIdx=i;
    $('arrBarPickerTitle').textContent='BAR '+(i+1)+' — PICK A PATTERN';
    list.innerHTML='';
    const close=()=>{modal.style.display='none';};
    const setBar=v=>{arrangement[i]=v;if(arrFit[i]==null)arrFit[i]='loop';refreshArrBar(i);save();close();};
    // a short pattern in a longer sequencer: loop it (default) or play it once
    const cur=arrPat(arrangement[i]);
    if(cur&&patLen(cur)<STEPS){
      const L=patLen(cur),n=Math.ceil(STEPS/L),f=document.createElement('div');f.className='pf-fit';
      const a=btn('LOOP ×'+n,'no'),b=btn('PLAY ONCE','no');
      const paint=()=>{a.classList.toggle('on',arrFit[i]!=='once');b.classList.toggle('on',arrFit[i]==='once');};
      a.addEventListener('click',()=>{arrFit[i]='loop';paint();refreshArrBar(i);save();});
      b.addEventListener('click',()=>{arrFit[i]='once';paint();refreshArrBar(i);save();});
      paint();f.appendChild(a);f.appendChild(b);
      const lab=document.createElement('div');lab.className='pf-sec';lab.style.marginTop='0';lab.textContent=cur.name+' IS '+L+' STEPS · THE BAR IS '+STEPS;
      list.appendChild(lab);list.appendChild(f);
    }
    const c=btn('CURRENT  ·  WHAT IS IN THE SEQUENCER','no','width:100%;margin:.15rem 0;color:#00ff88;border-color:#00cc88;background:#04170e;'+(arrangement[i]==='cur'?'box-shadow:inset 0 0 0 2px #00ff88;':''));
    c.addEventListener('click',()=>setBar('cur'));list.appendChild(c);
    const e=btn('— EMPTY','no','width:100%;margin:.15rem 0;color:#666;border-color:#333;');e.addEventListener('click',()=>setBar(null));list.appendChild(e);
    tree('pat',list,pi=>{const p=savedPatterns[pi],r=btn(p.name+'  ·  '+patLen(p),'no','width:100%;margin:.15rem 0;color:'+p.color+';border-color:'+p.color+';'+(arrangement[i]===pi?'box-shadow:inset 0 0 0 2px '+p.color+';':''));
      r.addEventListener('click',()=>setBar(pi));return r;},{openFor:typeof arrangement[i]==='number'?arrangement[i]:null});
    modal.style.display='flex';
  };

  // ── settings window (name + folder) and the new-folder box ──
  function setModal(){
    let m=$('patSetModal');if(m)return m;
    m=document.createElement('div');m.id='patSetModal';
    m.innerHTML='<div class="confirm-box" style="max-width:360px;width:90%;"><div class="confirm-title" id="psmTitle" style="color:#a0a8ff;"></div><div id="psmBody"></div></div>';
    document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.style.display='none';});return m;
  }
  const clean=v=>String(v||'').replace(/\//g,' ').trim().replace(/\s+/g,' ').slice(0,24);
  function newFolder(k,inside,after){
    const m=setModal(),body=$('psmBody');$('psmTitle').textContent='NEW FOLDER';body.innerHTML='';
    const lab=document.createElement('label');lab.textContent='FOLDER NAME';const inp=document.createElement('input');inp.maxLength=24;inp.placeholder='Drums, Chorus, Ideas…';
    const l2=document.createElement('label');l2.textContent='INSIDE';const sel=folderSelect(k,inside||'',true,false);
    const ok=btn('CREATE','yes'),no=btn('CANCEL','no');
    ok.addEventListener('click',()=>{const n=clean(inp.value);if(!n){inp.focus();return;}
      const path=(sel.value?sel.value+'/':'')+n;
      if(n.toUpperCase()!=='MAIN'&&depth(path)<=MAXD&&!folders(k).includes(path))K[k].set(folders(k).concat(path));
      let q=path;while(q){openF.add(k+':'+q);q=parentOf(q);}
      save();m.style.display='none';after&&after(path);});
    no.addEventListener('click',()=>{m.style.display='none';after&&after(null);});
    body.appendChild(lab);body.appendChild(inp);body.appendChild(l2);body.appendChild(sel);body.appendChild(ok);body.appendChild(no);
    m.style.display='flex';inp.focus();
  }
  function itemSettings(k,i,after){
    const it=K[k].items()[i];if(!it)return;
    const m=setModal(),body=$('psmBody');$('psmTitle').textContent=K[k].word+' SETTINGS';body.innerHTML='';
    const l1=document.createElement('label');l1.textContent='NAME';const inp=document.createElement('input');inp.maxLength=28;inp.value=it.name;
    const l2=document.createElement('label');l2.textContent='FOLDER';const sel=folderSelect(k,where(k,it),false,true);
    sel.addEventListener('change',()=>{if(sel.value!=='__new')return;const keep=inp.value;
      newFolder(k,where(k,it),n=>{itemSettings(k,i,after);const s2=$('psmBody').querySelector('select'),i2=$('psmBody').querySelector('input');if(i2)i2.value=keep;if(n&&s2)s2.value=n;});});
    const ok=btn('SAVE','yes'),no=btn('CANCEL','no');
    ok.addEventListener('click',()=>{const n=inp.value.trim();if(n)it.name=n;const f=sel.value;if(f&&f!=='__new')it.folder=f;else delete it.folder;
      save();m.style.display='none';try{buildPatLibrary();buildArrGrid();buildSongSlots();}catch(e){}after&&after();});
    no.addEventListener('click',()=>m.style.display='none');
    body.appendChild(l1);body.appendChild(inp);body.appendChild(l2);body.appendChild(sel);body.appendChild(ok);body.appendChild(no);
    m.style.display='flex';
  }
  window.patSettings=(pi,after)=>itemSettings('pat',pi,after);

  // ── one library window for all three (the SAVE / LOAD PATTERN modal, re-titled) ──
  const GEAR='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:0 auto"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  const TR='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:0 auto"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
  const SUB={pat:'Replaces what is on the sequencer now',arr:'Loading replaces the arrangement grid',song:'Loading replaces the song list'};
  function lib(k,onSave,onLoad,onDelete){
    const modal=$('loadPatModal'),list=$('loadPatList');if(!modal||!list)return;
    const box=modal.querySelector('.confirm-box'),t=box&&box.querySelector('.confirm-title'),sub=box&&box.querySelector('.confirm-sub');
    if(t)t.textContent='SAVE / LOAD '+K[k].word;if(sub)sub.textContent=SUB[k];
    const close=()=>{modal.style.display='none';};
    const rebuild=()=>lib(k,onSave,onLoad,onDelete);
    list.innerHTML='';
    const sv=btn('SAVE CURRENT '+K[k].word,'','margin-bottom:.4rem;color:#00ff88;border-color:#00cc88;background:#04170e;');
    sv.addEventListener('click',()=>{close();onSave(rebuild);});list.appendChild(sv);
    const nf=btn('+ NEW FOLDER','no','margin-bottom:.2rem;color:#a0a8ff;border-color:#3a3f7a;');nf.addEventListener('click',()=>newFolder(k,'',rebuild));list.appendChild(nf);
    tree(k,list,i=>{
      const it=K[k].items()[i],col=it.color||'#a0a8ff',wrap=document.createElement('div');wrap.className='pf-row';
      const b=btn(it.name,'no','flex:1 1 auto;color:'+col+';border-color:'+col+';');b.addEventListener('click',()=>{close();onLoad(i);});
      const g=btn('','no pf-gear');g.innerHTML=GEAR;g.setAttribute('aria-label','Settings for '+it.name);g.addEventListener('click',e=>{e.stopPropagation();itemSettings(k,i,rebuild);});
      const del=btn('','no','flex:0 0 auto;width:3.2rem;padding-left:0;padding-right:0;color:#e0485c;border-color:#aa3344;');del.innerHTML=TR;del.setAttribute('aria-label','Delete '+it.name);
      let armed=false,tmr=0;
      del.addEventListener('click',e=>{e.stopPropagation();
        if(!armed){armed=true;del.textContent='SURE?';del.style.background='#5a0f1a';del.style.color='#fff';del.style.width='4.6rem';
          tmr=setTimeout(()=>{armed=false;del.innerHTML=TR;del.style.background='';del.style.color='#e0485c';del.style.width='3.2rem';},2500);return;}
        clearTimeout(tmr);onDelete(i);rebuild();});
      wrap.appendChild(b);wrap.appendChild(g);wrap.appendChild(del);return wrap;
    },{manage:true,rebuild});
    modal.style.display='flex';
  }

  // patterns
  window.openPatLibrary=function(){lib('pat',()=>openSavePatModal(),pi=>loadPatternSmart(pi),pi=>deleteSavedPattern(pi));};

  // arrangements
  let reopenArr=false;
  window.arrSavedHook=function(){if(reopenArr){reopenArr=false;setTimeout(()=>window.openArrLibrary(),120);}};
  function loadArr(ai){
    const a=savedArrangements[ai];if(!a)return;
    arrangeBars=a.bars||arrangement.length||4;arrangement=[...(a.arrangement||[])];arrFit=[...(a.fit||[])];
    ensureArrangement();updateBarsDisplay();save();
    if(seqPlaying&&seqMode==='arrange'){stopSeq();startSeq();}
    if(typeof showToast==='function')showToast('Loaded "'+a.name+'"');
  }
  function fixSlots(slots,ai){return(slots||[]).filter(s=>s&&s.arrIdx!==ai).map(s=>({arrIdx:s.arrIdx>ai?s.arrIdx-1:s.arrIdx}));}
  function deleteArr(ai){
    savedArrangements.splice(ai,1);
    songSlots=fixSlots(songSlots,ai);savedSongs.forEach(s=>{s.slots=fixSlots(s.slots,ai);});
    if(typeof songSlotIdx!=='undefined'&&songSlotIdx>=songSlots.length)songSlotIdx=0;
    try{buildSongSlots();buildSongPhRow();}catch(e){}save();
  }
  window.openArrLibrary=function(){lib('arr',()=>{reopenArr=true;openSaveArrModal();},loadArr,deleteArr);};
  // the Save window's ✕ / outside tap: drop the reopen flag
  ['saveArrClose'].forEach(id=>{const el=$(id);if(el)el.addEventListener('click',()=>{reopenArr=false;});});

  // songs: the song tab gets a SAVE/LOAD SONG button next to + ADD ARRANGEMENT
  const SONG_COLS=['#ffaa00','#44aaff','#ff44aa','#00ff88','#cc44ff','#ff6644','#44ffcc','#ffee44','#a0a8ff','#ff4444'];
  function saveSong(after){
    if(!songSlots.length){if(typeof showToast==='function')showToast('Add an arrangement to the song first');after&&after();return;}
    const m=setModal(),body=$('psmBody');$('psmTitle').textContent='SAVE SONG';body.innerHTML='';
    const l1=document.createElement('label');l1.textContent='NAME';const inp=document.createElement('input');inp.maxLength=28;inp.value='Song '+(savedSongs.length+1);
    const l2=document.createElement('label');l2.textContent='FOLDER';const sel=folderSelect('song','',false,false);
    const ok=btn('SAVE','yes'),no=btn('CANCEL','no');
    ok.addEventListener('click',()=>{const n=inp.value.trim()||('Song '+(savedSongs.length+1));
      const s={name:n,color:SONG_COLS[savedSongs.length%SONG_COLS.length],slots:songSlots.map(x=>({arrIdx:x.arrIdx}))};if(sel.value)s.folder=sel.value;
      savedSongs.push(s);save();m.style.display='none';if(typeof showToast==='function')showToast('Song "'+n+'" saved!');after&&after();});
    no.addEventListener('click',()=>{m.style.display='none';after&&after();});
    body.appendChild(l1);body.appendChild(inp);body.appendChild(l2);body.appendChild(sel);body.appendChild(ok);body.appendChild(no);
    m.style.display='flex';inp.select();
  }
  function loadSong(i){
    const s=savedSongs[i];if(!s)return;
    songSlots=(s.slots||[]).filter(x=>x&&savedArrangements[x.arrIdx]).map(x=>({arrIdx:x.arrIdx}));
    if(typeof songSlotIdx!=='undefined')songSlotIdx=0;
    try{buildSongSlots();buildSongPhRow();}catch(e){}save();
    if(seqPlaying&&seqMode==='song'){stopSeq();if(songSlots.length)startSeq();}
    if(typeof showToast==='function')showToast('Loaded "'+s.name+'"');
  }
  window.openSongLibrary=function(){lib('song',re=>saveSong(re),loadSong,i=>{savedSongs.splice(i,1);save();});};
  (function(){const add=$('seqAddArrToSongBtn');if(!add||$('seqSongLibBtn'))return;
    const b=document.createElement('button');b.className='seq-save-pat-btn';b.id='seqSongLibBtn';b.textContent='SAVE/LOAD SONG';
    b.addEventListener('click',()=>window.openSongLibrary());add.parentNode.insertBefore(b,add.nextSibling);})();

  // the song's arrangement pickers, with the arrangement folders
  function arrPick(title,cur,onPick){
    const modal=$('arrBarPickerModal'),list=$('arrBarPickerList');if(!modal||!list)return;
    $('arrBarPickerTitle').textContent=title;list.innerHTML='';
    tree('arr',list,ai=>{const a=savedArrangements[ai],r=btn(a.name+'  ·  '+a.bars+'B','no','width:100%;margin:.15rem 0;color:'+a.color+';border-color:'+a.color+';'+(cur===ai?'box-shadow:inset 0 0 0 2px '+a.color+';':''));
      r.addEventListener('click',()=>{onPick(ai);modal.style.display='none';});return r;},{openFor:cur});
    modal.style.display='flex';
  }
  window.openSongAddPicker=function(){arrPick('ADD ARRANGEMENT TO SONG',null,ai=>{songSlots.push({arrIdx:ai});buildSongSlots();buildSongPhRow();save();});};
  window.openSongSlotPicker=function(si){arrPick('SLOT '+(si+1)+' — ASSIGN ARRANGEMENT',songSlots[si]?songSlots[si].arrIdx:null,ai=>{songSlots[si]={arrIdx:ai};buildSongSlots();buildSongPhRow();save();});};
})();
