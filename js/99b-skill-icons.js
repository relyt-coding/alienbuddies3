// ══════════════════════════════════════════════════════════════════════════════
//  SKILL TREE PICTURES (v0.2.288)
//  Every bubble in the galaxy shows a drawn picture instead of an emoji. Where the
//  matching game already has the right picture (rocket, ufo, gem, dna, moon, star,
//  galaxy, satellite, flask) we reuse that exact sprite; everything else is drawn
//  here in the same style: dark ink outline, bright core, soft glow.
//  js/20 renders a bubble with  stIconURL(nodeId)  →  a cached PNG data URL.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const INK='#1a0a20',TAU=Math.PI*2;
  const lg=(g,x0,y0,x1,y1,c)=>{const k=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>k.addColorStop(i/(c.length-1),v));return k;};
  const rg=(g,x,y,r,c)=>{const k=g.createRadialGradient(x-r*.35,y-r*.4,r*.06,x,y,r);k.addColorStop(0,c[0]);k.addColorStop(.5,c[1]);k.addColorStop(1,c[2]);return k;};
  const ink=(g,w)=>{g.strokeStyle=INK;g.lineWidth=w||3.2;g.lineJoin='round';g.lineCap='round';g.stroke();};
  const glow=(g,x,y,r,c,a)=>{const k=g.createRadialGradient(x,y,r*.15,x,y,r);k.addColorStop(0,c+','+(a==null?.38:a)+')');k.addColorStop(1,c+',0)');g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();};
  const ball=(g,x,y,r,c)=>{g.fillStyle=rg(g,x,y,r,c);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();ink(g);g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.ellipse(x-r*.36,y-r*.4,r*.18,r*.12,-.6,0,TAU);g.fill();};
  const star=(g,x,y,R,r,n,rot)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,d=i%2?r:R;i?g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d):g.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}g.closePath();};

  // v0.2.339: the pad upgrades are the PAD GRID, not a snare drum. The level fills in more pads, so 2nd Pad
  //   reads as two pads lit, 3rd as three, and so on, all the way to a full 4x4.
  const padgridN=n=>g=>{
    glow(g,50,50,44,'rgba(160,168,255',.32);
    const S=12.4,G=3.2,x0=50-(4*S+3*G)/2,y0=x0;
    const COLS=['#5ef2a0','#ff8f6b','#7fd0ff','#ffd23f'];
    const order=[[3,0],[2,1],[1,2],[0,3],[3,1],[2,2],[1,3],[0,0],[3,2],[2,3],[1,0],[0,1],[3,3],[2,0],[1,1],[0,2]];
    const lit={};for(let i=0;i<Math.min(16,n);i++){const [r,c]=order[i];lit[r*4+c]=COLS[i%4];}
    for(let r=0;r<4;r++)for(let c=0;c<4;c++){
      const x=x0+c*(S+G),y=y0+r*(S+G),k=lit[r*4+c],rad=3;
      g.beginPath();
      g.moveTo(x+rad,y);g.lineTo(x+S-rad,y);g.quadraticCurveTo(x+S,y,x+S,y+rad);g.lineTo(x+S,y+S-rad);
      g.quadraticCurveTo(x+S,y+S,x+S-rad,y+S);g.lineTo(x+rad,y+S);g.quadraticCurveTo(x,y+S,x,y+S-rad);
      g.lineTo(x,y+rad);g.quadraticCurveTo(x,y,x+rad,y);g.closePath();
      if(k){g.fillStyle=rg(g,x+S/2,y+S/2,S*.7,['#ffffff',k,k]);g.fill();ink(g,1.8);}
      else{g.fillStyle=lg(g,x,y,x+S,y+S,['#343a60','#1d2038']);g.fill();ink(g,1.8);}
    }
  };
  // v0.2.339: a proper artist's palette for the Alien Designer - a wooden board with a thumb hole, glossy paint
  //   dabs with highlights, and a fan brush laid across it. (Defined after the ART table below.)
  const artPalette=g=>{
    glow(g,50,52,45,'rgba(255,170,90',.30);
    g.save();g.translate(50,53);g.rotate(-.18);
    // wooden board
    g.beginPath();
    g.moveTo(-33,-6);g.bezierCurveTo(-34,-26,-14,-34,4,-32);g.bezierCurveTo(24,-30,36,-18,34,2);
    g.bezierCurveTo(32,20,18,32,2,30);g.bezierCurveTo(-16,28,-32,16,-33,-6);g.closePath();
    g.fillStyle=lg(g,-30,-26,26,30,['#f6dcbc','#d9a878','#8d5c36']);g.fill();ink(g,3);
    // grain
    g.save();g.clip();g.strokeStyle='rgba(120,70,40,.20)';g.lineWidth=1.4;
    [-16,-4,8,20].forEach(y=>{g.beginPath();g.moveTo(-36,y);g.quadraticCurveTo(0,y+5,36,y-2);g.stroke();});
    g.restore();
    // thumb hole
    g.beginPath();g.ellipse(-20,14,8.5,6.5,-.5,0,TAU);g.fillStyle='#2a1a12';g.fill();ink(g,2.4);
    g.beginPath();g.ellipse(-20,14,8.5,6.5,-.5,0,TAU);g.strokeStyle='rgba(255,230,200,.35)';g.lineWidth=1.4;g.stroke();
    // paint dabs, each with a wet highlight
    [[-2,-18,'#ff4fa8'],[-18,-8,'#ffd23f'],[12,-10,'#44eebb'],[-6,4,'#4aa8ff'],[16,8,'#ff8f3a']].forEach(([x,y,c])=>{
      const R=6.6;
      g.fillStyle=rg(g,x-1,y-1,R,[ '#ffffff',c,c]);g.beginPath();g.arc(x,y,R,0,TAU);g.fill();ink(g,1.9);
      g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(x-2,y-2.4,R*.4,R*.26,-.6,0,TAU);g.fill();
    });
    g.restore();
    // fan brush across the top right
    g.save();g.translate(70,26);g.rotate(.62);
    g.fillStyle=lg(g,-4,-3,4,3,['#f0e2c8','#c9a878']);g.beginPath();g.roundRect?g.roundRect(-14,-2.6,28,5.2,2.4):g.rect(-14,-2.6,28,5.2);g.fill();ink(g,2);
    g.fillStyle='#c8ccd8';g.beginPath();g.roundRect?g.roundRect(12,-3.6,8,7.2,1.6):g.rect(12,-3.6,8,7.2);g.fill();ink(g,1.8);
    g.fillStyle='#ff7fbf';g.beginPath();g.moveTo(20,-3.6);g.quadraticCurveTo(33,-6,36,0);g.quadraticCurveTo(33,6,20,3.6);g.closePath();g.fill();ink(g,1.8);
    g.restore();
  };

  const ART={
    // ── v0.2.290: the three Drum Pads 101 cards (js/68b) ──
    padhit(g){glow(g,50,54,46,'rgba(160,168,255',.32);
      // the hit ripple, straight on
      g.strokeStyle='rgba(200,208,255,.5)';g.lineWidth=2.2;
      g.beginPath();g.ellipse(50,52,36,15,0,0,TAU);g.stroke();
      g.globalAlpha=.55;g.beginPath();g.ellipse(50,52,29,11,0,0,TAU);g.stroke();g.globalAlpha=1;
      // the pad itself: a rounded square seen at a shallow angle
      g.save();g.translate(50,54);g.scale(1,.78);
      const r=23;
      g.beginPath();g.moveTo(-r,-r+7);g.quadraticCurveTo(-r,-r,-r+7,-r);g.lineTo(r-7,-r);g.quadraticCurveTo(r,-r,r,-r+7);
      g.lineTo(r,r-7);g.quadraticCurveTo(r,r,r-7,r);g.lineTo(-r+7,r);g.quadraticCurveTo(-r,r,-r,r-7);g.closePath();
      g.fillStyle=lg(g,0,-r,0,r,['#aab2e8','#5c639e','#2a2e50']);g.fill();ink(g,3);
      g.beginPath();g.ellipse(0,-3,16,12,0,0,TAU);
      g.fillStyle=rg(g,0,-3,16,['#f2f4ff','#a8b0ea','#4e5590']);g.fill();ink(g,2.4);
      g.restore();},

    padcrystal(g){glow(g,50,42,42,'rgba(120,255,220',.3);
      // the pad slice on top
      g.save();g.translate(50,26);g.scale(1,.7);
      g.beginPath();g.moveTo(-25,-11);g.quadraticCurveTo(-25,-19,-16,-19);g.lineTo(16,-19);g.quadraticCurveTo(25,-19,25,-11);
      g.lineTo(25,9);g.quadraticCurveTo(25,17,16,17);g.lineTo(-16,17);g.quadraticCurveTo(-25,17,-25,9);g.closePath();
      g.fillStyle=lg(g,0,-19,0,17,['#b9c0f2','#646bab','#2b2f52']);g.fill();ink(g,3);
      g.restore();
      // the brass disc
      g.fillStyle=lg(g,0,34,0,48,['#ffe6a8','#e0a83c','#8a5c10']);
      g.beginPath();g.ellipse(50,40,27,8,0,0,TAU);g.fill();ink(g,2.8);
      // the ceramic layer, lit
      g.fillStyle=rg(g,50,48,20,['#ffffff','#7fffe0','#12a88c']);
      g.beginPath();g.ellipse(50,48,20,6,0,0,TAU);g.fill();ink(g,2.4);
      // the spark running down the wire
      g.strokeStyle='#12251f';g.lineWidth=2.6;g.lineJoin='round';
      g.beginPath();g.moveTo(70,46);g.lineTo(84,62);g.lineTo(66,66);g.lineTo(78,84);g.stroke();
      g.strokeStyle='#8dffd8';g.lineWidth=1.6;g.beginPath();g.moveTo(70,46);g.lineTo(84,62);g.lineTo(66,66);g.lineTo(78,84);g.stroke();
      g.fillStyle='#e9fffa';[[84,62],[66,66],[78,84]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill();});},

    padgrid(g){glow(g,50,50,44,'rgba(160,168,255',.3);
      const S=13,G=3,x0=50-(4*S+3*G)/2,y0=50-(4*S+3*G)/2;
      const lit={};lit[3*4+0]='#5ef2a0';lit[2*4+1]='#ff8f6b';lit[1*4+2]='#7fd0ff';lit[0*4+3]='#ffd23f';
      for(let r=0;r<4;r++)for(let c=0;c<4;c++){
        const x=x0+c*(S+G),y=y0+r*(S+G),k=lit[r*4+c];
        g.beginPath();
        const rad=3.2;
        g.moveTo(x+rad,y);g.lineTo(x+S-rad,y);g.quadraticCurveTo(x+S,y,x+S,y+rad);g.lineTo(x+S,y+S-rad);
        g.quadraticCurveTo(x+S,y+S,x+S-rad,y+S);g.lineTo(x+rad,y+S);g.quadraticCurveTo(x,y+S,x,y+S-rad);
        g.lineTo(x,y+rad);g.quadraticCurveTo(x,y,x+rad,y);g.closePath();
        if(k){g.fillStyle=rg(g,x+S/2,y+S/2,S*.7,['#ffffff',k,k]);g.fill();ink(g,1.9);}
        else{g.fillStyle=lg(g,x,y,x+S,y+S,['#3a3f66','#20233c']);g.fill();ink(g,1.9);}
      }},

    // a 16 step row: the sequencer
    steps(g){glow(g,50,50,42,'rgba(120,240,180',.28);
      const S=6,G=2,x0=50-(8*S+7*G)/2;
      const on={0:1,3:1,6:1,9:1,12:1,14:1};
      for(let r=0;r<2;r++)for(let c=0;c<8;c++){
        const x=x0+c*(S+G),y=36+r*12,k=on[r*8+c];
        g.beginPath();g.rect(x,y,S,S);
        if(k){g.fillStyle=rg(g,x+S/2,y+S/2,S*.85,['#ffffff','#5ef2a0','#12a868']);g.fill();ink(g,1.6);}
        else{g.fillStyle='#232a44';g.fill();ink(g,1.6);}
      }},

    // the disco ball: ALIEN PARTY
    disco(g){glow(g,50,44,44,'rgba(255,120,220',.3);
      g.fillStyle=rg(g,50,44,27,['#ffffff','#cdd4ff','#6a6fa8']);g.beginPath();g.arc(50,44,26,0,TAU);g.fill();ink(g,3);
      g.strokeStyle='rgba(40,30,60,.5)';g.lineWidth=1.3;
      for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(50+i*8.5,19);g.lineTo(50+i*10.5,69);g.stroke();}
      g.beginPath();g.moveTo(26,37);g.lineTo(74,37);g.stroke();
      g.beginPath();g.moveTo(29,52);g.lineTo(71,52);g.stroke();
      g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(42,34,4.4,0,TAU);g.fill();
      // the string and two sparkles
      g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(50,18);g.lineTo(50,8);g.stroke();
      [[78,20],[18,64]].forEach(([x,y])=>{
        g.fillStyle='#ffd6f6';
        g.beginPath();g.moveTo(x,y-6);g.lineTo(x+2,y-2);g.lineTo(x+6,y);g.lineTo(x+2,y+2);g.lineTo(x,y+6);g.lineTo(x-2,y+2);g.lineTo(x-6,y);g.lineTo(x-2,y-2);g.closePath();g.fill();
      });},

    bell(g){glow(g,50,48,44,'rgba(255,205,80',.3);
      g.beginPath();g.moveTo(50,18);g.bezierCurveTo(32,18,28,40,26,60);g.lineTo(74,60);g.bezierCurveTo(72,40,68,18,50,18);g.closePath();
      g.fillStyle=lg(g,26,18,74,62,['#fff6cf','#ffd24d','#c98a10']);g.fill();ink(g);
      g.fillStyle=lg(g,0,58,0,70,['#ffe680','#d19a1c']);g.beginPath();g.ellipse(50,62,27,8,0,0,TAU);g.fill();ink(g,2.6);
      g.fillStyle='#8a5a10';g.beginPath();g.arc(50,71,5,0,TAU);g.fill();ink(g,2.4);
      g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(40,34,4.5,9,-.5,0,TAU);g.fill();},

    drum(g){glow(g,50,56,42,'rgba(255,120,90',.26);
      g.beginPath();g.moveTo(24,44);g.lineTo(24,66);g.quadraticCurveTo(50,80,76,66);g.lineTo(76,44);g.closePath();
      g.fillStyle=lg(g,0,44,0,78,['#e2503a','#8a1f18']);g.fill();ink(g);
      g.fillStyle=rg(g,50,44,26,['#fff6e0','#e8c9a0','#a8794f']);g.beginPath();g.ellipse(50,44,26,8,0,0,TAU);g.fill();ink(g);
      g.strokeStyle=INK;g.lineCap='round';
      g.strokeStyle='#ffe14d';g.lineWidth=6;g.beginPath();g.moveTo(32,14);g.lineTo(52,38);g.stroke();g.beginPath();g.moveTo(68,14);g.lineTo(50,36);g.stroke();
      g.strokeStyle=INK;g.lineWidth=1.8;g.beginPath();g.moveTo(32,14);g.lineTo(52,38);g.stroke();g.beginPath();g.moveTo(68,14);g.lineTo(50,36);g.stroke();
      [[31,13],[69,13]].forEach(([x,y])=>{g.fillStyle='#fff3a0';g.beginPath();g.arc(x,y,4,0,TAU);g.fill();ink(g,2);});},

    bowl(g){glow(g,50,56,42,'rgba(140,240,200',.26);
      g.beginPath();g.moveTo(22,50);g.quadraticCurveTo(26,80,50,80);g.quadraticCurveTo(74,80,78,50);g.closePath();
      g.fillStyle=lg(g,0,50,0,80,['#e8fff4','#7fd8b8','#2a7a5c']);g.fill();ink(g);
      g.fillStyle=rg(g,50,50,26,['#ffffff','#cfeee2','#6aa890']);g.beginPath();g.ellipse(50,50,27,8,0,0,TAU);g.fill();ink(g,2.6);
      g.strokeStyle='rgba(170,255,225,.9)';g.lineWidth=2.8;
      g.beginPath();g.arc(50,46,38,Math.PI*1.15,Math.PI*1.85);g.stroke();
      g.globalAlpha=.5;g.beginPath();g.arc(50,44,46,Math.PI*1.22,Math.PI*1.78);g.stroke();g.globalAlpha=1;},

    notes(g){glow(g,50,50,40,'rgba(190,140,255',.26);
      const one=(x,y)=>{g.fillStyle='#ffe066';g.beginPath();g.ellipse(x,y,9,7,-.35,0,TAU);g.fill();ink(g,2.8);
        g.strokeStyle='#fff3a0';g.lineWidth=4.4;g.beginPath();g.moveTo(x+8,y-2);g.lineTo(x+8,y-30);g.stroke();
        g.strokeStyle=INK;g.lineWidth=1.8;g.beginPath();g.moveTo(x+8,y-2);g.lineTo(x+8,y-30);g.stroke();};
      one(30,64);one(62,50);},

    note(g){glow(g,50,52,40,'rgba(190,140,255',.26);
      g.fillStyle='#ffe066';g.beginPath();g.ellipse(44,62,13,10,-.35,0,TAU);g.fill();ink(g);
      g.strokeStyle='#fff3a0';g.lineWidth=6;g.beginPath();g.moveTo(56,58);g.lineTo(56,24);g.stroke();
      g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(56,58);g.lineTo(56,24);g.stroke();
      g.fillStyle='#fff3a0';g.beginPath();g.moveTo(56,24);g.quadraticCurveTo(70,28,70,40);g.quadraticCurveTo(64,32,56,34);g.closePath();g.fill();ink(g,2.2);},

    gear(g){glow(g,50,50,42,'rgba(160,200,255',.26);
      for(let i=0;i<8;i++){g.save();g.translate(50,50);g.rotate(i*TAU/8);g.fillStyle='#8ea3bf';g.fillRect(-6,-34,12,14);g.strokeStyle=INK;g.lineWidth=2.4;g.strokeRect(-6,-34,12,14);g.restore();}
      g.fillStyle=rg(g,50,50,26,['#ffffff','#9fb3cc','#3a4a63']);g.beginPath();g.arc(50,50,24,0,TAU);g.fill();ink(g);
      g.fillStyle='#16202e';g.beginPath();g.arc(50,50,9,0,TAU);g.fill();ink(g,2.4);},

    can(g){glow(g,50,50,40,'rgba(200,200,220',.22);
      g.fillStyle=lg(g,0,26,0,78,['#f2f6ff','#aab4c8','#5d6678']);g.beginPath();g.moveTo(26,28);g.lineTo(26,74);g.quadraticCurveTo(50,84,74,74);g.lineTo(74,28);g.closePath();g.fill();ink(g);
      g.fillStyle='#d9483f';g.beginPath();g.moveTo(26,40);g.lineTo(74,40);g.lineTo(74,62);g.quadraticCurveTo(50,70,26,62);g.closePath();g.fill();ink(g,2.2);
      g.fillStyle=rg(g,50,26,24,['#ffffff','#dfe6f2','#8a93a8']);g.beginPath();g.ellipse(50,27,24,6,0,0,TAU);g.fill();ink(g,2.6);},

    trumpet(g){glow(g,52,52,42,'rgba(255,190,90',.28);
      // tube
      g.fillStyle=lg(g,0,38,0,58,['#fff2c2','#ffce5a','#c08a14']);
      g.beginPath();g.moveTo(14,44);g.lineTo(58,44);g.lineTo(58,58);g.lineTo(14,58);g.closePath();g.fill();ink(g);
      // bell: a cone opening to the right
      g.beginPath();g.moveTo(58,30);g.quadraticCurveTo(84,32,88,54);g.quadraticCurveTo(84,78,58,70);g.closePath();g.fill();ink(g);
      g.fillStyle='#ffe9a8';g.beginPath();g.ellipse(86,52,5,15,0,0,TAU);g.fill();ink(g,2.4);
      // three valves
      g.fillStyle='#f0c250';[32,42,52].forEach(x=>{g.fillRect(x,26,6,18);ink(g,2);g.strokeRect(x,26,6,18);});
      g.fillStyle='rgba(255,255,255,.9)';g.fillRect(16,47,38,2.4);},

    disc(g){glow(g,50,50,44,'rgba(150,230,255',.28);
      g.fillStyle=rg(g,50,50,34,['#ffffff','#a8e6ff','#3d8fd0']);g.beginPath();g.arc(50,50,33,0,TAU);g.fill();ink(g);
      g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;
      for(let i=0;i<3;i++){g.beginPath();g.arc(50,50,12+i*7,-.9,.5);g.stroke();}
      g.fillStyle='#0c1a24';g.beginPath();g.arc(50,50,8,0,TAU);g.fill();ink(g,2.4);
      g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(38,34,9,4,-.7,0,TAU);g.fill();},

    chain(g){glow(g,50,50,40,'rgba(190,200,215',.22);
      g.strokeStyle='#c8d2e0';g.lineWidth=9;g.lineCap='round';
      g.beginPath();g.moveTo(28,64);g.quadraticCurveTo(18,48,32,38);g.stroke();
      g.beginPath();g.moveTo(72,36);g.quadraticCurveTo(82,52,68,62);g.stroke();
      g.strokeStyle=INK;g.lineWidth=2.4;
      g.beginPath();g.moveTo(28,64);g.quadraticCurveTo(18,48,32,38);g.stroke();
      g.beginPath();g.moveTo(72,36);g.quadraticCurveTo(82,52,68,62);g.stroke();
      g.strokeStyle='#e8eef8';g.lineWidth=8;
      g.beginPath();g.moveTo(36,32);g.quadraticCurveTo(56,30,64,44);g.stroke();
      g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(36,32);g.quadraticCurveTo(56,30,64,44);g.stroke();},

    floppy(g){glow(g,50,50,40,'rgba(120,170,255',.22);
      g.fillStyle=lg(g,0,24,0,78,['#8ea6d8','#3d5a8f','#1b2a44']);g.beginPath();g.moveTo(24,24);g.lineTo(70,24);g.lineTo(78,32);g.lineTo(78,78);g.lineTo(24,78);g.closePath();g.fill();ink(g);
      g.fillStyle='#dfe8ff';g.fillRect(34,28,28,18);ink(g,2.4);g.strokeRect(34,28,28,18);
      g.fillStyle='#111a2a';g.fillRect(58,30,4,14);
      g.fillStyle='#c8d8ff';g.fillRect(34,56,34,16);ink(g,2.4);g.strokeRect(34,56,34,16);},

    monitor(g){glow(g,50,48,42,'rgba(120,220,255',.24);
      g.fillStyle=lg(g,0,22,0,66,['#dfe8f5','#8ea3bf','#3a4a63']);g.beginPath();g.roundRect?g.roundRect(18,22,64,44,6):g.rect(18,22,64,44);g.fill();ink(g);
      g.fillStyle='#0a1a2a';g.beginPath();g.roundRect?g.roundRect(24,28,52,32,3):g.rect(24,28,52,32);g.fill();ink(g,2);
      g.strokeStyle='#5fd8ff';g.lineWidth=2.4;g.beginPath();g.moveTo(30,50);g.lineTo(38,40);g.lineTo(46,48);g.lineTo(54,34);g.lineTo(62,44);g.lineTo(70,38);g.stroke();
      g.fillStyle='#8ea3bf';g.fillRect(42,66,16,8);ink(g,2.2);g.strokeRect(42,66,16,8);
      g.fillStyle='#5d6678';g.fillRect(34,74,32,6);ink(g,2.2);g.strokeRect(34,74,32,6);},

    keys(g){glow(g,50,52,42,'rgba(255,180,120',.24);
      g.fillStyle=lg(g,0,30,0,74,['#ffffff','#d8dee8','#98a2b4']);g.beginPath();g.moveTo(20,30);g.lineTo(20,70);g.lineTo(80,70);g.lineTo(80,34);g.closePath();g.fill();ink(g);
      g.strokeStyle=INK;g.lineWidth=1.8;
      for(let i=1;i<5;i++){g.beginPath();g.moveTo(20+i*12,32);g.lineTo(20+i*12,70);g.stroke();}
      g.fillStyle='#1a1a24';
      [0,1,3].forEach(i=>{g.fillRect(28+i*12,32,7,24);});
      g.fillStyle='rgba(255,255,255,.85)';g.fillRect(22,34,56,3);},

    pager(g){glow(g,50,50,40,'rgba(160,220,255',.22);
      g.fillStyle=lg(g,0,26,0,76,['#c8d4e8','#5d6f8a','#2a3648']);g.beginPath();g.roundRect?g.roundRect(28,26,44,50,7):g.rect(28,26,44,50);g.fill();ink(g);
      g.fillStyle='#0c2a1a';g.beginPath();g.roundRect?g.roundRect(33,33,34,20,3):g.rect(33,33,34,20);g.fill();ink(g,2);
      g.fillStyle='#5cff9e';[0,1,2].forEach(i=>g.fillRect(37+i*10,38,6,10));
      g.fillStyle='#e8eef8';[[40,62],[50,62],[60,62]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,4,0,TAU);g.fill();ink(g,1.8);});},

    splash(g){glow(g,50,56,42,'rgba(120,200,255',.3);
      g.fillStyle=rg(g,50,58,26,['#ffffff','#7fd0ff','#1f6fb0']);g.beginPath();
      g.moveTo(50,20);g.bezierCurveTo(66,44,74,54,74,62);g.bezierCurveTo(74,76,62,84,50,84);g.bezierCurveTo(38,84,26,76,26,62);g.bezierCurveTo(26,54,34,44,50,20);g.closePath();g.fill();ink(g);
      g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(42,58,5,9,-.4,0,TAU);g.fill();
      [22,78].forEach((x,i)=>{g.fillStyle='#9fdcff';g.beginPath();g.arc(x,34+(i?8:0),4,0,TAU);g.fill();ink(g,2);});},

    conga(g){glow(g,50,56,42,'rgba(255,190,110',.26);
      g.beginPath();g.moveTo(26,34);g.quadraticCurveTo(24,72,50,78);g.quadraticCurveTo(76,72,74,34);g.closePath();
      g.fillStyle=lg(g,0,34,0,78,['#ffcf8a','#c8702e','#6a2c0c']);g.fill();ink(g);
      g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;[46,58,68].forEach(y=>{g.beginPath();g.moveTo(27,y);g.quadraticCurveTo(50,y+4,73,y);g.stroke();});
      g.fillStyle=rg(g,50,34,24,['#fff8e0','#e8c9a0','#a8794f']);g.beginPath();g.ellipse(50,34,24,8,0,0,TAU);g.fill();ink(g);},

    whale(g){glow(g,50,52,44,'rgba(120,170,255',.26);
      g.fillStyle=rg(g,50,56,30,['#cfe4ff','#4a7fc0','#173a66']);
      g.beginPath();g.moveTo(20,58);g.quadraticCurveTo(34,38,58,44);g.quadraticCurveTo(78,48,80,62);
      g.quadraticCurveTo(66,74,44,74);g.quadraticCurveTo(26,72,20,58);g.closePath();g.fill();ink(g);
      g.fillStyle='#4a7fc0';g.beginPath();g.moveTo(78,60);g.quadraticCurveTo(90,44,88,34);g.quadraticCurveTo(76,44,74,58);g.closePath();g.fill();ink(g,2.6);
      g.fillStyle=INK;g.beginPath();g.arc(38,56,2.8,0,TAU);g.fill();
      g.strokeStyle='#cfe4ff';g.lineWidth=2.4;g.beginPath();g.moveTo(30,64);g.quadraticCurveTo(44,70,60,66);g.stroke();},

    wave(g){glow(g,50,56,44,'rgba(120,210,255',.28);
      g.strokeStyle=lg(g,0,50,100,70,['#dff6ff','#4aa8e0','#1a5f96']);g.lineWidth=13;g.lineCap='round';
      g.beginPath();g.moveTo(14,74);g.bezierCurveTo(30,48,44,44,50,58);g.bezierCurveTo(58,76,72,70,86,52);g.stroke();
      g.strokeStyle=INK;g.lineWidth=2.6;
      g.beginPath();g.moveTo(14,74);g.bezierCurveTo(30,48,44,44,50,58);g.bezierCurveTo(58,76,72,70,86,52);g.stroke();
      g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3;
      g.beginPath();g.moveTo(18,70);g.bezierCurveTo(32,50,44,47,49,58);g.stroke();},

    log(g){glow(g,50,54,42,'rgba(255,170,90',.24);
      g.fillStyle=lg(g,0,34,0,72,['#f0c08a','#a86a34','#4e2a10']);g.beginPath();g.moveTo(18,44);g.lineTo(60,32);g.lineTo(84,42);g.lineTo(84,62);g.lineTo(60,72);g.lineTo(18,60);g.closePath();g.fill();ink(g);
      g.fillStyle=rg(g,60,36,20,['#ffe6c0','#c89a62','#6a4420']);g.beginPath();g.ellipse(60,36,22,9,-.15,0,TAU);g.fill();ink(g,2.6);
      g.strokeStyle='rgba(120,70,30,.6)';g.lineWidth=2;[0,1,2].forEach(i=>{g.beginPath();g.ellipse(60,36,14-i*4,6-i*1.6,-.15,0,TAU);g.stroke();});
      g.strokeStyle='rgba(120,70,30,.35)';g.lineWidth=2;g.beginPath();g.moveTo(26,50);g.lineTo(70,40);g.stroke();g.beginPath();g.moveTo(26,56);g.lineTo(70,46);g.stroke();},

    leaf(g){glow(g,50,52,42,'rgba(120,240,150',.28);
      g.fillStyle=rg(g,50,52,34,['#e8ffd0','#6fe07a','#1f8a3a']);
      g.beginPath();g.moveTo(50,16);g.bezierCurveTo(80,30,82,60,50,84);g.bezierCurveTo(18,60,20,30,50,16);g.closePath();g.fill();ink(g);
      g.strokeStyle='rgba(20,70,30,.75)';g.lineWidth=2.6;g.beginPath();g.moveTo(50,22);g.lineTo(50,80);g.stroke();
      g.lineWidth=1.8;[0,1,2].forEach(i=>{const y=38+i*12;g.beginPath();g.moveTo(50,y);g.lineTo(50-12+i*2,y+9);g.stroke();g.beginPath();g.moveTo(50,y);g.lineTo(50+12-i*2,y+9);g.stroke();});},

    mushroom(g){glow(g,50,50,42,'rgba(220,160,255',.26);
      g.fillStyle=lg(g,0,44,0,80,['#fff3e0','#e0c8a0','#a07850']);
      g.beginPath();g.roundRect?g.roundRect(40,46,20,34,8):g.rect(40,46,20,34);g.fill();ink(g);
      g.fillStyle=rg(g,50,40,34,['#ffd6f0','#c86ab8','#5a1f52']);
      g.beginPath();g.moveTo(50,18);g.bezierCurveTo(80,20,86,44,50,50);g.bezierCurveTo(14,44,20,20,50,18);g.closePath();g.fill();ink(g);
      g.fillStyle='rgba(255,255,255,.7)';[[38,30,3],[54,26,2.4],[64,34,2.6]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fill();});},

    woodball(g){glow(g,50,50,42,'rgba(255,170,90',.24);
      ball(g,50,50,30,['#ffe0b8','#b8763a','#4e2a10']);
      g.strokeStyle='rgba(90,50,20,.6)';g.lineWidth=2.2;
      [0,1,2].forEach(i=>{g.beginPath();g.arc(50,50,10+i*7,.6,2.4);g.stroke();});},

    shell(g){glow(g,50,54,42,'rgba(255,200,220',.26);
      g.beginPath();g.moveTo(50,82);g.quadraticCurveTo(12,54,24,30);g.quadraticCurveTo(50,20,76,30);g.quadraticCurveTo(88,54,50,82);g.closePath();
      g.fillStyle=rg(g,50,38,42,['#fff4f8','#f0b8cf','#a85a7e']);g.fill();ink(g);
      g.strokeStyle='rgba(150,70,100,.55)';g.lineWidth=2.2;
      [-32,-16,0,16,32].forEach(a=>{const r=a*Math.PI/180;g.beginPath();g.moveTo(50,78);g.lineTo(50+Math.sin(r)*36,74-Math.cos(r)*44);g.stroke();});
      g.fillStyle='#e8a0bc';g.beginPath();g.ellipse(50,79,11,5.5,0,0,TAU);g.fill();ink(g,2.4);},

    amulet(g){glow(g,50,54,44,'rgba(190,150,255',.3);
      g.strokeStyle='#c8b0ff';g.lineWidth=4;g.beginPath();g.moveTo(50,14);g.lineTo(50,34);g.stroke();
      g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(50,14);g.lineTo(50,34);g.stroke();
      g.fillStyle=rg(g,50,54,30,['#ffffff','#b98cff','#4a1f96']);g.beginPath();g.arc(50,56,26,0,TAU);g.fill();ink(g);
      g.fillStyle='rgba(255,255,255,.9)';star(g,50,56,13,5.5,4,0);g.fill();ink(g,2.2);},

    score(g){glow(g,50,50,42,'rgba(255,200,120',.24);
      g.fillStyle='#f6f0e0';g.beginPath();g.roundRect?g.roundRect(16,20,68,60,6):g.rect(16,20,68,60);g.fill();ink(g);
      g.strokeStyle='rgba(60,40,20,.5)';g.lineWidth=2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(24,36+i*9);g.lineTo(76,36+i*9);g.stroke();}
      // treble clef
      g.strokeStyle='#c8442a';g.lineWidth=4;g.lineCap='round';
      g.beginPath();g.moveTo(36,66);g.bezierCurveTo(24,58,28,40,38,38);g.bezierCurveTo(48,36,46,54,36,56);g.stroke();
      g.beginPath();g.moveTo(36,66);g.lineTo(36,30);g.stroke();
      // two notes on the staff
      g.fillStyle='#2a2018';g.beginPath();g.ellipse(58,52,6,4.6,-.4,0,TAU);g.fill();
      g.beginPath();g.ellipse(68,43,6,4.6,-.4,0,TAU);g.fill();
      g.strokeStyle='#2a2018';g.lineWidth=2.4;g.beginPath();g.moveTo(63,51);g.lineTo(63,36);g.lineTo(73,33);g.stroke();},

    folders(g){glow(g,50,52,42,'rgba(255,210,120',.24);
      g.fillStyle=lg(g,0,34,0,74,['#ffe9a8','#e0a63a','#8a5c10']);
      g.beginPath();g.moveTo(18,36);g.lineTo(44,36);g.lineTo(50,44);g.lineTo(82,44);g.lineTo(82,74);g.lineTo(18,74);g.closePath();g.fill();ink(g);
      g.fillStyle=lg(g,0,28,0,66,['#fff8dc','#f0c860','#a87418']);
      g.beginPath();g.moveTo(24,28);g.lineTo(56,28);g.lineTo(62,36);g.lineTo(24,36);g.closePath();g.fill();ink(g,2.6);
      g.fillStyle='rgba(255,255,255,.7)';g.fillRect(24,48,54,3);},

    snowflake(g){glow(g,50,50,44,'rgba(170,230,255',.3);
      g.strokeStyle='#dff6ff';g.lineWidth=6;g.lineCap='round';
      for(let i=0;i<6;i++){const a=i*TAU/6;g.beginPath();g.moveTo(50,50);g.lineTo(50+Math.cos(a)*34,50+Math.sin(a)*34);g.stroke();}
      g.strokeStyle=INK;g.lineWidth=2;
      for(let i=0;i<6;i++){const a=i*TAU/6;g.beginPath();g.moveTo(50,50);g.lineTo(50+Math.cos(a)*34,50+Math.sin(a)*34);g.stroke();}
      g.strokeStyle='#eafaff';g.lineWidth=4;
      for(let i=0;i<6;i++){const a=i*TAU/6,cx=50+Math.cos(a)*20,cy=50+Math.sin(a)*20;
        g.beginPath();g.moveTo(cx+Math.cos(a-.9)*10,cy+Math.sin(a-.9)*10);g.lineTo(cx,cy);g.lineTo(cx+Math.cos(a+.9)*10,cy+Math.sin(a+.9)*10);g.stroke();}
      g.fillStyle='#ffffff';g.beginPath();g.arc(50,50,6,0,TAU);g.fill();ink(g,2);},

    worm(g){glow(g,50,54,42,'rgba(255,150,190',.26);
      g.strokeStyle='#e58aa8';g.lineWidth=14;g.lineCap='round';
      g.beginPath();g.moveTo(22,68);g.bezierCurveTo(34,44,52,78,66,58);g.bezierCurveTo(74,46,78,48,82,52);g.stroke();
      g.strokeStyle=INK;g.lineWidth=3;
      g.beginPath();g.moveTo(22,68);g.bezierCurveTo(34,44,52,78,66,58);g.bezierCurveTo(74,46,78,48,82,52);g.stroke();
      g.fillStyle='#f0a0bc';g.beginPath();g.arc(82,52,9,0,TAU);g.fill();ink(g,2.6);
      g.fillStyle=INK;[[79,49],[86,51]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,1.8,0,TAU);g.fill();});},

    volcano(g){glow(g,50,58,44,'rgba(255,120,60',.34);
      g.fillStyle=lg(g,0,40,0,84,['#6a5a72','#3a2a3a','#160c14']);
      g.beginPath();g.moveTo(14,84);g.lineTo(38,40);g.lineTo(62,40);g.lineTo(86,84);g.closePath();g.fill();ink(g);
      g.fillStyle=lg(g,0,32,0,46,['#fff3a0','#ff8a2a','#c22a0a']);g.beginPath();g.moveTo(36,42);g.lineTo(64,42);g.lineTo(58,36);g.lineTo(42,36);g.closePath();g.fill();ink(g,2.4);
      g.fillStyle='#ff6a1a';g.beginPath();g.moveTo(50,36);g.quadraticCurveTo(40,20,52,14);g.quadraticCurveTo(52,26,58,30);g.closePath();g.fill();ink(g,2);
      g.fillStyle='rgba(255,200,90,.9)';g.beginPath();g.arc(58,22,3.4,0,TAU);g.fill();g.beginPath();g.arc(44,16,2.6,0,TAU);g.fill();},

    trophy(g){glow(g,50,50,44,'rgba(255,210,90',.32);
      g.fillStyle=lg(g,0,20,0,62,['#fff8cf','#ffd24d','#c08a10']);
      g.beginPath();g.moveTo(30,20);g.lineTo(70,20);g.lineTo(66,48);g.quadraticCurveTo(50,66,34,48);g.closePath();g.fill();ink(g);
      g.strokeStyle='#e8b53a';g.lineWidth=6;
      g.beginPath();g.arc(26,32,12,-Math.PI*.5,Math.PI*.5);g.stroke();
      g.beginPath();g.arc(74,32,12,Math.PI*.5,Math.PI*1.5);g.stroke();
      g.strokeStyle=INK;g.lineWidth=2.2;
      g.beginPath();g.arc(26,32,12,-Math.PI*.5,Math.PI*.5);g.stroke();
      g.beginPath();g.arc(74,32,12,Math.PI*.5,Math.PI*1.5);g.stroke();
      g.strokeStyle='#c08a10';g.lineWidth=7;g.beginPath();g.moveTo(50,60);g.lineTo(50,72);g.stroke();
      g.strokeStyle=INK;g.lineWidth=2.2;g.beginPath();g.moveTo(50,60);g.lineTo(50,72);g.stroke();
      g.fillStyle=lg(g,0,72,0,84,['#ffd24d','#c08a10']);g.beginPath();g.roundRect?g.roundRect(32,72,36,10,4):g.rect(32,72,36,10);g.fill();ink(g,2.4);},

    crown(g){glow(g,50,54,42,'rgba(255,220,90',.32);
      g.fillStyle=lg(g,0,34,0,72,['#fff3b0','#ffd23f','#b8860b']);
      g.beginPath();g.moveTo(18,72);g.lineTo(22,34);g.lineTo(36,50);g.lineTo(50,26);g.lineTo(64,50);g.lineTo(78,34);g.lineTo(82,72);g.closePath();g.fill();ink(g);
      g.fillStyle='#ffe98a';g.beginPath();g.roundRect?g.roundRect(18,68,64,10,4):g.rect(18,68,64,10);g.fill();ink(g,2.4);
      [[28,60],[50,62],[72,60]].forEach(([x,y],i)=>{g.fillStyle=['#ff4fa8','#4aa8ff','#44eebb'][i];g.beginPath();g.arc(x,y,6,0,TAU);g.fill();ink(g,2.2);});},

    palette(g){glow(g,50,50,44,'rgba(255,160,210',.26);
      g.fillStyle=lg(g,0,20,0,80,['#fff4e8','#e8c8a8','#a0744e']);
      g.beginPath();g.ellipse(50,52,34,30,-.25,0,TAU);g.fill();ink(g);
      g.fillStyle='rgba(60,30,20,.35)';g.beginPath();g.arc(68,58,7,0,TAU);g.fill();ink(g,2);
      [[36,38,'#ff4fa8'],[48,32,'#ffd23f'],[62,40,'#44eebb'],[30,54,'#4aa8ff']].forEach(([x,y,c])=>{
        g.fillStyle=c;g.beginPath();g.arc(x,y,6.5,0,TAU);g.fill();ink(g,2.2);});
      g.strokeStyle='#5a3a24';g.lineWidth=3;g.beginPath();g.moveTo(74,34);g.lineTo(88,20);g.stroke();
      g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(74,34);g.lineTo(88,20);g.stroke();},

    ruler(g){glow(g,50,52,40,'rgba(255,230,140',.24);
      g.save();g.translate(50,52);g.rotate(-.5);
      g.fillStyle=lg(g,0,-14,0,14,['#fff8d8','#f0d27a','#a8842a']);g.beginPath();g.roundRect?g.roundRect(-38,-13,76,26,4):g.rect(-38,-13,76,26);g.fill();ink(g);
      g.strokeStyle=INK;g.lineWidth=1.8;
      for(let i=-30;i<=30;i+=10){g.beginPath();g.moveTo(i,-13);g.lineTo(i,-2);g.stroke();}
      for(let i=-25;i<=25;i+=10){g.beginPath();g.moveTo(i,13);g.lineTo(i,6);g.stroke();}
      g.restore();},

    egg(g){glow(g,50,54,42,'rgba(255,240,210',.24);
      g.fillStyle=rg(g,50,54,32,['#ffffff','#f2e8d8','#b8a48a']);
      g.beginPath();g.moveTo(50,16);g.bezierCurveTo(72,16,82,44,82,58);g.bezierCurveTo(82,74,68,84,50,84);g.bezierCurveTo(32,84,18,74,18,58);g.bezierCurveTo(18,44,28,16,50,16);g.closePath();g.fill();ink(g);
      g.fillStyle='rgba(140,120,90,.35)';[[38,46,4],[56,60,3.4],[48,72,3],[60,38,2.6]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fill();});
      g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(38,38,5,9,-.4,0,TAU);g.fill();}
  };
  // v0.2.339: the redrawn palette and one pad-grid picture per pad level, added after the table so they can use it
  ART.palette=artPalette;
  for(let n=2;n<=8;n++)ART['padgrid'+n]=padgridN(n);

  // node id → picture. 'i:' = reuse the matching game sprite, anything else is drawn above.
  const MAP={
    pad_what:'padhit', pad_hard:'padcrystal', pad_kit:'padgrid',
    cont_om:'bell', snd_om_bell:'bell', snd_om_bowl:'bowl', snd_om_rim:'drum', cont_sohum:'drum', snd_om_shaker2:'notes',
    cont_manas:'i:galaxy', cont_floww:'splash', snd_fw_waterdrip:'splash',
    snd_sh_metalclick:'gear', snd_sh_tinpan:'can', snd_sh_steeldrum:'trumpet', snd_sh_cymbal_lo:'disc', snd_sh_chain:'chain',
    snd_mn_bitcrush:'floppy', snd_mn_glitchperc:'i:satellite', snd_mn_databend:'monitor', snd_mn_synthpop:'keys', snd_mn_digitalsnare:'pager',
    snd_fw_marimba2:'conga', snd_fw_softbass:'whale', snd_fw_wave:'wave', snd_fw_woodblock:'log',
    cont_enoki:'leaf', snd_en_tinktap:'leaf', snd_en_woodtap:'leaf', snd_en_highping:'leaf', snd_en_lightrim:'leaf', snd_en_softclick:'leaf',
    cont_morel:'mushroom', snd_mo_earththud:'i:moon', snd_mo_hollowboom:'i:moon', snd_mo_deepmud:'i:moon', snd_mo_lowknock:'i:moon', snd_mo_caveboom:'i:moon',
    cont_porcini:'woodball', snd_po_woodmid:'woodball', snd_po_roundbonk:'woodball', snd_po_treeknock:'woodball', snd_po_stump:'woodball', snd_po_logdrum:'woodball',
    cont_oyster:'shell', snd_oy_breathslide:'shell', snd_oy_airblow:'shell', snd_oy_wetslap:'shell', snd_oy_softbend:'shell', snd_oy_shimmer:'shell',
    cont_reishi:'amulet', snd_re_gong:'amulet', snd_re_deepdrone:'amulet', snd_re_ceremony:'amulet', snd_re_lowbowl:'amulet', snd_re_resonance:'amulet',
    cont_bella:'i:star', snd_be_snap:'i:star', snd_be_woodsnap:'i:star', snd_be_brightpop:'i:star', snd_be_crackle:'i:star', snd_be_accent:'i:star',
    neural_tap_1:'score', mg_cockpit:'i:rocket', mg_select:'folders', ph_ice:'snowflake', ww_moon:'worm',
    // v0.2.347: the music hubs get their own faces, so the Explore list is readable at a glance
    mt_effects:'wave', mt_key:'keys', mt_piano:'steps', mt_groove:'notes', mt_mastering:'score',
    mt_arrangement:'folders', mt_vocals:'whale', mt_chops:'note',
    ph_magma:'volcano', beat_defense:'i:ufo', grand_tournament:'trophy', ww_deep:'i:moon',
    ww_t1:'worm', ww_t2:'worm', ww_t3:'worm', ww_t4:'crown',
    buddy_designer:'palette', pigment_lab:'i:flask', shape_shifter:'ruler',
    gem_harvester_1:'i:gem', gem_harvester_2:'i:gem', alien_awakening:'i:star', ascension:'egg', dna_splice:'i:dna'
  };

  const cache={};
  // v0.2.292: the gear trails (pads, sequencer) reuse pictures that already exist
  for(let n=2;n<=8;n++)MAP['pad_lvl_'+n]='padgrid'+n;
  for(let n=1;n<=10;n++)MAP['seq_lvl_'+n]='steps';
  // v0.2.384: these had no picture and fell back to the star
  Object.assign(MAP,{kr_reverb:'keys',kr_echo:'notes',kr_chorus:'whale',kr_filter:'score',kr_tremolo:'wave'});
  for(let n=1;n<=8;n++){MAP['mc_lvl_'+n]='padhit';MAP['dd_lvl_'+n]='drum';MAP['sd_lvl_'+n]='score';MAP['sm_lvl_'+n]='steps';}
  // v0.2.293: buddy keys and its voices
  for(let n=1;n<=12;n++)MAP['key_lvl_'+n]='keys';
  // v0.2.294: the alien party styles
  for(let n=1;n<=7;n++)MAP['party_lvl_'+n]='disco';
  // v0.2.296: the sequencer upgrades
  for(let n=1;n<=5;n++)MAP['sf_lvl_'+n]='steps';
  // ══════════════════════════════════════════════
  //  v0.2.335 (Tyler): every bubble is a little round WINDOW now, not a sticker on a black dot.
  //  The picture is drawn edge to edge: a branch-coloured depth, a scatter of stars, a faint orbit ring, the
  //  pictogram sitting in it, a rim light and a soft vignette. A hash of the node id picks the star layout, the
  //  ring tilt and where the shine falls, so two bubbles in the same family never look like the same stamp.
  // ══════════════════════════════════════════════
  const PAL={
    points:   ['#2a1c00','#ffcc00','#6b4a00'],
    planets:  ['#200a33','#aa66ff','#3d1560'],
    minigames:['#2a0c04','#ff6644','#6b2410'],
    aliens:   ['#04211b','#44eebb','#0a4f3e'],
    center:   ['#08152e','#44aaff','#0f2c55'],
    none:     ['#12121f','#8899cc','#1d1d33']
  };
  const hashStr=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0);};
  const rgbOf=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const mixCol=(a,b,k)=>{const A=rgbOf(a),B=rgbOf(b);return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join(',')+')';};
  function scene(id,g){
    const node=(typeof SKILL_MAP!=='undefined'&&SKILL_MAP)?SKILL_MAP[id]:null;
    const br=node&&node.branch?node.branch:'none';
    const pal=PAL[br]||PAL.none,h=hashStr(String(id));
    // the depth: deep at the rim, bright toward the upper left
    const bg=g.createRadialGradient(36,32,3,52,54,66);
    bg.addColorStop(0,pal[1]);bg.addColorStop(.34,mixCol(pal[0],pal[1],.35));bg.addColorStop(1,pal[2]);
    g.fillStyle=bg;g.beginPath();g.arc(50,50,50,0,TAU);g.fill();
    // stars: the hash decides where they sit and how big
    g.save();g.beginPath();g.arc(50,50,50,0,TAU);g.clip();
    for(let i=0;i<11;i++){
      const a=((h>>>(i*3))%360)*Math.PI/180,r=6+((h>>>(i*2+5))%40);
      const x=50+Math.cos(a)*r,y=50+Math.sin(a)*r*.92,s=.6+((h>>>(i+7))%10)/9;
      g.globalAlpha=.25+.55*((h>>>(i+2))%10)/9;
      g.fillStyle='#ffffff';g.beginPath();g.arc(x,y,s,0,TAU);g.fill();
    }
    g.globalAlpha=1;
    // one faint orbit, tilted by the hash
    g.save();g.translate(50,50);g.rotate((h%80)/80*.9-.45);
    g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1.2;
    g.beginPath();g.ellipse(0,0,30,11,0,0,TAU);g.stroke();
    const oa=((h>>>9)%360)*Math.PI/180;
    g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(Math.cos(oa)*30,Math.sin(oa)*11,1.9,0,TAU);g.fill();
    g.restore();
    // soft light from the top left
    const sh=g.createRadialGradient(34,26,2,34,26,44);
    sh.addColorStop(0,'rgba(255,255,255,.30)');sh.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=sh;g.fillRect(0,0,100,100);
    g.restore();
  }
  window.stIconURL=function(id){
    // v0.2.340: a sound bubble shows the buddy who brings that sound. The pairing is fixed for every save, so the
    //   same character always stands for the same sound. The four starting pad sounds have no buddy (yet).
    const keep=(typeof window.buddyKeeperOf==='function')?window.buddyKeeperOf(id):null;
    if(keep!=null){
      const ckB='b'+keep;
      if(cache[ckB])return cache[ckB];
      const SB=128,cvB=document.createElement('canvas');cvB.width=cvB.height=SB;
      const gB=cvB.getContext('2d');gB.scale(SB/100,SB/100);
      scene(id,gB);
      gB.save();gB.beginPath();gB.arc(50,50,50,0,TAU);gB.clip();
      gB.translate(50,49);gB.scale(.92,.92);gB.translate(-50,-50);
      if(typeof drawBuddy==='function')drawBuddy(gB,50,58,62,{idx:keep,view:'front',t:1.2,speed:0,sing:0});
      gB.restore();
      const rimB=gB.createRadialGradient(50,50,34,50,50,50);
      rimB.addColorStop(0,'rgba(0,0,0,0)');rimB.addColorStop(1,'rgba(0,0,0,.42)');
      gB.fillStyle=rimB;gB.beginPath();gB.arc(50,50,50,0,TAU);gB.fill();
      gB.strokeStyle='rgba(255,255,255,.18)';gB.lineWidth=1.4;gB.beginPath();gB.arc(50,50,48.6,0,TAU);gB.stroke();
      return cache[ckB]=cvB.toDataURL('image/png');
    }
    const key=MAP[id]||'i:star';
    const node=(typeof SKILL_MAP!=='undefined'&&SKILL_MAP)?SKILL_MAP[id]:null;
    // v0.2.335: three star layouts per picture, picked by the node's own hash, so a row of pads or tracks does not
    // look like the same stamp repeated. (More than three would cost too much memory on a phone.)
    const ck=key+'|'+(node&&node.branch?node.branch:'none')+'|'+(hashStr(String(id))%3);
    if(cache[ck])return cache[ck];
    const S=128,cv=document.createElement('canvas');cv.width=cv.height=S;
    const g=cv.getContext('2d');g.scale(S/100,S/100);
    scene(id,g);
    // the pictogram sits in the window, a touch high so it clears the rim
    g.save();g.translate(50,47);g.scale(.80,.80);g.translate(-50,-50);
    if(key.slice(0,2)==='i:'){
      const sp=(typeof window.matchIconSprite==='function')?window.matchIconSprite(key.slice(2),S):null;
      if(sp)g.drawImage(sp,0,0,100,100);
      else ART.note(g);
    }else{
      (ART[key]||ART.note)(g);
    }
    g.restore();
    // rim light + vignette, so the bubble still reads as a round button
    const rim=g.createRadialGradient(50,50,34,50,50,50);
    rim.addColorStop(0,'rgba(0,0,0,0)');rim.addColorStop(1,'rgba(0,0,0,.45)');
    g.fillStyle=rim;g.beginPath();g.arc(50,50,50,0,TAU);g.fill();
    g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1.4;g.beginPath();g.arc(50,50,48.6,0,TAU);g.stroke();
    return cache[ck]=cv.toDataURL('image/png');
  };
  window.stIconKeys=function(){return Object.keys(MAP);};

  // ══════════════════════════════════════════════
  //  THE SOUND → BUDDY PAIRING (v0.2.340)
  //  Each sound has ONE buddy, always the same one, on every save and every device: the buddy's look is generated
  //  from its index with a fixed seed, so the character is the same picture everywhere. The four starting pad sounds
  //  (hi-hat, kick, snare, trap kick) have no buddy yet.
  // ══════════════════════════════════════════════
  const DEFAULT_SND=['hihat','kick','snare','trapkick'];
  let _sndOrder=null;
  function soundOrder(){
    if(_sndOrder)return _sndOrder;
    const ids=(typeof SOUND_MAP!=='undefined'&&SOUND_MAP)?Object.keys(SOUND_MAP):[];
    _sndOrder=ids.filter(id=>DEFAULT_SND.indexOf(id)<0).sort();
    return _sndOrder;
  }
  window.buddyKeeperOf=function(id){
    if(!id||typeof id!=='string')return null;
    // tree nodes are named snd_<sound>; the sound itself is <sound>
    const sndId=id.replace(/^snd_/,'');
    if(DEFAULT_SND.indexOf(sndId)>=0)return null;
    const i=soundOrder().indexOf(sndId);
    if(i<0)return null;
    return i%99;                                                          // 100 looks, 0..98
  };
})();
