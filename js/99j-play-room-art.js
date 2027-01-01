// ══════════════════════════════════════════════
//  PLAYROOM ART (v0.2.392, Tyler: "make the playroom look like 10 times better")
//  Everything in js/99j-play-room.js that isn't a buddy. A cosy music den inside a spaceship:
//    BAKED once per size (paint): acoustic-foam back wall, ribbed side walls, ceiling, a big window on a nebula with a ringed
//      planet, a shelf of records, plank floor with a mirror image of the wall in it, the stage's metal rim. Plus three overlays:
//      light shafts, a vignette, and out-of-focus leaves in the front corners (drawn tiny and scaled up = blur that works in
//      old Safari, which has no canvas filter).
//    LIVE every frame: the light-up stage, string lights, LED strip, neon notes, lava lamp, stars + shooting star, dust, and a
//      disco ball with its moving spots once you own the ALIEN PARTY.
//  Depth order: back() → things on the floor sorted by z (js/99j) → front().
//  ONE CAMERA (v0.2.393): everything is seen from the same height. K() = how squashed a flat circle on the floor looks; every toy, pot,
//    shelf and shadow uses it, and solid things go through at() (right, away from you, up), so their tops, sides and floor agree.
//  G = {W,H,D,S,yb,yf,p0,land} (size, pixel ratio, buddy size, y of the back / front of the floor, back wall width, sideways)
// ══════════════════════════════════════════════
window.roomArt=(function(){
  const TAU=Math.PI*2,LIGHTS=['#ff5fa2','#ffd23f','#3ddc84','#4dc3ff','#b06bff','#ff8a3d'];
  let G=null,bg=null,shafts=null,vig=null,leaves=null,disco=null,win=null,glow={};
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
  const lin=(c,x0,y0,x1,y1,...s)=>{const g=c.createLinearGradient(x0,y0,x1,y1);s.forEach(([p,k])=>g.addColorStop(p,k));return g;};
  const rad=(c,x,y,r0,r1,...s)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);s.forEach(([p,k])=>g.addColorStop(p,k));return g;};
  const poly=(c,p)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
  const rrect=(c,x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();};
  const ell=(c,x,y,a,b)=>{c.beginPath();c.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),0,0,TAU);};
  const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
  const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`;};
  // a soft round light, tinted, cached
  function glowOf(col){if(glow[col])return glow[col];const c=mk(64,64),g=c.getContext('2d');g.fillStyle=rad(g,32,32,0,32,[0,rgba(col,1)],[.35,rgba(col,.42)],[1,rgba(col,0)]);g.fillRect(0,0,64,64);return glow[col]=c;}
  function light(g,col,x,y,rx,ry,a){if(a<=.01)return;g.globalAlpha=Math.min(1,a);g.drawImage(glowOf(col),x-rx,y-ry,rx*2,ry*2);g.globalAlpha=1;}
  function shadow(g,x,y,rx,ry,a){light(g,'#05020f',x,y,rx*1.25,ry*1.35,a*1.25);}

  const sx=(x,z)=>G.W/2+(x-.5)*G.W*(G.p0+(1-G.p0)*z),fy=z=>G.yb+(G.yf-G.yb)*z;
  const K=()=>G.land?.3:.42,at=(x,y,s,a,d,h)=>[x+a*s,y-d*s*K()-h*s*.94];
  const STAGE={x:.5,z:.56};

  // ── baked ──
  function paint(g0){
    G=g0;const{W,H,D,yb}=G;bg=mk(W*D,H*D);const c=bg.getContext('2d');c.setTransform(D,0,0,D,0,0);
    const wl=sx(-.03,0),wr=W-wl,yt=G.land?H*.05:H*.085,foot=yb+(wl)*((fy(1)-yb)/(sx(-.03,0)-sx(-.03,1)));
    G.wl=wl;G.wr=wr;G.yt=yt;
    // ceiling
    c.fillStyle=lin(c,0,0,0,yt,[0,'#0a0620'],[1,'#1d1240']);c.fillRect(0,0,W,yt+1);
    // side walls: soft slats running to the corner
    [[0,wl,1],[W,wr,-1]].forEach(([xo,xi,s])=>{
      poly(c,[[xo,-2],[xi,yt],[xi,yb],[xo,foot]]);c.fillStyle=lin(c,xo,0,xi,0,[0,'#170d33'],[1,s>0?'#4a2a72':'#3d2468']);c.fill();
      c.save();poly(c,[[xo,-2],[xi,yt],[xi,yb],[xo,foot]]);c.clip();
      for(let i=1;i<6;i++){const f=Math.pow(i/6,1.5),x=xi+(xo-xi)*f;c.strokeStyle='rgba(10,4,30,.55)';c.lineWidth=1.5+f*3;c.beginPath();c.moveTo(x,-4);c.lineTo(x,H);c.stroke();c.strokeStyle='rgba(200,160,255,.13)';c.lineWidth=1;c.beginPath();c.moveTo(x-s*(1.5+f*2),-4);c.lineTo(x-s*(1.5+f*2),H);c.stroke();}
      c.restore();});
    // back wall: acoustic foam, lit from the window and warmed from the left
    c.fillStyle='#3b2367';c.fillRect(wl,yt,wr-wl,yb-yt);
    c.save();c.beginPath();c.rect(wl,yt,wr-wl,yb-yt);c.clip();
    const n=Math.max(8,Math.round((wr-wl)/(G.land?24:26))),q=(wr-wl)/n;
    for(let j=0;yt+j*q<yb;j++)for(let i=0;i<n;i++){const x=wl+i*q,y=yt+j*q,m=q/2;
      [[[x,y],[x+q,y],'rgba(190,150,255,.20)'],[[x+q,y],[x+q,y+q],'rgba(14,4,44,.30)'],[[x+q,y+q],[x,y+q],'rgba(8,2,32,.44)'],[[x,y+q],[x,y],'rgba(150,110,235,.10)']].forEach(([a,b,k])=>{poly(c,[a,b,[x+m,y+m]]);c.fillStyle=k;c.fill();});}
    win=window0();
    c.globalCompositeOperation='lighter';
    c.fillStyle=rad(c,win.x,win.y,win.h*.3,Math.max(win.w,win.h)*1.05,[0,'rgba(120,110,255,.42)'],[1,'rgba(90,70,220,0)']);c.fillRect(wl,yt,wr-wl,yb-yt);
    c.fillStyle=rad(c,wl+(wr-wl)*.1,yb*.72,0,W*.42,[0,'rgba(255,120,60,.30)'],[1,'rgba(255,90,60,0)']);c.fillRect(wl,yt,wr-wl,yb-yt);
    c.globalCompositeOperation='source-over';
    c.fillStyle=lin(c,0,yt,0,yb,[0,'rgba(6,2,26,.55)'],[.3,'rgba(6,2,26,0)'],[.8,'rgba(6,2,26,0)'],[1,'rgba(6,2,26,.5)']);c.fillRect(wl,yt,wr-wl,yb-yt);
    c.restore();
    [[wl,1],[wr,-1]].forEach(([x,s])=>{c.fillStyle=lin(c,x,0,x+s*W*.05,0,[0,'rgba(5,0,20,.55)'],[1,'rgba(5,0,20,0)']);c.fillRect(s>0?x:x-W*.05,yt,W*.05,yb-yt);});
    paintWindow(c);paintShelf(c);
    // crown and skirting
    c.fillStyle=lin(c,0,yt-4,0,yt+5,[0,'#6d4aa6'],[1,'#26144a']);c.fillRect(wl,yt-4,wr-wl,8);
    c.fillStyle=lin(c,0,yb-11,0,yb,[0,'#7c55b8'],[.25,'#3a2168'],[1,'#1a0d38']);c.fillRect(wl,yb-11,wr-wl,11);
    // floor: dark glossy planks
    const fl=[[wl,yb],[wr,yb],[W,foot],[W,H],[0,H],[0,foot]];
    c.save();poly(c,fl);c.clip();c.fillStyle='#2a1746';c.fillRect(0,yb,W,H-yb);
    const r=rng(11),P=G.land?26:14;const bx=(u,z)=>G.W/2+(u-.5)*G.W*(G.p0+(1-G.p0)*z)*1.1;
    for(let i=0;i<P;i++){const a=i/P,b=(i+1)/P,zE=1.25;let z=0;while(z<zE){const z2=Math.min(zE,z+.22+r()*.5),t=r();
        poly(c,[[bx(a,z),fy(z)],[bx(b,z),fy(z)],[bx(b,z2),fy(z2)],[bx(a,z2),fy(z2)]]);c.fillStyle=`hsl(${272+t*22},${42+t*12}%,${24+t*8}%)`;c.fill();
        c.strokeStyle='rgba(8,2,24,.6)';c.lineWidth=1;c.stroke();c.strokeStyle='rgba(225,180,255,.10)';c.beginPath();c.moveTo(bx(a,z)+1,fy(z)+1);c.lineTo(bx(b,z)-1,fy(z)+1);c.stroke();z=z2;}}
    // the wall mirrored in it, fading towards you
    const mh=Math.min(yb-yt,(H-yb)*.75),m=mk(W*D,mh*D),mc=m.getContext('2d');mc.save();mc.translate(0,mh*D);mc.scale(1,-1);mc.drawImage(bg,0,(yb-mh)*D,W*D,mh*D,0,0,W*D,mh*D);mc.restore();
    mc.globalCompositeOperation='destination-in';mc.fillStyle=lin(mc,0,0,0,mh*D,[0,'rgba(0,0,0,.50)'],[.5,'rgba(0,0,0,.20)'],[1,'rgba(0,0,0,0)']);mc.fillRect(0,0,W*D,mh*D);
    c.drawImage(m,0,yb,W,mh);
    c.globalCompositeOperation='lighter';
    c.fillStyle=rad(c,win.x,fy(.25),0,W*.5,[0,'rgba(110,100,255,.30)'],[1,'rgba(80,60,220,0)']);c.fillRect(0,yb,W,H-yb);
    c.fillStyle=rad(c,W*.08,fy(.55),0,W*.4,[0,'rgba(255,110,60,.20)'],[1,'rgba(255,90,60,0)']);c.fillRect(0,yb,W,H-yb);
    c.globalCompositeOperation='source-over';
    c.fillStyle=lin(c,0,yb,0,yb+14,[0,'rgba(4,0,18,.6)'],[1,'rgba(4,0,18,0)']);c.fillRect(0,yb,W,14);
    c.fillStyle=lin(c,0,yb,0,H,[.6,'rgba(5,0,22,0)'],[1,'rgba(5,0,22,.38)']);c.fillRect(0,yb,W,H-yb);
    c.restore();
    paintStage(c);paintPlant(c,sx(1.03,.04),fy(.04),G.S*.9);
    // ── overlays ──
    shafts=mk(W/2,H/2);{const s=shafts.getContext('2d');s.scale(.5,.5);s.globalCompositeOperation='lighter';
      for(let i=0;i<4;i++){const a=win.x-win.w*.42+win.w*.22*i,b=a+win.w*.13,dx=W*.16;poly(s,[[a,win.y-win.h*.3],[b,win.y-win.h*.3],[b+dx+W*.1,fy(.85)],[a+dx-W*.03,fy(.85)]]);s.fillStyle=lin(s,0,win.y-win.h*.3,0,fy(.85),[0,'rgba(170,160,255,.12)'],[1,'rgba(150,130,255,0)']);s.fill();}}
    vig=mk(W/2,H/2);{const s=vig.getContext('2d');s.scale(.5,.5);s.fillStyle=rad(s,W/2,H*.5,Math.min(W,H)*.35,Math.hypot(W,H)*.56,[0,'rgba(6,0,24,0)'],[1,'rgba(6,0,24,.46)']);s.fillRect(0,0,W,H);}
    leaves=mk(W/6,H/6);{const s=leaves.getContext('2d');s.scale(1/6,1/6);const u=Math.min(W,H*1.1)*.22;
      const leaf=(x,y,a,l,k0,k1)=>{s.save();s.translate(x,y);s.rotate(a);s.fillStyle=lin(s,0,0,0,-l,[0,k0],[1,k1]);s.beginPath();s.moveTo(0,0);s.bezierCurveTo(l*.34,-l*.25,l*.24,-l*.8,0,-l);s.bezierCurveTo(-l*.24,-l*.8,-l*.34,-l*.25,0,0);s.fill();s.restore();};
      [[-.75,1],[-.25,1.25],[.2,1.15],[.65,.95]].forEach(([a,k],i)=>leaf(-u*.1,H+u*.35,a+.25,u*1.05*k,'#07122e',i%2?'#1d6b6a':'#2a4d8e'));
      [[.7,.95],[.25,1.2],[-.2,1.1]].forEach(([a,k],i)=>leaf(W+u*.12,H+u*.38,a-.25,u*1.0*k,'#14062e',i%2?'#8a3a8e':'#5a3aa6'));}
    for(let k=0;k<2;k++){const a=leaves,b=mk(a.width*2,a.height*2),q=b.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.globalAlpha=.34;[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5],[0,0]].forEach(([dx,dy])=>q.drawImage(a,dx*1.6,dy*1.6,b.width,b.height));leaves=b;}
    disco=null;
  }
  function window0(){const{W,yb,yt,wl,wr,land}=G,wh=yb-yt;const h=wh*(land?.62:.56),w=Math.min((wr-wl)*(land?.42:.56),land?h*3.1:h*1.5);return{x:W*(land?.48:.5),y:yt+wh*(land?.45:.45),w,h};}
  function paintWindow(c){
    const{x,y,w,h}=win,f=Math.max(6,h*.085),R=h*.5,box=(d,r)=>rrect(c,x-w/2-d,y-h/2-d,w+d*2,h+d*2,r);
    c.fillStyle='rgba(4,0,18,.5)';rrect(c,x-w/2-f,y-h/2-f+5,w+f*2,h+f*2+4,R+f);c.fill();
    box(f,R+f);c.fillStyle=lin(c,x-w/2,y-h/2-f,x+w/2,y+h/2+f,[0,'#e2d2ff'],[.28,'#8467bd'],[.6,'#452b7a'],[1,'#a686dc']);c.fill();
    box(f*.55,R+f*.55);c.fillStyle=lin(c,0,y-h/2-f,0,y+h/2+f,[0,'#2a1650'],[1,'#6a4aa4']);c.fill();
    c.save();box(0,R);c.clip();
    c.fillStyle=lin(c,x-w/2,y-h/2,x+w/2,y+h/2,[0,'#050318'],[.5,'#170b46'],[1,'#3b1266']);c.fillRect(x-w/2,y-h/2,w,h);
    const r=rng(29);c.globalCompositeOperation='lighter';
    [['#ff4fa0',-.24,-.02,.34,.42],['#5a6bff',.06,-.22,.44,.34],['#25c9d8',-.36,.3,.30,.30],['#ff8a4d',.2,.24,.26,.34],['#b44dff',-.05,.16,.42,.3]].forEach(([k,dx,dy,rx,a])=>{for(let i=0;i<5;i++)light(c,k,x+w*(dx+(r()-.5)*.24),y+h*(dy+(r()-.5)*.34),w*rx*(.5+r()*.5),h*rx*(.6+r()*.7),a*.36);});
    for(let i=0;i<Math.round(w*h/170);i++){c.globalAlpha=.25+r()*.75;c.fillStyle=pick3(r());const s=.5+r()*r()*1.5;c.beginPath();c.arc(x+(r()-.5)*w,y+(r()-.5)*h,s*.7,0,TAU);c.fill();}
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    // ringed planet: ring behind, globe with bands, ring in front
    const px=x+w*.2,py=y+h*.16,pr=h*.27,ring=(a0,a1)=>{[[1.95,'rgba(255,214,160,.85)',.1],[1.7,'rgba(255,160,190,.7)',.09],[1.48,'rgba(190,140,255,.6)',.07]].forEach(([k,col,lw])=>{c.strokeStyle=col;c.lineWidth=pr*lw;c.beginPath();c.ellipse(px,py,pr*k,pr*k*.27,-.3,a0,a1);c.stroke();});};
    light(c,'#ff9a6b',px,py,pr*2.1,pr*2.1,.5);ring(Math.PI,TAU);
    c.save();c.beginPath();c.arc(px,py,pr,0,TAU);c.clip();c.fillStyle='#ffb070';c.fillRect(px-pr,py-pr,pr*2,pr*2);c.translate(px,py);c.rotate(-.3);
    ['#ffd7a0','#ff9a66','#ffc48a','#f2766a','#ffb27a','#d95f7e','#ff9f78'].forEach((k,i)=>{c.fillStyle=k;c.beginPath();c.ellipse(0,-pr+pr*2*(i+.5)/7,pr*1.1,pr*.17,0,0,TAU);c.fill();});
    c.rotate(.3);c.fillStyle=rad(c,-pr*.45,-pr*.45,pr*.2,pr*1.65,[0,'rgba(255,255,230,.35)'],[.35,'rgba(255,200,160,0)'],[.75,'rgba(60,8,70,.62)'],[1,'rgba(20,0,40,.95)']);c.fillRect(-pr,-pr,pr*2,pr*2);c.restore();ring(0,Math.PI);
    const mx=x-w*.3,my=y-h*.2,mr=h*.075;c.fillStyle=rad(c,mx-mr*.4,my-mr*.4,0,mr*1.6,[0,'#f2f6ff'],[.5,'#9fb2e8'],[1,'#2a2f6a']);c.beginPath();c.arc(mx,my,mr,0,TAU);c.fill();
    // glass: inner shadow, two reflections
    c.strokeStyle='rgba(3,0,16,.6)';c.lineWidth=f*.9;box(0,R);c.stroke();
    c.fillStyle='rgba(255,255,255,.07)';poly(c,[[x-w*.34,y-h/2],[x-w*.14,y-h/2],[x-w*.34,y+h/2],[x-w*.54,y+h/2]]);c.fill();poly(c,[[x-w*.08,y-h/2],[x-w*.03,y-h/2],[x-w*.23,y+h/2],[x-w*.28,y+h/2]]);c.fill();
    c.restore();
    c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1.4;box(f*.92,R+f*.92);c.stroke();
    // sill with little sprouts
    const sw=w*.72,sy=y+h/2+f*.9;c.fillStyle='rgba(4,0,18,.45)';rrect(c,x-sw/2,sy+4,sw,f*1.3,f*.5);c.fill();poly(c,[[x-sw/2,sy+f*.25],[x-sw/2+f*.7,sy-f*.75],[x+sw/2-f*.7,sy-f*.75],[x+sw/2,sy+f*.25]]);c.fillStyle=lin(c,0,sy-f*.75,0,sy+f*.25,[0,'#6a489f'],[1,'#c3a4f0']);c.fill();c.fillStyle=lin(c,0,sy+f*.2,0,sy+f*1.2,[0,'#8f6bc8'],[.25,'#5b3d94'],[1,'#2f1a54']);rrect(c,x-sw/2,sy+f*.2,sw,f*.95,f*.22);c.fill();
    paintPot(c,x-sw*.36,sy-f*.2,h*.2,'#25c9a8','#ff7a5c');paintPot(c,x+sw*.36,sy-f*.2,h*.16,'#8fe06a','#4dc3ff');
  }
  const pick3=t=>t<.6?'#ffffff':t<.8?'#bcd4ff':'#ffd9b0';
  function paintPot(c,x,y,s,leaf,pot){
    const k=.3;c.fillStyle=lin(c,x-s*.3,0,x+s*.3,0,[0,pot],[1,'#3a1848']);c.beginPath();c.moveTo(x-s*.32,y-s*.5);c.lineTo(x-s*.22,y-s*.04);c.quadraticCurveTo(x,y+s*.09,x+s*.22,y-s*.04);c.lineTo(x+s*.32,y-s*.5);c.closePath();c.fill();
    ell(c,x,y-s*.5,s*.33,s*.33*k);c.fillStyle=pot;c.fill();ell(c,x,y-s*.5,s*.26,s*.26*k);c.fillStyle='#1c0d2a';c.fill();
    [[-.9,.8],[-.4,1.05],[.05,1.15],[.5,1],[.95,.75]].forEach(([a,l])=>{c.save();c.translate(x+a*s*.08,y-s*.47);c.rotate(a);c.fillStyle=lin(c,0,0,0,-s*l,[0,'#0d4a4a'],[1,leaf]);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(s*.2,-s*l*.5,0,-s*l);c.quadraticCurveTo(-s*.2,-s*l*.5,0,0);c.fill();c.restore();});
  }
  // a big alien plant in a round pot: leaves arch out in every direction (back ones first), glowing bulbs on stalks between them
  function paintPlant(c,x,y,s){
    const k=K(),R=.27,B=.19,H0=.4,top=at(x,y,s,0,0,H0)[1];
    shadow(c,x+s*.05,y,s*.4,s*.4*k,.62);
    const arch=(az,l,rise,t,r0)=>{const out=r0+l*(.25*t+.75*t*t),h=H0-.02+rise*(1.75*t-t*t*1.15);return at(x,y,s,Math.sin(az)*out,Math.cos(az)*out,h);};   // az 0 = away from you
    const leaf=(az,l,rise,w)=>{const N=14,L=[],M=[],Q=[];for(let i=0;i<=N;i++){const t=i/N,p=arch(az,l,rise,t,.05),q=arch(az,l,rise,Math.min(1,t+.03),.05),o=arch(az,l,rise,Math.max(0,t-.03),.05),dx=q[0]-o[0],dy=q[1]-o[1],m=Math.hypot(dx,dy)||1,
          v=w*s*Math.pow(Math.sin(Math.PI*Math.min(1,.06+t*.94)),.75)*(1-t*.25);L.push([p[0]-dy/m*v,p[1]+dx/m*v]);M.push([p[0]+dy/m*v,p[1]-dx/m*v]);Q.push(p);}
      const back=Math.cos(az),a=Q[0],b=Q[N],shade=back>.3;
      [[L,0],[M,1]].forEach(([E,i])=>{poly(c,[...Q,...E.slice().reverse()]);c.fillStyle=lin(c,a[0],a[1],b[0],b[1]+.01,[0,shade?'#08283c':'#0b3a44'],[.55,shade?(i?'#14605e':'#104e54'):(i?'#279a7c':'#1c7f6e')],[1,shade?'#2a8a78':'#63dfa8']);c.fill();});
      c.strokeStyle=shade?'rgba(150,240,210,.16)':'rgba(205,255,230,.42)';c.lineWidth=Math.max(.8,s*.012);c.beginPath();Q.forEach((p,i)=>c[i?'lineTo':'moveTo'](p[0],p[1]));c.stroke();};
    const bulb=(az,l,rise,col)=>{c.lineCap='round';c.lineWidth=s*.035;const e=arch(az,l,rise,.8,.03),o=arch(az,l,rise,0,.03);c.strokeStyle=lin(c,0,o[1],0,e[1],[0,'#0e4a52'],[1,'#3fc9a0']);c.beginPath();for(let i=0;i<=10;i++){const p=arch(az,l,rise,i/10*.8,.03);c[i?'lineTo':'moveTo'](p[0],p[1]);}c.stroke();
      c.globalCompositeOperation='lighter';light(c,col,e[0],e[1],s*.3,s*.3,.7);c.globalCompositeOperation='source-over';c.fillStyle=rad(c,e[0]-s*.025,e[1]-s*.03,0,s*.1,[0,'#fff'],[.4,col],[1,rgba(col,.8)]);c.beginPath();c.arc(e[0],e[1],s*.07,0,TAU);c.fill();};
    // pot: a tapered cylinder, its foot round like its rim
    const g1=lin(c,x-s*R,0,x+s*R,0,[0,'#a8485a'],[.28,'#ffb877'],[.55,'#dd6a50'],[1,'#4a173f']);
    c.beginPath();c.moveTo(x-s*R*.95,top);c.lineTo(x-s*B,y);c.ellipse(x,y,s*B,s*B*k,0,Math.PI,0,true);c.lineTo(x+s*R*.95,top);c.closePath();c.fillStyle=g1;c.fill();
    c.save();c.clip();c.strokeStyle='rgba(255,236,190,.55)';c.lineWidth=s*.03;c.beginPath();c.ellipse(x,top+s*.2,s*R*.86,s*R*.86*k,0,0,Math.PI);c.stroke();c.fillStyle=lin(c,0,y-s*.12,0,y+s*.08,[0,'rgba(30,0,50,0)'],[1,'rgba(30,0,50,.5)']);c.fillRect(x-s,y-s*.3,s*2,s*.5);c.restore();
    for(let i=Math.round(s*.07);i>=0;i--){ell(c,x,top+i,s*R*1.06,s*R*1.06*k);c.fillStyle=i?g1:'#ffcf96';c.fill();}
    ell(c,x,top,s*R*.88,s*R*.88*k);c.fillStyle=lin(c,0,top-s*.1,0,top+s*.1,[0,'#14081e'],[1,'#3d2036']);c.fill();
    leaf(.25,.34,.62,.07);leaf(-.75,.46,.55,.075);leaf(1.05,.4,.52,.07);
    bulb(-.5,.42,.98,'#7af0ff');bulb(.9,.3,.84,'#ffe07a');
    leaf(-1.55,.56,.42,.08);leaf(1.6,.46,.42,.08);bulb(-1.9,.5,.66,'#ff7ad1');
    leaf(-2.35,.5,.36,.085);leaf(2.3,.44,.38,.08);leaf(3.0,.42,.3,.085);
  }
  // shelf on the right: records, a crystal, a small speaker
  function paintShelf(c){
    const{wr,yb,yt,land}=G,wh=yb-yt,w=Math.min((wr-win.x-win.w/2)*(land?.62:.98),wh*.95)*(land?1:1),x=wr-w-(land?w*.42:2),y=yt+wh*(land?.62:.57),u=w/4.3;if(u<7)return;
    c.fillStyle='rgba(4,0,18,.45)';c.fillRect(x+3,y+u*.2,w,u*.3);
    poly(c,[[x,y+u*.12],[x+u*.14,y-u*.2],[x+w-u*.02,y-u*.2],[x+w,y+u*.12]]);c.fillStyle=lin(c,0,y-u*.2,0,y+u*.12,[0,'#8a4c48'],[1,'#ffcb8a']);c.fill();
    const rec=(rx,k,r)=>{c.fillStyle=rad(c,rx-r*.3,y-r-r*.3,0,r*1.4,[0,'#4a4460'],[.5,'#17121f'],[1,'#08060e']);c.beginPath();c.arc(rx,y-r,r,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.13)';c.lineWidth=.8;[.82,.66,.5].forEach(f=>{c.beginPath();c.arc(rx,y-r,r*f,0,TAU);c.stroke();});c.fillStyle=k;c.beginPath();c.arc(rx,y-r,r*.36,0,TAU);c.fill();c.fillStyle='#fff6e0';c.beginPath();c.arc(rx,y-r,r*.08,0,TAU);c.fill();};
    rec(x+u*1.95,'#ffd23f',u*.72);rec(x+u*1.05,'#ff5fa2',u*.86);
    const gx=x+u*3.2,gy=y+u*.02;c.globalCompositeOperation='lighter';light(c,'#4dffd0',gx,gy-u*.7,u*1.3,u*1.3,.55);c.globalCompositeOperation='source-over';
    [[[0,-1.5],[.42,-.9],[0,-.75],'#c9fff0'],[[0,-1.5],[-.42,-.9],[0,-.75],'#7af5d5'],[[-.42,-.9],[0,-.75],[0,0],'#2fc9a8'],[[.42,-.9],[0,-.75],[0,0],'#159a8a']].forEach(t=>{poly(c,t.slice(0,3).map(([a,b])=>[gx+a*u,gy+b*u]));c.fillStyle=t[3];c.fill();});
    c.fillStyle=lin(c,0,y+u*.1,0,y+u*.38,[0,'#e59a62'],[1,'#5f2b3e']);rrect(c,x,y+u*.1,w,Math.max(5,u*.28),2);c.fill();
    [.16,.84].forEach(f=>{c.fillStyle='#3a1a3e';poly(c,[[x+w*f-2,y+u*.3],[x+w*f+3,y+u*.3],[x+w*f,y+u*.75]]);c.fill();});
  }
  const stage=()=>{const x=sx(STAGE.x,STAGE.z),y=fy(STAGE.z),b=Math.min((G.yf-G.yb)*(G.land?.4:.335),G.W*.4*K());return{x,y,a:b/K(),b};};
  function paintStage(c){
    const{x,y,a,b}=stage(),h=Math.max(5,b*.11);shadow(c,x,y+h*1.6,a*1.06,b*1.08,.6);
    for(let i=Math.round(h);i>=0;i--){ell(c,x,y+i,a*1.05,b*1.06);c.fillStyle=i?lin(c,x-a,0,x+a,0,[0,'#2a1a4e'],[.3,'#a58ad8'],[.5,'#4a2f80'],[.75,'#c4a8f2'],[1,'#22123f']):lin(c,x-a,y-b,x+a,y+b,[0,'#e6d8ff'],[.45,'#7a5cb4'],[1,'#c7aef0']);c.fill();}
    ell(c,x,y,a,b);c.fillStyle='#0c0620';c.fill();
  }

  // ── live ──
  function back(g,now,mu){   // mu = {bt, playing, pulse}
    const{W,H,yb,yt,wl,wr}=G,t=now/1000;g.drawImage(bg,0,0,W,H);
    // stars twinkle; now and then one shoots past
    g.save();rrect(g,win.x-win.w/2,win.y-win.h/2,win.w,win.h,win.h/2);g.clip();
    for(let i=0;i<9;i++){const a=Math.max(0,Math.sin(t*(.7+i*.13)+i*2.1)),x=win.x+win.w*(((i*.377)%1)-.5)*.95,y=win.y+win.h*(((i*.613)%1)-.5)*.8,s=a*2.6;if(s<.4||x>win.x&&y>win.y-win.h*.1)continue;g.globalAlpha=a*.9;g.fillStyle='#fff';g.beginPath();g.moveTo(x,y-s*1.7);g.quadraticCurveTo(x,y,x+s*1.7,y);g.quadraticCurveTo(x,y,x,y+s*1.7);g.quadraticCurveTo(x,y,x-s*1.7,y);g.quadraticCurveTo(x,y,x,y-s*1.7);g.fill();}
    const sh=(t%9)/.8;if(sh<1){const x=win.x-win.w*.4+win.w*.75*sh,y=win.y-win.h*.42+win.h*.34*sh;g.globalAlpha=Math.sin(sh*Math.PI);g.strokeStyle=lin(g,x,y,x-win.w*.16,y-win.h*.1,[0,'#fff'],[1,'rgba(160,190,255,0)']);g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x-win.w*.16,y-win.h*.1);g.stroke();}
    g.restore();g.globalAlpha=1;
    g.globalCompositeOperation='lighter';
    // LED strip along the skirting, glowing onto the floor with the kick
    const hue=LIGHTS[mu.playing?Math.floor(mu.bt)%4:4],lv=.35+mu.pulse*.6;g.globalAlpha=lv;g.fillStyle=lin(g,wl,0,wr,0,[0,'#ff5fa2'],[.5,'#8a6bff'],[1,'#3fe0ff']);g.fillRect(wl,yb-3,wr-wl-G.S*.34,2.5);g.globalAlpha=1;
    light(g,hue,W/2,yb,(wr-wl)*.55,(G.yf-yb)*.24,.16+mu.pulse*.28);
    g.globalCompositeOperation='source-over';
    drawStage(g,t,mu);drawNeon(g,t,mu);drawBulbs(g,t,mu);
  }
  // v0.2.394: the floor IS the sequencer (js/99k seqFloor): one ring per track, first track outside; 16 steps clockwise from the back
  function drawDisc(g,x,y,a,b,mu){
    const F=mu.floor,n=Math.max(3,F.rows.length),R0=n>5?.16:.24,N=16,w=(.975-R0)/n,da=TAU/N,A0=-Math.PI/2-da/2,ph=mu.playing?mu.bt*4:0,cur=mu.playing?Math.floor(ph)%N:-1;
    const tile=(k,i)=>{const r1=.975-k*w,r0=r1-w+.022,p=.012/r1,q=.012/r0,s=A0+i*da,e=s+da;g.moveTo(x+Math.cos(s+p)*a*r1,y+Math.sin(s+p)*b*r1);g.ellipse(x,y,a*r1,b*r1,0,s+p,e-p);g.ellipse(x,y,a*r0,b*r0,0,e-q,s+q,true);g.closePath();};
    // dark tiles in one go per shade: the four beats take turns so you can count them
    [0,1].forEach(h=>{g.beginPath();for(let k=0;k<n;k++)for(let i=0;i<N;i++)if((Math.floor(i/4)&1)===h)tile(k,i);g.fillStyle=h?'#1f1450':'#31196c';g.fill();});
    F.rows.forEach((r,k)=>{for(let i=0;i<N;i++){if(!r.on(i))continue;const age=cur<0?99:((ph-i)%N+N)%N,hot=age<3.5?Math.pow(1-age/3.5,1.6):0,m=A0+(i+.5)*da,rr=.975-(k+.5)*w;
      g.beginPath();tile(k,i);g.globalAlpha=cur<0?.85:.82+.18*hot;g.fillStyle=r.c;g.fill();
      if(hot>.02){g.globalAlpha=hot*.7;g.fillStyle='#fff';g.fill();g.globalCompositeOperation='lighter';light(g,r.c,x+Math.cos(m)*a*rr,y+Math.sin(m)*b*rr,a*(.16+w*.5),b*(.2+w*.6),.75*hot);g.globalCompositeOperation='source-over';}}});
    g.globalAlpha=1;
    if(cur>=0){   // the playhead: the step being played, and a soft tail behind it
      g.globalCompositeOperation='lighter';[[0,.26],[1,.1],[2,.04]].forEach(([d,al])=>{const s=A0+(cur-d)*da;g.beginPath();g.ellipse(x,y,a*.985,b*.985,0,s,s+da);g.ellipse(x,y,a*R0,b*R0,0,s+da,s,true);g.closePath();g.fillStyle='rgba(200,180,255,'+al+')';g.fill();});g.globalCompositeOperation='source-over';
    }
    // step 1 marker on the rim, and the hub beating in the middle
    g.fillStyle='#fff';g.beginPath();g.ellipse(x,y,a*1.035,b*1.04,0,-Math.PI/2-.05,-Math.PI/2+.05);g.ellipse(x,y,a*.99,b*.99,0,-Math.PI/2+.05,-Math.PI/2-.05,true);g.closePath();g.fill();
    const h=R0*(.72+.16*mu.pulse);ell(g,x,y,a*h,b*h);g.fillStyle=rad(g,x,y,0,a*h,[0,'#fff'],[.3,'#c9a8ff'],[1,'#5a2fb0']);g.globalAlpha=.45+.55*mu.pulse;g.fill();g.globalAlpha=1;
  }
  function drawStage(g,t,mu){
    const{x,y,a,b}=stage();
    if(mu.floor)drawDisc(g,x,y,a,b,mu);else{
    const R=[[.06,.34,8],[.37,.66,14],[.69,.97,20]],beat=mu.playing?Math.floor(mu.bt*2):0;
    R.forEach(([r0,r1,n],k)=>{for(let i=0;i<n;i++){const s=i/n*TAU+(k%2?.11:0),e=s+TAU/n-.05/(r1+.15),c=LIGHTS[(i+k*2+(mu.playing?Math.floor(mu.bt):0))%6];
const lit=mu.playing?(i+k+beat)%3===0?.72+.28*mu.pulse:.10:.24+.2*Math.sin(t*1.3+i*.8+k*1.7);
      g.beginPath();g.ellipse(x,y,a*r1,b*r1,0,s,e);g.ellipse(x,y,a*r0,b*r0,0,e,s,true);g.closePath();g.globalAlpha=1;g.fillStyle=['#2b1668','#1c1a66','#3a1464'][(i+k)%3];g.fill();g.globalAlpha=Math.max(.06,lit);g.fillStyle=c;g.fill();
      if(lit>.5){const m=(s+e)/2,q=(r0+r1)/2;g.globalCompositeOperation='lighter';light(g,c,x+Math.cos(m)*a*q,y+Math.sin(m)*b*q,a*.24,b*.3,.34*lit);g.globalCompositeOperation='source-over';}}});
    }
    g.globalAlpha=1;
    // glass over the lights: a sheen from the window, and the light it throws up
    ell(g,x,y,a*.985,b*.985);g.fillStyle=lin(g,x-a*.5,y-b,x+a*.4,y+b,[0,'rgba(210,200,255,.20)'],[.3,'rgba(210,200,255,0)'],[1,'rgba(10,0,40,.12)']);g.fill();
    g.globalCompositeOperation='lighter';light(g,LIGHTS[mu.playing?Math.floor(mu.bt)%4:4],x,y-b*.3,a*1.25,b*1.9,.10+mu.pulse*.20);g.globalCompositeOperation='source-over';
  }
  function drawNeon(g,t,mu){   // two joined notes in neon tube, up on the wall by the speaker
    const{wl,yb,yt,land}=G,wh=yb-yt,s=wh*(land?.17:.085),x=land?wl+(win.x-win.w/2-wl)*.72:G.wr-(G.wr-win.x-win.w/2)*.5,y=yt+wh*(land?.36:.235),fl=Math.sin(t*23)>.985?.45:1,a=(.78+mu.pulse*.22)*fl;
    const path=()=>{g.beginPath();g.ellipse(x-s*.62,y+s*.72,s*.3,s*.22,-.35,0,TAU);g.moveTo(x+s*.82,y+s*.48);g.ellipse(x+s*.52,y+s*.48,s*.3,s*.22,-.35,0,TAU);g.moveTo(x-s*.34,y+s*.62);g.lineTo(x-s*.34,y-s*.55);g.lineTo(x+s*.8,y-s*.8);g.lineTo(x+s*.8,y+s*.4);g.moveTo(x-s*.34,y-s*.2);g.lineTo(x+s*.8,y-s*.45);};
    g.globalCompositeOperation='lighter';light(g,'#ff3fa4',x,y,s*2.9,s*2.9,.55*a);g.lineCap=g.lineJoin='round';g.globalAlpha=a*.35;g.strokeStyle='#ff3fa4';g.lineWidth=s*.3;path();g.stroke();g.globalAlpha=a;g.lineWidth=s*.13;path();g.stroke();g.strokeStyle='#ffe3f3';g.lineWidth=s*.055;path();g.stroke();g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }
  function drawBulbs(g,t,mu){
    const{W,H,yt,land}=G,n=Math.max(8,Math.round(W/38)),sp=land?5:3,y=k=>yt*.35+Math.pow(Math.abs(Math.sin(k*Math.PI*sp)),.8)*H*(land?.06:.042);
    g.strokeStyle='#120826';g.lineWidth=2;g.beginPath();for(let i=0;i<=60;i++){const k=i/60;g[i?'lineTo':'moveTo'](k*W,y(k));}g.stroke();
    const bi=mu.playing?Math.floor(mu.bt*2):0,r=Math.max(3.2,Math.min(5.5,W*.0125));
    for(let i=0;i<n;i++){const k=(i+.5)/n,c=LIGHTS[i%6],a=mu.playing?((i+bi)%2?.35:1):.72+.28*Math.sin(t*1.6+i*1.9),x=k*W,yy=y(k)+r*1.5;
      g.globalCompositeOperation='lighter';light(g,c,x,yy,r*5.2,r*5.2,a*.62);g.globalCompositeOperation='source-over';
      g.fillStyle='#2a1a3e';g.fillRect(x-r*.45,yy-r*1.75,r*.9,r*.9);g.globalAlpha=.4+a*.6;g.fillStyle=c;ell(g,x,yy,r*.85,r*1.1);g.fill();g.globalAlpha=a;g.fillStyle='rgba(255,255,255,.85)';ell(g,x-r*.2,yy-r*.25,r*.3,r*.42);g.fill();g.globalAlpha=1;}
  }
  const DUST=Array.from({length:22},(_,i)=>({x:(i*.618)%1,y:(i*.377)%1,s:.6+((i*.713)%1)*1.3,v:.006+((i*.291)%1)*.012}));
  function front(g,now,mu,party){
    const{W,H}=G,t=now/1000;
    if(party)drawDisco(g,t,mu);
    g.globalCompositeOperation='lighter';g.globalAlpha=.85+.15*Math.sin(t*.6);g.drawImage(shafts,0,0,W,H);
    g.fillStyle='#e6dcff';DUST.forEach((d,i)=>{const y=((d.y-t*d.v)%1+1)%1,x=d.x+Math.sin(t*.35+i)*.03;g.globalAlpha=.34*Math.sin(y*Math.PI)*(.6+.4*Math.sin(t+i*2));g.beginPath();g.arc(x*W,H*(.14+y*.72),d.s,0,TAU);g.fill();});
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
    g.drawImage(vig,0,0,W,H);
    const sw=Math.sin(t*.7)*W*.004;g.imageSmoothingEnabled=true;g.globalAlpha=.94;g.drawImage(leaves,sw,0,W,H);g.globalAlpha=1;
  }
  // disco ball: 12 turned frames drawn once, then flipped through
  function drawDisco(g,t,mu){
    const{W,H,yt,land}=G,r=Math.max(13,Math.min(24,H*(land?.075:.042))),x=W*(land?.3:.5),y=yt+r*(land?1.5:1.35);
    if(!disco){const d=G.D,F=12;disco=[];for(let f=0;f<F;f++){const c=mk(r*2.2*d,r*2.2*d),q=c.getContext('2d');q.scale(d,d);q.translate(r*1.1,r*1.1);q.beginPath();q.arc(0,0,r,0,TAU);q.clip();q.fillStyle='#1c1638';q.fillRect(-r,-r,r*2,r*2);
        const L=8,M=18,rn=rng(5);for(let j=0;j<L;j++){const a=-Math.PI/2+Math.PI*j/L,b=a+Math.PI/L*.86;for(let i=0;i<M;i++){const v=rn(),u0=((i+f/F)/M)*TAU-Math.PI,u1=u0+TAU/M*.84;if(u1<-Math.PI/2||u0>Math.PI/2)continue;const p=(u,w)=>[Math.sin(Math.max(-1.57,Math.min(1.57,u)))*Math.cos(w)*r,Math.sin(w)*r],lit=.5+.5*Math.cos(u0+.6)*Math.cos(a+.7);poly(q,[p(u0,a),p(u1,a),p(u1,b),p(u0,b)]);q.fillStyle=v>.86?'#ffffff':`hsl(${235+v*90},${50-lit*20}%,${18+lit*58+v*10}%)`;q.fill();}}
        q.fillStyle=rad(q,-r*.35,-r*.4,0,r*1.5,[0,'rgba(255,255,255,.55)'],[.3,'rgba(255,255,255,0)'],[1,'rgba(10,0,40,.6)']);q.fillRect(-r,-r,r*2,r*2);disco.push(c);}}
    // its spots slide over the walls and the floor
    g.globalCompositeOperation='lighter';const sp=mu.playing?.34:.14,am=mu.playing?.30+mu.pulse*.25:.16;
    for(let i=0;i<14;i++){const a=t*sp+i*TAU/14,lx=Math.sin(a);if(Math.cos(a)<-.25)continue;const row=i%3,yy=H*[.22,.42,.78][row]+Math.sin(i*4.7)*H*.05,f=row===2;light(g,LIGHTS[i%6],W/2+lx*W*.56,yy,W*(f?.075:.036),f?H*.016:W*.036,am);}
    light(g,'#cdbcff',x,y,r*2.8,r*2.8,.3+mu.pulse*.25);g.globalCompositeOperation='source-over';
    g.strokeStyle='#0e0722';g.lineWidth=2;g.beginPath();g.moveTo(x,0);g.lineTo(x,y-r);g.stroke();g.drawImage(disco[Math.floor(t*(mu.playing?9:4))%12],x-r*1.1,y-r*1.1,r*2.2,r*2.2);
  }

  // ── toys (S = buddy size, x,y = where they stand) ──
  function cone(g,x,y,r,p,k){
    g.fillStyle='#07040f';ell(g,x,y,r*1.16,r*1.16);g.fill();g.strokeStyle=lin(g,x-r,y-r,x+r,y+r,[0,'#e8dcff'],[.5,'#5b4590'],[1,'#a78cd6']);g.lineWidth=r*.12;ell(g,x,y,r*1.08,r*1.08);g.stroke();
    const q=r*(1+p*.05);g.fillStyle=rad(g,x,y,q*.1,q,[0,'#14102a'],[.55,'#3b2f6e'],[.8,'#1b1436'],[.86,'#6a58a8'],[1,'#1a1230']);ell(g,x,y,q*.98,q*.98);g.fill();
    g.globalCompositeOperation='lighter';g.globalAlpha=.3+p*.7;g.strokeStyle=k;g.lineWidth=r*.08;ell(g,x,y,q*.72,q*.72);g.stroke();light(g,k,x,y,r*1.5,r*1.5,.12+p*.5);g.globalCompositeOperation='source-over';g.globalAlpha=1;
    g.fillStyle=rad(g,x-q*.12,y-q*.14,0,q*.4,[0,'#fff0f8'],[.3,k],[1,'#3a1040']);ell(g,x,y,q*.32*(1+p*.12),q*.32*(1+p*.12));g.fill();
  }
  const woof={x:0,y:0,a:1,b:0};
  function speaker(g,x,y,S,now,mu){
    S=Math.min(S,G.land?(y-8)/1.95:(y-34)/2.02);const w=.78,d=.56,h=1.24,th=.44,C=Math.cos(th),N=Math.sin(th),p=mu.pulse,t=now/1000;
    // corners on the floor: front left is nearest to you, the front runs away to the right so it faces the stage
    const cx=(w*C-d*N)/2,cd=(w*N+d*C)/2,q=(u,v,z)=>at(x,y-S*.02,S,u*w*C-v*d*N-cx,u*w*N+v*d*C-cd*.6,z);
    shadow(g,x+S*.06,y-S*.04,S*.62,S*.62*K(),.7);
    const FL=q(0,0,0),FR=q(1,0,0),BL=q(0,1,0),fl=q(0,0,h),fr=q(1,0,h),bl=q(0,1,h),br=q(1,1,h);
    poly(g,[BL,FL,fl,bl]);g.fillStyle=lin(g,BL[0],0,FL[0],0,[0,'#35183a'],[1,'#8a4650']);g.fill();
    g.strokeStyle='rgba(30,6,40,.35)';g.lineWidth=1;[.3,.62].forEach(z=>{const a=q(0,.0,h*z),b=q(0,1,h*z);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();});
    poly(g,[fl,fr,br,bl]);g.fillStyle=lin(g,fl[0],fl[1],br[0],br[1],[0,'#ffc08a'],[1,'#b8664e']);g.fill();
    // the front panel, drawn flat and laid onto the box: round cones turn into the right ovals by themselves
    const W=100,Hh=W*h/w;g.save();g.transform((FR[0]-FL[0])/W,(FR[1]-FL[1])/W,0,(FL[1]-fl[1])/Hh,fl[0],fl[1]);
    g.fillStyle=lin(g,0,0,W,Hh,[0,'#dc9062'],[.5,'#a85741'],[1,'#642a42']);g.fillRect(0,0,W,Hh);
    rrect(g,6,6,W-12,Hh-12,6);g.fillStyle=lin(g,0,0,0,Hh,[0,'#2c2149'],[1,'#150d2b']);g.fill();g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=2;g.stroke();
    cone(g,29,24,12,p*.6,'#ffd23f');cone(g,71,24,12,p*.6,'#ffd23f');cone(g,50,62,21,p*.8,'#3fe0ff');cone(g,50,Hh-45,31,p,'#ff4fa0');
    for(let i=0;i<7;i++){const on=mu.playing?i<2+p*6:i<1;g.fillStyle=on?(i>5?'#ff5a5a':i>3?'#ffd23f':'#3dffa0'):'#2a2044';g.fillRect(24+i*7.6,Hh-11,5.4,3.4);}
    g.restore();
    g.strokeStyle='rgba(255,222,180,.75)';g.lineWidth=1.3;g.beginPath();g.moveTo(...FL);g.lineTo(...fl);g.lineTo(...fr);g.stroke();
    const wc=q(.5,0,h*45/Hh);woof.x=wc[0];woof.y=wc[1];woof.r=S*.26;
    // the lava lamp stands in the middle of the top
    const [lx,ly]=q(.5,.5,h),lh=S*.5,kk=K()*.8;shadow(g,lx+S*.03,ly,S*.14,S*.14*kk,.55);
    g.globalCompositeOperation='lighter';light(g,'#ff7a3d',lx,ly-lh*.55,S*.55,S*.55,.5);g.globalCompositeOperation='source-over';
    const met=lin(g,lx-S*.1,0,lx+S*.1,0,[0,'#a892d0'],[.3,'#f2e6ff'],[.6,'#8a72b8'],[1,'#3a2760']);
    g.beginPath();g.moveTo(lx-S*.085,ly-S*.11);g.lineTo(lx-S*.115,ly);g.ellipse(lx,ly,S*.115,S*.115*kk,0,Math.PI,0,true);g.lineTo(lx+S*.085,ly-S*.11);g.closePath();g.fillStyle=met;g.fill();
    ell(g,lx,ly-S*.11,S*.088,S*.088*kk);g.fillStyle='#d9c8f5';g.fill();
    const body=()=>{g.beginPath();g.moveTo(lx-S*.07,ly-S*.11);g.bezierCurveTo(lx-S*.13,ly-lh*.45,lx-S*.07,ly-lh*.8,lx-S*.045,ly-lh*.92);g.lineTo(lx+S*.045,ly-lh*.92);g.bezierCurveTo(lx+S*.07,ly-lh*.8,lx+S*.13,ly-lh*.45,lx+S*.07,ly-S*.11);g.ellipse(lx,ly-S*.11,S*.07,S*.07*kk,0,0,Math.PI);g.closePath();};
    body();g.fillStyle=lin(g,0,ly-lh,0,ly,[0,'#7a1f6e'],[1,'#ff6a3d']);g.fill();g.save();body();g.clip();g.fillStyle='#ffe07a';for(let i=0;i<4;i++){const c=(t*(.07+i*.021)+i*.27)%1,yy=ly-S*.06-lh*.8*(.5-.5*Math.cos(c*TAU)),z=S*(.032+.016*Math.sin(i*2+t*.7));ell(g,lx+Math.sin(t*.5+i*2.2)*S*.035,yy,z*1.05,z*1.3);g.fill();}ell(g,lx,ly-S*.1,S*.09,S*.04);g.fill();g.fillStyle='rgba(255,255,255,.32)';ell(g,lx-S*.045,ly-lh*.55,S*.014,lh*.24);g.fill();g.restore();
    g.beginPath();g.moveTo(lx-S*.03,ly-lh*1.02);g.lineTo(lx-S*.05,ly-lh*.91);g.ellipse(lx,ly-lh*.91,S*.05,S*.05*kk,0,Math.PI,0,true);g.lineTo(lx+S*.03,ly-lh*1.02);g.closePath();g.fillStyle=met;g.fill();ell(g,lx,ly-lh*1.02,S*.03,S*.03*kk);g.fillStyle='#f6edff';g.fill();
  }
  function tramp(g,x,y,s,dip){
    const a=s*.66,b=a*K(),top=y-s*.15;shadow(g,x,y+s*.05,a*1.08,b*1.1,.62);
    g.lineCap='round';[-.86,-.42,.42,.86].forEach(f=>{const lx=x+a*f,l0=top+b*Math.sqrt(1-f*f)*.9;g.strokeStyle=lin(g,lx-4,0,lx+4,0,[0,'#f4ecff'],[.5,'#8f7bb8'],[1,'#3d2c62']);g.lineWidth=s*.05;g.beginPath();g.moveTo(lx,l0);g.lineTo(lx*1.0+f*s*.03,l0+s*.17);g.stroke();});
    for(let i=Math.round(s*.06);i>=0;i--){ell(g,x,top+i,a,b);g.fillStyle=i?'#7a2a3e':'#ff8a3d';g.fill();}
    for(let i=0;i<16;i++){const q=i/16*TAU,e=q+TAU/16;g.beginPath();g.ellipse(x,top,a,b,0,q,e);g.ellipse(x,top,a*.78,b*.76,0,e,q,true);g.closePath();g.fillStyle=i%2?'#ffe9cf':'#ff7a4d';g.fill();}
    ell(g,x,top,a*.89,b*.88);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=s*.02;g.stroke();
    ell(g,x,top,a*.78,b*.76);g.fillStyle='#120a26';g.fill();g.strokeStyle='#cbb8ee';g.lineWidth=1.3;for(let i=0;i<22;i++){const q=i/22*TAU;g.beginPath();g.moveTo(x+Math.cos(q)*a*.77,top+Math.sin(q)*b*.75);g.lineTo(x+Math.cos(q)*a*.64,top+Math.sin(q)*b*.61+dip*.4);g.stroke();}
    ell(g,x,top+dip*.5,a*.65,b*.62);g.fillStyle=rad(g,x-a*.15,top-b*.2,0,a*.75,[0,'#5a6bff'],[.6,'#3a2fa8'],[1,'#1d1560']);g.fill();
    g.save();g.translate(x,top+dip);g.scale(1,b/a);g.fillStyle='#ffe14d';g.beginPath();for(let i=0;i<10;i++){const r=(i%2?.11:.27)*a,q=i/10*TAU-Math.PI/2;g[i?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r);}g.closePath();g.fill();g.restore();
  }
  // the donut bed comes in two halves, so a sleeper sits IN it
  function bed(g,x,y,s,half){
    const a=s*.64,b=a*K(),T=s*.2,hue=['#ffb3dc','#ff74bd','#b8398a'];
    const ring=(a0,a1)=>{for(let i=Math.round(T);i>=0;i--){const k=i/T,w=Math.sin(Math.min(1,1-k*.82)*Math.PI/2);g.beginPath();g.ellipse(x,y-T*.5+i*.72,a*(.86+.14*Math.sin(Math.min(1,(1-Math.abs(k*2-1))*1.3)*Math.PI/2)),b*(.86+.14*Math.sin(Math.min(1,(1-Math.abs(k*2-1))*1.3)*Math.PI/2)),0,a0,a1);g.ellipse(x,y-T*.5+i*.4,a*.5,b*.46,0,a1,a0,true);g.closePath();g.fillStyle=`hsl(326,${78-k*14}%,${48+w*24-k*14}%)`;g.fill();}};
    if(half==='back'){shadow(g,x,y+T*.55,a*1.06,b*1.05,.58);ring(Math.PI,TAU);ell(g,x,y-T*.12,a*.56,b*.52);g.fillStyle=rad(g,x,y,0,a*.56,[0,'#8a5be0'],[1,'#3d1d78']);g.fill();}
    else ring(0,Math.PI);
    const y0=y-T*.5;g.lineCap='round';for(let i=0;i<11;i++){const q=(half==='back'?Math.PI:0)+(i+.5)/11*Math.PI,r=.68+((i*7)%3)*.07,px=x+Math.cos(q)*a*r,py=y0+Math.sin(q)*b*r;g.strokeStyle=['#fff3a8','#9ff5ff','#ffffff','#c8a6ff'][i%4];g.lineWidth=s*.022;g.beginPath();g.moveTo(px-s*.02*Math.cos(i*2),py-s*.011*Math.sin(i*2));g.lineTo(px+s*.02*Math.cos(i*2),py+s*.011*Math.sin(i*2));g.stroke();}
    if(half==='back'){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=s*.022;g.beginPath();g.ellipse(x,y0-1,a*.8,b*.8,0,Math.PI*1.12,Math.PI*1.5);g.stroke();}
  }
  function ball(g,x,y,r,rot){
    g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,TAU);g.clip();g.rotate(rot);
    const px=-r*.22,py=-r*.3;['#ff4f6d','#fff6e6','#3fb6ff','#fff6e6','#ffd02e','#fff6e6'].forEach((c,i)=>{const a=i*TAU/6,b=a+TAU/6+.02;g.fillStyle=c;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+Math.cos(a+.25)*r*.9,py+Math.sin(a+.25)*r*.9,Math.cos(a)*r*1.5,Math.sin(a)*r*1.5);g.lineTo(Math.cos(b)*r*1.5,Math.sin(b)*r*1.5);g.quadraticCurveTo(px+Math.cos(b+.25)*r*.9,py+Math.sin(b+.25)*r*.9,px,py);g.fill();});
    g.fillStyle='#fff';ell(g,px,py,r*.17,r*.15);g.fill();g.restore();
    g.fillStyle=rad(g,x-r*.35,y-r*.42,0,r*1.45,[0,'rgba(255,255,255,.35)'],[.35,'rgba(255,255,255,0)'],[.72,'rgba(40,8,70,.4)'],[1,'rgba(20,0,50,.75)']);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(x-r*.38,y-r*.48,r*.2,r*.12,-.6,0,TAU);g.fill();g.strokeStyle='rgba(170,130,255,.5)';g.lineWidth=r*.07;g.beginPath();g.arc(x,y,r*.94,.35,1.5);g.stroke();
  }
  return{K,woof,paint,back,front,shadow,light,speaker,tramp,bed,ball,sx,fy,stage,STAGE,get G(){return G;}};
})();
