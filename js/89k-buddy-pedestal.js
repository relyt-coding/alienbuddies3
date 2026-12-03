// ══════════════════════════════════════════════
//  THE BUDDY PEDESTAL (v0.2.340, Tyler)
//  Tap a sound in the galaxy and the buddy who brings that sound is standing on a pedestal under a spotlight.
//  Every key (or a tap on the buddy) makes it play its sound again, so you can hit it as fast as you like.
//  The sound → buddy pairing is fixed for every save (js/99b), so it is always the same character.
// ══════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  let wrap=null,cv=null,g2=null,idx=null,snd=null,hit=0,raf=0,t0=0,open=false,_savedClose=null;

  const css=document.createElement('style');css.textContent=`
#buddylest{position:fixed;inset:0;z-index:520;display:none;align-items:center;justify-content:center;
  background:radial-gradient(ellipse at 50% 34%,rgba(10,18,34,.72),rgba(2,4,10,.94));-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);}
#buddylest.on{display:flex;}
#buddylest .bp-in{position:relative;display:flex;flex-direction:column;align-items:center;gap:.15rem;padding:0 1rem 1rem;}
#buddylest .bp-beam{position:absolute;top:-26vh;left:50%;width:44vmin;height:56vh;transform:translateX(-50%);
  background:linear-gradient(180deg,rgba(190,230,255,.30),rgba(190,230,255,.05) 70%,transparent);clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);
  filter:blur(6px);pointer-events:none;}
#buddylest canvas{display:block;width:min(46vmin,300px);height:min(46vmin,300px);position:relative;cursor:pointer;
  filter:drop-shadow(0 16px 20px rgba(0,0,0,.55));}
#buddylest .bp-base{position:relative;width:min(58vmin,360px);height:26px;margin-top:-30px;border-radius:50%;
  background:linear-gradient(180deg,#2a3350,#101526 62%,#070a12);box-shadow:0 10px 26px -8px #000,inset 0 2px 0 rgba(180,210,255,.22);}
#buddylest .bp-base::after{content:'';position:absolute;left:14%;right:14%;top:-4px;height:10px;border-radius:50%;
  background:radial-gradient(ellipse at 50% 40%,rgba(150,210,255,.35),rgba(150,210,255,0) 70%);}
#buddylest .bp-name{font-family:'Bebas Neue',sans-serif;font-size:clamp(1.5rem,4.4vmin,2.2rem);letter-spacing:.12em;color:#eaf4ff;margin-top:.7rem;text-align:center;line-height:1;}
#buddylest .bp-sub{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:.82rem;line-height:1.4;color:#8fa2c0;margin-top:.3rem;text-align:center;max-width:34ch;}
#buddylest .bp-hint{font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.14em;color:#5dffc0;margin-top:.7rem;text-align:center;}
#buddylest .bp-x{font-family:'Bebas Neue',sans-serif;font-size:.95rem;letter-spacing:.12em;
  padding:.45rem 1.1rem .4rem;border-radius:9px;border:1px solid #2a3350;background:rgba(10,15,28,.85);color:#9fb2d8;cursor:pointer;margin-top:.9rem;}
#buddylest .bp-ring{position:absolute;left:50%;top:50%;width:min(52vmin,340px);height:min(52vmin,340px);margin:calc(min(52vmin,340px)/-2) 0 0 calc(min(52vmin,340px)/-2);
  border-radius:50%;pointer-events:none;border:2px solid rgba(120,220,255,0);}
#buddylest.hit .bp-ring{animation:bpRing .45s ease-out;}
@keyframes bpRing{0%{transform:scale(.86);border-color:rgba(150,235,255,.75);}100%{transform:scale(1.12);border-color:rgba(150,235,255,0);}}
`;document.head.appendChild(css);

  function build(){
    if(wrap)return;
    wrap=document.createElement('div');wrap.id='buddylest';
    wrap.innerHTML='<div class="bp-in"><div class="bp-beam"></div><div class="bp-ring"></div>'+
      '<canvas width="360" height="360"></canvas><div class="bp-base"></div>'+
      '<div class="bp-name"></div><div class="bp-sub"></div><div class="bp-hint">PRESS ANY KEY OR TAP TO PLAY</div>'+
      '<button class="bp-x" type="button">CLOSE</button></div>';    document.body.appendChild(wrap);
    cv=wrap.querySelector('canvas');g2=cv.getContext('2d');
    wrap.querySelector('.bp-name').textContent='';
    wrap.querySelector('.bp-x').addEventListener('click',close);
    cv.addEventListener('pointerdown',e=>{e.stopPropagation();play();});
    wrap.addEventListener('click',e=>{if(e.target===wrap)close();});
    addEventListener('keydown',onKey,true);
  }
  function onKey(e){
    if(!open)return;
    if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
    if(e.code==='Tab')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)play();
  }
  function paint(now){
    if(!open)return;
    const w=cv.width,h=cv.height;
    g2.clearRect(0,0,w,h);
    const bob=Math.sin(now/620)*3+hit*hit*14;           // a hop when it plays
    const sq=1-hit*.06;
    g2.save();g2.translate(w/2,h*.62+bob*1.2);g2.scale(sq,1/sq);
    if(typeof drawBuddy==='function')drawBuddy(g2,0,0,w*.56,{idx,view:'front',t:now/1000,speed:0,sing:hit>.55?1:0});
    g2.restore();
    if(hit>0)hit=Math.max(0,hit-.045);
    raf=requestAnimationFrame(paint);
  }
  function play(){
    if(!snd)return;
    try{if(typeof playSound==='function')playSound(snd.replace(/^snd_/,''));}catch(e){}
    hit=1;wrap.classList.remove('hit');void wrap.offsetWidth;wrap.classList.add('hit');
  }
  function openFor(soundId,keeper,name,desc){
    build();
    snd=soundId;idx=keeper;hit=0;open=true;
    wrap.querySelector('.bp-name').textContent=name||soundId;
    wrap.querySelector('.bp-sub').textContent=desc||'';
    wrap.classList.add('on');
    // the tree's own Escape closes it; while the pedestal is up, Escape belongs to the pedestal
    if(typeof window.closeSkillTree==='function'&&!_savedClose){_savedClose=window.closeSkillTree;window.closeSkillTree=function(){};}
    cancelAnimationFrame(raf);raf=requestAnimationFrame(paint);
    setTimeout(play,120);
  }
  function close(){
    if(_savedClose){window.closeSkillTree=_savedClose;_savedClose=null;}
    if(!open&&!wrap)return;
    open=false;wrap&&wrap.classList.remove('on');
    cancelAnimationFrame(raf);
  }
  window.buddyPedestal=function(soundId){
    const k=(typeof window.buddyKeeperOf==='function')?window.buddyKeeperOf(soundId):null;
    if(k==null)return false;
    const n=(typeof SKILL_MAP!=='undefined'&&SKILL_MAP)?SKILL_MAP[soundId]:null;
    openFor(soundId,k,n?n.name:String(soundId),n?n.desc:'');
    return true;
  };
  // tapping a sound bubble goes straight to the pedestal instead of the buy card
  if(typeof window.openStDetail==='function'){
    const _o=window.openStDetail;
    window.openStDetail=function(id){
      if(typeof window.buddyPedestal==='function'&&/^snd_/.test(String(id))&&window.buddyKeeperOf(id)!=null){
        return window.buddyPedestal(id);
      }
      return _o.apply(this,arguments);
    };
  }
})();
