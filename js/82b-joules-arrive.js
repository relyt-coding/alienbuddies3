// ══════════════════════════════════════════════
//  MILLIJOULES BECOME JOULES (v0.2.385)
//  The first time a file holds 10 J the score changes unit. "9,999" turning into "10" looked like the energy had vanished, so
//  the change is a small celebration: the old number squeezes in, the new one pops out with a ring, and one line under it
//  says why. Nothing is covered and nothing pauses. It happens once per file (joulesSeen, js/01).
// ══════════════════════════════════════════════
(function(){
  const st=document.createElement('style');st.textContent=`
#scoreEl.unit-up{animation:unitUp .75s cubic-bezier(.2,1.5,.4,1);}
@keyframes unitUp{0%{transform:scale(1);filter:brightness(1)}28%{transform:scale(.5);filter:brightness(2.4)}60%{transform:scale(1.22);filter:brightness(1.8)}100%{transform:scale(1);filter:brightness(1)}}
.unit-ring{position:fixed;z-index:60;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid #7dffc0;pointer-events:none;animation:unitRing .8s ease-out .2s both;}
@keyframes unitRing{0%{transform:scale(.4);opacity:.95}100%{transform:scale(13);opacity:0}}
.unit-why{position:fixed;z-index:60;transform:translate(-50%,0);white-space:nowrap;pointer-events:none;font-family:'Bebas Neue',sans-serif;font-size:1.15rem;letter-spacing:.1em;
  color:#c9ffe4;background:rgba(3,14,9,.92);border-radius:999px;padding:.3rem .9rem .22rem;animation:unitWhy 3.6s ease both;}
@keyframes unitWhy{0%{opacity:0;margin-top:-8px}10%,82%{opacity:1;margin-top:0}100%{opacity:0;margin-top:-4px}}`;
  document.head.appendChild(st);
  window.joulesArrive=function(){
    // prices drawn once (the pad outlines) switch unit too; everything else redraws itself
    setTimeout(()=>{try{rebuildPadGrid();}catch(e){}},0);
    const s=document.getElementById('scoreEl');if(!s)return;
    s.classList.remove('unit-up');void s.offsetWidth;s.classList.add('unit-up');setTimeout(()=>s.classList.remove('unit-up'),800);
    const r=s.getBoundingClientRect();if(!r.width)return;
    const add=(c,x,y,ms,t)=>{const d=document.createElement('div');d.className=c;d.style.left=x+'px';d.style.top=y+'px';if(t)d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),ms);};
    add('unit-ring',r.left+r.width/2,r.top+r.height/2,1100);
    add('unit-why',innerWidth<700?innerWidth/2:r.left+r.width/2,r.bottom+4,3700,'1,000 MILLIJOULES = 1 JOULE');
  };
})();
