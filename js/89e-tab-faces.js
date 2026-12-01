// ══════════════════════════════════════════════
//  THE TWO DESKTOP TABS (v0.2.299)
//  On a computer the left and right tabs are doors. By default the left one is the BUNKER and the right one is EXPLORE,
//  and right-clicking either tab (or tapping it in the VIEW page) lets you point it at something else: the minigame
//  cockpit or the Knowledge Vault.
//
//  The choice is saved (tabFaces) and only ever changes what that tab opens and what it is called. The native room of
//  each tab keeps its own behaviour untouched: the bunker still collapses and expands, and Explore still docks.
//  Phones are left alone: Bunker stays left, Explore stays right.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const desk=()=>document.body.classList.contains('desktop-mode');

  // the rooms a tab can be pointed at
  const ROOMS=[
    {id:'bunker',  label:'BUNKER',  open:()=>typeof openBunker==='function'&&openBunker()},
    {id:'explore', label:'EXPLORE', open:()=>{if(typeof stExploreExpand==='function')stExploreExpand();else if(typeof openSkillTree==='function')openSkillTree();}},
    {id:'cockpit', label:'COCKPIT', open:()=>typeof openCockpit==='function'&&openCockpit()},
    {id:'vault',   label:'VAULT',   open:()=>typeof openVault==='function'&&openVault()}
  ];
  const room=id=>ROOMS.find(r=>r.id===id)||null;
  const faces=()=>{if(typeof tabFaces==='undefined'||!tabFaces){window.tabFaces={left:'bunker',right:'explore'};}return tabFaces;};

  const TABS={
    left:{btn:'collapseBunkerBtn',native:'bunker',label:'BUNKER'},
    right:{btn:'collapseShopBtn',native:'explore',label:'EXPLORE'}
  };

  function save(){if(typeof autoSave==='function')try{autoSave();}catch(e){}}
  function paintLabels(){
    if(!desk())return;
    const f=faces();
    Object.keys(TABS).forEach(side=>{
      const t=TABS[side],btn=$(t.btn);if(!btn)return;
      const r=room(f[side]);
      const name=r?r.label:t.label;
      // the buttons read "◀ BUNKER" / "FUSEBOX ▶", so only the word is swapped
      const html=btn.innerHTML;
      if(html.indexOf('</')<0){if(btn.textContent.indexOf(name)<0)btn.textContent=(side==='left'?'◀ ':'')+name+(side==='right'?' ▶':'');}
      else{btn.querySelectorAll('*').forEach(n=>{if(n.children.length===0&&/[A-Z]{4,}/.test(n.textContent))n.textContent=name;});}
    });
  }
  // hiding the native panel of a tab that has been pointed somewhere else
  function paintPanels(){
    if(!desk())return;
    const f=faces();
    const bv=$('bunkerView');
    if(bv){const hide=f.left!=='bunker';if(hide&&bv.style.display!=='none')bv.style.display='none';else if(!hide&&bv.style.display==='none')bv.style.display='';}
    const sv=$('storeView');
    if(sv){const hide=f.right!=='explore'&&typeof skillTreeUnlocked!=='undefined'&&!!skillTreeUnlocked;if(hide&&sv.style.display!=='none')sv.style.display='none';else if(!hide&&sv.style.display==='none')sv.style.display='';}
  }

  // ── the little menu ──
  let menu=null;
  function closeMenu(){if(menu&&menu.parentNode)menu.parentNode.removeChild(menu);menu=null;}
  function openMenu(side,x,y){
    closeMenu();
    const f=faces();
    const m=document.createElement('div');m.id='tabFaceMenu';
    const opts=ROOMS.filter(r=>r.id!=='explore'||(typeof skillTreeUnlocked!=='undefined'&&skillTreeUnlocked)||f.right==='explore');
    m.innerHTML='<div class="tfm-k">LEFT TAB</div>';
    m.querySelector('.tfm-k').textContent=(side==='left'?'LEFT TAB':'RIGHT TAB');
    opts.forEach(r=>{
      const b=document.createElement('button');b.type='button';
      b.className='tfm-row'+(f[side]===r.id?' on':'');
      b.textContent=r.label;
      b.addEventListener('click',()=>{faces()[side]=r.id;save();closeMenu();paintLabels();paintPanels();if(typeof stExploreDock==='function')setTimeout(()=>{try{stExploreDock();}catch(e){}},40);});
      m.appendChild(b);
    });
    document.body.appendChild(m);menu=m;
    const r=m.getBoundingClientRect();
    m.style.left=Math.max(8,Math.min(innerWidth-r.width-8,(x||innerWidth/2)-r.width/2))+'px';
    m.style.top=Math.max(8,Math.min(innerHeight-r.height-8,(y||innerHeight/2)-10))+'px';
  }
  document.addEventListener('contextmenu',e=>{
    if(!desk())return;
    const side=e.target.closest&&e.target.closest('#collapseBunkerBtn,#collapseShopBtn');
    if(!side)return;
    e.preventDefault();e.stopPropagation();
    openMenu(side.id==='collapseBunkerBtn'?'left':'right',e.clientX,e.clientY);
  },true);
  document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target))closeMenu();},true);
  addEventListener('keydown',e=>{if(e.code==='Escape'&&menu)closeMenu();});

  // ── clicking a tab that has been pointed elsewhere ──
  document.addEventListener('click',e=>{
    if(!desk()||!e.target.closest)return;
    const btn=e.target.closest('#collapseBunkerBtn,#collapseShopBtn');if(!btn)return;
    const side=btn.id==='collapseBunkerBtn'?'left':'right';
    const f=faces(),r=room(f[side]);
    if(!r||r.id===TABS[side].native)return;   // native tab: leave the existing behaviour alone
    e.preventDefault();e.stopImmediatePropagation();
    r.open();
  },true);

  // ── the same list in the VIEW page ──
  function buildViewRows(){
    const box=$('settingsBox')||$('settingsPanel');if(!box||box.querySelector('.tf-row'))return;
    const sec=document.createElement('div');sec.className='settings-sec';
    sec.innerHTML='<div class="settings-sec-title">SIDE TABS</div>';
    ['left','right'].forEach(side=>{
      const row=document.createElement('div');row.className='tf-row';
      const lab=document.createElement('div');lab.className='tf-lbl';lab.textContent=(side==='left'?'LEFT TAB':'RIGHT TAB');row.appendChild(lab);
      ROOMS.forEach(r=>{
        const b=document.createElement('button');b.type='button';b.className='tf-chip';b.dataset.side=side;b.dataset.room=r.id;b.textContent=r.label;
        b.addEventListener('click',()=>{faces()[side]=r.id;save();paintLabels();paintPanels();paintChips();if(typeof stExploreDock==='function')setTimeout(()=>{try{stExploreDock();}catch(e){}},40);});
        row.appendChild(b);
      });
      sec.appendChild(row);
    });
    box.appendChild(sec);
    paintChips();
  }
  function paintChips(){
    const f=faces();
    document.querySelectorAll('.tf-chip').forEach(b=>{b.classList.toggle('on',f[b.dataset.side]===b.dataset.room);});
  }

  const css=document.createElement('style');css.textContent=`
#tabFaceMenu{position:fixed;z-index:400;min-width:168px;padding:.35rem;border-radius:12px;background:#0a0f18;
  border:1px solid #1f3d55;box-shadow:0 12px 40px rgba(0,0,0,.7);}
#tabFaceMenu .tfm-k{font-family:'Bebas Neue',sans-serif;font-size:.72rem;letter-spacing:.18em;color:#4f7f9a;padding:.2rem .45rem .3rem;}
#tabFaceMenu .tfm-row{display:block;width:100%;text-align:left;font-family:'Bebas Neue',sans-serif;font-size:1rem;
  letter-spacing:.1em;color:#cfe6f5;background:transparent;border:0;border-radius:8px;padding:.35rem .5rem;cursor:pointer;}
#tabFaceMenu .tfm-row:hover{background:#122334;}
#tabFaceMenu .tfm-row.on{color:#0a0f18;background:#7fe3c0;}
.tf-row{display:flex;align-items:center;gap:.3rem;flex-wrap:wrap;padding:.35rem 0;}
.tf-lbl{font-family:'Bebas Neue',sans-serif;font-size:.9rem;letter-spacing:.12em;color:#7a8a95;min-width:5.6rem;}
.tf-chip{font-family:'Bebas Neue',sans-serif;font-size:.9rem;letter-spacing:.1em;padding:.25rem .55rem;border-radius:8px;
  border:1px solid #26343f;background:#0d141b;color:#9fb4c2;cursor:pointer;}
.tf-chip.on{border-color:#7fe3c0;color:#0a0f18;background:#7fe3c0;}`;
  document.head.appendChild(css);

  setInterval(()=>{if(desk()){paintLabels();paintPanels();buildViewRows();}},900);
  setTimeout(()=>{paintLabels();buildViewRows();},400);
  window.stTabFaces=paintLabels;
})();
