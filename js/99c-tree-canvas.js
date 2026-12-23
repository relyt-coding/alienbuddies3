// ══════════════════════════════════════════════════════════════════════════════
//  THE GALAXY ON ONE CANVAS (v0.2.355)
//
//  WHY: the map used to be hundreds of page elements standing up in CSS 3D. Safari makes every standing bubble its own
//  picture in graphics memory (about 1 MB each on a 3x iPhone), so real 3D ran the tab out of memory and crashed it,
//  and when it did not crash it sometimes quietly drew everything flat on the ground (v0.2.353 / v0.2.354).
//  Now the whole map is drawn into ONE canvas the size of the screen. Memory stays at about one screen's worth no
//  matter how many bubbles there are, and every browser draws the same picture.
//
//  HOW: nothing about the tree's rules changed. renderSkillTree (js/20) still builds the map as page elements, exactly
//  as before, but they are hidden (display:none costs nothing). Every frame this file READS that hidden map (which
//  bubbles exist, their state classes, the suns' and the ship's `translate`, the costs, the ground pieces js/35 split
//  off) and paints it with the same camera maths CSS used:
//      map point → minus the camera target → × zoom → turn (yaw) → lean back (tilt) → perspective at the anchor.
//  Bubbles are billboards (they always face you) and are drawn far-to-near. Each bubble's look (circle, picture,
//  border, tick, sphere) is drawn once into a small cached sprite and then just stamped at its size every frame.
//
//  TAPS: a tap that did not drag is tested against the drawn bubbles (nearest first) and opens the usual detail card
//  (openStDetail) with a stand-in element whose rectangle is where the bubble really is on screen. Tapping the ship
//  presses the hidden ship's own handler (back to your drum pads).
//
//  The old DOM view is one switch away for testing: localStorage ab2_treeDom = '1'.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const modal=document.getElementById('skillTreeModal'), cv=document.getElementById('skillTreeCanvas'), inner=document.getElementById('skillTreeInner');
  if(!modal||!cv||!inner)return;
  let off=false;try{off=localStorage.getItem('ab2_treeDom')==='1';}catch(e){}
  if(off)return;
  const PHONE=typeof IS_MOBILE_DEVICE!=='undefined'&&IS_MOBILE_DEVICE;
  modal.classList.add('st-canvas');
  window.ST_CANVAS=true;

  const css=document.createElement('style');css.textContent=`
#skillTreeModal.st-canvas #skillTreeInner,#skillTreeModal.st-canvas #skillTreeGround{display:none!important;}
#stCanvas{position:absolute;left:0;top:0;width:100%;height:100%;z-index:1;pointer-events:none;}`;
  document.head.appendChild(css);
  const can=document.createElement('canvas');can.id='stCanvas';
  const ground=document.getElementById('skillTreeGround');
  cv.insertBefore(can,inner);
  const g=can.getContext('2d');

  // ── camera: the exact maths of js/35 stApply3D (and the flat view's translate + scale) ──
  let W=0,H=0,dpr=1,cam=null;
  function camera(){
    W=cv.clientWidth;H=cv.clientHeight;
    const d3=typeof stIs3D==='function'&&stIs3D();
    const s=stScale||1;
    if(!d3){cam={d3:false,s,px:stPanX,py:stPanY};return cam;}
    const a=stAnchor(cv),Y=stYaw*Math.PI/180,T=stTilt*Math.PI/180;
    cam={d3:true,s,ax:a.x,ay:a.y,tx:(a.x-stPanX)/s,ty:(a.y-stPanY)/s,cy:Math.cos(Y),sy:Math.sin(Y),ct:Math.cos(T),stl:Math.sin(T),d:stPersp(H)};
    return cam;
  }
  // map point → screen {X, Y, k (px per map unit there), z (towards you)}
  function P(x,y,o){
    o=o||{};const c=cam;
    if(!c.d3){o.X=c.px+x*c.s;o.Y=c.py+y*c.s;o.k=c.s;o.z=0;o.ok=true;return o;}
    const rx=(x-c.tx)*c.s,ry=(y-c.ty)*c.s;
    const x1=rx*c.cy-ry*c.sy,y1=rx*c.sy+ry*c.cy;
    const y2=y1*c.ct,z2=y1*c.stl,den=c.d-z2;
    if(den<60){o.ok=false;return o;}
    const f=c.d/den;o.X=c.ax+x1*f;o.Y=c.ay+y2*f;o.k=c.s*f;o.z=z2;o.ok=true;return o;
  }

  // ── pictures ──
  const imgs={};
  function img(url){if(!url)return null;let i=imgs[url];if(!i){i=imgs[url]=new Image();i.onload=()=>{dirty=true;};i.src=url;}return i.complete&&i.naturalWidth?i:null;}
  const GEM=()=>img(window.ALIEN_GEM_URL);
  let shipSvgImg=null;
  function shipSvg(){
    if(shipSvgImg)return shipSvgImg.complete&&shipSvgImg.naturalWidth?shipSvgImg:null;
    const el=inner.querySelector('.st-ship .sh-svg');if(!el)return null;
    let s=el.outerHTML;if(s.indexOf('xmlns=')<0)s=s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
    shipSvgImg=new Image();shipSvgImg.onload=()=>{dirty=true;};shipSvgImg.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);return null;
  }

  // ── colours ──
  function rgba(hex,a){if(!hex)return 'rgba(0,0,0,0)';if(hex.startsWith('rgb'))return hex.replace(/rgba?\(([^)]+)\)/,(m,v)=>{const p=v.split(',').slice(0,3);return 'rgba('+p.join(',')+','+a+')';});
    let h=hex.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');const n=parseInt(h.slice(0,6),16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';}

  // ── one bubble's look, drawn once at SPR px per map unit ──
  const SPR=PHONE?2.2:2.6;
  const sprites=new Map();
  function sprite(n){
    const key=n.key;let s=sprites.get(n.id);
    if(s&&s.key===key)return s;
    const r=n.r,pad=Math.ceil(r*(n.kind==='sun'?1.3:.75)),R=r+pad,size=Math.ceil(R*2*SPR);
    const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');
    x.scale(SPR,SPR);x.translate(R,R);
    const kind=n.kind,st=n.st;
    if(kind==='sun'){
      const C=n.vars['--c']||'#ffcc55';
      let gr=x.createRadialGradient(0,0,r*.6,0,0,r+pad);gr.addColorStop(0,rgba(C,.75));gr.addColorStop(.35,rgba(C,.3));gr.addColorStop(1,rgba(C,0));x.fillStyle=gr;x.beginPath();x.arc(0,0,r+pad,0,7);x.fill();
      if(st==='unlocked'){gr=x.createRadialGradient(0,0,r,0,0,r+22);gr.addColorStop(0,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.beginPath();x.arc(0,0,r+22,0,7);x.fill();}
      gr=x.createRadialGradient(-r*.24,-r*.36,0,0,0,r);gr.addColorStop(0,'#fffdf2');gr.addColorStop(.2,n.vars['--cl']||'#fff3c0');gr.addColorStop(.58,C);gr.addColorStop(1,n.vars['--cd']||'#402000');
      x.fillStyle=gr;x.beginPath();x.arc(0,0,r,0,7);x.fill();
    }else if(kind==='planet'){
      const L=n.vars;const rr=r*1.26;
      let gr=x.createRadialGradient(0,0,rr*.8,0,0,rr+pad*.9);gr.addColorStop(0,rgba(L['--atm']||'#7ff0e6',.5));gr.addColorStop(1,rgba(L['--atm']||'#7ff0e6',0));x.fillStyle=gr;x.beginPath();x.arc(0,0,rr+pad*.9,0,7);x.fill();
      if(n.ringed){x.save();x.rotate(-16*Math.PI/180);x.strokeStyle=L['--ringc']||'rgba(200,230,255,.7)';x.lineWidth=3;x.beginPath();x.ellipse(0,0,rr*1.76,rr*.42,0,Math.PI,2*Math.PI);x.stroke();x.restore();}
      gr=x.createRadialGradient(-rr*.32,-rr*.4,0,-rr*.1,-rr*.1,rr*1.15);gr.addColorStop(0,L['--lite']||'#8ff0f6');gr.addColorStop(.46,L['--base']||'#1b8fa0');gr.addColorStop(.92,L['--dark']||'#04202e');
      x.fillStyle=gr;x.beginPath();x.arc(0,0,rr,0,7);x.fill();
      gr=x.createRadialGradient(-rr*.38,-rr*.46,0,-rr*.38,-rr*.46,rr*.55);gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.beginPath();x.arc(0,0,rr,0,7);x.fill();
      x.strokeStyle=L['--atm']||'#7ff0e6';x.lineWidth=1.5;x.beginPath();x.arc(0,0,rr+.75,0,7);x.stroke();
      if(n.ringed){x.save();x.rotate(-16*Math.PI/180);x.strokeStyle=L['--ringc']||'rgba(200,230,255,.7)';x.lineWidth=3;x.beginPath();x.ellipse(0,0,rr*1.76,rr*.42,0,0,Math.PI);x.stroke();x.restore();}
    }else{
      // a station bubble (or a continent world): glow, round window with its picture, border, tick
      const unl=st==='unlocked',hub=n.hub;
      const glowC=unl?'#44eebb':hub?'#ffcc00':null;
      if(glowC){const gr=x.createRadialGradient(0,0,r*.85,0,0,r+pad*.8);gr.addColorStop(0,rgba(glowC,hub?.42:.34));gr.addColorStop(1,rgba(glowC,0));x.fillStyle=gr;x.beginPath();x.arc(0,0,r+pad*.8,0,7);x.fill();}
      if(kind==='world'){const L=n.vars,gr=x.createRadialGradient(-r*.36,-r*.46,0,0,0,r);gr.addColorStop(0,L['--lite']||'#666');gr.addColorStop(.55,L['--base']||'#333');gr.addColorStop(1,L['--dark']||'#000');x.fillStyle=gr;}
      else x.fillStyle=unl?'#040f0a':'#07090f';
      x.beginPath();x.arc(0,0,r,0,7);x.fill();
      const im=img(n.icon);
      if(im){x.save();x.beginPath();x.arc(0,0,r-1,0,7);x.clip();if(kind==='world')x.globalAlpha=.94;x.drawImage(im,-r,-r,r*2,r*2);x.restore();}
      else if(n.icon)s=null;   // picture not loaded yet: don't cache this one
      x.strokeStyle=n.border||'#333';x.lineWidth=n.bw;x.beginPath();x.arc(0,0,r-n.bw/2,0,7);x.stroke();
      if(unl&&!n.ship){const cx=r*.72,cy=-r*.72;x.fillStyle='#44eebb';x.beginPath();x.arc(cx,cy,8,0,7);x.fill();
        x.strokeStyle='#020a06';x.lineWidth=2;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(cx-3.6,cy+.2);x.lineTo(cx-1,cy+2.8);x.lineTo(cx+3.8,cy-2.6);x.stroke();}
      if(n.icon&&!im){sprites.delete(n.id);return {c,R,key:'',tmp:true};}
    }
    if((kind==='sun'||kind==='planet')&&st==='unlocked'){const rr=kind==='planet'?r*1.26:r,cx=rr*.72,cy=-rr*.72;x.fillStyle='#44eebb';x.beginPath();x.arc(cx,cy,8,0,7);x.fill();
      x.strokeStyle='#020a06';x.lineWidth=2;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(cx-3.6,cy+.2);x.lineTo(cx-1,cy+2.8);x.lineTo(cx+3.8,cy-2.6);x.stroke();}
    s={c,R,key};sprites.set(n.id,s);return s;
  }

  // ── read the hidden map ──
  let nodes=[],groundCache=null,mapStamp=0,builtStamp=-1;
  function trans(el){const t=el.style.translate;if(!t)return [0,0];const m=t.match(/(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?/);return m?[+m[1],+(m[2]||0)]:[0,0];}
  function readNodes(){
    const els=inner.querySelectorAll('.st-node');const out=[];
    els.forEach(el=>{
      const id=el.dataset.node,n=typeof SKILL_MAP!=='undefined'&&SKILL_MAP[id];if(!n)return;
      const cl=el.classList,ship=cl.contains('st-ship');
      const st=cl.contains('unlocked')?'unlocked':cl.contains('available')?'available':'locked';
      const kind=cl.contains('st-sun')?'sun':cl.contains('st-planet')?'planet':cl.contains('st-world')?'world':'bubble';
      const center=cl.contains('center'),hub=cl.contains('hub');
      // v0.2.361 (Tyler): the four Quad Suns are 2.5x bigger, so a sun reads as a sun next to your ship
      const r=kind==='sun'?27*2.5:center?36:hub?42:27;
      const vars={};if(kind!=='bubble')['--c','--cl','--cd','--cg','--lite','--base','--dark','--atm','--ringc'].forEach(k=>{const v=el.style.getPropertyValue(k);if(v)vars[k]=v.trim();});
      const circ=el.querySelector('.st-node-circle');
      const border=circ&&circ.style.borderColor||'';
      const icon=kind==='bubble'||kind==='world'?(typeof window.stIconURL==='function'?window.stIconURL(id):''):'';
      const o={id,n,el,st,kind,center,hub,ship,r,vars,border,bw:hub?3:2,ringed:cl.contains('ringed'),icon,
        label:ship?'YOUR SHIP':n.name,costEl:el.querySelector('.st-node-cost'),fresh:0};
      o.key=[st,kind,border,icon,o.ringed,JSON.stringify(vars)].join('|');
      out.push(o);
    });
    nodes=out;
    // the ground, as js/35 split it off
    const gr={neb:[],halo:[],orbit:[],dock:[],links:[],rings:[]};
    if(ground){
      ground.querySelectorAll('.st-nebula').forEach(e=>{const w=parseFloat(e.style.width)||0;gr.neb.push({x:parseFloat(e.style.left)+w/2,y:parseFloat(e.style.top)+w/2,R:w/2,c:e.dataset.col||'#44aaff'});});
      ground.querySelectorAll('.st-halo').forEach(e=>{const w=parseFloat(e.style.width)||0;gr.halo.push({x:parseFloat(e.style.left)+w/2,y:parseFloat(e.style.top)+w/2,R:w/2,c:e.dataset.col||'#44aaff',on:e.classList.contains('on')});});
      ground.querySelectorAll('.st-orbit').forEach(e=>{const w=parseFloat(e.style.width)||0;gr.orbit.push({x:parseFloat(e.style.left)+w/2,y:parseFloat(e.style.top)+w/2,R:w/2});});
      ground.querySelectorAll('.st-dock').forEach(e=>{gr.dock.push({x:parseFloat(e.style.left),y:parseFloat(e.style.top),c:e.style.borderColor||'#335'});});
      ground.querySelectorAll('circle.st-ground').forEach(e=>{gr.rings.push({R:+e.getAttribute('r'),far:e.classList.contains('far')});});
      ground.querySelectorAll('path.st-link').forEach(e=>{
        const d=e.getAttribute('d')||'',m=d.match(/-?[\d.]+/g);if(!m||m.length<8)return;const v=m.map(Number);
        const kind=e.classList.contains('lit')?'lit':e.classList.contains('next')?'next':e.classList.contains('dim')?'dim':'ghost';
        gr.links.push({v,kind,c:e.style.stroke||'',a:e.dataset.a,b:e.dataset.b});
      });
    }
    groundCache=gr;
    // branch sign posts
    const labs=[];inner.querySelectorAll('.st-branch-label').forEach(e=>labs.push({x:parseFloat(e.style.left)||0,y:parseFloat(e.style.top)||0,t:e.textContent,c:e.style.color||'#88a'}));
    branch=labs;
    builtStamp=mapStamp;dirty=true;
  }
  let branch=[];
  // every render of the map (and every node the cutscenes pulse) marks it for a re-read
  if(typeof window.renderSkillTree==='function'){const rs=window.renderSkillTree;window.renderSkillTree=function(){const r=rs.apply(this,arguments);mapStamp++;dirty=true;return r;};renderSkillTree=window.renderSkillTree;}
  new MutationObserver(()=>{mapStamp++;dirty=true;}).observe(inner,{childList:true});

  // ══════════════════════════════════════════════════════════════════════════
  //  WORLDS: bubbles inside bubbles (v0.2.355, Tyler). The galaxy only shows the big things; a planet, a continent or a
  //  hub that HOLDS a group is a world you fly into, and its upgrades sit inside it on their own spiral arms.
  //  Only where a bubble is DRAWN changes: prices, unlock order and saves are untouched. A link that ends inside a
  //  world is drawn to that world instead, and a world with something to buy inside shows a gold count.
  // ══════════════════════════════════════════════════════════════════════════
  const WORLD={};          // member id → the world it lives in
  let worldsBuilt=0;
  function buildWorlds(){
    if(typeof SKILL_TREE_NODES==='undefined')return;
    if(worldsBuilt===SKILL_TREE_NODES.length)return;worldsBuilt=SKILL_TREE_NODES.length;
    for(const k in WORLD)delete WORLD[k];
    const ids=SKILL_TREE_NODES.filter(n=>!n.retired).map(n=>n.id),has=id=>!!SKILL_MAP[id];
    const put=(root,test)=>{if(!has(root))return;ids.forEach(id=>{if(id!==root&&(Array.isArray(test)?test.includes(id):test(id)))WORLD[id]=root;});};
    put('pad_kit',id=>/^(pad_lvl_|dd_lvl_|mc_lvl_)/.test(id)||id==='pad_what'||id==='pad_hard');
    // v0.2.384: the Sequencer, Buddy Keys and Party bubbles are off the map (js/97b); what is left has its own fronts
    put('seq_lvl_6',id=>/^seq_lvl_/.test(id));
    put('sf_lvl_5',id=>/^sd_lvl_/.test(id));
    put('sm_lvl_1',id=>/^sm_lvl_/.test(id));
    put('kr_reverb',id=>/^kr_/.test(id));
    put('key_lvl_2',id=>/^key_lvl_/.test(id));
    put('ab_lvl_1',id=>/^ab_lvl_/.test(id));
    put('mt_effects',['mt_reverb','mt_echo','mt_pingpong','mt_filter','mt_distortion','mt_chorus','mt_bitcrusher','mt_flanger','mt_phaser','mt_tremolo']);
    put('mt_key',id=>/^mt_keys\d/.test(id));
    put('mt_piano',id=>/^mt_piano\d/.test(id));
    put('mt_mastering',['mt_eq','mt_compression','mt_panning','mt_sidechain']);
    put('mt_vocals',['mt_vox4','mt_vox7','mt_vox10','mt_takes','mt_fades','mt_autotune','mt_harmonizer','mt_voicefx','mt_vocoder','mt_chops']);
    put('mt_chops',['mt_chopauto','mt_choptricks','mt_chopkeys','mt_chopbank']);
    put('ww_moon',['ww_deep','ww_t1','ww_t2','ww_t3','ww_t4']);
    put('buddy_designer',['pigment_lab','shape_shifter']);
    put('alien_awakening',id=>/^trail_/.test(id));
    put('best_buddy',id=>/^acc_p\d/.test(id));
    put('gem_harvester_1',['gem_harvester_2']);
    put('ascension',['dna_splice']);
    // the Planet Atlas: continents live in their planet, sounds in their continent
    SKILL_TREE_NODES.forEach(n=>{
      if(/^cont_/.test(n.id)){const p=(n.requires||[]).find(r=>/^planet_/.test(r));if(p)WORLD[n.id]=p;}
      else if(/^snd_/.test(n.id)){let c=n,guard=0;while(c&&!/^cont_/.test(c.id)&&guard++<30)c=SKILL_MAP[(c.requires||[])[0]];if(c&&/^cont_/.test(c.id))WORLD[n.id]=c.id;}
    });
    for(const k in IP)delete IP[k];
  }
  const chainOf=id=>{const c=[id];let w=WORLD[id],g=0;while(w&&g++<8){c.push(w);w=WORLD[w];}return c;};
  // which bubble stands for `id` when looking at level L (null = the galaxy): itself, the world holding it, or (if it is
  // outside L altogether) L's own centre
  function rep(id,L){
    const c=chainOf(id);
    if(!L)return c[c.length-1];
    if(id===L)return L;
    for(let i=0;i<c.length;i++)if((WORLD[c[i]]||null)===L)return c[i];
    return L;
  }
  const isWorld=id=>{for(const k in WORLD)if(WORLD[k]===id)return true;return false;};
  const worldSet=new Set();function refreshWorldSet(){worldSet.clear();for(const k in WORLD)worldSet.add(WORLD[k]);}
  // inside a world: its members on spiral arms round the centre (one arm per branch that leaves the centre)
  const IP={};
  function interior(L){
    if(IP[L])return IP[L];
    const root=SKILL_MAP[L];const mem=SKILL_TREE_NODES.filter(n=>WORLD[n.id]===L);
    const par={},kids={};
    mem.forEach(n=>{let p=L;for(const r of (n.requires||[])){const q=rep(r,L);if(q!==L&&q!==n.id&&WORLD[q]===L){p=q;break;}}par[n.id]=p;(kids[p]=kids[p]||[]).push(n.id);});
    // v0.2.362 (Tyler): a real tree grown out of the centre bubble. Each branch leaving the centre gets its own slice of the
    //   circle (sized by how many tips it ends in) and stays inside it. A run of upgrades snakes back and forth across its
    //   slice, one row further out each time it reaches the edge, so every bubble sits right next to the one it grows from
    //   and the whole thing stays compact. Where a branch splits, its slice is shared out the same way.
    const pos={};pos[L]={x:0,y:0};
    const tips={};(function cnt(id){const k=kids[id]||[];tips[id]=k.length?k.reduce((a,c)=>a+cnt(c),0):1;return tips[id];})(L);
    const R0=root&&root.hub?190:175,ARC=120,ROW=125,MINARC=130;
    const put=(c,ang,r)=>{pos[c]={x:Math.cos(ang)*r,y:Math.sin(ang)*r};};
    (function lay(id,a0,a1,ang,r,dir){
      const k=kids[id]||[];
      if(id!==L&&k.length===1){
        const c=k[0],big=worldSet.has(c)?1.2:1,m=Math.min((a1-a0)/2,62/r);
        let na=ang+dir*ARC*big/r,nr=r,nd=dir;
        if(na>a1-m||na<a0+m){na=ang;nr=r+ROW*big;nd=-dir;}
        put(c,na,nr);lay(c,a0,a1,na,nr,nd);return;
      }
      const tot=tips[id]||1;let a=a0;
      k.forEach((c,i)=>{
        const w=(a1-a0)*(tips[c]/tot);
        let rc=id===L?R0:r+ROW*(worldSet.has(c)?1.2:1);
        if(k.length>1)rc=Math.max(rc,MINARC/Math.max(.05,Math.min(w,Math.PI)));
        const m=62/rc,roomy=w-2*m>ARC/rc;
        // start at the edge of the slice that faces the way the parent was heading, so the snake reads as one line
        const d=id===L?1:dir,st=roomy?(d>0?a+m:a+w-m):a+w/2;
        put(c,st,rc);lay(c,a,a+w,st,rc,roomy?d:1);
        a+=w;
      });
    })(L,-Math.PI/2-Math.PI/Math.max(1,(kids[L]||[]).length),Math.PI*1.5-Math.PI/Math.max(1,(kids[L]||[]).length),0,0,1);
    let R=160;for(const k in pos)R=Math.max(R,Math.hypot(pos[k].x,pos[k].y));
    return IP[L]={pos,par,R};
  }

  // ── the view: null = the galaxy, otherwise the world you are in (a stack, so you can go two deep) ──
  let view=null;const stack=[];let enterScale=1,gliding=false;
  function rootXY(L){const n=SKILL_MAP[L];return {x:n.x,y:n.y};}
  function where(id){   // map position of a bubble at the current level
    const n=SKILL_MAP[id];if(!n)return null;
    if(!view)return null;
    const ip=interior(view),o=rootXY(view),q=ip.pos[id];if(!q)return null;return {x:o.x+q.x,y:o.y+q.y};
  }
  function glide(to,ms,done){
    gliding=true;const f={x:stPanX,y:stPanY,s:stScale,yaw:stYaw,tilt:stTilt},t0=performance.now();
    if(typeof stCamStop==='function')try{stCamStop();}catch(e){}
    (function step(now){const k=Math.min(1,(now-t0)/ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
      stScale=f.s+(to.s-f.s)*e;stPanX=f.x+(to.x-f.x)*e;stPanY=f.y+(to.y-f.y)*e;
      if(to.yaw!=null)stYaw=f.yaw+(to.yaw-f.yaw)*e;if(to.tilt!=null)stTilt=f.tilt+(to.tilt-f.tilt)*e;
      applyStTransform();dirty=true;
      if(k<1)requestAnimationFrame(step);else{gliding=false;if(typeof stBBForce==='function')stBBForce();applyStTransform();if(done)done();}})(t0);
  }
  // the pan that puts map point (x,y) under the camera target at zoom s
  function panFor(x,y,s){const a=typeof stAnchor==='function'?stAnchor(cv):{x:cv.clientWidth/2,y:cv.clientHeight/2};return {x:a.x-x*s,y:a.y-y*s,s};}
  let fade=1;   // 0 → 1 as a new level appears
  function enter(id){
    if(view===id||!isWorld(id))return;
    if(typeof closeStDetail==='function')closeStDetail();
    stack.push({view,cam:{x:stPanX,y:stPanY,s:stScale,yaw:stYaw,tilt:stTilt}});
    const from=view?where(id):(function(){const n=SKILL_MAP[id];return {x:n.x,y:n.y};})();
    const ip=interior(id);
    // fit what you can actually see in there (hidden upgrades further along an arm don't count)
    let x0=0,x1=0,y0=0,y1=0;nodes.forEach(q=>{const w=ip.pos[q.id];if(q.id!==id&&rep(q.id,id)===q.id&&w){x0=Math.min(x0,w.x);x1=Math.max(x1,w.x);y0=Math.min(y0,w.y);y1=Math.max(y1,w.y);}});
    const bw=x1-x0+150,bh=y1-y0+190,cxo=(x0+x1)/2,cyo=(y0+y1)/2;
    const fit=Math.max(.45,Math.min(1.3,Math.min(cv.clientWidth*.92/bw,cv.clientHeight*.72/bh)));
    // swoop into the bubble, then the inside fades up around you
    const t1=panFor(from.x,from.y,Math.min(ST_MAX_SCALE,stScale*2.2));
    glide(t1,380,()=>{
      view=id;fade=0;const o=rootXY(id);enterScale=fit;
      const t2=panFor(o.x+cxo,o.y+cyo,fit);stScale=fit*1.6;const t3=panFor(o.x+cxo,o.y+cyo,stScale);stPanX=t3.x;stPanY=t3.y;applyStTransform();
      glide(t2,420);paintBack();});
    try{const k=window.US_KIT;if(k&&k.mixer&&!(typeof sfxOn!=='undefined'&&!sfxOn)){const S=k.mixer(.35);if(S)k.tone(S,S.t,440,{f1:880,gl:.35,a:.03,d:.4,rv:.6});}}catch(e){}
  }
  function exit(){
    if(!view)return;
    if(typeof closeStDetail==='function')closeStDetail();
    const top=stack.pop()||{view:null,cam:null};
    const back=view;view=top.view;fade=0;paintBack();
    const c=top.cam||{x:stPanX,y:stPanY,s:1};
    // land where you left, zoomed in on the world you came out of, then ease back
    let p=view?where(back):SKILL_MAP[back];if(p&&!view)p={x:p.x,y:p.y};
    if(p){const a=panFor(p.x,p.y,Math.min(ST_MAX_SCALE,c.s*2));stScale=a.s;stPanX=a.x;stPanY=a.y;applyStTransform();}
    glide({x:c.x,y:c.y,s:c.s,yaw:c.yaw,tilt:c.tilt},450);
  }
  window.stWorldEnter=enter;window.__stInterior=interior;window.stWorldExit=exit;window.stWorldView=()=>view;window.stWorldOf=id=>WORLD[id]||null;
  // a BACK pill while you are inside a world
  const back=document.createElement('button');back.type='button';back.id='stWorldBack';
  const bcss=document.createElement('style');bcss.textContent=`
#stWorldBack{position:absolute;left:max(12px,env(safe-area-inset-left,0px));top:12px;z-index:6;display:none;align-items:center;gap:.5rem;
  font-family:'Bebas Neue',sans-serif;font-size:1.15rem;letter-spacing:.12em;padding:.45rem 1rem .45rem .75rem;border-radius:999px;
  border:1px solid #2a2a5a;background:rgba(8,8,20,.88);color:#a0a8ff;cursor:pointer;touch-action:manipulation;box-shadow:0 0 14px -4px rgba(160,168,255,.5);}
#stWorldBack.on{display:inline-flex;}
#stWorldBack b{font-weight:400;color:#e8ecff;}
#stWorldBack i{font-style:normal;font-size:1.4rem;line-height:1;}`;
  document.head.appendChild(bcss);cv.appendChild(back);
  back.addEventListener('click',e=>{e.stopPropagation();exit();});
  function paintBack(){
    back.classList.toggle('on',!!view);
    if(view){const up=stack.length&&stack[stack.length-1].view;const n=SKILL_MAP[view];
      back.innerHTML='<i>‹</i>'+(up?String(SKILL_MAP[up].name).replace(/^Continent:\s*/,'').toUpperCase():'GALAXY')+' · <b>'+String(n?n.name:'').replace(/^Continent:\s*/,'').toUpperCase()+'</b>';}
  }
  // Escape goes up one level before it closes the map
  if(typeof closeSkillTree==='function'){const c0=closeSkillTree;closeSkillTree=window.closeSkillTree=function(){
    const ev=window.event;if(view&&ev&&ev.type==='keydown'&&ev.key==='Escape'){exit();return;}return c0.apply(this,arguments);};}
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&view&&modal.classList.contains('open')){e.preventDefault();e.stopImmediatePropagation();exit();}},true);
  // closing the map always leaves you in the galaxy next time
  new MutationObserver(()=>{if(!modal.classList.contains('open')&&view){view=null;const first=stack[0];stack.length=0;if(first&&first.cam){stPanX=first.cam.x;stPanY=first.cam.y;stScale=first.cam.s;stYaw=first.cam.yaw;stTilt=first.cam.tilt;}paintBack();}}).observe(modal,{attributes:true,attributeFilter:['class']});
  // anything focused (just bought, a cutscene) is shown where it really is on screen: inside a world, or its world in the galaxy
  if(typeof window.stFocusNode==='function'){const f0=window.stFocusNode;window.stFocusNode=function(id){
    buildWorlds();refreshWorldSet();
    if(!view){const r=rep(id,null);return f0.call(this,r);}
    const r=rep(id,view),p=where(r)||rootXY(view),n=SKILL_MAP[id];if(!n)return;
    const ox=n.x,oy=n.y;n.x=p.x;n.y=p.y;try{return f0.call(this,id);}finally{n.x=ox;n.y=oy;}
  };}

  // ── drawing ──
  const tmp={},tmp2={};
  function ringPath(cx,cy,R,n){g.beginPath();let first=true;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;P(cx+Math.cos(a)*R,cy+Math.sin(a)*R,tmp);if(!tmp.ok){first=true;continue;}if(first){g.moveTo(tmp.X,tmp.Y);first=false;}else g.lineTo(tmp.X,tmp.Y);}}
  function bez(v,t){const u=1-t;return [u*u*u*v[0]+3*u*u*t*v[2]+3*u*t*t*v[4]+t*t*t*v[6],u*u*u*v[1]+3*u*u*t*v[3]+3*u*t*t*v[5]+t*t*t*v[7]];}
  function onScreen(o,m){return o.ok&&o.X>-m&&o.X<W+m&&o.Y>-m&&o.Y<H+m;}
  function curve(ax,ay,bx,by,seed){const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1,b=(seed%2?-1:1)*.18*L;const nx=-dy/L*b,ny=dx/L*b;
    return [ax,ay,ax+dx*.33+nx,ay+dy*.33+ny,ax+dx*.67+nx,ay+dy*.67+ny,bx,by];}
  function hashStr(t){let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return Math.abs(h);}
  function strokeLinks(list,t){
    const batch={};
    list.forEach(L=>{
      const a=P(L.v[0],L.v[1],tmp),ax=a.X,ay=a.Y,aok=a.ok;const b=P(L.v[6],L.v[7],tmp2);
      if(!aok||!b.ok)return;
      if(Math.max(ax,b.X)<-40||Math.min(ax,b.X)>W+40||Math.max(ay,b.Y)<-40||Math.min(ay,b.Y)>H+40)return;
      const k=(L.kind==='lit'||L.kind==='next')?L.kind+L.c:L.kind;(batch[k]=batch[k]||{kind:L.kind,c:L.c,list:[]}).list.push(L);
    });
    const s=cam.s,lw=cam.d3?1.15:1;
    ['ghost','dim','lit','next'].forEach(kind=>{
      Object.keys(batch).forEach(k=>{const B=batch[k];if(B.kind!==kind)return;
        g.beginPath();
        B.list.forEach(L=>{for(let i=0;i<=12;i++){const p=bez(L.v,i/12);P(p[0],p[1],tmp);if(i===0)g.moveTo(tmp.X,tmp.Y);else g.lineTo(tmp.X,tmp.Y);}});
        if(kind==='ghost'){g.strokeStyle='#0f1328';g.lineWidth=2.5*lw*s;}
        else if(kind==='dim'){g.strokeStyle='#1e2648';g.lineWidth=2.2*lw*s;}
        else if(kind==='lit'){g.strokeStyle=rgba(B.c||'#44eebb',.45);g.lineWidth=3*lw*s;}
        else{g.strokeStyle=rgba(B.c||'#44eebb',.9);g.lineWidth=3*lw*s;g.setLineDash([1*s,9*s]);g.lineDashOffset=PHONE?0:-(t/1400*10*s)%(10*s);}
        g.lineCap='round';g.stroke();g.setLineDash([]);
      });
    });
  }
  // inside a world: a glow round the centre and the links between its members (ghost lines show the shape still to come)
  function drawInterior(t){
    const L=view,ip=interior(L),o=rootXY(L),n=SKILL_MAP[L];
    const col=(typeof BRANCH_COLORS!=='undefined'&&BRANCH_COLORS[n.branch])||'#44aaff';
    P(o.x,o.y,tmp);if(tmp.ok){const R=(ip.R+260)*tmp.k;g.save();g.translate(tmp.X,tmp.Y);g.scale(1,cam.d3?cam.ct:1);const gr=g.createRadialGradient(0,0,0,0,0,R);
      gr.addColorStop(0,rgba(col,.2));gr.addColorStop(.5,rgba(col,.07));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.beginPath();g.arc(0,0,R,0,7);g.fill();g.restore();}
    const state={};nodes.forEach(q=>{state[q.id]=q.st;});
    const list=[],seen=new Set();
    for(const id in ip.par){
      const a=ip.par[id],pa=where(a),pb=where(id);if(!pa||!pb)continue;
      const key=a+'>'+id;if(seen.has(key))continue;seen.add(key);
      const st=state[id];if(st!=='unlocked'&&st!=='available')continue;   // nothing further than the next step shows (v0.2.327)
      const kind=st==='unlocked'?'lit':'next';
      list.push({v:curve(pa.x,pa.y,pb.x,pb.y,hashStr(id)),kind,c:(typeof BRANCH_COLORS!=='undefined'&&BRANCH_COLORS[SKILL_MAP[id].branch])||'#44eebb'});
    }
    strokeLinks(list,t);
  }
  function drawGround(t){
    const G=groundCache;if(!G)return;
    if(view){drawInterior(t);return;}
    const s=cam.s;
    // nebulas: soft radial glows, squashed by the tilt
    G.neb.forEach(nb=>{P(nb.x,nb.y,tmp);if(!tmp.ok)return;const R=nb.R*tmp.k;if(tmp.X+R<0||tmp.X-R>W||tmp.Y+R<0||tmp.Y-R>H)return;
      g.save();g.translate(tmp.X,tmp.Y);g.scale(1,cam.d3?cam.ct:1);const gr=g.createRadialGradient(0,0,0,0,0,R);gr.addColorStop(0,rgba(nb.c,.135));gr.addColorStop(.38,rgba(nb.c,.065));gr.addColorStop(.7,rgba(nb.c,0));
      g.fillStyle=gr;g.beginPath();g.arc(0,0,R,0,7);g.fill();g.restore();});
    // orbit-ish rings round the core
    g.setLineDash([3*s,14*s]);g.lineWidth=Math.max(.6,2*s);
    G.rings.forEach(r=>{g.strokeStyle=r.far?'rgba(120,150,255,.08)':'rgba(120,150,255,.13)';ringPath(0,0,r.R,72);g.stroke();});
    G.halo.forEach(h=>{g.strokeStyle=rgba(h.c,h.on?.28:.16);g.setLineDash([6*s,6*s]);g.lineWidth=Math.max(.6,2*s);ringPath(h.x,h.y,h.R,56);g.stroke();});
    g.setLineDash([8*s,8*s]);g.strokeStyle='rgba(120,150,255,.28)';g.lineWidth=Math.max(.8,2*s);
    G.orbit.forEach(o=>{ringPath(o.x,o.y,o.R,90);g.stroke();});
    g.setLineDash([]);
    // links: a link that ends inside a world is drawn to that world instead (once per pair)
    buildWorlds();
    const list=[],seen=new Set();
    G.links.forEach(L=>{
      if(!L.a||!L.b){list.push(L);return;}
      const ra=rep(L.a,null),rb=rep(L.b,null);if(ra===rb)return;
      if(ra===L.a&&rb===L.b){list.push(L);return;}
      const key=ra+'>'+rb;if(seen.has(key))return;seen.add(key);
      const A=SKILL_MAP[ra],B=SKILL_MAP[rb];if(!A||!B)return;
      list.push({v:curve(A.x,A.y,B.x,B.y,hashStr(key)),kind:L.kind,c:L.c});
    });
    strokeLinks(list,t);
    // sun docks
    G.dock.forEach(d=>{P(d.x,d.y,tmp);if(!onScreen(tmp,20))return;g.save();g.translate(tmp.X,tmp.Y);g.scale(1,cam.d3?cam.ct:1);
      g.fillStyle='#05060c';g.strokeStyle=d.c;g.lineWidth=2*tmp.k;g.beginPath();g.arc(0,0,7*tmp.k,0,7);g.fill();g.stroke();g.restore();});
  }

  function costParts(o){
    const el=o.costEl;if(!el)return null;
    const ju=el.querySelector('.ju');
    if(ju){const unit=ju.textContent.trim();const num=el.textContent.replace(unit,'').trim();return {num,unit,gem:false};}
    const t=el.textContent.replace('💎','').trim();if(!t)return null;return {num:t,unit:'',gem:true};
  }
  const FONT="'Bebas Neue',sans-serif",MONO="'Space Mono',monospace";
  function wrapText(txt,maxW){const words=txt.split(' ');const lines=[];let cur='';words.forEach(w=>{const tt=cur?cur+' '+w:w;if(cur&&g.measureText(tt).width>maxW){lines.push(cur);cur=w;}else cur=tt;});if(cur)lines.push(cur);return lines;}

  const drawn=[];   // for taps: {o, X, Y, R, top, bottom}
  let far=false;
  function drawNodes(t){
    drawn.length=0;
    const list=[];
    buildWorlds();refreshWorldSet();
    const avail={};nodes.forEach(o=>{if(o.st==='available'){const c=chainOf(o.id);for(let i=1;i<c.length;i++)avail[c[i]]=(avail[c[i]]||0)+1;}});
    nodes.forEach(o=>{
      if(rep(o.id,view)!==o.id)return;          // lives inside a world you are not in
      if(view&&o.ship)return;                  // the ship waits in the galaxy
      o.badge=avail[o.id]||0;o.world=worldSet.has(o.id);
      let x,y;
      if(view){const w=where(o.id);if(!w)return;x=w.x;y=w.y;}
      else{x=o.n.x;y=o.n.y;const tr=trans(o.el);x+=tr[0];y+=tr[1];}
      const p=P(x,y,{});if(!p.ok)return;
      const R=(o.kind==='planet'?o.r*1.26:o.r)*p.k;
      if(p.X+R*3<0||p.X-R*3>W||p.Y+R*4<0||p.Y-R*3>H)return;
      list.push({o,p,R});
    });
    list.sort((a,b)=>a.p.z-b.p.z);
    far=(stScale||1)<(view?.42:.62);
    list.forEach(({o,p,R})=>{
      const k=p.k;
      if(o.ship){drawShip(o,p,t);drawn.push({o,X:p.X,Y:p.Y,R:Math.max(R,30*k),bottom:p.Y+50*k});drawLabel(o,p,k,36);return;}
      // available bodies are dimmed, available bubbles pulse a blue glow
      const dim=o.kind!=='bubble'&&o.kind!=='world'&&o.st==='available';
      if(o.st==='available'&&!dim){const a=.35+.3*Math.sin(t/1000*Math.PI);const gr=g.createRadialGradient(p.X,p.Y,R*.85,p.X,p.Y,R*1.5);gr.addColorStop(0,'rgba(34,85,170,'+a.toFixed(2)+')');gr.addColorStop(1,'rgba(34,85,170,0)');g.fillStyle=gr;g.beginPath();g.arc(p.X,p.Y,R*1.5,0,7);g.fill();}
      // just unlocked: a white ring swells out twice (js/63's st-fresh)
      if(o.el.classList.contains('st-fresh')){if(!o.fresh)o.fresh=t;const q=(t-o.fresh)/1100;if(q<2){const f=q%1;g.strokeStyle='rgba(255,255,255,'+(.9*(1-f)).toFixed(2)+')';g.lineWidth=3*k;g.beginPath();g.arc(p.X,p.Y,R+26*k*f,0,7);g.stroke();}}
      else o.fresh=0;
      const sp=sprite(o);
      if(sp){const sz=sp.R*2*k,ga=g.globalAlpha;if(dim)g.globalAlpha=ga*.5;g.drawImage(sp.c,p.X-sz/2,p.Y-sz/2,sz,sz);g.globalAlpha=ga;}
      if(o.world&&o.id!==view){   // a world: a faint orbit round it, and a gold count of what's buyable inside
        g.strokeStyle='rgba(150,180,255,.42)';g.lineWidth=Math.max(1,1.6*k);g.setLineDash([4*k,5*k]);g.beginPath();g.ellipse(p.X,p.Y,R*1.42,R*.5,-.25,0,7);g.stroke();g.setLineDash([]);
        const ang=t/2600;g.fillStyle='rgba(200,220,255,.9)';g.beginPath();g.arc(p.X+Math.cos(ang)*R*1.42*Math.cos(-.25)-Math.sin(ang)*R*.5*Math.sin(-.25),p.Y+Math.cos(ang)*R*1.42*Math.sin(-.25)+Math.sin(ang)*R*.5*Math.cos(-.25),Math.max(1.5,2.6*k),0,7);g.fill();
        if(o.badge){const bx=p.X-R*.78,by=p.Y-R*.78,br=Math.max(7,9.5*k);g.fillStyle='#ffcc33';g.beginPath();g.arc(bx,by,br,0,7);g.fill();g.fillStyle='#1a1000';g.font=(br*1.25).toFixed(1)+"px 'Bebas Neue',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText(String(o.badge),bx,by+br*.06);g.textBaseline='top';}
      }
      drawn.push({o,X:p.X,Y:p.Y,R,bottom:p.Y+R+40*k});
      drawLabel(o,p,k,(o.kind==='planet'?o.r*1.26+12:o.r)+7);
    });
  }
  // v0.2.361 (Tyler): every word on the map is a third bigger (names, prices, branch signs)
  const TXT=1.35;
  function drawLabel(o,p,k,below){
    const landmark=o.center||o.hub||/^sun_/.test(o.id)||o.ship;
    if(far&&!landmark)return;
    if(k<.22)return;
    const hub=o.hub,center=o.center;
    const fs=(center?16:hub?17.3:14.1)*k*TXT;
    g.font=fs.toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='top';
    let col=o.ship?'#7fd8ff':o.st==='unlocked'?'#3a8a6a':center?'#4a8add':o.st==='available'?(hub?'#b89a3a':'#4466aa'):'#5b6d8f';
    if(hub&&o.st!=='unlocked')col='#b89a3a';
    g.fillStyle=col;
    try{g.letterSpacing=((hub?.12:o.ship?.14:.08)*fs).toFixed(1)+'px';}catch(e){}
    const lines=wrapText(String(o.label).toUpperCase(),150*k);
    let y=p.Y+below*k;
    lines.forEach(L=>{g.fillText(L,p.X,y);y+=fs*1.2;});
    // price under the name (not once owned)
    if(o.st!=='unlocked'&&!o.ship&&!far){
      const c=costParts(o);
      if(c){y+=2*k;const cs=13.6*k*TXT;g.font=cs.toFixed(1)+'px '+FONT;try{g.letterSpacing=(.04*cs).toFixed(1)+'px';}catch(e){}
        g.fillStyle=o.st==='available'?'#44eebb':'#3f7a62';
        const us=c.unit?(cs*.78):0;g.font=cs.toFixed(1)+'px '+FONT;const nw=g.measureText(c.num).width;
        let uw=0;if(c.unit){g.font=us.toFixed(1)+'px '+MONO;uw=g.measureText(c.unit).width+3*k;}
        const gw=c.gem?cs*1.05+4*k:0,tw=gw+nw+uw;let x=p.X-tw/2;
        if(c.gem){const gi=GEM();if(gi)g.drawImage(gi,x,y-cs*.05,cs*1.05,cs*1.05);x+=gw;}
        g.textAlign='left';g.font=cs.toFixed(1)+'px '+FONT;g.fillText(c.num,x,y);x+=nw+3*k;
        if(c.unit){g.font=us.toFixed(1)+'px '+MONO;g.fillText(c.unit,x,y+cs*.12);}
        g.textAlign='center';}
    }
    try{g.letterSpacing='0px';}catch(e){}
  }
  function drawShip(o,p,t){
    const k=p.k,bob=Math.sin(t/3200*Math.PI*2)*3*k;
    const c3=o.el.querySelector('.sh-3d');let src=null,w=104,h=60;
    if(c3&&c3.width)src=c3;else src=shipSvg();
    // a soft cyan glow under it (the DOM ship had a drop-shadow)
    const gr=g.createRadialGradient(p.X,p.Y,0,p.X,p.Y,60*k);gr.addColorStop(0,'rgba(95,224,255,.22)');gr.addColorStop(1,'rgba(95,224,255,0)');g.fillStyle=gr;g.beginPath();g.arc(p.X,p.Y,60*k,0,7);g.fill();
    if(src){
      const svgFace=!c3&&o.el.querySelector('.sh-svg');let tf=svgFace&&svgFace.style.transform||'';
      g.save();g.translate(p.X,p.Y+bob);
      const m=tf.match(/scaleX\((-?[\d.]+)\)\s*rotate\((-?[\d.]+)deg\)/);if(m){g.scale(+m[1],1);g.rotate(+m[2]*Math.PI/180);}
      g.drawImage(src,-w/2*k,-h/2*k,w*k,h*k);g.restore();
    }
  }

  // ── the loop ──
  let dirty=true,raf=0,lastDraw=0;
  function frame(t){
    raf=0;
    if(!modal.classList.contains('open')||document.hidden)return;
    raf=requestAnimationFrame(frame);
    if(PHONE&&t-lastDraw<30&&!dirty)return;   // phones: ~30 frames a second is plenty for a map
    lastDraw=t;dirty=false;
    if(builtStamp!==mapStamp)readNodes();
    // pinching right out of a world takes you back up a level
    if(view&&!gliding&&(stScale<enterScale*.6||(stScale<=ST_MIN_SCALE+.001&&enterScale>ST_MIN_SCALE+.05)))exit();
    camera();
    const D=Math.min(window.devicePixelRatio||1,2);
    if(can.width!==Math.round(W*D)||can.height!==Math.round(H*D)){can.width=Math.round(W*D);can.height=Math.round(H*D);}
    dpr=D;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
    if(fade<1){fade=Math.min(1,fade+.08);dirty=true;}
    g.globalAlpha=fade;
    try{drawGround(t);}catch(e){}
    try{drawNodes(t);}catch(e){console.warn('tree canvas',e);}
    g.globalAlpha=1;
    // branch sign posts stand up like the bubbles
    if(!far&&!view)branch.forEach(b=>{P(b.x,b.y,tmp);if(!onScreen(tmp,200))return;const fs=16*tmp.k*TXT;if(fs<5)return;
      g.font=fs.toFixed(1)+'px '+FONT;g.textAlign='center';g.textBaseline='top';g.fillStyle=b.c;try{g.letterSpacing=(.18*fs).toFixed(1)+'px';}catch(e){}
      g.fillText(b.t,tmp.X,tmp.Y);try{g.letterSpacing='0px';}catch(e){}});
    try{drawNuMark(t);}catch(e){}
    // v0.2.377: other files can draw on top of the bubbles (js/99h: planet-buddy beacons); return true to keep animating
    try{if(typeof window.stDrawExtras==='function'&&window.stDrawExtras(g,drawn,t))dirty=true;}catch(e){}
  }
  function kick(){dirty=true;if(!raf&&modal.classList.contains('open'))raf=requestAnimationFrame(frame);}
  window.stCanvasKick=kick;
  new MutationObserver(kick).observe(modal,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',kick);
  if(typeof window.stApply3D==='function'){const a3=window.stApply3D;window.stApply3D=function(){const r=a3.apply(this,arguments);dirty=true;return r;};}
  kick();

  // ── taps ──
  let downX=0,downY=0,downT=0;
  cv.addEventListener('pointerdown',e=>{downX=e.clientX;downY=e.clientY;downT=performance.now();},true);
  function hit(cx,cy){
    const r=cv.getBoundingClientRect(),x=cx-r.left,y=cy-r.top;
    for(let i=drawn.length-1;i>=0;i--){const d=drawn[i];
      const dx=x-d.X,dy=y-d.Y;
      if(dx*dx+dy*dy<=Math.pow(Math.max(d.R*1.12,16),2))return d;
      if(Math.abs(dx)<Math.max(d.R*1.6,30)&&y>d.Y&&y<d.bottom)return d;   // the name / price under it
    }
    return null;
  }
  cv.addEventListener('click',e=>{
    if(Math.hypot(e.clientX-downX,e.clientY-downY)>8)return;   // that was a drag
    if(e.target!==cv&&e.target!==can&&!(e.target.closest&&e.target.closest('.st-sky,.st-haze')))return;
    const d=hit(e.clientX,e.clientY);if(!d)return;
    e.stopPropagation();
    if(d.o.ship){const c=d.o.el.querySelector('.st-node-circle');if(c)c.click();return;}
    // a world you own (or that already has something showing inside): fly in. Tapping the centre of the world you are in shows its card.
    if(d.o.world&&d.o.id!==view){const inside=nodes.some(q=>q.id!==d.o.id&&chainOf(q.id).indexOf(d.o.id)>0);
      if(d.o.st==='unlocked'||inside){enter(d.o.id);return;}}
    const r=cv.getBoundingClientRect(),X=r.left+d.X,Y=r.top+d.Y,R=d.R;
    const fake={querySelector:()=>({getBoundingClientRect:()=>({left:X-R,top:Y-R,width:R*2,height:R*2,right:X+R,bottom:Y+R})})};
    if(typeof openStDetail==='function')openStDetail(d.o.id,fake);
  });
  cv.addEventListener('mousemove',e=>{if(e.buttons)return;const d=hit(e.clientX,e.clientY);cv.style.cursor=d?'pointer':'';});
  // ── NEXT UP (v0.2.363, Tyler) ──
  //  A button in the top-left corner. Each press flies your ship to the next thing you can buy, cheapest first, then the
  //  next price up, and so on to the most expensive; after the top it loops back to the cheapest. Things inside a bubble
  //  count too: the map flies into that bubble (and a bubble inside it) and the upgrade's card opens so you can buy it.
  const nu=document.createElement('button');nu.type='button';nu.id='stNextUp';nu.innerHTML='NEXT UP <i>›</i>';
  const nucss=document.createElement('style');nucss.textContent=`
#stNextUp{position:absolute;left:max(12px,env(safe-area-inset-left,0px));top:12px;z-index:6;display:inline-flex;align-items:center;gap:.45rem;
  font-family:'Bebas Neue',sans-serif;font-size:1.2rem;letter-spacing:.14em;padding:.45rem 1rem .45rem 1.05rem;border-radius:999px;
  border:1px solid #2f6b55;background:rgba(6,18,14,.9);color:#7dffc8;cursor:pointer;touch-action:manipulation;box-shadow:0 0 14px -4px rgba(80,255,180,.55);}
#stNextUp i{font-style:normal;font-size:1.4rem;line-height:1;}
#stNextUp.nope{animation:nuNope .4s ease-in-out;}
@keyframes nuNope{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
#stWorldBack{top:60px!important;}`;
  document.head.appendChild(nucss);cv.appendChild(nu);
  let nuLast=null,nuBusy=0,nuMark=null;
  // the target gets a pulsing ring for a few seconds once you arrive (tap it for its card, as usual)
  function drawNuMark(t){
    if(!nuMark)return;const age=(performance.now()-nuMark.t0)/1000;if(age>5){nuMark=null;return;}
    const d=drawn.find(q=>q.o.id===nuMark.id);dirty=true;if(!d)return;
    const a=Math.min(1,age*2)*Math.min(1,(5-age)/1.2),p=(age*1.4)%1;
    g.save();g.strokeStyle='rgba(125,255,200,'+(.9*a).toFixed(3)+')';g.lineWidth=3;g.beginPath();g.arc(d.X,d.Y,d.R*1.28,0,7);g.stroke();
    g.strokeStyle='rgba(125,255,200,'+(.6*a*(1-p)).toFixed(3)+')';g.lineWidth=2;g.beginPath();g.arc(d.X,d.Y,d.R*(1.3+p*.9),0,7);g.stroke();g.restore();
  }
  const priceOf=n=>{try{return typeof skillCost==='function'?skillCost(n):n.cost||0;}catch(e){return n.cost||0;}};
  function nuList(){
    if(builtStamp!==mapStamp)readNodes();
    buildWorlds();refreshWorldSet();
    // some upgrades cost gems and some cost energy, so they are ranked by how much of your wallet each one takes
    //   right now (cost ÷ what you hold of that money): the one closest to bought comes first, then on up
    const gemsHave=Math.max(1e-9,typeof alienGems==='number'?alienGems:0),jHave=Math.max(1e-9,typeof score==='number'?score:0);
    return nodes.filter(o=>!o.ship&&o.st==='available').map(o=>{const raw=+priceOf(o.n)||0,payJ=typeof skillPayJ==='function'&&skillPayJ(o.n);
      return {id:o.id,c:raw/(payJ?jHave:gemsHave),raw,payJ:!!payJ};})
      .sort((a,b)=>a.c-b.c||(a.id<b.id?-1:a.id>b.id?1:0));
  }
  function nuPick(){
    const L=nuList();if(!L.length)return null;
    if(!nuLast)return L[0];
    const i=L.findIndex(x=>x.id===nuLast.id);
    if(i>=0)return L[(i+1)%L.length];
    // the last one was bought (or changed): carry on from its price
    const j=L.findIndex(x=>x.c>nuLast.c||(x.c===nuLast.c&&x.id>nuLast.id));
    return L[j>=0?j:0];
  }
  function nuCard(id){
    const d=drawn.find(q=>q.o.id===id);if(!d||typeof openStDetail!=='function')return;
    const r=cv.getBoundingClientRect(),X=r.left+d.X,Y=r.top+d.Y,R=d.R;
    openStDetail(id,{querySelector:()=>({getBoundingClientRect:()=>({left:X-R,top:Y-R,width:R*2,height:R*2,right:X+R,bottom:Y+R})})});
  }
  function nuGo(id,tok){
    if(tok!==nuBusy||!modal.classList.contains('open'))return;
    const path=chainOf(id).slice(1).reverse();                 // the bubbles to fly into, outermost first
    const cur=stack.map(x=>x.view).filter(Boolean).concat(view?[view]:[]);
    const ok=cur.every((w,i)=>path[i]===w);
    if(!ok){exit();setTimeout(()=>nuGo(id,tok),700);return;}
    if(cur.length<path.length){
      const next=path[cur.length];
      if(!view&&typeof window.shipFlyTo==='function'){try{window.shipFlyTo(next);}catch(e){}setTimeout(()=>{if(tok!==nuBusy)return;enter(next);setTimeout(()=>nuGo(id,tok),950);},850);}
      else{enter(next);setTimeout(()=>nuGo(id,tok),950);}
      return;
    }
    if(!view){
      if(typeof window.shipFlyTo==='function'){try{window.shipFlyTo(id);}catch(e){}}
      if(typeof window.stFocusNode==='function'){try{window.stFocusNode(id);}catch(e){}}
    }else{const q=where(id);if(q)glide(panFor(q.x,q.y,Math.max(stScale,.85)),600);}
    nuMark={id,t0:performance.now()};dirty=true;
  }
  nu.addEventListener('click',e=>{e.stopPropagation();
    const t=nuPick();
    if(!t){nu.classList.remove('nope');void nu.offsetWidth;nu.classList.add('nope');return;}
    nuLast=t;if(typeof closeStDetail==='function')closeStDetail();
    nuGo(t.id,++nuBusy);
  });
  window.stNextUp=()=>nu.click();window.__stNextList=()=>nuList();

  window.stCanvasHit=hit;   // test hooks
  window.stCanvasProject=(x,y)=>{camera();return P(x,y,{});};
})();
