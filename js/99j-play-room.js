// ══════════════════════════════════════════════
//  THE PLAYROOM (v0.2.391, Tyler: "the bunker should by default be something where a few buddies can play around and have
//  fun, almost like Nintendogs. And then the grid can be a button to see.")
//
//  The Bunker opens on a live room (#playRoom, one canvas at the top of .bunker-body). body.bk-room = the room is showing
//  (the stats, grid, zoom bar and progress are hidden); ALL BUDDIES switches to the old grid page, PLAYROOM switches back.
//  Every visit starts in the room. On phones the floating buddies rest while you're in it (they ARE the ones in the room).
//
//  CAST: up to 4-6 buddies of the bunker you're viewing, the newest always among them; with more than that, one wanders
//  out and another comes in every half minute.
//  THEY: wander, dance at the speaker on the beat, bounce on the trampoline on the beat, play tag, kick the ball, come up to
//  the glass to sing at you, and nap on the cushion. How often depends on the buddy (seeded by its number), so each has habits.
//  YOU: tap = it sings · rub = petting (hearts, eyes closed) · lift = pick it up, and drop it anywhere (on the trampoline it
//  bounces, on the cushion it naps) · flick the ball = they race for it and the winner brings it back · tap the floor =
//  they come running. Nothing here pays or costs anything: it is only for fun.
//
//  World: x 0..1 left to right, z 0 (back wall) .. 1 (the glass), h = height above the floor in px. Drawn back to front.
//  The loop only runs while the room can be seen. Test hook: __room.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id),B=document.body,TAU=Math.PI*2;
  const body=document.querySelector('#bunkerView .bunker-body');if(!body||typeof drawBuddy!=='function')return;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
  const GRID_ICO='<svg viewBox="0 0 20 20" aria-hidden="true">'+[1,8,15].map(y=>[1,8,15].map(x=>`<rect x="${x}" y="${y}" width="4.6" height="4.6" rx="1.3" fill="currentColor"/>`).join('')).join('')+'</svg>';
  const BALL_ICO='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 6.5Q10 11 17 6.5M6 17Q8 10 6 3.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

  const css=document.createElement('style');css.textContent=`
#playRoom{position:relative;flex:none;margin:0 -.5rem .5rem;border-radius:18px;overflow:hidden;border:1px solid #1f5a44;background:#07120e;}
#playRoom canvas{display:block;width:100%;touch-action:none;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;}
.pr-btn{font-family:'Bebas Neue',sans-serif;font-size:1.05rem;letter-spacing:.1em;line-height:1;display:inline-flex;align-items:center;gap:.5rem;height:2.5rem;
  padding:0 .85rem;border-radius:12px;border:1px solid #2b8a64;background:rgba(6,24,17,.86);color:#8dffcb;cursor:pointer;touch-action:manipulation;}
.pr-btn svg{width:1.05rem;height:1.05rem;flex:none;}
#prAllBtn{position:absolute;right:10px;top:10px;}
#prRoomBtn{display:none;flex:none;align-self:flex-start;margin:0 0 .6rem;}
body:not(.bk-room) #playRoom{display:none;}
body:not(.bk-room) #prRoomBtn{display:inline-flex;}
body.bk-room #bunkerView .bunker-stats,body.bk-room #bunkerView .bunker-toggles,body.bk-room #bunkerNumberLabel,body.bk-room #gemCounterBunker,
body.bk-room #bkZoomBar,body.bk-room #bunkerView .bunker-grid-wrap,body.bk-room #bunkerView .bunker-progress-wrap{display:none!important;}
body:not(.desktop-mode).bunker-open.bk-room #alienLayer{opacity:0!important;pointer-events:none;}
body.phone-land.bk-room #bunkerDock{padding-top:.3rem;}
body.phone-land.bk-room #bunkerDock #mgList{flex-direction:row!important;gap:.6rem!important;justify-content:center;}
body.phone-land.bk-room #bunkerDock #mgList>*{flex:1 1 0;width:auto!important;margin:0!important;}
body.phone-land.bk-room #bunkerDock #matchingGameLock:empty{display:none;}`;
  document.head.appendChild(css);

  const room=document.createElement('div');room.id='playRoom';
  const cv=document.createElement('canvas');cv.setAttribute('aria-label','Your buddies playing');room.appendChild(cv);
  const all=document.createElement('button');all.type='button';all.id='prAllBtn';all.className='pr-btn';all.innerHTML=GRID_ICO+'<span>ALL BUDDIES</span>';room.appendChild(all);
  const back=document.createElement('button');back.type='button';back.id='prRoomBtn';back.className='pr-btn';back.innerHTML=BALL_ICO+'<span>PLAYROOM</span>';
  body.insertBefore(room,body.firstChild);body.insertBefore(back,room);
  const g=cv.getContext('2d');

  function setRoom(on){
    B.classList.toggle('bk-room',on);body.scrollTop=0;
    if(on){lay();wake();}
    else{if(typeof renderBunkerView==='function')renderBunkerView();}   // cells were laid out while hidden: size them now
  }
  window.bunkerRoom=setRoom;
  all.addEventListener('click',()=>setRoom(false));back.addEventListener('click',()=>setRoom(true));
  B.classList.add('bk-room');

  // ── size ──
  let W=0,H=0,D=1,S=80,yb=0,yf=0,bg=null;
  function lay(){
    const w=room.clientWidth;if(!w||!B.classList.contains('bk-room'))return;
    let used=0;[...body.children].forEach(c=>{if(c===room||c===back||!c.offsetHeight)return;const s=getComputedStyle(c);if(s.display==='none'||s.position==='absolute')return;used+=c.offsetHeight+(parseFloat(s.marginTop)||0)+(parseFloat(s.marginBottom)||0);});
    const h=Math.round(clamp(body.clientHeight-used-12,B.classList.contains('phone-land')?170:Math.min(280,w*.8),Math.max(300,Math.min(620,w*1.5))));
    const d=Math.min(2,window.devicePixelRatio||1);
    if(w===W&&h===H&&d===D)return;
    W=w;H=h;D=d;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.height=H+'px';
    S=clamp(Math.min(W*.27,H*.3),52,128);yb=H*.5;yf=H-S*.24;
    paintBg();
  }
  const fy=z=>yb+(yf-yb)*z,sc=z=>.72+.34*z,sx=(x,z)=>W/2+(x-.5)*W*(.86+.14*z);
  const unX=(px,z)=>clamp((px-W/2)/(W*(.86+.14*z))+.5,.05,.95),unZ=py=>clamp((py-yb)/(yf-yb),.06,1);
  const SPK={x:.13,z:.02},TRP={x:.82,z:.3},BED={x:.17,z:.66};

  // the still part of the room: wall, window, floor
  function paintBg(){
    bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const c=bg.getContext('2d');c.setTransform(D,0,0,D,0,0);
    let k=c.createLinearGradient(0,0,0,yb);k.addColorStop(0,'#0c1f2b');k.addColorStop(1,'#173f45');c.fillStyle=k;c.fillRect(0,0,W,yb+1);
    c.strokeStyle='rgba(120,255,214,.07)';c.lineWidth=1.5;for(let i=1;i<7;i++){const x=W*i/7;c.beginPath();c.moveTo(x,0);c.lineTo(x,yb);c.stroke();}
    // a big round window on space
    const wx=W*.47,wy=yb*.53,wr=Math.min(W*.19,yb*.36);
    c.fillStyle='#2e6a68';c.beginPath();c.arc(wx,wy,wr*1.16,0,TAU);c.fill();c.fillStyle='#163c40';c.beginPath();c.arc(wx,wy,wr*1.06,0,TAU);c.fill();
    c.save();c.beginPath();c.arc(wx,wy,wr,0,TAU);c.clip();
    k=c.createLinearGradient(0,wy-wr,0,wy+wr);k.addColorStop(0,'#0b0826');k.addColorStop(1,'#3a1f6b');c.fillStyle=k;c.fillRect(wx-wr,wy-wr,wr*2,wr*2);
    let r=7;const rn=()=>(r=(r*16807)%2147483647)/2147483647;c.fillStyle='#fff';for(let i=0;i<34;i++){c.globalAlpha=.3+rn()*.7;const q=.6+rn()*1.1;c.fillRect(wx-wr+rn()*wr*2,wy-wr+rn()*wr*2,q,q);}c.globalAlpha=1;
    const px=wx+wr*.38,py=wy+wr*.42,pr=wr*.46;k=c.createRadialGradient(px-pr*.4,py-pr*.4,pr*.1,px,py,pr);k.addColorStop(0,'#ffd9a0');k.addColorStop(.6,'#ff8a5c');k.addColorStop(1,'#8a2f5a');c.fillStyle=k;c.beginPath();c.arc(px,py,pr,0,TAU);c.fill();
    c.strokeStyle='rgba(255,224,170,.75)';c.lineWidth=wr*.06;c.beginPath();c.ellipse(px,py,pr*1.6,pr*.38,-.35,0,TAU);c.stroke();
    c.restore();c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=wr*.07;c.beginPath();c.arc(wx,wy,wr*.84,Math.PI*1.1,Math.PI*1.42);c.stroke();
    // floor: warm, with a soft rug in the middle
    k=c.createLinearGradient(0,yb,0,H);k.addColorStop(0,'#1d3a4a');k.addColorStop(1,'#33587a');c.fillStyle=k;c.fillRect(0,yb,W,H-yb);
    c.strokeStyle='rgba(160,230,255,.08)';for(let i=-9;i<=9;i++){c.beginPath();c.moveTo(W/2+i*W*.1,yb);c.lineTo(W/2+i*W*.19,H);c.stroke();}
    for(const z of [.12,.3,.55,.9]){c.beginPath();c.moveTo(0,fy(z));c.lineTo(W,fy(z));c.stroke();}
    const ry=fy(.58);[['#5b3a8e',1],['#7a4fb8',.84],['#5b3a8e',.66],['#8d61cf',.48]].forEach(([col,f])=>{c.fillStyle=col;c.beginPath();c.ellipse(W*.52,ry,W*.34*f,(yf-yb)*.33*f,0,0,TAU);c.fill();});
    c.fillStyle='rgba(0,0,0,.28)';c.fillRect(0,yb-3,W,6);
  }

  // ── music ──
  const LIGHTS=['#ff5fa2','#ffd23f','#3ddc84','#4dc3ff','#b06bff','#ff8a3d'];
  function beatNow(){   // beats since the bar started (0..4) while the sequencer plays, else null
    const m=window._seqMark;if(!m||typeof seqPlaying==='undefined'||!seqPlaying||typeof audioCtx==='undefined'||!audioCtx||audioCtx.state!=='running')return null;
    const sd=60/Math.max(30,seqBpm)/4,f=clamp((audioCtx.currentTime-m.at)/sd,-1.5,1.5);return((m.st%16)+f+16)%16/4;
  }
  let bt=0,pulse=0,playing=false;
  const beatSec=()=>60/Math.max(50,Math.min(200,typeof seqBpm==='number'?seqBpm:100));

  // ── the cast ──
  const cast=[],fx=[];let swapAt=0,touchedAt=0;
  function ids(){
    const n=typeof totalAliens==='number'?totalAliens:0;
    if(B.classList.contains('buddy-hold')||B.classList.contains('nav-locked'))return[];      // the very first buddy is still on its way
    const v=typeof viewingBunker==='number'?viewingBunker:0;
    try{if(typeof bunkerIds==='function')return bunkerIds(v).filter(i=>i<n);}catch(e){}
    return Array.from({length:n},(_,i)=>i);
  }
  const cap=()=>W<300?4:W<560?5:6;
  function habit(i){let r=(i+3)*48271%2147483647;const f=()=>(r=(r*16807)%2147483647)/2147483647;f();return{pep:.8+f()*.5,nap:.3+f()*1.5,dance:.5+f()*1.6,jump:.5+f()*1.5,tag:.5+f()*1.4,shy:f()};}
  function join(i){
    const left=Math.random()<.5;
    cast.push({i,x:left?-.16:1.16,z:R(.35,.8),h:0,vh:0,a:left?90:-90,ta:0,ph:Math.random(),sq:0,st:'walk',tx:left?R(.25,.5):R(.5,.75),tz:R(.4,.9),sp:1.3,t:0,end:9,hb:habit(i),love:0,next:null,born:performance.now()});
  }
  function syncCast(now){
    const own=ids();
    for(let k=cast.length-1;k>=0;k--)if(!own.includes(cast[k].i))cast.splice(k,1);
    const C=cap(),here=cast.filter(b=>b.st!=='leave').length,inn=cast.map(b=>b.i),out=own.filter(i=>!inn.includes(i));
    const newest=own[own.length-1];
    if(out.length&&here<C)join(out.includes(newest)?newest:pick(out));
    else if(out.includes(newest)&&newest!==syncCast.seen){const o=cast.filter(b=>b.st!=='held'&&b.st!=='leave')[0];if(o)leave(o);}
    else if(out.length&&now>swapAt){swapAt=now+30000;const o=pick(cast.filter(b=>!['held','sleep','pet','leave','fetch'].includes(b.st))||[]);if(o&&now-o.born>25000)leave(o);}
    if(newest!=null&&inn.includes(newest))syncCast.seen=newest;
  }
  function leave(b){go(b,b.x<.5?-.2:1.2,b.z,1.2,null);b.st='leave';}
  const set=(b,st,end)=>{b.st=st;b.t=0;b.end=end;b.next=null;};
  function go(b,x,z,sp,next){b.st='walk';b.t=0;b.end=9;b.tx=x;b.tz=z;b.sp=sp||1;b.next=next||null;}
  const busy=b=>['held','fall','pet','leave','fetch','carry','tramp','sleep'].includes(b.st);
  const taken=(st,me)=>cast.some(b=>b!==me&&(b.st===st||b.next&&b.next.to===st));

  function think(b){   // what next?
    const q=performance.now()-touchedAt>45000?2.2:1,o=[];
    const add=(w,f)=>{if(w>0)o.push([w,f]);};
    add(2.2,()=>go(b,R(.1,.9),R(.2,1),R(.7,1.1)));
    add(1.2,()=>set(b,'idle',R(1.2,3)));
    add(playing?2.4*b.hb.dance:0,()=>go(b,clamp(SPK.x+R(.1,.4),.08,.9),R(.16,.42),1.1,{to:'dance',f:()=>set(b,'dance',R(5,10))}));
    add(taken('tramp',b)?0:1.1*b.hb.jump,()=>go(b,TRP.x-.02,TRP.z+.02,1.2,{to:'tramp',f:()=>tramp(b)}));
    add(taken('sleep',b)||cast.length<2?0:.35*b.hb.nap*q,()=>go(b,BED.x,BED.z,.7,{to:'sleep',f:()=>{b.x=BED.x;b.z=BED.z+.01;set(b,'sleep',R(10,20));}}));
    add(.9,()=>go(b,R(.3,.7),1,1,{f:()=>{set(b,'hello',2.6);b.ta=0;setTimeout(()=>{if(b.st==='hello')sing(b,.45);},500);}}));
    add(ball.on&&ball.st==='free'?1.3*b.hb.pep:0,()=>go(b,ball.x,ball.z,1.4,{f:()=>kick(b)}));
    const mate=cast.filter(m=>m!==b&&!busy(m)&&(m.st==='idle'||m.st==='walk'));
    add(mate.length?1.1*b.hb.tag:0,()=>{const m=pick(mate);b.mate=m;set(b,'tag',R(4,7));m.mate=b;set(m,'flee',b.end);pop(b,'!');});
    let s=0;o.forEach(e=>s+=e[0]);let r=Math.random()*s;for(const e of o){r-=e[0];if(r<=0){e[1]();return;}}
  }
  function tramp(b){b.x=TRP.x;b.z=TRP.z+.01;set(b,'tramp',beatSec()*R(6,10));b.bn=0;b.ta=R(-25,25);}
  function sing(b,v){const id=typeof buddySoundOf==='function'?buddySoundOf(b.i):null;try{if(id)playSound(id,v||.8);}catch(e){}if(window.BUDDY_SING)BUDDY_SING[b.i]=performance.now();note(b);}

  // ── the ball ──
  const ball={on:true,st:'free',x:.55,z:.7,h:0,vx:0,vz:0,vh:0,r:0,by:null,thrown:0};
  const br=()=>S*.19;
  function kick(b){if(ball.st!=='free'||Math.hypot(ball.x-b.x,(ball.z-b.z)*.5)>.16){set(b,'idle',1);return;}
    const d=ball.x<.3?1:ball.x>.7?-1:pick([-1,1]);ball.vx=d*R(.35,.6);ball.vz=R(-.5,.4);ball.vh=S*R(2.6,4.2);b.sq=1;b.ta=d*80;
    if(Math.random()<.6)go(b,clamp(ball.x+d*.35,.1,.9),clamp(ball.z,.2,1),1.5,{f:()=>set(b,'idle',1)});else set(b,'idle',1.4);}
  function fetch(){   // you threw it: the three nearest race for it
    ball.thrown=performance.now();
    cast.filter(b=>!['held','pet','leave','sleep','tramp'].includes(b.st)).sort((a,b)=>Math.abs(a.x-ball.x)-Math.abs(b.x-ball.x)).slice(0,3).forEach((b,k)=>{set(b,'fetch',9);b.sp=1.75*b.hb.pep-k*.12;pop(b,'!');});
  }
  function stepBall(dt){
    if(ball.st==='held')return;
    if(ball.st==='carried'){const b=ball.by;if(!b||!cast.includes(b)||b.st!=='carry'){ball.st='free';ball.by=null;return;}ball.x=b.x;ball.z=b.z+.005;ball.h=b.h+S*sc(b.z)*.86;return;}
    ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;ball.vh-=S*17*dt;ball.h+=ball.vh*dt;ball.r+=ball.vx*dt*W/br();
    if(ball.h<=0){ball.h=0;if(ball.vh<-S*1.2){ball.vh*=-.62;ball.vx*=.86;ball.vz*=.8;}else{ball.vh=0;const f=Math.pow(.22,dt);ball.vx*=f;ball.vz*=f;}}
    if(ball.x<.05||ball.x>.95){ball.x=clamp(ball.x,.05,.95);ball.vx*=-.7;}
    if(ball.z<.06||ball.z>1){ball.z=clamp(ball.z,.06,1);ball.vz*=-.6;}
  }

  // ── little things that fly off them ──
  const at=b=>({x:sx(b.x,b.z),y:fy(b.z)-b.h-S*sc(b.z)*.5});
  function add(k,x,y,o){if(fx.length>60)fx.shift();fx.push(Object.assign({k,x,y,vx:R(-14,14),vy:-R(34,58),t:0,life:1.3,s:S*.16},o));}
  const heart=b=>{const p=at(b);add('heart',p.x+R(-.3,.3)*S,p.y-S*.3,{});};
  const note=b=>{const p=at(b);add('note',p.x+S*.25,p.y-S*.45,{vx:R(6,22),c:typeof buddyLook==='function'?buddyLook(b.i).accent:'#8dffcb',s:S*.2});};
  const pop=(b,ch)=>{const p=at(b);add('txt',p.x,p.y-S*.72,{ch,vx:0,vy:-12,life:.7,s:S*.34,c:'#ffe14d'});};
  function drawFx(dt){
    for(let i=fx.length-1;i>=0;i--){const p=fx[i];p.t+=dt;if(p.t>p.life){fx.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;const a=Math.min(1,(1-p.t/p.life)*2),q=p.s*Math.min(1,.4+p.t*5);g.globalAlpha=a;
      if(p.k==='heart'){g.fillStyle='#ff5f8f';g.beginPath();g.moveTo(p.x,p.y+q*.8);g.bezierCurveTo(p.x-q*1.3,p.y-q*.1,p.x-q*.6,p.y-q,p.x,p.y-q*.35);g.bezierCurveTo(p.x+q*.6,p.y-q,p.x+q*1.3,p.y-q*.1,p.x,p.y+q*.8);g.fill();}
      else if(p.k==='note'){g.fillStyle=g.strokeStyle=p.c;g.lineWidth=q*.16;g.beginPath();g.ellipse(p.x,p.y,q*.34,q*.25,-.4,0,TAU);g.fill();g.beginPath();g.moveTo(p.x+q*.3,p.y);g.lineTo(p.x+q*.3,p.y-q*1.05);g.quadraticCurveTo(p.x+q*.72,p.y-q*.8,p.x+q*.66,p.y-q*.4);g.stroke();}
      else if(p.k==='ring'){g.strokeStyle='#bafff0';g.lineWidth=2.5;g.beginPath();g.ellipse(p.x,p.y,q*(1+p.t*6),q*(1+p.t*6)*.42,0,0,TAU);g.stroke();}
      else{g.fillStyle=p.c;g.font=Math.round(q)+"px 'Bebas Neue',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText(p.ch,p.x,p.y);}
    }g.globalAlpha=1;
  }

  // ── one step of a buddy ──
  function turn(b,dt,f){let d=((b.ta-b.a+540)%360)-180;b.a+=d*Math.min(1,dt*(f||9));}
  function walk(b,dt,x,z,sp){   // true once it's there
    const dx=x-b.x,dz=(z-b.z)*.55,d=Math.hypot(dx,dz);if(d<.022)return true;
    const v=Math.min(d,(S*1.55/W)*sp*b.hb.pep*dt);b.x+=dx/d*v;b.z+=dz/d*v/.55;b.ta=Math.atan2(dx,dz)*180/Math.PI;b.run=sp;b.ph+=dt*(1.5+sp*1.1);return false;
  }
  function step(b,dt){
    b.t+=dt;b.run=0;b.sq*=Math.pow(.004,dt);
    const over=b.t>b.end;
    switch(b.st){
      case'idle':if(b.t<dt*2)b.ta=R(-45,45);if(over)think(b);break;
      case'walk':if(walk(b,dt,b.tx,b.tz,b.sp)||over){const n=b.next;b.next=null;if(n&&!over)n.f();else set(b,'idle',R(.6,2));}break;
      case'leave':if(walk(b,dt,b.tx,b.tz,1.2)||over){cast.splice(cast.indexOf(b),1);return;}break;
      case'hello':b.ta=0;if(over)think(b);break;
      case'dance':{const p=playing?bt:b.t/beatSec();b.ta=Math.sin(p*Math.PI)*38;b.h=Math.abs(Math.sin(p*Math.PI))*S*.13;b.sq=Math.max(0,1-(p%1)*4)*.55;if(over||!playing&&b.t>1.5){b.h=0;think(b);}break;}
      case'tramp':{const p=playing?bt%1:(b.t/beatSec())%1,n=playing?Math.floor(bt):Math.floor(b.t/beatSec());
        b.h=4*p*(1-p)*S*1.05+S*.1;b.ta+=dt*(b.hb.jump>1.2?260:40);b.sq=p<.12?1-p/.12:0;
        if(n!==b.bn){b.bn=n;if(b.t>.4&&n%2===0)sing(b,.3);}
        if(over&&p>.9){b.st='fall';b.vh=S*3;b.vx=R(-.35,-.15);b.h=Math.max(b.h,S*.3);}break;}
      case'fall':b.vh-=S*17*dt;b.h+=b.vh*dt;b.x=clamp(b.x+(b.vx||0)*dt,.05,.95);
        if(b.h<=0){b.h=0;b.sq=1;if(b.vh<-S*6){b.vh*=-.35;}else{b.vx=0;
          if(Math.abs(b.x-TRP.x)<.13&&Math.abs(b.z-TRP.z)<.3&&!taken('tramp',b)&&b.drop)tramp(b);
          else if(Math.abs(b.x-BED.x)<.13&&Math.abs(b.z-BED.z)<.25&&b.drop){b.x=BED.x;b.z=BED.z+.01;set(b,'sleep',R(10,18));}
          else set(b,'idle',.7);b.drop=false;}}break;
      case'sleep':b.ta=20;if(Math.floor(b.t/1.5)!==Math.floor((b.t-dt)/1.5)){const p=at(b);add('txt',p.x+S*.3,p.y-S*.35,{ch:'z',vx:9,vy:-20,life:1.9,s:S*.3,c:'#bcd8ff'});}
        if(over){b.vh=S*3.2;b.st='fall';b.h=1;}break;
      case'pet':b.ta=Math.sin(b.t*7)*12;if(!ptr||ptr.b!==b){set(b,'idle',1);if(b.love>3){b.vh=S*4;b.h=1;b.st='fall';sing(b,.6);}b.love=0;}break;
      case'tag':{const m=b.mate;if(!m||!cast.includes(m)||m.st!=='flee'||over){set(b,'idle',1);break;}
        if(walk(b,dt,clamp(m.x,.06,.94),clamp(m.z,.1,1),1.55)){b.sq=m.sq=1;pop(m,'★');set(m,'tag',R(3,5));m.mate=b;set(b,'flee',m.end);b.fx=null;}break;}
      case'flee':{const m=b.mate;if(!m||!cast.includes(m)||m.st!=='tag'||over){set(b,'idle',1.2);break;}
        if(!b.fx||walk(b,dt,b.fx,b.fz,1.5)){b.fx=m.x>.5?R(.08,.4):R(.6,.92);b.fz=R(.15,1);}break;}
      case'fetch':
        if(ball.st==='held'){if(walk(b,dt,clamp(ball.x,.08,.92),.95,1))b.ta=0;b.t=0;break;}
        if(over||ball.st==='carried'){set(b,'idle',.5);break;}
        if(walk(b,dt,ball.x,ball.z,b.sp)&&ball.h<S*.9){ball.st='carried';ball.by=b;ball.vx=ball.vz=ball.vh=0;set(b,'carry',8);b.cx=R(.38,.62);}break;
      case'carry':if(walk(b,dt,b.cx,.97,1.15)||over){b.st='fall';b.h=1;b.vh=S*3.4;b.vx=0;ball.st='free';ball.by=null;ball.vx=R(-.06,.06);ball.vz=0;ball.vh=S*2;ball.z=1;b.ta=0;heart(b);heart(b);sing(b,.5);}break;
      case'held':break;
    }
    // nobody stands inside somebody else
    if(!['held','tramp','sleep','leave'].includes(b.st))for(const o of cast){if(o===b||o.st==='held')continue;const dx=b.x-o.x,dz=(b.z-o.z)*.55,d=Math.hypot(dx,dz),m=S*.5/W;if(d<m&&d>1e-4){const f=(m-d)*Math.min(1,dt*6);b.x=b.st==='walk'&&(b.tx<0||b.tx>1)?b.x:clamp(b.x+dx/d*f,b.x<.04?b.x:.04,b.x>.96?b.x:.96);b.z=clamp(b.z+dz/d*f,.05,1);}}
    turn(b,dt,b.st==='tramp'?30:9);
  }

  // ── drawing ──
  function shadow(x,y,r,a){g.fillStyle='rgba(6,10,26,'+a+')';g.beginPath();g.ellipse(x,y,r,r*.26,0,0,TAU);g.fill();}
  function drawOne(b,now){
    const s=S*sc(b.z),x=sx(b.x,b.z),y=fy(b.z),sleep=b.st==='sleep',shut=sleep||b.st==='pet';
    const bob=b.run&&b.h<1?Math.abs(Math.sin(b.ph*Math.PI*2))*s*.05:0,lift=b.h+bob+(sleep?s*.07:0);
    shadow(x,y,s*.3*(1-Math.min(.5,lift/(S*4))),.36*(1-Math.min(.6,lift/(S*3))));
    const q=b.sq*.2,br=sleep?Math.sin(now/620)*.025:0;
    g.save();g.translate(x,y-lift);if(b.st==='held')g.rotate(clamp((b.sw||0),-.5,.5));
    g.scale(1+q-br,1-q+br);
    drawBuddy(g,0,-s*.445,s,{view:'turn',angle:b.a,idx:b.i,lite:true,antenna:1.15,noShadow:true,t:shut?12.08:now/1000+b.i*1.7,
      run:b.run?b.ph:null,speed:b.run?1:0,air:b.h>S*.2&&b.st!=='dance'});
    g.restore();
    const nm=alienData[b.i]&&alienData[b.i].name;
    if(nm){const fs=Math.round(clamp(s*.17,13,18));g.font=fs+"px 'Bebas Neue',sans-serif";g.textAlign='center';g.textBaseline='top';g.lineWidth=3.5;g.strokeStyle='rgba(4,12,18,.8)';g.lineJoin='round';const ny=Math.min(H-fs-2,y+s*.06);g.strokeText(nm,x,ny);g.fillStyle=buddyLook(b.i).accent;g.fillText(nm,x,ny);}
  }
  function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  function drawSpeaker(){
    const s=S*1.05,x=sx(SPK.x,SPK.z),y=fy(SPK.z)+4,w=s*.74,h=s*1.22,p=pulse;shadow(x,y,w*.62,.4);
    g.fillStyle='#22283c';rr(x-w/2,y-h,w,h,s*.1);g.fill();g.strokeStyle='#4a5680';g.lineWidth=2;g.stroke();
    [[.3,.17],[.69,.27]].forEach(([f,r0])=>{const r=s*r0*(1+p*.09),cy=y-h+h*f;g.fillStyle='#0b0e18';g.beginPath();g.arc(x,cy,r*1.12,0,TAU);g.fill();
      const k=g.createRadialGradient(x-r*.3,cy-r*.3,r*.1,x,cy,r);k.addColorStop(0,'#7c8cff');k.addColorStop(1,'#2b2f6e');g.fillStyle=k;g.beginPath();g.arc(x,cy,r*.92,0,TAU);g.fill();g.fillStyle='#ff5fa2';g.beginPath();g.arc(x,cy,r*.36,0,TAU);g.fill();});
    if(p>.05){g.strokeStyle='rgba(255,95,162,'+(p*.6).toFixed(2)+')';g.lineWidth=2.5;for(const k of [1,1.35]){g.beginPath();g.arc(x+w*.3,y-h*.4,s*.5*k*(1.25-p*.25),-.6,.6);g.stroke();}}
  }
  function drawTramp(){
    const s=S*sc(TRP.z),x=sx(TRP.x,TRP.z),y=fy(TRP.z),w=s*.58,on=cast.find(b=>b.st==='tramp'),dip=on?on.sq*s*.09:0;
    shadow(x,y+s*.05,w*1.05,.4);g.strokeStyle='#8fa0b8';g.lineWidth=s*.045;[-.8,-.3,.3,.8].forEach(f=>{g.beginPath();g.moveTo(x+w*f,y-s*.08);g.lineTo(x+w*f*1.04,y+s*.07);g.stroke();});
    g.fillStyle='#ff8a3d';g.beginPath();g.ellipse(x,y-s*.09,w,w*.34,0,0,TAU);g.fill();g.fillStyle='#1a2030';g.beginPath();g.ellipse(x,y-s*.09+dip*.4,w*.8,w*.25,0,0,TAU);g.fill();
    g.strokeStyle='rgba(255,225,77,.8)';g.lineWidth=2;g.beginPath();g.ellipse(x,y-s*.09+dip,w*.36,w*.11,0,0,TAU);g.stroke();
  }
  function drawBed(){
    const s=S*sc(BED.z),x=sx(BED.x,BED.z),y=fy(BED.z),w=s*.56;shadow(x,y+s*.07,w*1.05,.35);
    g.fillStyle='#b03a72';g.beginPath();g.ellipse(x,y+s*.02,w,w*.36,0,0,TAU);g.fill();g.fillStyle='#ff7ac0';g.beginPath();g.ellipse(x,y-s*.04,w*.97,w*.34,0,0,TAU);g.fill();
    g.fillStyle='#d9528f';g.beginPath();g.ellipse(x,y-s*.035,w*.68,w*.21,0,0,TAU);g.fill();
  }
  function drawBall(){
    const k=sc(ball.z),r=br()*k,x=sx(ball.x,ball.z),y=fy(ball.z)-ball.h-r;
    shadow(x,fy(ball.z),r*.95*(1-Math.min(.5,ball.h/(S*4))),.34);
    g.save();g.translate(x,y);g.rotate(ball.r);g.beginPath();g.arc(0,0,r,0,TAU);g.clip();
    ['#ff5a5a','#fff6e0','#4dc3ff','#fff6e0','#ffd23f','#fff6e0'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.arc(0,0,r*1.05,i*TAU/6,(i+1)*TAU/6+.02);g.fill();});
    g.fillStyle='#fff';g.beginPath();g.arc(0,0,r*.2,0,TAU);g.fill();g.restore();
    const q=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(.5,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(20,10,50,.4)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
  }
  function drawLights(){
    const n=Math.max(7,Math.round(W/46));g.strokeStyle='rgba(120,160,170,.55)';g.lineWidth=1.5;const y=t=>8+Math.abs(Math.sin(t*Math.PI*3))*H*.045;
    g.beginPath();for(let i=0;i<=40;i++){const t=i/40;g[i?'lineTo':'moveTo'](t*W,y(t));}g.stroke();
    const bi=playing?Math.floor(bt*2):0;
    for(let i=0;i<n;i++){const t=(i+.5)/n,c=LIGHTS[i%6],on=playing?(i+bi)%2===0:true,x=t*W,yy=y(t)+6;g.fillStyle=c;g.globalAlpha=on?.28:.08;g.beginPath();g.arc(x,yy,11,0,TAU);g.fill();g.globalAlpha=on?1:.4;g.beginPath();g.arc(x,yy,4.2,0,TAU);g.fill();}g.globalAlpha=1;
  }
  function draw(now,dt){
    g.setTransform(D,0,0,D,0,0);if(bg)g.drawImage(bg,0,0,W,H);drawLights();
    const L=[{z:SPK.z,f:drawSpeaker},{z:TRP.z,f:drawTramp},{z:BED.z,f:drawBed},{z:ball.st==='held'?1.1:ball.z,f:drawBall}];
    cast.forEach(b=>L.push({z:b.st==='held'?1.2:b.z,f:()=>drawOne(b,now)}));
    L.sort((a,b)=>a.z-b.z).forEach(o=>o.f());drawFx(dt);
  }

  // ── your finger ──
  let ptr=null;
  const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/(r.width||1),y:(e.clientY-r.top)*H/(r.height||1)};};
  function hit(p){
    let best=null;cast.forEach(b=>{const q=at(b),s=S*sc(b.z);if(Math.abs(p.x-q.x)<Math.max(24,s*.42)&&p.y>q.y-s*.55&&p.y<q.y+s*.6&&(!best||b.z>best.z))best=b;});return best;
  }
  const onBall=p=>{const r=Math.max(26,br()*1.5);return ball.st!=='held'&&Math.hypot(p.x-sx(ball.x,ball.z),p.y-(fy(ball.z)-ball.h-br()*sc(ball.z)))<r;};
  window.playRoomHold=()=>!!(ptr&&(ptr.b||ptr.ball));   // js/22: a finger on a buddy or the ball never swipes the page
  cv.addEventListener('pointerdown',e=>{
    if(ptr||e.button>0)return;const p=pos(e),bl=onBall(p),b=bl?null:hit(p);touchedAt=performance.now();
    ptr={id:e.pointerId,x:p.x,y:p.y,x0:p.x,y0:p.y,vx:0,vy:0,t:touchedAt,lt:touchedAt,dist:0,b,ball:bl};
    if(bl){if(ball.by)set(ball.by,'idle',1);ball.st='held';ball.by=null;cast.forEach(c=>{if(!busy(c))c.ta=0;});}
    if(bl||b){e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(_){}}
  });
  cv.addEventListener('pointermove',e=>{
    if(!ptr||e.pointerId!==ptr.id)return;const p=pos(e),n=performance.now(),dt=Math.max(4,n-ptr.lt)/1000,k=Math.min(1,dt*18);
    ptr.vx+=((p.x-ptr.x)/dt-ptr.vx)*k;ptr.vy+=((p.y-ptr.y)/dt-ptr.vy)*k;const d=Math.hypot(p.x-ptr.x,p.y-ptr.y);ptr.dist+=d;ptr.x=p.x;ptr.y=p.y;ptr.lt=n;touchedAt=n;
    if(ptr.ball){ball.z=p.y>yb+S*.3?unZ(p.y+br()):Math.max(.5,ball.z);ball.x=unX(p.x,ball.z);ball.h=Math.max(0,fy(ball.z)-p.y-br());ball.r+=(ptr.vx*dt)/br()*.5;
      if(!ptr.call&&ptr.dist>20){ptr.call=true;cast.filter(b=>!busy(b)).slice(0,3).forEach(b=>{set(b,'fetch',9);b.sp=1.6*b.hb.pep;});}return;}
    const b=ptr.b;if(!b||!cast.includes(b))return;
    if(b.st!=='held'){
      if(ptr.y0-p.y>S*.5&&Math.abs(ptr.y0-p.y)>Math.abs(ptr.x0-p.x)*.8){b.st='held';b.next=null;b.run=0;pop(b,'!');}
      else if(ptr.dist>14){if(b.st!=='pet'){set(b,'pet',99);b.h=0;b.love=0;}
        ptr.rub=(ptr.rub||0)+d;if(ptr.rub>S*.55){ptr.rub=0;b.love++;heart(b);b.sq=.35;if(b.love%4===1&&window.BUDDY_SING)BUDDY_SING[b.i]=n;}}
    }
    if(b.st==='held'){b.ta=0;b.z=p.y>yb+S*.9?unZ(p.y+S*.45):Math.max(.35,b.z);for(const T of [TRP,BED])if(Math.abs(p.x-sx(T.x,T.z))<S*.62&&p.y<fy(T.z)+S*.1&&p.y>fy(T.z)-S*2.4)b.z=T.z+.01;   // over a toy: line up with it, so a drop lands on it
      b.x=unX(p.x,b.z);b.h=Math.max(0,fy(b.z)-p.y-S*.35);b.sw=(b.sw||0)*.8+ptr.vx/2600;}
  });
  function up(e){
    if(!ptr||e.pointerId!==ptr.id)return;const q=ptr;ptr=null;const quick=performance.now()-q.t<420&&q.dist<12,stale=performance.now()-q.lt>90;
    if(q.ball){ball.st='free';
      if(quick){ball.vx=pick([-1,1])*R(.3,.6);ball.vz=-R(.2,.6);ball.vh=S*5;fetch();}
      else{const vx=stale?0:q.vx,vy=stale?0:q.vy;ball.vx=clamp(vx/W*.75,-1.6,1.6);ball.vz=clamp(vy/H*.9,-1.5,.6);ball.vh=clamp(-vy*.45,0,S*9);fetch();}return;}
    const b=q.b;
    if(b&&cast.includes(b)){
      if(b.st==='held'){b.st='fall';b.vh=stale?0:clamp(-q.vy*.5,-S*3,S*7);b.vx=stale?0:clamp(q.vx/W*.5,-.9,.9);b.sw=0;b.drop=true;return;}
      if(b.st==='pet')return;   // step() sees the finger is gone and lets it be happy
      if(quick){const nap=b.st==='sleep';if(b.st!=='tramp'){b.st='fall';b.h=1;b.vh=S*(nap?5.5:3.8);b.vx=0;b.next=null;}b.ta=0;sing(b,.85);if(nap)pop(b,'!');}
      return;}
    if(quick&&q.y>yb-8){const z=unZ(q.y),x=unX(q.x,z);add('ring',sx(x,z),fy(z),{vx:0,vy:0,life:.6,s:S*.14});
      cast.filter(c=>!busy(c)).sort((a,c)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(c.x-x,c.z-z)).slice(0,3).forEach((c,k)=>go(c,clamp(x+[0,-.13,.13][k],.06,.94),clamp(z-(k?.08:0),.08,1),1.6,{f:()=>{set(c,'hello',2);if(!k)note(c);}}));}
  }
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{if(ptr&&e.pointerId===ptr.id){const q=ptr;ptr=null;if(q.ball)ball.st='free';if(q.b&&q.b.st==='held'){q.b.st='fall';q.b.vh=0;q.b.vx=0;}}});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  // keyboard / controller (js/99b): SPACE throws the ball when there's no egg to hatch
  window.playRoomThrow=function(){if(ball.st==='carried'&&ball.by)set(ball.by,'idle',1);ball.by=null;ball.st='free';touchedAt=performance.now();ball.vx=pick([-1,1])*R(.35,.8);ball.vz=-R(.3,.8);ball.vh=S*6;fetch();};

  // ── the loop ──
  function seen(){
    if(document.hidden||!B.classList.contains('bk-room')||!B.classList.contains('game-active'))return false;
    if(B.classList.contains('desktop-mode')){const v=$('bunkerView');if(v.classList.contains('sidebar-collapsed')||v.offsetWidth<60)return false;}
    else if(!B.classList.contains('bunker-open')&&!B.classList.contains('intro-run'))return false;
    if(['tree-open','ww-open','cockpit-open','bestbuddy-open'].some(c=>B.classList.contains(c))&&!B.classList.contains('desktop-mode'))return false;
    const m=$('matchingModal');if(m&&m.style.display==='flex')return false;
    return true;
  }
  let on=false,last=0,slow=0,skip=false,chk=0;
  function frame(now){
    if(!on)return;
    if(!seen()){on=false;ptr=null;return;}
    requestAnimationFrame(frame);
    const raw=(now-last)/1000;if(slow>1&&(skip=!skip))return;      // a struggling phone draws every other frame
    last=now;const dt=clamp(raw,0,.05);slow=clamp(slow+(raw>.026?.05:-.01),0,2);
    if(now>chk){chk=now+400;lay();syncCast(now);}
    if(!W)return;
    const q=beatNow();playing=q!=null;if(playing)bt=q;const ph=playing?bt%1:0;pulse=playing?Math.pow(1-ph,3):0;
    stepBall(dt);cast.slice().forEach(b=>step(b,dt));draw(now,dt);
  }
  function wake(){if(on||!seen())return;on=true;last=performance.now();swapAt=Math.max(swapAt,last+15000);requestAnimationFrame(frame);}
  let was=false;
  new MutationObserver(()=>{const o=B.classList.contains('bunker-open');if(o&&!was&&!B.classList.contains('bk-room'))setRoom(true);was=o;if(o)wake();}).observe(B,{attributes:true,attributeFilter:['class']});   // every visit starts in the room
  setInterval(wake,300);addEventListener('resize',()=>setTimeout(lay,140));
  if(typeof loadFromSave==='function'){const f=window.loadFromSave;window.loadFromSave=function(){cast.length=0;fx.length=0;syncCast.seen=null;B.classList.add('bk-room');return f.apply(this,arguments);};}
  window.__room={cast,ball,fx,get S(){return S;},get on(){return on;},get W(){return W;},get H(){return H;},set,go,tramp,fetch,at,lay,sx,fy};
})();
