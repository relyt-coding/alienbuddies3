// ══════════════════════════════════════════════
//  MINIGAME PICTURES (v0.2.349, Tyler: no emojis in the cockpit)
//  Drawn in the same ink-and-glow style as the rest of the game, as data URLs, so the cockpit list can show a real
//  picture for each game instead of an emoji character.
// ══════════════════════════════════════════════
(function(){
  const INK='#1a0a20',TAU=Math.PI*2;
  const rg=(g,x,y,r,c)=>{const k=g.createRadialGradient(x-r*.35,y-r*.4,r*.06,x,y,r);k.addColorStop(0,c[0]);k.addColorStop(.5,c[1]);k.addColorStop(1,c[2]);return k;};
  const lg=(g,x0,y0,x1,y1,c)=>{const k=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>k.addColorStop(i/(c.length-1),v));return k;};
  const ink=(g,w)=>{g.strokeStyle=INK;g.lineWidth=w||3;g.lineJoin='round';g.lineCap='round';g.stroke();};
  const glow=(g,x,y,r,c,a)=>{const k=g.createRadialGradient(x,y,r*.15,x,y,r);k.addColorStop(0,c+','+(a==null?.35:a)+')');k.addColorStop(1,c+',0)');g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();};
  const star=(g,x,y,R,r,n,rot)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,d=i%2?r:R;i?g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d):g.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}g.closePath();};

  const ART={
    // the matching game: two cards, one face down, one showing a star
    match(g){
      glow(g,50,52,44,'rgba(140,220,255',.28);
      const card=(x,y,rot,top,face)=>{
        g.save();g.translate(x,y);g.rotate(rot);
        g.fillStyle=lg(g,-16,-22,16,22,top);g.beginPath();
        g.roundRect?g.roundRect(-16,-22,32,44,6):g.rect(-16,-22,32,44);g.fill();ink(g,3);
        g.fillStyle=face;g.strokeStyle=face;g.lineWidth=2;
        star(g,0,0,11,4.4,5,-Math.PI/2);g.fill();
        g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.ellipse(-7,-12,4,2.4,-.5,0,TAU);g.fill();
        g.restore();
      };
      card(39,53,-.26,['#3a2a5e','#241a3a'],'#9fe8ff');
      card(62,50,.2,['#ff6fb8','#a0186a'],'#fff3fb');
    },
    // planet hop: a ringed world with a little hop arc
    ph(g){
      glow(g,50,52,46,'rgba(255,170,110',.26);
      g.save();g.translate(50,52);g.rotate(-.32);
      g.strokeStyle='#f6d8a8';g.lineWidth=7;g.beginPath();g.ellipse(0,0,40,11,0,Math.PI,TAU);g.stroke();
      g.strokeStyle='rgba(140,80,40,.55)';g.lineWidth=2;g.stroke();
      g.restore();
      const b=rg(g,50,52,25,['#ffe0b0','#ff9f4a','#a8431a']);g.fillStyle=b;g.beginPath();g.arc(50,52,25,0,TAU);g.fill();ink(g,3);
      g.save();g.beginPath();g.arc(50,52,25,0,TAU);g.clip();
      g.strokeStyle='rgba(150,60,20,.35)';g.lineWidth=4;[44,54,62].forEach(y=>{g.beginPath();g.moveTo(24,y);g.quadraticCurveTo(50,y+4,76,y);g.stroke();});
      g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(40,42,7,4.5,-.5,0,TAU);g.fill();
      g.restore();
      g.save();g.translate(50,52);g.rotate(-.32);
      g.strokeStyle='#f6d8a8';g.lineWidth=7;g.beginPath();g.ellipse(0,0,40,11,0,0,Math.PI);g.stroke();
      g.strokeStyle='rgba(140,80,40,.55)';g.lineWidth=2;g.stroke();
      g.restore();
    },
    // worm whack: a green worm with a crown
    ww(g){
      glow(g,50,56,44,'rgba(120,255,140',.26);
      const seg=[[34,66,13],[48,58,14],[62,62,13],[70,48,11]];
      seg.forEach(([x,y,r],i)=>{g.fillStyle=rg(g,x,y,r,['#d8ffb0','#5ec84a','#2a7a24']);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();ink(g,2.6);});
      // face on the head
      g.fillStyle='#fff';[[67,44],[73,44]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill();});
      g.fillStyle=INK;[[67.4,44.4],[73.4,44.4]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,1.3,0,TAU);g.fill();});
      // crown
      g.fillStyle='#ffd23f';g.beginPath();g.moveTo(60,36);g.lineTo(64,26);g.lineTo(70,33);g.lineTo(76,25);g.lineTo(80,36);g.closePath();g.fill();ink(g,2.2);
    },
    // beat defense: a saucer over a shield arc
    bd(g){
      glow(g,50,54,44,'rgba(180,120,255',.3);
      g.strokeStyle='rgba(150,220,255,.75)';g.lineWidth=3.4;
      g.beginPath();g.arc(50,62,30,Math.PI*1.12,Math.PI*1.88);g.stroke();
      g.fillStyle=rg(g,50,40,15,['#e9fdff','#7fe6ff','#2a8fb8']);g.beginPath();g.ellipse(50,44,15,14,0,Math.PI,0);g.closePath();g.fill();ink(g,2.8);
      g.fillStyle=lg(g,50,46,50,64,['#eef1f8','#a9b1c6','#5d6678']);g.beginPath();g.ellipse(50,54,32,10,0,0,TAU);g.fill();ink(g,2.8);
      ['#ffe14d','#ff4fa8','#9dff3f','#ff4fa8','#ffe14d'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(30+i*10,56,2.8,0,TAU);g.fill();});
    },
    lock(g){
      g.strokeStyle='#8fa2c0';g.lineWidth=6;g.beginPath();g.arc(50,42,15,Math.PI,TAU);g.stroke();
      g.fillStyle=lg(g,0,46,0,80,['#3a4666','#1a2138']);g.beginPath();
      g.roundRect?g.roundRect(32,46,36,30,6):g.rect(32,46,36,30);g.fill();ink(g,3);
      g.fillStyle='#0e1424';g.beginPath();g.arc(50,58,4.4,0,TAU);g.fill();
    }
  };
  const cache={};
  window.mgIconURL=function(key){
    if(cache[key])return cache[key];
    const S=96,cv=document.createElement('canvas');cv.width=cv.height=S;
    const g=cv.getContext('2d');g.scale(S/100,S/100);
    (ART[key]||ART.match)(g);
    return cache[key]=cv.toDataURL('image/png');
  };
  window.mgIconTag=function(key,cls){
    try{return '<img class="'+(cls||'mg-ico')+'" src="'+window.mgIconURL(key)+'" alt="">';}catch(e){return '';}
  };
})();
