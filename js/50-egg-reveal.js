// ── EGG HATCH (loot-box reveal) ──
// Your first alien buddy and every 10th one (the specials) hatch from an egg: it drops in and wobbles,
// you tap it to crack it (3 taps), it bursts open in a flash of light and the buddy spins out to face you.
// Special eggs are golden and starry, with a bigger burst. The new buddy stays hidden on screen until it hatches.
(function(){
  let root=null,cv=null,g=null,raf=0,S=320,dpr=1;
  let st=null;   // {idx,special,info,phase,t0,taps,shake,crackT,hatchT,parts,confetti}
  const TAU=Math.PI*2,rnd=s=>()=>{s=(s*9301+49297)%233280;return s/233280;};
  function build(){
    root=document.createElement('div');root.id='eggReveal';
    root.innerHTML=`<div class="er-rays"></div><div class="er-top"><div class="er-kicker" id="erKicker"></div><div class="er-title" id="erTitle"></div></div>
      <canvas id="erCanvas"></canvas><div class="er-hint" id="erHint">TAP THE EGG</div>
      <div class="er-btns" id="erBtns"><button id="erName">NAME IT</button><button id="erOk" class="er-ok">AWESOME!</button></div>`;
    document.body.appendChild(root);
    cv=root.querySelector('#erCanvas');g=cv.getContext('2d');
    cv.addEventListener('pointerdown',e=>{e.preventDefault();tap();});
    root.querySelector('#erOk').onclick=close;
    // opened inside the tap (no delay) so iPhone lets the name box bring the keyboard straight up
    root.querySelector('#erName').onclick=()=>{const i=st&&st.idx;queue.length=0;close();if(i!=null&&typeof openAlienNameModal==='function')openAlienNameModal(i,{quick:true});};
    // v0.2.331 (Tyler): while this screen is up the drum pads belong to the buddy being hatched, so a pad press can
    //   tap him (crack the egg, then make him sing). js/05 asks for this before it plays a drum.
    window.eggRevealTap=()=>tap();
    window.eggRevealOn=()=>!!root&&root.classList.contains('on');
  }
  // ── sounds (tiny synth, through the game's master volume) ──
  function sfx(kind){
    try{if(typeof sfxOn!=='undefined'&&!sfxOn)return;const c=getCtx(),now=c.currentTime,out=masterGainNode;
      if(kind==='crack'){const n=c.createBufferSource(),L=Math.round(c.sampleRate*.08),b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3);
        n.buffer=b;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=2400+Math.random()*1200;f.Q.value=1.2;const gn=c.createGain();gn.gain.value=.35;n.connect(f);f.connect(gn);gn.connect(out);n.start(now);}
      if(kind==='lamp'){   // the switch clicks, the filament hums up
        const n=c.createBufferSource(),L=Math.round(c.sampleRate*.03),b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,4);
        n.buffer=b;const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=1800;const gn=c.createGain();gn.gain.value=.25;n.connect(f);f.connect(gn);gn.connect(out);n.start(now);
        const o=c.createOscillator(),o2=c.createOscillator(),h=c.createGain();o.type='sine';o.frequency.value=120;o2.type='triangle';o2.frequency.value=240;
        h.gain.setValueAtTime(0,now);h.gain.linearRampToValueAtTime(.05,now+.25);h.gain.exponentialRampToValueAtTime(.001,now+1.1);o.connect(h);o2.connect(h);h.connect(out);o.start(now);o2.start(now);o.stop(now+1.2);o2.stop(now+1.2);}
      if(kind==='hatch'||kind==='special'){
        const notes=kind==='special'?[523.25,659.25,783.99,1046.5,1318.5,1567.98]:[392,523.25,659.25,783.99];
        notes.forEach((fq,i)=>{const o=c.createOscillator(),gn=c.createGain();o.type='triangle';o.frequency.value=fq;const t=now+i*.07;
          gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(.09,t+.02);gn.gain.exponentialRampToValueAtTime(.001,t+(kind==='special'?1.4:.9));o.connect(gn);gn.connect(out);o.start(t);o.stop(t+1.5);});
        const n=c.createBufferSource(),L=Math.round(c.sampleRate*.6),b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,2);
        n.buffer=b;const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=5000;const gn=c.createGain();gn.gain.value=.12;n.connect(f);f.connect(gn);gn.connect(out);n.start(now);}
    }catch(e){}
  }
  // ── the egg ──
  // A decorated craft egg: soft 3D shading, a painted zigzag band and polka dots in the colours of the buddy inside
  // (so the egg hints at who's coming), fine speckles, and a glossy highlight. Special eggs are polished gold with an
  // iridescent sheen sliding across, embossed stars and a rainbow band.
  const DOTS=(()=>{const r=rnd(11),L=[];for(let i=0;i<22;i++)L.push([r()*2-1,r()*1.8-.9,.05+r()*.06,r()]);return L;})();
  const sparkCache={};
  function sparkles(key){
    if(sparkCache[key])return sparkCache[key];let sd=11;for(let i=0;i<key.length;i++)sd=(sd*31+key.charCodeAt(i))%2147483647;
    const r=rnd(sd||1),L=[];
    for(let tries=0;tries<400&&L.length<4;tries++){
      const y=-.8+r()*1.65;if((y>-.1&&y<.45)||Math.abs(y+.52)<.12||Math.abs(y-.62)<.1)continue;   // clear of the band and ribbons
      const hw=halfW(y),x=(r()*2-1)*.7;const s=(.1+r()*.05)*Math.min(1,hw*1.3);if(s<.04)continue;
      const px=x*hw;if(!L.every(d=>Math.hypot(d.px-px,(d.y-y)*1.3)>.55))continue;
      L.push({x,y,px,s,c:Math.floor(r()*4)});}
    return sparkCache[key]=L;}
  const tint=(c,k)=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return c;const n=parseInt(m[1],16);let R=n>>16,G=n>>8&255,B=n&255;
    const lum=(R*.3+G*.59+B*.11)/255;if(lum<.35)k=Math.max(k,.55);R=Math.round(R+(255-R)*k);G=Math.round(G+(255-G)*k);B=Math.round(B+(255-B)*k);return`rgb(${R},${G},${B})`;};
  const SPECK=(()=>{const r=rnd(29),L=[];for(let i=0;i<90;i++)L.push([r()*2-1,r()*2-1,r()]);return L;})();
  const CRACK=(()=>{const r=rnd(5),L=[];let x=-1.05;while(x<1.05){L.push([x,(r()-.5)*.24]);x+=.1+r()*.08;}L.push([1.05,0]);return L;})();
  function eggPath(cx,cy,w,h){g.beginPath();g.moveTo(cx,cy-h);g.bezierCurveTo(cx+w*.78,cy-h,cx+w,cy-h*.05,cx+w,cy+h*.3);g.bezierCurveTo(cx+w,cy+h*.78,cx+w*.56,cy+h,cx,cy+h);
    g.bezierCurveTo(cx-w*.56,cy+h,cx-w,cy+h*.78,cx-w,cy+h*.3);g.bezierCurveTo(cx-w,cy-h*.05,cx-w*.78,cy-h,cx,cy-h);g.closePath();}
  // half-width of the egg at height y (for wrapping the decorations round it)
  function halfW(y){const u=(y+1)/2;return Math.max(.05,Math.sin(Math.PI*Math.pow(u,.82)));}
  // The decorated shell never changes, so it's painted once into a sprite; each frame only draws the sprite plus
  // the moving bits (gold sheen, twinkles, cracks). Keeps the hatch smooth on old phones.
  const eggCache={};
  function drawEgg(cx,cy,w,h,t,special,crack,clip,pal){
    const key=(special?'S':'N')+pal.join()+'|'+Math.round(w)+'|'+Math.round(h);let sp=eggCache[key];
    if(!sp){const c=document.createElement('canvas'),k=dpr||1;c.width=Math.ceil(w*2.4*k);c.height=Math.ceil(h*2.4*k);
      const g0=g;g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);drawEggPart(w*1.2,h*1.2,w,h,0,special,0,null,pal,'static');g=g0;
      for(const q in eggCache)delete eggCache[q];sp=eggCache[key]=c;}
    g.save();
    if(clip==='top'||clip==='bottom'){g.beginPath();g.moveTo(cx-w*1.3,clip==='top'?cy-h*1.4:cy+h*1.4);
      CRACK.forEach(([x,y])=>g.lineTo(cx+x*w,cy-h*.02+y*h));g.lineTo(cx+w*1.3,clip==='top'?cy-h*1.4:cy+h*1.4);g.closePath();g.clip();}
    g.drawImage(sp,cx-w*1.2,cy-h*1.2,w*2.4,h*2.4);
    drawEggPart(cx,cy,w,h,t,special,crack,null,pal,'live');
    g.restore();
  }
  function drawEggPart(cx,cy,w,h,t,special,crack,clip,pal,part){
    const ST=part==='static',LV=part==='live';
    g.save();const GA=g.globalAlpha;
    if(clip==='top'||clip==='bottom'){g.beginPath();g.moveTo(cx-w*1.3,clip==='top'?cy-h*1.4:cy+h*1.4);
      CRACK.forEach(([x,y])=>g.lineTo(cx+x*w,cy-h*.02+y*h));g.lineTo(cx+w*1.3,clip==='top'?cy-h*1.4:cy+h*1.4);g.closePath();g.clip();}
    if(ST){eggPath(cx,cy,w,h);
    // base colour
    const base=g.createLinearGradient(cx,cy-h,cx,cy+h);
    if(special){base.addColorStop(0,'#fff3b8');base.addColorStop(.45,'#ffc93c');base.addColorStop(1,'#c47a0c');}
    else{base.addColorStop(0,'#fffdf7');base.addColorStop(.6,'#f6efe2');base.addColorStop(1,'#e2d6c0');}
    g.fillStyle=base;g.fill();}
    g.save();eggPath(cx,cy,w,h);g.clip();
    if(special){
      // iridescent sheen sliding across + embossed stars + rainbow band
      const sx=cx+Math.sin(t*1.1)*w*.9,sh=g.createLinearGradient(sx-w*.6,cy-h,sx+w*.6,cy+h);
      ['rgba(255,80,190,0)','rgba(255,80,190,.35)','rgba(80,230,255,.35)','rgba(160,255,80,.3)','rgba(160,255,80,0)'].forEach((c,i)=>sh.addColorStop(i/4,c));
      if(LV){g.globalAlpha=GA*.55;g.fillStyle=sh;g.fillRect(cx-w,cy-h,w*2,h*2);g.globalAlpha=GA;}
      if(ST)DOTS.forEach(([x,y,r,q],i)=>{if(i%3)return;const hw=halfW(y),px=cx+x*w*hw*.88,py=cy+y*h,sq=Math.sqrt(Math.max(.15,1-x*x)),s=w*r*1.5;
        g.save();g.translate(px,py);g.scale(sq,1);g.fillStyle='rgba(150,80,0,.35)';star(1,1.2,s);g.fillStyle='rgba(255,250,210,.85)';star(0,0,s);g.restore();});
      if(ST)bandRainbow(cx,cy,w,h,t);
      if(LV)SPECK.forEach(([x,y,q],i)=>{if(i%9)return;const tw=Math.max(0,Math.sin(t*4+q*20)),ta=tw*Math.max(0,Math.min(1,(tw-.25)/.3));if(ta<=0)return;const hw=halfW(y),px=cx+x*w*hw*.9,py=cy+y*h;g.fillStyle=`rgba(255,255,255,${ta})`;const z=2+tw*2.5;g.beginPath();g.moveTo(px,py-z);g.lineTo(px+z*.25,py);g.lineTo(px,py+z);g.lineTo(px-z*.25,py);g.closePath();g.fill();g.beginPath();g.moveTo(px-z,py);g.lineTo(px,py+z*.25);g.lineTo(px+z,py);g.lineTo(px,py-z*.25);g.closePath();g.fill();});
    }else if(ST){
      // v0.2.209: no polka dots or speckles (clusters of little circles read as holes and can trigger trypophobia).
      // Instead: two wavy painted ribbons in the buddy's colours and a few small four-point sparkles, wrapped round the curve.
      const wave=(yc,amp,thick,col,ph)=>{const N=28;g.beginPath();
        for(let k=0;k<=N;k++){const x=-1+2*k/N,hw=halfW(yc),px=cx+x*w*1.04,py=cy+yc*h+Math.sin(x*Math.PI*2+ph)*amp*h*hw;k?g.lineTo(px,py):g.moveTo(px,py);}
        g.strokeStyle=col;g.lineWidth=Math.max(2,thick*h);g.lineCap='round';g.stroke();};
      wave(-.52,.05,.07,tint(pal[1%pal.length],.2),0);wave(.62,.045,.06,tint(pal[2%pal.length],.2),1.3);
      sparkles(pal.join('|')).forEach(d=>{const hw=halfW(d.y),px=cx+d.x*w*hw,py=cy+d.y*h,sq=Math.sqrt(Math.max(.2,1-d.x*d.x)),s=w*d.s;
        g.save();g.translate(px,py);g.scale(sq,1);g.fillStyle=tint(pal[d.c%pal.length],.25);
        g.beginPath();for(let i=0;i<8;i++){const an=-Math.PI/2+i*Math.PI/4,r=i%2?s*.28:s;g.lineTo(Math.cos(an)*r,Math.sin(an)*r);}g.closePath();g.fill();g.restore();});
      // painted zigzag band in the buddy's main colour, with a white piped edge
      const by=cy+h*.13,bh=h*.17,N=12;g.beginPath();
      for(let k=0;k<=N;k++){const x=-1+2*k/N,px=cx+x*w*1.02,py=by+(k%2?-bh:bh)*.55;k?g.lineTo(px,py):g.moveTo(px,py);}
      for(let k=N;k>=0;k--){const x=-1+2*k/N,px=cx+x*w*1.02,py=by+(k%2?-bh:bh)*.55+bh*.9;g.lineTo(px,py);}
      g.closePath();g.fillStyle=tint(pal[0],.05);g.globalAlpha=GA*.95;g.fill();g.globalAlpha=GA;g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=Math.max(2,w*.035);g.stroke();
    }
    if(ST){
    // 3D shading: shadow side (lower right), bounce light at the bottom, rim light on the left
    const sd=g.createRadialGradient(cx-w*.35,cy-h*.4,w*.2,cx-w*.1,cy-h*.1,h*1.35);sd.addColorStop(0,'rgba(0,0,0,0)');sd.addColorStop(.62,'rgba(0,0,0,0)');sd.addColorStop(1,special?'rgba(90,40,0,.5)':'rgba(70,50,30,.4)');
    g.fillStyle=sd;g.fillRect(cx-w,cy-h,w*2,h*2);
    const bl=g.createLinearGradient(cx,cy+h*.6,cx,cy+h);bl.addColorStop(0,'rgba(255,255,255,0)');bl.addColorStop(1,special?'rgba(255,220,120,.25)':'rgba(140,255,200,.18)');g.fillStyle=bl;g.fillRect(cx-w,cy,w*2,h);
    // gloss: a soft wide highlight and a small sharp one
    const gl=g.createRadialGradient(cx-w*.38,cy-h*.48,0,cx-w*.38,cy-h*.48,w*.55);gl.addColorStop(0,'rgba(255,255,255,.75)');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(cx-w,cy-h,w*2,h*2);
    g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.ellipse(cx-w*.45,cy-h*.55,w*.09,h*.13,-.45,0,TAU);g.fill();
    }
    // cracks: dark jagged line with a bright chipped edge, plus branches as it gets worse
    if(LV&&crack>0){
      const n=Math.max(2,Math.round(CRACK.length*Math.min(1,crack))),mid=Math.floor(CRACK.length/2),a=Math.max(0,mid-Math.floor(n/2)),b=Math.min(CRACK.length,a+n);
      const line=(dy)=>{g.beginPath();for(let i=a;i<b;i++){const[x,y]=CRACK[i];const px=cx+x*w,py=cy-h*.02+y*h+dy;i===a?g.moveTo(px,py):g.lineTo(px,py);}};
      g.lineJoin='round';g.lineCap='round';g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=Math.max(1.5,w*.04);line(2);g.stroke();
      g.strokeStyle=special?'#4a1e00':'#3a2a1a';g.lineWidth=Math.max(1.5,w*.035);line(0);g.stroke();
      if(crack>.5){[[.15,-.32,.08,-.48],[-.32,.05,-.4,.28]].forEach(([x1,y1,x2,y2])=>{g.beginPath();g.moveTo(cx+(x1*.4)*w,cy-h*.02);g.lineTo(cx+x1*w,cy+y1*h);g.lineTo(cx+x2*w,cy+y2*h);g.stroke();});}
    }
    g.restore();
    // outline: soft, coloured, not black
    if(ST){eggPath(cx,cy,w,h);g.strokeStyle=special?'rgba(110,50,0,.6)':'rgba(110,90,60,.35)';g.lineWidth=Math.max(1.5,w*.022);g.stroke();}
    g.restore();
    function star(dx,dy,s){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?s*.45:s;g.lineTo(dx+Math.cos(a)*d,dy+Math.sin(a)*d);}g.closePath();g.fill();}
    function bandRainbow(cx,cy,w,h,t){const hb=g.createLinearGradient(cx-w,0,cx+w,0);['#ff4fa8','#ffe14d','#3fe6ff','#9dff3f','#b06bff'].forEach((c,i)=>hb.addColorStop(i/4,c));
      g.globalAlpha=GA*.7;g.fillStyle=hb;g.beginPath();g.moveTo(cx-w,cy+h*.12);g.quadraticCurveTo(cx,cy+h*.2,cx+w,cy+h*.12);g.lineTo(cx+w,cy+h*.27);g.quadraticCurveTo(cx,cy+h*.35,cx-w,cy+h*.27);g.closePath();g.fill();g.globalAlpha=GA;
      g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.5;g.stroke();}
  }
  // where the hatching buddy is at o seconds after the egg opens (shared with the test harness via window.__hatchPose):
  // it rises and grows while spinning two turns (ease-out), lands at 20°, then bobs gently; the bob eases in.
  // v0.2.337: the antennae spin with the buddy now (they used to be pinned at 20° the whole way up, which read as
  // glued on). Without antAngle they use the same rotation as the body, so they land at 20° like everything else.
  function hatchPose(o,W,H){
    o=Math.max(0,o);   // v0.2.269: the frame clock can sit behind the hatch time, and a negative o made the sprite size negative
    const baseY=H*.55,eh=W*.33,k=Math.max(0,Math.min(1,o/1.1)),e=Math.max(0,Math.min(1,1-Math.pow(1-k,3))),ang=20+(1-e)*720,size=Math.max(1,W*.5*(.35+.65*e));
    const bk=Math.max(0,Math.min(1,(o-1.1)/.6)),bob=Math.sin(Math.max(0,o-1.1)*3)*bk*bk*(3-2*bk);
    const ph=(o/.6)%1,pulse=ph<.1?(ph/.1)*(ph/.1)*(3-2*ph/.1):Math.pow(1-(ph-.1)/.9,3);   // beat: quick swell, slow fade
    return{size,bob,by:baseY-eh*.12-e*eh*.06+bob*3,opts:{view:'turn',angle:ang,t:o+1,noShadow:true,pulse,furPx:Math.ceil(W*.25*Math.min(2,window.devicePixelRatio||1)/12)*12}};
  }
  window.__hatchPose=hatchPose;
  const sstep=(e0,e1,x)=>{const k=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return k*k*(3-2*k);};
  function edgeFade(W,H){const m=Math.min(30,W*.09),mt=Math.min(56,H*.15);g.save();g.globalCompositeOperation='destination-out';
    [[0,0,0,mt,0,0,W,mt],[0,H,0,H-m,0,H-m,W,m],[0,0,m,0,0,0,m,H],[W,0,W-m,0,W-m,0,m,H]].forEach(([x0,y0,x1,y1,rx,ry,rw,rh])=>{
      const k=g.createLinearGradient(x0,y0,x1,y1);k.addColorStop(0,'rgba(0,0,0,1)');k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(rx,ry,rw,rh);});
    g.restore();}

  // ── the heat lamp (v0.2.205): every egg is warmed by a lamp powered by your energy. It drops in on its wire, flickers
  //    on and bathes the egg in warm light (1.5 s, before you can tap), then keeps hanging, swaying ±1.5°, and lights
  //    the buddy like a spotlight when it hatches. Drawn as a shaded metal dome (lit from the left), an open rim showing
  //    the bright inside, a glowing bulb and a braided cord. ──
  const LAMP_T=1.5;
  function lampState(W,H){const lt=(performance.now()-st.lampT0)/1000;
    const dk=Math.min(1,Math.max(0,(lt-.25)/.6)),drop=1-Math.pow(1-dk,3),bounce=dk>=1?Math.sin(Math.min(1,(lt-.85)/.45)*Math.PI)*Math.max(0,1-(lt-.85)/.45)*6:0;
    const on0=sstep(.95,1.3,lt),flick=lt<1.3&&lt>.95?(Math.sin(lt*90)>.2?1:.35):1,light=on0*flick;
    const sway=1.5*Math.PI/180*Math.sin(lt*1.7)*sstep(.6,1.2,lt);
    const ly=H*.095,y=-H*.35+(ly+H*.35)*drop+bounce;return{lt,y,light,sway};}
  function drawLampCone(W,H,L,cx,floorY,spread){if(L.light<=0)return;
    g.save();g.translate(cx,0);g.rotate(L.sway);
    const mw=W*.075,top=L.y+W*.075,bw=spread;
    const cg=g.createLinearGradient(0,top,0,floorY);cg.addColorStop(0,`rgba(255,226,160,${.38*L.light})`);cg.addColorStop(.7,`rgba(255,205,120,${.16*L.light})`);cg.addColorStop(1,`rgba(255,190,100,${.04*L.light})`);
    g.globalCompositeOperation='lighter';g.fillStyle=cg;g.beginPath();g.moveTo(-mw,top);g.lineTo(mw,top);g.lineTo(bw,floorY);g.lineTo(-bw,floorY);g.closePath();g.fill();
    const pg=g.createRadialGradient(0,floorY,0,0,floorY,bw*1.05);pg.addColorStop(0,`rgba(255,215,140,${.35*L.light})`);pg.addColorStop(1,'rgba(255,215,140,0)');
    g.fillStyle=pg;g.beginPath();g.ellipse(0,floorY,bw*1.05,bw*.22,0,0,TAU);g.fill();g.restore();}
  function drawLamp(W,H,L,cx){
    g.save();g.translate(cx,0);g.rotate(L.sway);
    const y=L.y,sw=W*.15,sh=W*.095;
    // cord (with a little braid) and the metal cap it hangs from
    g.strokeStyle='#2a2a30';g.lineWidth=2.5;g.beginPath();g.moveTo(0,-4);g.lineTo(0,y-sh*.55);g.stroke();
    g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();g.moveTo(.6,-4);g.lineTo(.6,y-sh*.55);g.stroke();g.setLineDash([]);
    const cap=g.createLinearGradient(-6,0,6,0);cap.addColorStop(0,'#9aa0ad');cap.addColorStop(.45,'#e9edf5');cap.addColorStop(1,'#4b505c');
    g.fillStyle=cap;g.fillRect(-6,y-sh*.62,12,sh*.22);
    // the dome: shaded like a lit metal bowl (bright on the left, dark on the right) + a hot rim when it's on
    g.beginPath();g.moveTo(-sw*.16,y-sh*.42);g.bezierCurveTo(-sw*.6,y-sh*.36,-sw*.98,y+sh*.05,-sw,y+sh*.48);g.lineTo(sw,y+sh*.48);g.bezierCurveTo(sw*.98,y+sh*.05,sw*.6,y-sh*.36,sw*.16,y-sh*.42);g.closePath();
    const dg=g.createLinearGradient(-sw,0,sw,0);dg.addColorStop(0,'#5a8f7a');dg.addColorStop(.28,'#b9f2da');dg.addColorStop(.42,'#78c7a6');dg.addColorStop(.8,'#21483b');dg.addColorStop(1,'#0f2620');
    g.fillStyle=dg;g.fill();g.strokeStyle='#0b1a15';g.lineWidth=2;g.stroke();
    // a soft specular streak
    g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(-sw*.42,y-sh*.02,sw*.07,sh*.32,-.5,0,TAU);g.fill();
    // the open rim (an ellipse: we see a little inside) with the bright interior + bulb
    const rimY=y+sh*.48;
    g.fillStyle='#0a0f0d';g.beginPath();g.ellipse(0,rimY,sw,sh*.2,0,0,TAU);g.fill();
    if(L.light>0){const ig=g.createRadialGradient(0,rimY,0,0,rimY,sw);ig.addColorStop(0,`rgba(255,250,220,${L.light})`);ig.addColorStop(.5,`rgba(255,200,110,${.85*L.light})`);ig.addColorStop(1,`rgba(255,150,60,${.25*L.light})`);
      g.fillStyle=ig;g.beginPath();g.ellipse(0,rimY,sw*.94,sh*.17,0,0,TAU);g.fill();
      g.fillStyle=`rgba(255,255,240,${L.light})`;g.beginPath();g.ellipse(0,rimY+sh*.06,sw*.24,sh*.14,0,0,TAU);g.fill();}
    g.strokeStyle='#cfe9dd';g.lineWidth=1.6;g.beginPath();g.ellipse(0,rimY,sw,sh*.2,0,0,TAU);g.stroke();
    g.restore();}
  function frame(now){
    raf=requestAnimationFrame(frame);if(!st)return;
    const t=(now-st.t0)/1000,W=S,H=S*1.12;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const cx=W/2,baseY=H*.55,ew=W*.26,eh=W*.33,sp=st.special;
    // glow under the egg
    const gl=g.createRadialGradient(cx,baseY,ew*.2,cx,baseY,W*.49);const gc=sp?'255,210,63':'0,255,136',ga=sp?.32:.16;gl.addColorStop(0,`rgba(${gc},${ga})`);gl.addColorStop(.45,`rgba(${gc},${ga*.45})`);gl.addColorStop(.75,`rgba(${gc},${ga*.12})`);gl.addColorStop(1,`rgba(${gc},0)`);g.fillStyle=gl;g.fillRect(0,0,W,H);
    if(st.phase!=='open'){
      // drop in with a bounce, then wobble; each tap gives a hard shake
      // falls in (speeding up like it's dropped), one damped bounce, then a gentle wobble that eases in
      const drop=Math.min(1,t/.55),y=baseY-(1-drop*drop)*H*1.05,bs=(t-.55)/.3,bounce=bs>0&&bs<1?Math.sin(bs*Math.PI)*(1-bs)*-20:0;
      const wob=Math.sin(t*(sp?7:5))*.06*sstep(.85,1.35,t)+st.shake*Math.sin(t*60)*.18;st.shake*=.9;
      const LS=lampState(W,H);if(LS.light>0&&!st.lampOn){st.lampOn=1;sfx('lamp');}drawLampCone(W,H,LS,cx,baseY+eh*1.02,ew*1.25);
      g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx,baseY+eh*1.02,ew*.9,ew*.18,0,0,TAU);g.fill();
      g.save();g.translate(cx,y+bounce+eh);g.rotate(wob);g.translate(-cx,-(y+bounce+eh));
      if(!(st.hideUntil&&now<st.hideUntil)){drawEgg(cx,y+bounce,ew,eh,t,sp,st.taps/3,null,st.pal);
        // warmed by the lamp: a soft orange glow on the top of the shell
        if(LS.light>0){g.globalCompositeOperation='lighter';const wg=g.createRadialGradient(cx,y+bounce-eh*.55,0,cx,y+bounce-eh*.2,ew*1.2);
          wg.addColorStop(0,`rgba(255,170,80,${.32*LS.light})`);wg.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=wg;g.beginPath();g.ellipse(cx,y+bounce-eh*.15,ew*1.05,eh*1.02,0,0,TAU);g.fill();g.globalCompositeOperation='source-over';}}
      g.restore();
      drawLamp(W,H,LS,cx);
      parts(t);edgeFade(W,H);
      if(LS.lt>LAMP_T&&t>1.4&&st.taps===0)document.getElementById('erHint').classList.add('on');
      return;
    }
    // ── open: flash, the top flies off, the buddy spins out to face you ──
    const o=Math.max(0,(now-st.hatchT)/1000);
    // bottom shell
    const LS=lampState(W,H);drawLampCone(W,H,LS,cx,baseY+eh*1.02,ew*1.45);
    const P=hatchPose(o,W,H),shA=Math.max(0,Math.min(1,(2.6-o)/.8)),bobS=P.bob,shW=ew*(.62+.28*shA)*(1-bobS*.04);g.fillStyle=`rgba(0,0,0,${.3+.05*shA-bobS*.03})`;g.beginPath();g.ellipse(cx,baseY+eh*1.02,shW,shW*.2,0,0,TAU);g.fill();
    g.save();g.globalAlpha=shA;drawEgg(cx,baseY,ew,eh,t,sp,1,'bottom',st.pal);g.restore();
    // the buddy rises out of the egg, spinning, and lands facing you
    if(typeof drawBuddy==='function')drawBuddy(g,cx,P.by,P.size,Object.assign({idx:st.idx},P.opts));
    // top shell flies up and away
    if(o<.5){const q=Math.min(1,o/.5),eo=1-(1-q)*(1-q),pc=baseY-eh*.6,ty=-H*.12*eo,tx=W*.22*eo,rot=o*3.2,sc=1-.35*eo,al=1-sstep(.1,.45,o);
      if(al>0){g.save();g.translate(cx+tx,pc+ty);g.rotate(rot);g.scale(sc,sc);g.translate(-cx,-pc);g.globalAlpha=al;drawEgg(cx,baseY,ew,eh,t,sp,1,'top',st.pal);g.restore();}}
    parts(t);
    // flash: a burst of light from the egg that fades to nothing before the edges (no lit rectangle)
    drawLamp(W,H,LS,cx);
    if(o<.35){const a=(1-o/.35)*.9,fl=g.createRadialGradient(cx,baseY-eh*.3,0,cx,baseY-eh*.3,W*.49);fl.addColorStop(0,`rgba(255,255,255,${a})`);fl.addColorStop(.5,`rgba(255,255,255,${a*.7})`);fl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=fl;g.fillRect(0,0,W,H);}
    edgeFade(W,H);
  }
  // shell chips and confetti
  function burst(n,cx,cy,cols,spd,life){const r=rnd(Math.floor(Math.random()*9999)+1);for(let i=0;i<n;i++){const a=r()*TAU,v=spd*(.4+r());st.fx.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-spd*.6,c:cols[i%cols.length],s:2+r()*4,r:r()*TAU,vr:(r()-.5)*12,t0:performance.now(),life:life*(.6+r()*.6),conf:life>1.2});}}
  function parts(){const now=performance.now();let last=st.lastP||now;const dt=Math.min(.05,(now-last)/1000);st.lastP=now;
    st.fx=st.fx.filter(p=>{const a=(now-p.t0)/1000;if(a>p.life)return false;p.vy+=(p.conf?260:700)*dt;p.vx*=p.conf?.985:1;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
      g.save();g.globalAlpha=Math.min(1,(p.life-a)*2);g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;if(p.conf)g.fillRect(-p.s,-p.s*.5,p.s*2,p.s);else{g.beginPath();g.moveTo(-p.s,-p.s);g.lineTo(p.s,-p.s*.4);g.lineTo(-p.s*.2,p.s);g.closePath();g.fill();}g.restore();return true;});}
  function tap(){
    if(!st)return;
    // v0.2.208: once hatched, tapping the buddy makes it sing its sound (js/90)
    if(st.phase==='open'){if((performance.now()-st.hatchT)>500&&typeof buddyVoice==='function'){buddyVoice(st.idx,1);st.shake=.6;
      const W=S;burst(5,W/2+(Math.random()-.5)*W*.3,W*1.12*.42,['#00ff88','#ff9ccf','#9fc5ff','#ffd27a'],140,.8);}return;}
    const t=(performance.now()-st.t0)/1000;
    // v0.2.270: a press while the egg is still dropping lands it at once and counts — before, the first press waited for
    //   the drop (up to 0.6 s) before anything visible happened, which felt like the click had been missed.
    // v0.2.366 (Tyler): the egg always plays its drop and bounce first (about a second) and presses are ignored until it
    //   has landed. Fast presses during the drop used to hatch an egg you never saw, or make it vanish.
    if(t<1.0)return;
    hit();
  }
  function hit(){
    if(!st||st.phase!=='egg')return;
    st.taps++;st.shake=1;document.getElementById('erHint').classList.remove('on');sfx('crack');
    const W=S,cx=W/2,cy=W*1.12*.55;
    burst(6,cx+(Math.random()-.5)*W*.2,cy,st.special?['#ffd23f','#fff3a0','#e08a10']:['#f4ead8','#cdbfa6','#ffffff'],160,.7);
    if(navigator.vibrate)try{navigator.vibrate(15);}catch(e){}
    if(st.taps>=3)hatch();
  }
  function hatch(){
    st.phase='open';st.hatchT=performance.now();sfx(st.special?'special':'hatch');
    window.__hatchBuddy=st.idx;   // (v0.2.331: the pads sing this one while he is being named)
    const W=S,cx=W/2,cy=W*1.12*.5;
    burst(st.special?70:40,cx,cy,st.special?['#ffd23f','#ff4fa8','#3fe6ff','#9dff3f','#ffffff','#b06bff']:['#00ff88','#ff9ccf','#9fc5ff','#ffd27a','#ffffff'],st.special?420:320,2.2);
    root.classList.add('open-burst');if(st.special)root.classList.add('special-burst');
    const a=alienData[st.idx]||{};
    // v0.2.208: say which sound this buddy brings (js/90)
    const snd=typeof buddySoundOf==='function'?buddySoundOf(st.idx):null,sn=snd&&SOUND_MAP[snd]?' · BRINGS '+SOUND_MAP[snd].name.toUpperCase():'';
    document.getElementById('erKicker').textContent=(st.special?'★ SPECIAL BUDDY ★':(st.idx===0?'YOUR FIRST':'NEW BUDDY'))+sn;
    document.getElementById('erTitle').textContent=st.special&&st.info?st.info.name+' BUDDY':(a.name?a.name:'ALIEN BUDDY');
    document.getElementById('erTitle').style.color=getAlienColor(st.idx);
    setTimeout(()=>{if(st)root.classList.add('show-btns');},1100);
    // v0.2.208: the new buddy says hello in its own sound, twice (that's the sound it brings: js/90)
    const hi=st.idx;setTimeout(()=>{if(st&&st.idx===hi&&typeof buddyVoice==='function')buddyVoice(hi,2,.45);},st.special?1500:1050);
    // (v0.2.171: the buddy stays hidden until this card closes, then floats in from off screen: see reveal)
  }
  function reveal(idx){if(typeof bouncers==='undefined')return;bouncers.forEach(b=>{if(b.idx===idx&&b.el.classList.contains('hatching')){b.el.classList.remove('hatching');
    if(typeof floatBuddiesIn==='function')try{floatBuddiesIn(b);}catch(e){}}});}
  function open(idx){
    if(!root)build();
    // (the first egg flies in from the drum pads screen: it opens already landed, and the canvas egg stays hidden
    //  until the flying one arrives)
    const oo=window.__eggOpenOpts||{};window.__eggOpenOpts=null;
    const info0=typeof buddySpecialInfo==='function'?buddySpecialInfo(idx):null,special=!!info0;
    const L=typeof buddyLookSpec==='function'?buddyLookSpec(idx):{body:'#7fe3c0',tip:'#ff9ccf',eye:'#9fc5ff'};
    st={idx,special,info:info0,pal:[L.body,L.tip,L.eye,L.foot||L.body],phase:'egg',t0:performance.now()-(oo.landed&&oo.hideMs?1000:0),taps:0,shake:0,fx:[],lampT0:performance.now()-(oo.lampOn?1700:0),hideUntil:oo.hideMs?performance.now()+oo.hideMs:0};
    dpr=Math.min(2,window.devicePixelRatio||1);S=Math.round(Math.min(340,window.innerWidth*.86,window.innerHeight*.5));
    cv.width=S*dpr;cv.height=Math.round(S*1.12)*dpr;cv.style.width=S+'px';cv.style.height=Math.round(S*1.12)+'px';
    root.className=special?'special':'';root.classList.add('on');
    // make the buddy's fur sprite now, while the egg sits there, so the hatch frame has no extra work to do
    setTimeout(()=>{try{if(st&&st.idx===idx&&typeof drawBuddy==='function'){const c=document.createElement('canvas');c.width=c.height=4;
      drawBuddy(c.getContext('2d'),2,2,4,Object.assign({idx},hatchPose(2,S,S*1.12).opts));}}catch(e){}},120);
    document.getElementById('erKicker').textContent=special?'★ SPECIAL EGG ★':(idx===0?'SOMETHING IS MOVING…':'BUDDY #'+(idx+1));
    document.getElementById('erTitle').textContent=special?'SOMETHING RARE INSIDE':'IT’S ABOUT TO HATCH';
    document.getElementById('erTitle').style.color='';
    document.getElementById('erHint').classList.remove('on');
    cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  }
  function close(){
    if(!root)return;const was=st&&st.idx;if(st)reveal(st.idx);st=null;cancelAnimationFrame(raf);root.className='';
    try{document.dispatchEvent(new CustomEvent('egg-reveal-closed',{detail:{idx:was}}));}catch(e){}
    if(typeof autoSave==='function')autoSave();
    if(queue.length)setTimeout(()=>{const n=queue.shift();if(n!=null)open(n);},250);
  }
  const queue=[];
  // paint an egg onto any canvas (the first egg waiting on the drum pads screen): pal = the buddy's colours
  window.paintBuddyEgg=function(ctx,cx,cy,w,h,t,special,crack,pal,k){
    const g0=g,d0=dpr;g=ctx;dpr=k||1;try{drawEgg(cx,cy,w,h,t,special,crack,null,pal);}finally{g=g0;dpr=d0;}
  };
  // where the canvas egg sits on screen once the reveal is open (for the flying egg to land on)
  window.eggRevealTarget=function(){if(!cv||!root||!root.classList.contains('on'))return null;const r=cv.getBoundingClientRect(),W=r.width,H=r.height;return{x:r.left+W/2,y:r.top+H*.55,w:W*.26,h:W*.33};};
  window.openEggReveal=function(idx){if(st||(root&&root.classList.contains('on'))){if(!queue.includes(idx))queue.push(idx);return;}open(idx);};
  // which new aliens hatch from an egg: the very first, and every 10th (the specials)
  window.alienHatches=()=>true;   // every buddy hatches from an egg
})();
