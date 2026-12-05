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

  // ── a folder tree: MAIN's loose patterns, then each folder (open / closed) ──
  const openF=new Set();
  function tree(host,row,opts){
    const loose=[],byF={};patFolders.forEach(f=>byF[f]=[]);
    savedPatterns.forEach((p,pi)=>{const f=p.folder;if(f&&byF[f])byF[f].push(pi);else loose.push(pi);});
    const sec=document.createElement('div');sec.className='pf-sec';sec.textContent='MAIN';host.appendChild(sec);
    patFolders.forEach(f=>{
      const h=document.createElement('div');h.className='pf-head'+(openF.has(f)||(opts&&opts.openFor&&byF[f].includes(opts.openFor))?' open':'');
      h.innerHTML='<span class="pf-car">›</span><span>'+esc(f)+'</span><span class="pf-n">'+byF[f].length+'</span>';
      if(opts&&opts.manage){const x=document.createElement('button');x.className='pf-x';x.textContent='✕';x.setAttribute('aria-label','Delete folder '+f);
        let armed=0,tm=0;x.addEventListener('click',e=>{e.stopPropagation();
          if(!armed){armed=1;x.textContent='DELETE?';tm=setTimeout(()=>{armed=0;x.textContent='✕';},2500);return;}
          clearTimeout(tm);patFolders=patFolders.filter(q=>q!==f);savedPatterns.forEach(p=>{if(p.folder===f)delete p.folder;});save();opts.rebuild&&opts.rebuild();});
        h.appendChild(x);}
      const kids=document.createElement('div');kids.className='pf-kids';
      h.addEventListener('click',()=>{h.classList.toggle('open');if(h.classList.contains('open'))openF.add(f);else openF.delete(f);});
      host.appendChild(h);host.appendChild(kids);
      if(!byF[f].length){const e=document.createElement('div');e.className='confirm-sub';e.style.cssText='font-size:.8rem;opacity:.6;margin:.3rem 0;';e.textContent='Empty folder';kids.appendChild(e);}
      byF[f].forEach(pi=>kids.appendChild(row(pi)));
    });
    loose.forEach(pi=>host.appendChild(row(pi)));
    if(!savedPatterns.length){const e=document.createElement('div');e.className='confirm-sub';e.style.fontSize='.85rem';e.textContent='No saved patterns yet';host.appendChild(e);}
  }
  const btn=(txt,cls,css)=>{const b=document.createElement('button');b.className='confirm-btn '+(cls||'');b.type='button';b.textContent=txt;if(css)b.style.cssText=css;return b;};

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
    tree(list,pi=>{const p=savedPatterns[pi],r=btn(p.name+'  ·  '+patLen(p),'no','width:100%;margin:.15rem 0;color:'+p.color+';border-color:'+p.color+';'+(arrangement[i]===pi?'box-shadow:inset 0 0 0 2px '+p.color+';':''));
      r.addEventListener('click',()=>setBar(pi));return r;},{openFor:typeof arrangement[i]==='number'?arrangement[i]:null});
    modal.style.display='flex';
  };

  // ── pattern settings: name + folder (and the new-folder box) ──
  function setModal(){
    let m=$('patSetModal');if(m)return m;
    m=document.createElement('div');m.id='patSetModal';
    m.innerHTML='<div class="confirm-box" style="max-width:360px;width:90%;"><div class="confirm-title" id="psmTitle" style="color:#a0a8ff;"></div><div id="psmBody"></div></div>';
    document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.style.display='none';});return m;
  }
  function newFolder(after,preset){
    const m=setModal(),body=$('psmBody');$('psmTitle').textContent='NEW FOLDER';body.innerHTML='';
    const lab=document.createElement('label');lab.textContent='FOLDER NAME (INSIDE MAIN)';const inp=document.createElement('input');inp.maxLength=24;inp.value=preset||'';inp.placeholder='Drums, Chorus, Ideas…';
    const ok=btn('CREATE','yes'),no=btn('CANCEL','no');
    ok.addEventListener('click',()=>{const n=inp.value.trim().replace(/\s+/g,' ');if(!n){inp.focus();return;}
      if(!patFolders.includes(n)&&n.toUpperCase()!=='MAIN')patFolders.push(n);openF.add(n);save();m.style.display='none';after&&after(n);});
    no.addEventListener('click',()=>{m.style.display='none';after&&after(null);});
    body.appendChild(lab);body.appendChild(inp);body.appendChild(ok);body.appendChild(no);
    m.style.display='flex';inp.focus();
  }
  function patSettings(pi,after){
    const p=savedPatterns[pi];if(!p)return;
    const m=setModal(),body=$('psmBody');$('psmTitle').textContent='PATTERN SETTINGS';body.innerHTML='';
    const l1=document.createElement('label');l1.textContent='NAME';const inp=document.createElement('input');inp.maxLength=28;inp.value=p.name;
    const l2=document.createElement('label');l2.textContent='FOLDER';const sel=document.createElement('select');
    const fill=pick=>{sel.innerHTML='<option value="">MAIN</option>'+patFolders.map(f=>'<option value="'+esc(f)+'">MAIN › '+esc(f)+'</option>').join('')+'<option value="__new">+ NEW FOLDER…</option>';sel.value=pick||'';};
    fill(p.folder&&patFolders.includes(p.folder)?p.folder:'');
    sel.addEventListener('change',()=>{if(sel.value!=='__new')return;const keep=inp.value;
      newFolder(n=>{patSettings(pi,after);const s2=$('psmBody').querySelector('select'),i2=$('psmBody').querySelector('input');if(i2)i2.value=keep;if(n&&s2)s2.value=n;});});
    const ok=btn('SAVE','yes'),no=btn('CANCEL','no');
    ok.addEventListener('click',()=>{const n=inp.value.trim();if(n)p.name=n;const f=sel.value;if(f&&f!=='__new')p.folder=f;else delete p.folder;
      save();m.style.display='none';try{buildPatLibrary();buildArrGrid();}catch(e){}after&&after();});
    no.addEventListener('click',()=>m.style.display='none');
    body.appendChild(l1);body.appendChild(inp);body.appendChild(l2);body.appendChild(sel);body.appendChild(ok);body.appendChild(no);
    m.style.display='flex';
  }
  window.patSettings=patSettings;

  // ── SAVE / LOAD PATTERN window, with folders ──
  const GEAR='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:0 auto"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  const TR='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:0 auto"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
  function openLib(){
    const modal=$('loadPatModal'),list=$('loadPatList');if(!modal||!list)return;
    const close=()=>{modal.style.display='none';};
    const rebuild=()=>openLib();
    list.innerHTML='';
    const sv=btn('SAVE CURRENT PATTERN','','margin-bottom:.4rem;color:#00ff88;border-color:#00cc88;background:#04170e;');
    sv.addEventListener('click',()=>{close();openSavePatModal();});list.appendChild(sv);
    const nf=btn('+ NEW FOLDER','no','margin-bottom:.2rem;color:#a0a8ff;border-color:#3a3f7a;');nf.addEventListener('click',()=>newFolder(()=>openLib()));list.appendChild(nf);
    tree(list,pi=>{
      const pat=savedPatterns[pi],wrap=document.createElement('div');wrap.className='pf-row';
      const b=btn(pat.name,'no','flex:1 1 auto;color:'+pat.color+';border-color:'+pat.color+';');b.addEventListener('click',()=>{close();loadPatternSmart(pi);});
      const g=btn('','no pf-gear');g.innerHTML=GEAR;g.setAttribute('aria-label','Settings for '+pat.name);g.addEventListener('click',e=>{e.stopPropagation();patSettings(pi,rebuild);});
      const del=btn('','no','flex:0 0 auto;width:3.2rem;padding-left:0;padding-right:0;color:#e0485c;border-color:#aa3344;');del.innerHTML=TR;del.setAttribute('aria-label','Delete '+pat.name);
      let armed=false,tmr=0;
      del.addEventListener('click',e=>{e.stopPropagation();
        if(!armed){armed=true;del.textContent='SURE?';del.style.background='#5a0f1a';del.style.color='#fff';del.style.width='4.6rem';
          tmr=setTimeout(()=>{armed=false;del.innerHTML=TR;del.style.background='';del.style.color='#e0485c';del.style.width='3.2rem';},2500);return;}
        clearTimeout(tmr);deleteSavedPattern(pi);rebuild();});
      wrap.appendChild(b);wrap.appendChild(g);wrap.appendChild(del);return wrap;
    },{manage:true,rebuild});
    modal.style.display='flex';
  }
  window.openPatLibrary=openLib;
})();
