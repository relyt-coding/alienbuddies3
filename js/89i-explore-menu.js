// ══════════════════════════════════════════════
//  THE EXPLORE MENU (v0.2.335, Tyler)
//  The right-hand panel used to hold a mini copy of the skill tree, which never read well at a third of the
//  screen. It is a MENU now, the way a shop reads:
//    • four tabs along the top, one per Quad Sun (the four paths)
//    • under a tab, the sun itself (the upgrade), then its categories (A, B, C...)
//    • a category opens into its own rows (1, 2, 3...) with the price and a GET button
//  Full screen is still the only place to experience the real tree; this is just the list.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const B=document.body.classList;
  const TABS=[
    {id:'sun_points',   branch:'points',   name:'MUSICAL TOOLKIT', col:'#ffcc00'},
    {id:'sun_planets',  branch:'planets',  name:'PLANET ATLAS',    col:'#aa66ff'},
    {id:'sun_minigames',branch:'minigames',name:'MINIGAME NEXUS',  col:'#ff6644'},
    {id:'sun_aliens',   branch:'aliens',   name:'ALIEN EVOLUTION', col:'#44eebb'}
  ];
  let host=null, tab=null, kids=null, hubs=null, expanded=new Set(), lastKey='';

  const css=document.createElement('style');css.textContent=`
#exploreDock.exd-menu .exd-z{display:none!important;}
#exploreDock.exd-menu .exd-body{padding:0;}
.exd-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:.5rem .55rem .45rem;border-bottom:1px solid #0a0a2a;flex-shrink:0;}
.exd-tab{font-family:'Bebas Neue',sans-serif;letter-spacing:.05em;line-height:1;padding:.42rem .2rem .38rem;border-radius:9px;
  border:1px solid #1a2240;background:#060a16;color:#5b6d8f;cursor:pointer;touch-action:manipulation;
  display:flex;flex-direction:column;align-items:center;gap:3px;}
.exd-tab b{font-weight:400;font-size:1.22rem;}
.exd-tab small{font-size:.6rem;letter-spacing:.05em;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.8;}
.exd-tab.on{background:#0b1226;color:#fff;border-color:currentColor;box-shadow:0 0 14px -6px currentColor;}
.exd-tab.dark{opacity:.45;}
.exd-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:.4rem .45rem 3rem;}
.exd-row{display:flex;align-items:center;gap:.45rem;padding:.4rem .5rem .38rem;border-radius:9px;margin-bottom:3px;
  background:#070b16;border:1px solid #131a30;cursor:pointer;touch-action:manipulation;}
.exd-row:active{background:#0b1224;}
.exd-row .cx{flex:none;width:11px;text-align:center;font-size:.68rem;color:#4a5a7a;}
.exd-row .exd-ic{flex:none;width:27px;height:27px;border-radius:50%;background-size:cover;background-position:center;
  box-shadow:0 0 0 1px rgba(255,255,255,.10),0 0 8px -3px rgba(120,200,255,.6);}
.exd-row.d1 .exd-ic{width:31px;height:31px;}
.exd-row .nm{flex:1;min-width:0;font-family:'Bebas Neue',sans-serif;font-size:1.05rem;letter-spacing:.05em;line-height:1.05;
  color:#d6e2ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.exd-row .nm i{display:block;font-style:normal;font-size:.68rem;letter-spacing:.02em;color:#6c7c9c;
  font-family:system-ui,-apple-system,'Segoe UI',sans-serif;overflow:hidden;text-overflow:ellipsis;}
.exd-row .pr{flex:none;font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.04em;color:#7fe3a8;white-space:nowrap;text-align:right;}
.exd-row .pr .ju{font-size:1em;}
.exd-row.avail{border-color:#1f6a3a;background:#06170f;}
.exd-row.avail .nm{color:#eafff3;}
.exd-row.own{opacity:.6;}
.exd-row.own .nm{color:#8fd9b0;}
.exd-row.locked{opacity:.45;}
.exd-row.sun{background:#0a0f1e;border-color:#2a3350;margin:0 0 .45rem;padding:.55rem .55rem .5rem;}
.exd-row.sun .nm{font-size:1.18rem;}
.exd-row.cat{background:#080d1a;}
.exd-row.d1{margin-left:.5rem;}
.exd-row.d2{margin-left:1.1rem;}
.exd-row.d3{margin-left:1.7rem;}
.exd-row.d4{margin-left:2.3rem;}
.exd-row.d5{margin-left:2.9rem;}
.exd-buy{flex:none;font-family:'Bebas Neue',sans-serif;font-size:.88rem;letter-spacing:.07em;padding:.28rem .55rem .24rem;border-radius:8px;
  border:1px solid #2c6a4a;background:#0a2216;color:#7dffb0;cursor:pointer;touch-action:manipulation;}
.exd-buy:active{background:#12402a;}
.exd-note{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:.78rem;color:#6c7c9c;padding:.25rem .55rem .6rem;line-height:1.35;}
.exd-ct{flex:none;font-family:'Bebas Neue',sans-serif;font-size:.85rem;letter-spacing:.05em;color:#5b6d8f;}
`;document.head.appendChild(css);

  const have=id=>!!(typeof unlockedSkills!=='undefined'&&unlockedSkills&&unlockedSkills[id]);
  const nodeOf=id=>(typeof SKILL_MAP!=='undefined'&&SKILL_MAP)?SKILL_MAP[id]:null;
  const priceOf=n=>{
    const c=typeof skillCost==='function'?skillCost(n):n.cost;
    if(typeof skillPayJ==='function'&&skillPayJ(n))return typeof fmtJh==='function'?fmtJh(c):String(c);
    return '💎 '+(typeof fmtGems==='function'?fmtGems(c):String(c));
  };
  function index(){
    kids={};hubs={};
    if(typeof SKILL_TREE_NODES==='undefined')return;
    SKILL_TREE_NODES.forEach(n=>{
      if(n.retired)return;
      (n.requires||[]).forEach(r=>{(kids[r]=kids[r]||[]).push(n.id);});
      if(n.hub)(hubs[n.branch]=hubs[n.branch]||[]).push(n.id);
    });
  }
  // every branch reads as A, B, C... categories: the music path already has hubs (Drum Pad, Sequencer, Effects...);
  // the other three use the sun's own children (the planets, the party, the games) as their categories.
  function categoriesOf(t){
    const h=(hubs&&hubs[t.branch])||[];
    if(h.length)return h.slice();
    return ((kids&&kids[t.id])||[]).filter(id=>{const n=nodeOf(id);return n&&!n.retired;});
  }
  // how many things under this row are owned / in total (a category count, like a shop menu)
  function countUnder(id,branch){
    let own=0,all=0;
    (function walk(x){
      ((kids&&kids[x])||[]).forEach(c=>{
        const n=nodeOf(c);if(!n||n.retired)return;
        if(n.hub&&n.id!==id)return;         // another category: counted on its own row
        all++;if(have(c))own++;
        walk(c);
      });
    })(id);
    return {own,all};
  }
  function makeRow(id,depth,tint){
    const n=nodeOf(id);if(!n||n.retired)return null;
    const own=have(id);
    const avail=!own&&typeof skillAvailable==='function'&&skillAvailable(id);
    const isCat=(depth===1&&categoriesOf(TABS.find(x=>x.id===tab)||TABS[0]).indexOf(id)>=0);
    const ch=((kids&&kids[id])||[]).filter(c=>{const k=nodeOf(c);return k&&!k.retired&&!(k.hub&&depth>=1&&k.id!==id&&depth===1?false:false);});
    const open=expanded.has(id);
    const el=document.createElement('div');
    el.className='exd-row d'+Math.min(5,depth)+(own?' own':avail?' avail':' locked')+(depth===0?' sun':(isCat?' cat':''));
    el.dataset.id=id;
    const cx=document.createElement('span');cx.className='cx';cx.textContent=ch.length?(open?'▾':'▸'):'';
    const ic=document.createElement('span');ic.className='exd-ic';
    const icu=(typeof window.stIconURL==='function')?window.stIconURL(id):null;
    if(icu)ic.style.backgroundImage='url('+icu+')';else ic.style.display='none';
    const nm=document.createElement('span');nm.className='nm';nm.textContent=n.name;
    if(n.sub&&depth>0){const s=document.createElement('i');s.textContent=n.sub;nm.appendChild(s);}
    el.appendChild(cx);el.appendChild(ic);el.appendChild(nm);
    if(isCat&&own){
      const c=countUnder(id,TABS.find(x=>x.id===tab).branch);
      if(c.all){const ct=document.createElement('span');ct.className='exd-ct';ct.textContent=c.own+'/'+c.all;el.appendChild(ct);}
    }
    if(!own){
      const pr=document.createElement('span');pr.className='pr';pr.innerHTML=priceOf(n);el.appendChild(pr);
      if(avail){const b=document.createElement('button');b.type='button';b.className='exd-buy';b.textContent='GET';
        b.addEventListener('click',e=>{e.stopPropagation();buy(n.id);});el.appendChild(b);}
    }
    el.addEventListener('click',()=>{
      if(ch.length){if(open)expanded.delete(id);else expanded.add(id);paint(true);return;}
      if(avail)buy(n.id);
      else if(typeof openStDetail==='function'){try{openStDetail(id,el);}catch(e){}}
    });
    el.style.setProperty('--tint',tint||'rgba(255,255,255,');
    return {el,ch,open};
  }
  function walkRows(list,id,depth,stopAtHub){
    ((kids&&kids[id])||[]).forEach(cid=>{
      const n=nodeOf(cid);if(!n||n.retired)return;
      if(stopAtHub&&n.hub)return;               // its own category row already covers it
      const row=makeRow(cid,depth);if(!row)return;
      list.appendChild(row.el);
      if(row.open)walkRows(list,cid,Math.min(depth+1,5),stopAtHub);
    });
  }
  function paint(force){
    if(!host)return;
    const t=TABS.find(x=>x.id===tab)||TABS[0];tab=t.id;
    index();
    const key=[tab,expanded.size,typeof alienGems==='number'?Math.floor(alienGems/8):0,
      typeof score==='number'?Math.floor(score/1e7):0,typeof unlockedSkills!=='undefined'&&unlockedSkills?Object.keys(unlockedSkills).length:0].join('|');
    if(!force&&key===lastKey)return;
    lastKey=key;
    const sc=host.scrollTop;
    host.innerHTML='';
    // ── the four suns ──
    const tabs=document.createElement('div');tabs.className='exd-tabs';
    TABS.forEach((b,i)=>{
      const el=document.createElement('button');el.type='button';el.className='exd-tab';
      const lit=have(b.id);
      if(b.id===tab)el.classList.add('on');else if(!lit)el.classList.add('dark');
      if(b.id===tab)el.style.color=b.col;
      const num=document.createElement('b');num.textContent=['I','II','III','IV'][i];
      const nmEl=document.createElement('small');nmEl.textContent=b.name;
      el.appendChild(num);el.appendChild(nmEl);el.title=b.name;
      el.addEventListener('click',()=>{if(tab===b.id)return;tab=b.id;lastKey='';paint(true);});
      tabs.appendChild(el);
    });
    host.appendChild(tabs);
    // ── the list ──
    const list=document.createElement('div');list.className='exd-list';host.appendChild(list);
    const sun=nodeOf(t.id);
    if(!sun){list.innerHTML='<div class="exd-note">Nothing here yet.</div>';return;}
    const sunRow=makeRow(t.id,0);if(sunRow)list.appendChild(sunRow.el);
    if(!have(t.id)){
      const note=document.createElement('div');note.className='exd-note';
      note.textContent='Light this Quad Sun to open the '+t.name+' path.';
      list.appendChild(note);list.scrollTop=sc;return;
    }
    categoriesOf(t).forEach(cat=>{
      const row=makeRow(cat,1);if(!row)return;
      list.appendChild(row.el);
      if(row.open)walkRows(list,cat,2,true);
    });
    if(!list.children.length){
      const note=document.createElement('div');note.className='exd-note';
      note.textContent='Everything on this path is bought. Open the full map to see the whole galaxy.';
      list.appendChild(note);
    }
    list.scrollTop=sc;
  }
  function buy(id){
    if(typeof buySkill!=='function')return;
    try{buySkill(id);}catch(e){}
    expanded.add(id);
    lastKey='';paint(true);
    if(typeof renderUI==='function')try{renderUI();}catch(e){}
  }
  window.exdMenuMount=function(el){
    host=el;if(!tab)tab=TABS[0].id;
    index();
    if(!expanded.size){const c=categoriesOf(TABS[0])[0];if(c)expanded.add(c);}
    paint(true);
    clearInterval(window.__exdMenuT);
    window.__exdMenuT=setInterval(()=>{if(host&&B.contains('explore-docked'))paint(false);},1400);
  };
  window.exdMenuUnmount=function(){clearInterval(window.__exdMenuT);window.__exdMenuT=0;host=null;lastKey='';};
})();
