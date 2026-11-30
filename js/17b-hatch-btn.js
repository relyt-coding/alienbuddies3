// ══════════════════════════════════════════════
//  THE HATCH BUTTON (v0.2.294)
//  Hatching moved out of the Fusebox and onto the screen: a small egg in the top left corner, always there while you are
//  playing, showing what the next buddy costs. It runs buyAlien(), the same function the shop card ran, so the price,
//  the hatch screen and the bunker all behave exactly as before.
//  The shop card is hidden from now on, so there is only one hatch button to think about.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  const hostRaw=$('gameView');if(!hostRaw)return;

  const css=document.createElement('style');css.textContent=`
#hatchPad{position:absolute;left:8px;top:8px;z-index:46;display:none;align-items:center;gap:.35rem;
  padding:.3rem .5rem .3rem .35rem;border-radius:12px;border:1px solid #24503a;background:rgba(6,14,10,.82);
  color:#9df7c4;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;
  font-family:'Bebas Neue',sans-serif;letter-spacing:.08em;line-height:1;backdrop-filter:blur(4px);}
#hatchPad.on{display:flex;}
#hatchPad .hp-egg{font-size:1.15rem;line-height:1;}
#hatchPad .hp-txt{display:flex;flex-direction:column;align-items:flex-start;gap:.05rem;}
#hatchPad .hp-lbl{font-size:.66rem;color:#4f9a72;}
#hatchPad .hp-cost{font-size:.95rem;color:#c8c8d8;}
#hatchPad.can{border-color:#3d8f56;box-shadow:0 0 14px -4px #3d8f56;}
#hatchPad.can .hp-cost{color:#7bffb0;}
#hatchPad:active{transform:scale(.96);}
body.desktop-mode #hatchPad{left:14px;top:14px;}`;
  document.head.appendChild(css);

  const b=document.createElement('button');
  b.id='hatchPad';b.type='button';b.setAttribute('aria-label','Hatch an alien buddy');
  b.innerHTML='<span class="hp-egg">🥚</span><span class="hp-txt"><span class="hp-lbl">HATCH</span><span class="hp-cost"></span></span>';
  hostRaw.appendChild(b);
  b.addEventListener('click',()=>{if(typeof buyAlien==='function')buyAlien();});

  function tick(){
    // the Fusebox card is retired: this button is the hatch button now
    const card=$('alienBuyBtn');if(card&&card.style.display!=='none')card.style.display='none';
    const playing=document.body.classList.contains('game-active');
    if(!playing){b.classList.remove('on');return;}
    if(typeof totalAliens!=='number'||typeof alienCost!=='function')return;
    const cap=typeof bunkerCapacity==='function'?bunkerCapacity():(typeof BUNKER_SIZE==='number'?BUNKER_SIZE:99);
    if(totalAliens>=cap){b.classList.remove('on');return;}
    const cost=alienCost(totalAliens),can=typeof score==='number'&&score>=cost;
    const el=b.querySelector('.hp-cost');
    const txt=(typeof fmtJh==='function')?fmtJh(cost):String(Math.round(cost));
    if(el&&el.innerHTML!==txt)el.innerHTML=txt;
    b.classList.toggle('can',!!can);
    b.classList.add('on');
  }
  setInterval(tick,400);
  setTimeout(tick,0);
  window.hatchPadTick=tick;
})();
