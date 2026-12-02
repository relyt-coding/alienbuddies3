// ══════════════════════════════════════════════
//  BUDDY KEYS (v0.2.136)
//  A shop unlock under DRUM PAD. Adds a PADS / KEYS switch: KEYS swaps the drum pads for an 8-key keyboard
//  with one of your own buddies sitting on each key. Tap a key and its buddy hops and sings the note in the
//  current voice. Every key tap earns exactly like a pad tap.
//  The keys follow the song's KEY when one is set (Galaxies → Key), otherwise C major, so nothing sounds wrong.
//  Ladder: level 1 = Buddy Keys with the STARS voice (OOH before v0.2.177); levels 2–11 each add a voice (each +×1.2 tap mult, like sounds).
//  Saved in shop.keysLevel / keysOn / keysVoice / keysOct.
// ══════════════════════════════════════════════
const KEYS_VOICES=[
  {id:'stars',   name:'STARS',    color:'#5fe3d0'},   // v0.2.177: the new default (old saves are shifted up one, see js/02)
  {id:'ooh',     name:'OOH',      color:'#9d7bff'},
  {id:'aah',     name:'AAH',      color:'#ff7ac0'},
  {id:'bell',    name:'BELL',     color:'#ffd23f'},
  {id:'marimba', name:'MARIMBA',  color:'#ff9a4d'},
  {id:'whistle', name:'WHISTLE',  color:'#7ee8ff'},
  {id:'chip',    name:'CHIPTUNE', color:'#5fe07a'},
  {id:'robot',   name:'ROBOT',    color:'#b0b8c8'},
  {id:'kazoo',   name:'KAZOO',    color:'#ffb02e'},
  {id:'bass',    name:'BASS',     color:'#ff5577'},
  {id:'choir',   name:'CHOIR',    color:'#e6d4ff'},
];
const KEYS_REVEAL_AT=2e7;
function keysLadderCost(lvl){return _disc(bump30(2e8*Math.pow(20,lvl)));}   // v0.2.162: ×10 dearer: unlock 260 MW, then ×20 per voice
function keysOwned(){return (shop.keysLevel||0)>0;}
function keysVoiceOwned(i){return i<(shop.keysLevel||0);}

(function(){
  const $=id=>document.getElementById(id);

  // ── voices ──
  // start(t,f,vel) → {stop(t)}: notes hold while the key is held, then fade with the voice's own release
  function env(g,t,a,peak,sus,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setTargetAtTime(peak*sus,t+a,d);}
  // v0.2.177: no more clicks. Every note gets its own output gain (playNote) that only ever does one thing: sit at 1,
  // then fade to 0 when the key lets go. The voice's own envelope is never cancelled or re-scheduled (old Safari has no
  // cancelAndHoldAtTime, so cancelling made the level jump = a click), and the oscillators stop only once it's silent.
  function release(g,oscs,t,r){const c=getCtx();t=Math.max(t,c.currentTime);const o=g._out;
    if(KILL)r=.03;   // v0.2.209: voice limit (playNote) cutting the oldest note short
    if(o)o._oscs=oscs;
    if(o&&o._note){if(o._gone)return;o._end=t+r*3;o._gone=1;o.gain.setValueAtTime(1,t);o.gain.setTargetAtTime(0,t,r/3);}
    else{if(g.gain.cancelAndHoldAtTime)g.gain.cancelAndHoldAtTime(t);else g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,r/3);}
    const end=t+r*3;oscs.forEach(x=>{try{x.stop(end);}catch(e){}});
    setTimeout(()=>{try{g.disconnect();}catch(e){}try{o&&o.disconnect();}catch(e){}},(end-c.currentTime)*1000+120);}
  // ── THE KEYS EFFECT BUS (v0.2.328) ──
  //  Every key note plays into this one shared chain instead of straight into the drums bus, so ten notes at once cost
  //  the same as one. With nothing bought it is transparent (no chorus, no echo, the filter wide open, no tremolo), and
  //  each RACK bubble on the skill tree switches one stage on live — see keysRackApply().
  let KR=null;
  function keysRackOwned(id){return typeof unlockedSkills!=='undefined'&&!!unlockedSkills['kr_'+id];}
  function keysRackApply(){
    if(!KR)return;
    const t=KR.c.currentTime;
    KR.chWet.gain.setTargetAtTime((keysRackOwned('chorus') ? .4 : 0),t,.06);
    KR.filt.frequency.setTargetAtTime(keysRackOwned('filter')?1700:20000,t,.09);
    KR.echoWet.gain.setTargetAtTime((keysRackOwned('echo') ? .28 : 0),t,.06);
    KR.tDepth.gain.setTargetAtTime((keysRackOwned('tremolo') ? .22 : 0),t,.06);
  }
  window.keysRackApply=keysRackApply;
  function keysBus(){
    const c=getCtx();
    if(KR&&KR.c===c)return KR;
    const input=c.createGain(),out=c.createGain();
    const chWet=c.createGain(),chDelay=c.createDelay(.08),chLfo=c.createOscillator(),chDepth=c.createGain();
    const filt=c.createBiquadFilter(),trem=c.createGain(),tLfo=c.createOscillator(),tDepth=c.createGain();
    const echo=c.createDelay(1.5),echoFb=c.createGain(),echoWet=c.createGain();
    chLfo.type='sine';chLfo.frequency.value=.7;chDepth.gain.value=.004;
    chLfo.connect(chDepth);chDepth.connect(chDelay.delayTime);chDelay.delayTime.value=.02;chWet.gain.value=0;
    filt.type='lowpass';filt.frequency.value=20000;filt.Q.value=.6;
    trem.gain.value=1;tLfo.type='sine';tLfo.frequency.value=4.5;tDepth.gain.value=0;
    tLfo.connect(tDepth);tDepth.connect(trem.gain);
    echo.delayTime.value=.26;echoFb.gain.value=.3;echoWet.gain.value=0;
    input.connect(filt);input.connect(chDelay);chDelay.connect(chWet);chWet.connect(filt);
    filt.connect(trem);trem.connect(out);out.connect(drumMasterGain);
    filt.connect(echo);echo.connect(echoWet);echoWet.connect(trem);echo.connect(echoFb);echoFb.connect(echo);
    try{chLfo.start();tLfo.start();}catch(e){}
    KR={c,input,out,filt,trem,chWet,echoWet,tDepth};
    keysRackApply();
    return KR;
  }

  // one note: its own fade node into the keys bus, plus a little of it into the built-in hall reverb
  // v0.2.209 VOICE LIMIT: mashing the keys used to stack dozens of ringing notes (each several oscillators + filters) until
  //   the audio engine ran out of time and dropped out. At most MAXV notes sound at once (held or fading); a new one quickly
  //   fades the oldest (a 12 ms fade on its own kill gain, so nothing clicks) and stops its oscillators.
  let KILL=0;const live=[],MAXV=(typeof MG_LITE!=='undefined'&&MG_LITE)?5:(typeof IS_MOBILE_DEVICE!=='undefined'&&IS_MOBILE_DEVICE)?7:10;
  function hardKill(v){const c=getCtx(),now=c.currentTime;
    KILL=1;try{v.s.stop(now);}catch(e){}KILL=0;
    try{v.k.gain.setTargetAtTime(0,now,.012);}catch(e){}
    (v.o._oscs||[]).forEach(x=>{try{x.stop(now+.08);}catch(e){}});
    setTimeout(()=>{try{v.k.disconnect();}catch(e){}},200);}
  function playNote(id,t,f,vel){const c=getCtx(),o=c.createGain(),k=c.createGain();o._note=1;o.gain.value=1;k.gain.value=1;o.connect(k);k.connect(keysBus().input);
    if(typeof rvbNode!=='undefined'&&rvbNode){const sg=c.createGain();sg.gain.value=Math.max(REVERB_SEND[id]||.25,(keysRackOwned('reverb') ? .6 : 0));k.connect(sg);sg.connect(rvbNode);}
    const now=c.currentTime;for(let i=live.length-1;i>=0;i--)if(live[i].o._end&&live[i].o._end<now)live.splice(i,1);
    while(live.length>=MAXV)hardKill(live.shift());
    const s=SYN[id](t,f,vel,o);live.push({s,o,k});return s;}
  const REVERB_SEND={stars:.55,ooh:.35,aah:.3,choir:.45,bell:.45,marimba:.3,whistle:.3,chip:.12,robot:.1,kazoo:.12,bass:.05};
  window._keysPlayNote=playNote;
  function vibrato(c,t,oscs,f,depth,delay){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.3;lg.gain.setValueAtTime(0,t);lg.gain.setValueAtTime(0,t+delay);lg.gain.linearRampToValueAtTime(f*depth,t+delay+.35);
    l.connect(lg);oscs.forEach(o=>lg.connect(o.frequency));l.start(t);return l;}
  // a sung vowel: saws through the vowel's formant filters
  function vowel(F,detunes,atk,peak,rel){
    return(t,f,vel,out)=>{const c=getCtx(),g=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3600;lp.connect(g);g.connect(out);g._out=out;
      const mix=c.createGain();mix.gain.value=1/detunes.length;
      F.forEach(([fq,q,gn])=>{const bp=c.createBiquadFilter(),bg=c.createGain();bp.type='bandpass';bp.frequency.value=fq;bp.Q.value=q;bg.gain.value=gn*3;mix.connect(bp);bp.connect(bg);bg.connect(lp);});
      const os=detunes.map(dc=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dc;o.connect(mix);o.start(t);return o;});
      os.push(vibrato(c,t,os,f,.011,.22));env(g,t,atk,peak*(.6+.4*vel),.85,.4);
      return{stop:T=>release(g,os,T,rel)};};
  }
  const SYN={
    // v0.2.177: STARS, the default voice. A dreamy electric piano: an FM "tine" (bright bell-ish strike that melts
    // into a round tone), a soft sine body an octave down for warmth, two slightly detuned layers drifting apart for
    // width, a slow shimmer (tremolo), and a good splash of the hall reverb (playNote). Every note in the scale sounds
    // good over any beat, and mashed chords stay smooth.
    stars(t,f,vel,out){const c=getCtx(),g=c.createGain(),lp=c.createBiquadFilter(),trem=c.createGain();
      lp.type='lowpass';lp.Q.value=.3;lp.frequency.setValueAtTime(Math.min(9000,f*14),t);lp.frequency.setTargetAtTime(Math.max(1400,Math.min(5200,f*6)),t+.01,.35);
      trem.gain.value=1;lp.connect(trem);trem.connect(g);g.connect(out);g._out=out;
      const os=[];
      const tine=(det,lvl,idx)=>{const car=c.createOscillator(),mod=c.createOscillator(),mg=c.createGain(),cg=c.createGain();
        car.type='sine';car.frequency.value=f;car.detune.value=det;mod.type='sine';mod.frequency.value=f;mod.detune.value=det;
        mg.gain.setValueAtTime(f*idx*(.7+.3*vel),t);mg.gain.setTargetAtTime(f*idx*.18,t,.28);mod.connect(mg);mg.connect(car.frequency);
        cg.gain.value=lvl;car.connect(cg);cg.connect(lp);car.start(t);mod.start(t);os.push(car,mod);};
      tine(-6,.42,1.6);tine(7,.36,1.3);
      // the "ping" on top: a high FM partial that dies away fast
      {const car=c.createOscillator(),mod=c.createOscillator(),mg=c.createGain(),cg=c.createGain();car.type='sine';car.frequency.value=f*2;mod.type='sine';mod.frequency.value=f*14;
        mg.gain.setValueAtTime(f*1.4,t);mg.gain.setTargetAtTime(0,t,.05);mod.connect(mg);mg.connect(car.frequency);
        cg.gain.setValueAtTime(.11*vel,t);cg.gain.setTargetAtTime(0,t,.12);car.connect(cg);cg.connect(lp);car.start(t);mod.start(t);os.push(car,mod);}
      // warm body an octave down
      {const o=c.createOscillator(),og=c.createGain();o.type='sine';o.frequency.value=f/2;og.gain.value=f<200?.08:.2;o.connect(og);og.connect(lp);o.start(t);os.push(o);}
      // shimmer: a gentle tremolo that fades in while you hold
      {const l=c.createOscillator(),lg=c.createGain();l.frequency.value=4.6;lg.gain.setValueAtTime(0,t);lg.gain.setValueAtTime(0,t+.25);lg.gain.linearRampToValueAtTime(.13,t+.9);
        l.connect(lg);lg.connect(trem.gain);l.start(t);os.push(l);}
      // piano-like: quick soft attack, a bright start that settles, then holds while the key is down
      const pk=.3*(.7+.3*vel);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.006);g.gain.setTargetAtTime(pk*.5,t+.006,.7);
      return{stop:T=>release(g,os,T,.6)};},
    // v0.2.166: the signature OOH. A soft, warm, choir-like "ooh": a pure sine core with a gently detuned triangle
    // twin (a little width), a whisper of octave and fifth overtones for sweetness, a warm low-pass with an "oo"
    // formant bump, a breath of air on the attack, a slow-blooming vibrato, and a short soft room so it glows
    // instead of buzzing. Smooth attack, long gentle release: it should sound lovely on any note, even mashed.
    ooh(t,f,vel,out){const c=getCtx(),g=c.createGain(),warm=c.createBiquadFilter(),oo=c.createBiquadFilter(),sum=c.createGain();
      warm.type='lowpass';warm.frequency.value=Math.max(900,Math.min(2600,f*4.2));warm.Q.value=.4;
      oo.type='peaking';oo.frequency.value=330;oo.Q.value=1.1;oo.gain.value=4;
      sum.connect(oo);oo.connect(warm);warm.connect(g);g.connect(out);g._out=out;
      // a soft little room: two short blurred echoes back into the output, quiet
      const rIn=c.createGain(),d1=c.createDelay(.1),d2=c.createDelay(.1),rl=c.createBiquadFilter(),rg=c.createGain();
      rIn.gain.value=1;d1.delayTime.value=.029;d2.delayTime.value=.047;rl.type='lowpass';rl.frequency.value=1800;rg.gain.value=.16;
      warm.connect(rIn);rIn.connect(d1);rIn.connect(d2);d1.connect(rl);d2.connect(rl);rl.connect(rg);rg.connect(g);
      const mk=(type,mul,det,lvl)=>{const o=c.createOscillator(),og=c.createGain();o.type=type;o.frequency.value=f*mul;o.detune.value=det;og.gain.value=lvl;o.connect(og);og.connect(sum);o.start(t);return o;};
      const os=[mk('sine',1,0,.62),mk('triangle',1,-7,.3),mk('sine',1,6,.18),mk('sine',2,3,.1),mk('sine',3,-2,.035)];
      // breath on the attack
      const n=c.createBufferSource(),nb=c.createBuffer(1,c.sampleRate*.3|0,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=(Math.random()*2-1)*(1-i/nd.length);
      n.buffer=nb;const nbp=c.createBiquadFilter(),ng=c.createGain();nbp.type='bandpass';nbp.frequency.value=Math.min(4000,f*5);nbp.Q.value=1.2;ng.gain.value=.05*(.5+.5*vel);n.connect(nbp);nbp.connect(ng);ng.connect(warm);n.start(t);
      {const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.1;lg.gain.setValueAtTime(0,t+.3);lg.gain.linearRampToValueAtTime(9,t+.8);   // vibrato in cents: every partial sways together
        l.connect(lg);os.forEach(o=>lg.connect(o.detune));l.start(t);os.push(l);}
      const pk=.28*(.65+.35*vel);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.05);g.gain.setTargetAtTime(pk*.84,t+.05,.35);
      return{stop:T=>release(g,os.concat([n]),T,.5)};},
    aah:vowel([[730,6,1],[1090,7,.5],[2440,9,.18]],[0],.05,.36,.22),
    choir:vowel([[650,5,1],[1080,6,.45],[2650,8,.14]],[-11,0,9],.16,.42,.45),
    bell(t,f,vel,out){const c=getCtx(),g=c.createGain(),car=c.createOscillator(),mod=c.createOscillator(),mg=c.createGain();g.connect(out);g._out=out;
      car.type='sine';car.frequency.value=f;mod.type='sine';mod.frequency.value=f*3.5;mg.gain.setValueAtTime(f*2.4*vel,t);mg.gain.setTargetAtTime(f*.2,t,.5);
      mod.connect(mg);mg.connect(car.frequency);car.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.34,t+.004);g.gain.setTargetAtTime(0,t+.004,.9);
      [car,mod].forEach(o=>o.start(t));return{stop:T=>release(g,[car,mod],T,.5)};},
    marimba(t,f,vel,out){const c=getCtx(),g=c.createGain(),a=c.createOscillator(),b=c.createOscillator(),bg=c.createGain();g.connect(out);g._out=out;
      a.type='sine';a.frequency.value=f;b.type='sine';b.frequency.value=f*3.98;bg.gain.setValueAtTime(.3,t);bg.gain.setTargetAtTime(0,t,.03);b.connect(bg);bg.connect(g);a.connect(g);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.003);g.gain.setTargetAtTime(0,t+.003,.16);[a,b].forEach(o=>o.start(t));return{stop:T=>release(g,[a,b],T,.12)};},
    whistle(t,f,vel,out){const c=getCtx(),g=c.createGain(),o=c.createOscillator();g.connect(out);g._out=out;o.type='sine';o.frequency.setValueAtTime(f*1.94,t);o.frequency.linearRampToValueAtTime(f*2,t+.06);o.connect(g);
      const n=c.createBufferSource(),buf=c.createBuffer(1,c.sampleRate*.5|0,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=buf;n.loop=true;
      const bp=c.createBiquadFilter(),ng=c.createGain();bp.type='bandpass';bp.frequency.value=f*2;bp.Q.value=4;ng.gain.value=.05;n.connect(bp);bp.connect(ng);ng.connect(g);n.start(t);
      o.start(t);const v=vibrato(c,t,[o],f*2,.012,.18);env(g,t,.04,.3,.9,.3);return{stop:T=>release(g,[o,n,v],T,.1)};},
    chip(t,f,vel,out){const c=getCtx(),g=c.createGain(),o=c.createOscillator();g.connect(out);g._out=out;o.type='square';o.frequency.value=f*2;o.connect(g);o.start(t);
      const v=vibrato(c,t,[o],f*2,.014,.25);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.003);g.gain.setValueAtTime(.22,t+.06);g.gain.linearRampToValueAtTime(.17,t+.08);return{stop:T=>release(g,[o,v],T,.04)};},
    robot(t,f,vel,out){const c=getCtx(),g=c.createGain(),am=c.createGain(),lp=c.createBiquadFilter(),a=c.createOscillator(),b=c.createOscillator(),l=c.createOscillator(),lg=c.createGain();
      g.connect(out);g._out=out;lp.type='lowpass';lp.frequency.value=2400;lp.Q.value=3;a.type='square';b.type='sawtooth';a.frequency.value=f;b.frequency.value=f*1.006;
      a.connect(lp);b.connect(lp);lp.connect(am);am.connect(g);am.gain.value=.5;l.frequency.value=42;lg.gain.value=.5;l.connect(lg);lg.connect(am.gain);
      [a,b,l].forEach(o=>o.start(t));env(g,t,.01,.22,.9,.3);return{stop:T=>release(g,[a,b,l],T,.08)};},
    kazoo(t,f,vel,out){const c=getCtx(),g=c.createGain(),o=c.createOscillator(),bp=c.createBiquadFilter(),bp2=c.createBiquadFilter(),g2=c.createGain();g.connect(out);g._out=out;
      o.type='sawtooth';o.frequency.setValueAtTime(f*.93,t);o.frequency.exponentialRampToValueAtTime(f,t+.07);bp.type='bandpass';bp.frequency.value=1150;bp.Q.value=2.2;bp2.type='bandpass';bp2.frequency.value=2900;bp2.Q.value=5;g2.gain.value=.5;
      o.connect(bp);o.connect(bp2);bp2.connect(g2);bp.connect(g);g2.connect(g);o.start(t);const v=vibrato(c,t,[o],f,.02,.15);env(g,t,.02,.72,.85,.3);return{stop:T=>release(g,[o,v],T,.06)};},
    bass(t,f,vel,out){const c=getCtx(),g=c.createGain(),lp=c.createBiquadFilter(),a=c.createOscillator(),b=c.createOscillator(),bg=c.createGain();g.connect(out);g._out=out;
      lp.type='lowpass';lp.Q.value=6;lp.frequency.setValueAtTime(1400,t);lp.frequency.setTargetAtTime(380,t+.01,.12);a.type='sawtooth';a.frequency.value=f/2;b.type='sine';b.frequency.value=f/4;bg.gain.value=.6;
      a.connect(lp);b.connect(bg);bg.connect(lp);lp.connect(g);[a,b].forEach(o=>o.start(t));env(g,t,.006,.3,.75,.2);return{stop:T=>release(g,[a,b],T,.08)};},
  };

  // ── notes ──
  const NOTE_NAMES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  function scale(){
    // v0.2.177: pentatonic (the 5 notes of a key that never clash), so any key, any order, any chord sounds right over
    // the beat. With no song key set: A minor pentatonic (the same notes as C major pentatonic, so it also fits the
    // C-based synth sounds). With a song key: that key's major or minor pentatonic.
    const on=typeof keyIsActive==='function'&&keyIsActive()&&seqKey!=null;
    const tonic=on?seqKey:9,minor=on?!!seqKeyMinor:true;
    const steps=minor?[0,3,5,7,10,12,15,17]:[0,2,4,7,9,12,14,16];
    let base=60+tonic;if(tonic>6)base-=12;               // keep the middle of the keyboard around middle C
    base+=12*(shop.keysOct||0);
    return steps.map(s=>base+s);
  }
  const N=8;

  // ── shop card (the same ladder card as ALIEN PARTY / SEQUENCER UPGRADES) ──
  const cardEl=document.createElement('div');cardEl.className='drum-card store-ladder-card';cardEl.id='keysCard';
  cardEl.innerHTML=`<div class="drum-card-header"><div class="drum-card-title">BUDDY KEYS</div><div class="drum-card-sub">Play live with your buddies</div></div>
    <div class="drum-buy-btn" id="keysCardBtn"><div class="drum-counter"><div class="drum-counter-num" id="keysCardNum">0</div><div class="drum-counter-lbl" id="keysCardLbl">VOICES</div></div>
    <div class="upgrade-effect"><div class="upgrade-effect-main" id="keysCardMain"></div><div class="upgrade-effect-sub" id="keysCardSub2"></div></div>
    <div class="drum-price" id="keysCardPrice"></div></div>`;
  const sl=$('soundLibCard');if(sl)sl.after(cardEl);
  function nextStep(){const lv=shop.keysLevel||0;if(lv>=KEYS_VOICES.length)return null;
    return lv===0?{cost:keysLadderCost(0),main:'BUDDY KEYS',sub:'Swap your pads for a keyboard your buddies sing on · +×1.2 tap mult'}
      :{cost:keysLadderCost(lv),main:'VOICE: '+KEYS_VOICES[lv].name,sub:'A new voice for your buddies to sing in · +×1.2 tap mult'};}
  function renderCard(){
    if(!shop.keysSeen&&score>=KEYS_REVEAL_AT)shop.keysSeen=true;
    const lv=shop.keysLevel||0;
    // v0.2.309: the tuning script (js/89g) sells the voices now, so this old card is retired for good
    const treeTook=true;
    cardEl.style.display=(!treeTook&&(shop.keysSeen||lv>0))?'':'none';
    $('keysCardNum').textContent=lv;const nx=nextStep(),btn=$('keysCardBtn'),pr=$('keysCardPrice');
    if(!nx){btn.className='drum-buy-btn maxed';$('keysCardMain').textContent='EVERY VOICE';$('keysCardSub2').textContent='All '+KEYS_VOICES.length+' voices · change voice with the arrows above the keys';pr.className='drum-price';pr.textContent='MAX';return;}
    const can=score>=nx.cost;btn.className='drum-buy-btn '+(can?'buyable':'locked');
    $('keysCardMain').textContent=nx.main;$('keysCardSub2').textContent=nx.sub;pr.className='drum-price'+(can?'':' cant-afford');pr.innerHTML=`${jHtml(nx.cost)}`;
  }
  function buy(free){
    const nx=nextStep();if(!nx)return false;
    if(!free){if(score<nx.cost)return false;score-=nx.cost;}const lv=shop.keysLevel||0;shop.keysLevel=lv+1;
    if(typeof playSfxPurchase==='function')playSfxPurchase();if(typeof flashBuy==='function')flashBuy(KEYS_VOICES[lv].color);
    if(lv===0){if(!playKeysUnlockFx())showToast(viewMenuReady()?'BUDDY KEYS unlocked! Switch to them in the VIEW menu.':'BUDDY KEYS unlocked! Tap KEYS above your pads to play.');}
    else{shop.keysVoice=lv;showToast(KEYS_VOICES[lv].name+' voice unlocked! Your buddies sing in it now.');}
    refreshUI();if(typeof renderUI==='function')renderUI();else renderCard();
    if(typeof autoSave==='function')autoSave();
    return true;
  }
  // v0.2.293: the skill tree buys the same ladder through this, so the branch and the shop card can never disagree
  window.buyNextKeyVoice=function(free){const before=shop.keysLevel||0;buy(free);return (shop.keysLevel||0)>before;};
  // ── v0.2.162: the unlock gets its own little show ──
  // The screen dims, eight glowing keys rise one by one with a buddy popping onto each, and every key sings the next
  // note of the scale (default voice) up to a final chord. Then the shop closes and the keyboard is waiting. Tap to skip.
  function playKeysUnlockFx(){
    if(document.getElementById('bkUnlockFx'))return true;
    const wrap=document.createElement('div');wrap.id='bkUnlockFx';
    wrap.innerHTML='<canvas></canvas><div class="bku-t"><b>BUDDY KEYS</b><span>Your buddies sing every note you play</span></div><div class="bku-skip">TAP TO SKIP</div>';
    document.body.appendChild(wrap);
    const cvs=wrap.querySelector('canvas'),g=cvs.getContext('2d'),DPR=Math.min(2,window.devicePixelRatio||1);
    let W=0,H=0;function size(){W=innerWidth;H=innerHeight;cvs.width=W*DPR;cvs.height=H*DPR;cvs.style.width=W+'px';cvs.style.height=H+'px';}size();
    // buddy sprites, drawn once
    const nB=Math.max(1,typeof totalAliens!=='undefined'?totalAliens:1),spr=[];
    for(let i=0;i<N;i++){const c=document.createElement('canvas'),S=96;c.width=c.height=S;const gg=c.getContext('2d');
      try{drawBuddy(gg,S/2,S*.62,S*.62,Object.assign({view:'turn',angle:(i%2?-1:1)*18,lite:true,antenna:1,t:1,noShadow:true},nB>=1&&typeof alienData!=='undefined'&&alienData.length?{idx:i%nB}:{id:'chloe'}));}catch(e){}
      spr.push(c);}
    const STEP=.17,T0=.35,ENDK=T0+N*STEP,DUR=ENDK+1.9,col=KEYS_VOICES[0].color;
    let t0=performance.now(),done=false,raf=0;const played=new Array(N).fill(false);let chord=false;
    const c=getCtx(),sc=scale(),f=k=>440*Math.pow(2,(sc[k]-69)/12);
    function sing(k,len,vel){try{const s=playNote(KEYS_VOICES[0].id,c.currentTime,f(k),vel||1);s.stop(c.currentTime+len);}catch(e){}}
    const ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3),pop=x=>{x=Math.max(0,Math.min(1,x));return x<.6?x/.6*1.15:1.15-.15*(x-.6)/.4;};
    function frame(now){
      if(done)return;const t=(now-t0)/1000;
      g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
      const fadeIn=Math.min(1,t/.3),fadeOut=t>DUR-.45?Math.max(0,(DUR-t)/.45):1;
      g.fillStyle='rgba(6,4,18,'+(.9*fadeIn*fadeOut)+')';g.fillRect(0,0,W,H);
      const kw=Math.min(W*.86,560)/N,kh=Math.min(H*.3,kw*3.4),x0=(W-kw*N)/2,y0=H*.55-kh/2;
      for(let i=0;i<N;i++){
        const ti=T0+i*STEP,p=ease((t-ti)/.35);
        if(t>=ti&&!played[i]){played[i]=true;sing(i,.32,.9);}
        if(p<=0)continue;
        const x=x0+i*kw,lit=Math.max(0,1-(t-ti)/.6),glow=chord?Math.max(0,1-(t-ENDK)/1.2):0,y=y0+(1-p)*kh*.6;
        g.globalAlpha=p*fadeOut;
        g.fillStyle='rgba(157,123,255,'+(.18+.55*Math.max(lit,glow))+')';g.beginPath();g.roundRect?g.roundRect(x+3-6,y-6,kw-6+12,kh+12,14):g.rect(x+3-6,y-6,kw-6+12,kh+12);g.fill();
        const gr=g.createLinearGradient(0,y,0,y+kh);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,lit>0||glow>0?'#e6dcff':'#cfc8e8');
        g.fillStyle=gr;g.beginPath();g.roundRect?g.roundRect(x+3,y,kw-6,kh,10):g.rect(x+3,y,kw-6,kh);g.fill();
        // its buddy pops on and hops on its note
        const bp=pop((t-ti-.08)/.3),hopY=Math.sin(Math.min(1,Math.max(0,(t-ti)/.35))*Math.PI)*kw*.35+(chord?Math.abs(Math.sin((t-ENDK)*9))*kw*.12*glow:0);
        if(bp>0){const s=kw*1.15*bp;g.drawImage(spr[i],x+kw/2-s/2,y-s*.82-hopY,s,s);}
      }
      g.globalAlpha=1;
      if(t>=ENDK&&!chord){chord=true;[0,2,4,7].forEach((k,j)=>setTimeout(()=>sing(k,1.1,.75),j*25));
        wrap.classList.add('title');}
      if(t>=DUR){finish();return;}
      raf=requestAnimationFrame(frame);
    }
    function finish(){
      if(done)return;done=true;cancelAnimationFrame(raf);wrap.classList.add('out');setTimeout(()=>wrap.remove(),300);
      removeEventListener('resize',size);
      // straight to the keyboard
      const desk=document.body.classList.contains('desktop-mode');
      if(!desk&&document.body.classList.contains('store-open')&&typeof closeStore==='function')closeStore();
      setOn(true);
    }
    addEventListener('resize',size);
    wrap.addEventListener('pointerdown',e=>{e.preventDefault();if((performance.now()-t0)>400)finish();});
    raf=requestAnimationFrame(frame);
    return true;
  }
  window.playKeysUnlockFx=playKeysUnlockFx;
  addEP('keysCardBtn',buy);
  window.renderKeysCard=renderCard;window.__keysSyn=SYN;

  // ── game-screen UI ──
  const area=document.querySelector('#gameView .pad-area')||document.querySelector('.pad-area');
  const grid=$('padGrid');
  const root=document.createElement('div');root.id='buddyKeys';root.setAttribute('aria-hidden','true');
  root.innerHTML=`<div class="bk-bar"><button class="bk-arrow" id="bkPrev" aria-label="previous voice"></button><div class="bk-voice" id="bkVoice">STARS</div><button class="bk-arrow r" id="bkNext" aria-label="next voice"></button>
    <div class="bk-oct"><button id="bkOctDn" aria-label="octave down">−</button><span id="bkOct">MID</span><button id="bkOctUp" aria-label="octave up">+</button></div></div><canvas id="bkCanvas"></canvas>`;
  if(area){area.appendChild(root);}
  // PADS | KEYS toggle: sits just above the top-right corner of the pads (or the keyboard), in both modes
  const sw=document.createElement('div');sw.id='keysSwitch';sw.innerHTML='<button type="button" data-m="pads">DRUMS</button><button type="button" data-m="keys">KEYS</button>';
  if(area)area.appendChild(sw);
  // once the sequencer's in: the same DRUMS | KEYS switch sits in its button row, between VIEW and ♪ (js/06 places it)
  const sw2=document.createElement('div');sw2.id='keysSwitchSeq';sw2.className='keys-switch-seq';sw2.setAttribute('role','group');sw2.setAttribute('aria-label','Drums or keys');
  sw2.innerHTML='<button type="button" data-m="pads">DRUMS</button><button type="button" data-m="keys">KEYS</button>';
  const vb=$('vtbViewBtn');if(vb&&vb.parentNode)vb.parentNode.insertBefore(sw2,vb.nextSibling);
  const cv=root.querySelector('canvas'),bar=root.querySelector('.bk-bar');

  function isOn(){return keysOwned()&&!!shop.keysOn;}
  function setOn(on){
    shop.keysOn=!!on&&keysOwned();refreshUI();
    if(typeof fitPadArea==='function')fitPadArea();layout();
    if(typeof autoSave==='function')autoSave();
  }
  sw.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>setOn(b.dataset.m==='keys')));
  sw2.querySelectorAll('button').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();
    // (if the pads were hidden in VIEW, switching shows them again)
    if(typeof padsHidden!=='undefined'&&padsHidden){padsHidden=false;try{_saveViewPrefs();applySeqView();}catch(err){}}
    setOn(b.dataset.m==='keys');}));
  function cycleVoice(d){const n=Math.max(1,shop.keysLevel||1);shop.keysVoice=(((shop.keysVoice||0)+d)%n+n)%n;paintBar();preview();if(typeof autoSave==='function')autoSave();}
  $('bkPrev').addEventListener('click',()=>cycleVoice(-1));$('bkNext').addEventListener('click',()=>cycleVoice(1));
  function setOct(d){shop.keysOct=Math.max(-1,Math.min(1,(shop.keysOct||0)+d));paintBar();sprites=null;if(typeof autoSave==='function')autoSave();}
  $('bkOctDn').addEventListener('click',()=>setOct(-1));$('bkOctUp').addEventListener('click',()=>setOct(1));
  function voice(){const i=Math.min(Math.max(0,shop.keysVoice||0),Math.max(0,(shop.keysLevel||1)-1));return KEYS_VOICES[i];}
  function paintBar(){
    const v=voice(),many=(shop.keysLevel||0)>1;$('bkVoice').textContent=v.name;$('bkVoice').style.color=v.color;
    $('bkPrev').style.visibility=$('bkNext').style.visibility=many?'':'hidden';
    const o=shop.keysOct||0;$('bkOct').textContent=o<0?'LOW':o>0?'HIGH':'MID';$('bkOctDn').disabled=o<=-1;$('bkOctUp').disabled=o>=1;
  }
  function refreshUI(){
    const own=keysOwned(),on=isOn();
    document.body.classList.toggle('keys-owned',own);document.body.classList.toggle('keys-on',on);
    sw.querySelectorAll('button').forEach(b=>b.classList.toggle('on',(b.dataset.m==='keys')===on));root.setAttribute('aria-hidden',on?'false':'true');
    sw2.querySelectorAll('button').forEach(b=>b.classList.toggle('on',(b.dataset.m==='keys')===on));sw2.style.display=own&&viewMenuReady()?'':'none';
    paintBar();placeSwitch();paintViewRows();if(on)start();else stop();
  }
  window.refreshBuddyKeys=refreshUI;

  function placeSwitch(){
    {const show=keysOwned()&&viewMenuReady()?'':'none';if(sw2.style.display!==show)sw2.style.display=show;}
    if(!keysOwned()||!area||!grid){sw.style.display='none';return;}
    const b=document.body.classList;
    if(!b.contains('game-active')||b.contains('daw-wide')||b.contains('pad-edit')||viewMenuReady()){sw.style.display='none';return;}
    sw.style.display='flex';
    const ar=area.getBoundingClientRect(),gr=grid.getBoundingClientRect();
    sw.style.top=Math.round(gr.top-ar.top-(sw.offsetHeight||30)-6)+'px';sw.style.left=Math.round(gr.right-ar.left-(sw.offsetWidth||110))+'px';
  }

  // ── VIEW menu: with Buddy Keys owned, the DRUM PADS row becomes PADS / KEYS (show / hide) and gets two choices
  //    under it, the same way STEP COUNTS has its options ──
  function viewMenuReady(){return typeof drum!=='undefined'&&drum.seqTracks>0&&!!document.getElementById('vtbViewBtn');}
  const vm=$('viewMenu'),padsRow=vm&&vm.querySelector('[data-vm="pads"]');
  const pkRows=[];
  if(padsRow){
    [['pads','DRUM PADS'],['keys','BUDDY KEYS']].reverse().forEach(([k,label])=>{
      const r=document.createElement('button');r.type='button';r.className='vm-row vm-sub';r.setAttribute('data-pk',k);
      r.innerHTML='<span class="vm-check"></span>'+label;padsRow.after(r);pkRows.push(r);
      r.addEventListener('click',()=>{
        if(typeof padsHidden!=='undefined'&&padsHidden){padsHidden=false;try{_saveViewPrefs();applySeqView();}catch(e){}}
        setOn(k==='keys');paintViewRows();
        if(typeof openViewMenu==='function'&&vm.style.display==='flex')openViewMenu();
      });
    });
  }
  function paintViewRows(){
    if(!padsRow)return;const own=keysOwned(),shown=!(typeof padsHidden!=='undefined'&&padsHidden);
    padsRow.lastChild.textContent=own?'PADS / KEYS':'DRUM PADS';
    pkRows.forEach(r=>{const k=r.getAttribute('data-pk'),on=(k==='keys')===isOn();
      r.style.display=own?'':'none';r.classList.toggle('on',on);r.classList.toggle('dim',!shown);r.firstChild.textContent=on?'●':'';});
  }
  if(typeof refreshViewMenu==='function'){const _rvm=refreshViewMenu;refreshViewMenu=function(){_rvm.apply(this,arguments);try{paintViewRows();}catch(e){}};}
  window.paintKeysViewRows=paintViewRows;

  // keyboard box: from the top of the pad grid down to just above the bottom row of pills
  let W=0,H=0,dpr=1,keyTop=0,keyW=0,sprites=null,spriteKey='';
  function layout(){
    if(!isOn()||!area||!grid)return;
    const ar=area.getBoundingClientRect(),gr=grid.getBoundingClientRect();
    let bottom=gr.bottom;const sb=$('soundboardBtn');
    if(sb&&sb.offsetParent!==null&&!document.body.classList.contains('desktop-mode')){const st=sb.getBoundingClientRect().top-10;if(st>bottom)bottom=st;}
    let h=Math.max(bottom-gr.top,170);
    root.style.left=Math.round(gr.left-ar.left)+'px';root.style.top=Math.round(gr.top-ar.top)+'px';root.style.width=Math.round(gr.width)+'px';root.style.height=Math.round(h)+'px';
    const bh=bar.offsetHeight||40,cw=Math.round(gr.width),ch=Math.max(120,Math.round(h-bh-6));
    dpr=Math.min(2,window.devicePixelRatio||1);
    if(cw!==W||ch!==H){W=cw;H=ch;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';}
    keyW=W/N;const bs=Math.min(keyW*1.12,H*.3);keyTop=Math.round(bs*1.3);   // headroom so a hopping buddy keeps its antennas on screen
    const sk=[Math.round(bs),totalAliens,dpr,shop.keysOct||0].join('|');if(sk!==spriteKey){spriteKey=sk;sprites=null;}
  }
  window.addEventListener('resize',()=>{setTimeout(()=>{layout();placeSwitch();},60);});

  // ── buddies: drawn once into sprites, then hop and squash with transforms (cheap on an iPhone 7) ──
  function buddyIdx(i){const n=typeof totalAliens==='number'?totalAliens:0;if(n<=0)return null;return i%n;}
  function makeSprites(){
    const bs=Math.round(Math.min(keyW*1.12,H*.3));sprites=[];
    for(let i=0;i<N;i++){
      const c=document.createElement('canvas'),S=Math.round(bs*1.3);c.width=S*dpr;c.height=S*dpr;const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
      const ang=Math.round((3.5-i)*7);   // they all turn a little toward the middle of the keyboard
      const idx=buddyIdx(i);
      try{drawBuddy(g,S/2,S*.66,bs*.86,Object.assign({view:'turn',angle:ang,lite:true,antenna:1,t:1,noShadow:true},idx==null?{id:'chloe'}:{idx}));}catch(e){}
      sprites.push({c,S});
    }
  }

  // ── play ──
  const held={};          // key index → {voice, n (touches holding it)}
  const hop=new Array(N).fill(-9),notes=[];
  function keyAt(x){return Math.max(0,Math.min(N-1,Math.floor(x/keyW)));}
  function press(i,ev){
    getCtx();const c=getCtx(),t=(typeof padTapTime==='function')?padTapTime(ev):c.currentTime;
    const v=voice(),f=440*Math.pow(2,(scale()[i]-69)/12);
    if(held[i]){held[i].n++;try{held[i].s.stop(t);}catch(e){}}else held[i]={n:1};
    try{held[i].s=playNote(v.id,t,f,1);}catch(e){held[i].s={stop(){}};}
    hop[i]=performance.now()/1000;notes.push({i,t0:hop[i],col:v.color,dx:(Math.random()-.5)*.6});if(notes.length>24)notes.shift();
    window._lastPadHit=performance.now();
    if(typeof addSeqEnergy==='function')addSeqEnergy(SEQ_ENERGY_PER_TAP);
    if(typeof partyPulseOnBeat==='function')partyPulseOnBeat('bk'+i,undefined,1);   // party: each key is its own instrument
    const r=cv.getBoundingClientRect();doTap({x:r.left+(i+.5)*keyW,y:r.top+keyTop,hex:v.color});
    kick();
  }
  function lift(i){const h=held[i];if(!h)return;h.n--;if(h.n<=0){try{h.s.stop(getCtx().currentTime);}catch(e){}delete held[i];kick();}}
  function preview(){const c=getCtx();try{const s=playNote(voice().id,c.currentTime,440*Math.pow(2,(scale()[0]-69)/12),1);s.stop(c.currentTime+.35);}catch(e){}hop[0]=performance.now()/1000;kick();}
  const fingers={};
  function relX(cx){return cx-cv.getBoundingClientRect().left;}
  cv.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault();for(const tc of e.changedTouches){const i=keyAt(relX(tc.clientX));fingers[tc.identifier]=i;press(i,e);}},{passive:false});
  cv.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();for(const tc of e.changedTouches){const i=keyAt(relX(tc.clientX)),was=fingers[tc.identifier];if(was!=null&&i!==was){lift(was);fingers[tc.identifier]=i;press(i,e);}}},{passive:false});
  const endT=e=>{for(const tc of e.changedTouches){const i=fingers[tc.identifier];if(i!=null){lift(i);delete fingers[tc.identifier];}}};
  cv.addEventListener('touchend',endT);cv.addEventListener('touchcancel',endT);
  let mouseKey=null,lastTouch=0;cv.addEventListener('touchstart',()=>{lastTouch=performance.now();},{passive:true});
  cv.addEventListener('mousedown',e=>{if(performance.now()-lastTouch<800)return;mouseKey=keyAt(relX(e.clientX));press(mouseKey,e);});
  cv.addEventListener('mousemove',e=>{if(mouseKey==null)return;const i=keyAt(relX(e.clientX));if(i!==mouseKey){lift(mouseKey);mouseKey=i;press(i,e);}});
  window.addEventListener('mouseup',()=>{if(mouseKey!=null){lift(mouseKey);mouseKey=null;}});
  ['gesturestart','gesturechange','dblclick','selectstart'].forEach(n=>root.addEventListener(n,e=>{if(e.cancelable)e.preventDefault();},{passive:false}));
  // computer keyboard: A S D F G H J K play the 8 keys (only while the keys are showing)
  const KB='asdfghjk',down={};
  window.addEventListener('keydown',e=>{if(!isOn()||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;const tg=e.target;if(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.isContentEditable))return;
    if(typeof overlayUp==='function'&&overlayUp())return;const i=KB.indexOf((e.key||'').toLowerCase());if(i<0)return;e.preventDefault();e.stopImmediatePropagation();if(down[i])return;down[i]=1;press(i,e);},true);
  window.addEventListener('keyup',e=>{const i=KB.indexOf((e.key||'').toLowerCase());if(i<0||!down[i])return;delete down[i];lift(i);},true);

  // ── draw ──
  let raf=0,lastDraw=0,busyUntil=0;
  function kick(){busyUntil=performance.now()/1000+1.6;if(!raf&&isOn())raf=requestAnimationFrame(frame);}
  function start(){layout();kick();}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;Object.keys(held).forEach(lift);}
  function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();}
  function frame(){
    raf=0;if(!isOn())return;
    const b=document.body.classList;if(!b.contains('game-active')||(typeof overlayUp==='function'&&overlayUp())){raf=requestAnimationFrame(frame);return;}
    const now=performance.now()/1000,busy=now<busyUntil;
    // idle: ~20 fps is plenty for slow breathing; busy (keys being played): every frame
    if(!busy&&now-lastDraw<.05){raf=requestAnimationFrame(frame);return;}
    lastDraw=now;if(!W)layout();if(!sprites&&keyW)makeSprites();
    const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const v=voice(),sc=scale(),pad=Math.max(2,keyW*.06),kh=H-keyTop-2;
    for(let i=0;i<N;i++){
      const x=i*keyW+pad/2,w=keyW-pad,on=!!held[i];
      const grd=g.createLinearGradient(0,keyTop,0,keyTop+kh);
      if(on){grd.addColorStop(0,v.color);grd.addColorStop(1,'#1a1030');}else{grd.addColorStop(0,'#f4f1ff');grd.addColorStop(.85,'#cfc8ea');grd.addColorStop(1,'#a59cc8');}
      g.save();if(on){g.shadowColor=v.color;g.shadowBlur=16;}rr(g,x,keyTop+(on?3:0),w,kh-(on?3:0),Math.min(10,w*.22));g.fillStyle=grd;g.fill();g.restore();
      // a soft lip at the top of each key for the buddy to stand on
      g.fillStyle='rgba(255,255,255,.55)';rr(g,x+3,keyTop+(on?5:2),w-6,4,2);g.fill();
      g.fillStyle=on?'#ffffff':'#5a4f86';g.font=`${Math.round(Math.max(14,Math.min(20,keyW*.36)))}px 'Bebas Neue',sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';
      g.fillText(NOTE_NAMES[((sc[i]%12)+12)%12],x+w/2,keyTop+kh-10);
    }
    // buddies
    if(sprites)for(let i=0;i<N;i++){
      const sp=sprites[i];if(!sp)continue;const age=now-hop[i],cx=(i+.5)*keyW,base=keyTop+(held[i]?5:2);
      let lift=0,sx=1,sy=1+.022*Math.sin(now*2.2+i*.9),tilt=0;
      if(age>=0&&age<.42){const p=age/.42;lift=Math.sin(p*Math.PI)*keyTop*.22;
        if(p<.18){const q=p/.18;sx=1+.14*Math.sin(q*Math.PI);sy=1-.14*Math.sin(q*Math.PI);}else{sy*=1+.07*Math.sin((p-.18)/.82*Math.PI);sx*=1-.04*Math.sin((p-.18)/.82*Math.PI);}
        tilt=.12*Math.sin(p*Math.PI*2)*(i<4?1:-1);}
      else if(held[i]){sy*=1+.03*Math.sin(now*14);}   // still singing: a little wobble
      g.save();g.translate(cx,base-lift);g.rotate(tilt);g.scale(sx,sy);g.drawImage(sp.c,-sp.S/2,-sp.S*.98,sp.S,sp.S);g.restore();
    }
    // notes floating up from whoever is singing
    for(let k=notes.length-1;k>=0;k--){const n=notes[k],a=now-n.t0;if(a>1.1){notes.splice(k,1);continue;}
      const p=a/1.1;g.globalAlpha=1-p;g.fillStyle=n.col;g.font=`${Math.round(Math.max(16,keyW*.42))}px sans-serif`;g.textAlign='center';
      g.fillText('♪',(n.i+.5+n.dx*p)*keyW+Math.sin(a*7)*4,keyTop*.3-p*keyTop*.28);g.globalAlpha=1;}
    raf=requestAnimationFrame(frame);
  }
  // keep the box lined up with the pads (their size changes with the sequencer, the tracker, rotation…)
  setInterval(()=>{placeSwitch();if(isOn())layout();},400);
  window.addEventListener('load',()=>{refreshUI();});
  setTimeout(refreshUI,0);
  (window._abLoadHooks=window._abLoadHooks||[]).push(()=>{sprites=null;spriteKey='';refreshUI();});
})();

// ══════════════════════════════════════════════
//  BUDDY KEYS ON THE SKILL TREE (v0.2.293)
//  v0.2.328 (Tyler): BUDDY KEYS sits on the musical branch now, after the SEQUENCER hub, and the keyboard gets an
//  EFFECT RACK (five little effects, one bubble each). The VOICES live on the Quad Sun II side, with the rest of the
//  sounds, because a voice is a sound you found. The prices are the shop's own ladder (keysLadderCost), paid in
//  energy, and every purchase runs buyNextKeyVoice() above, which is the same code the Fusebox card runs.
//  (The nodes are built here rather than in js/20 because the voice names and the price ladder live in this file.)
// ══════════════════════════════════════════════
(function(){
  if(typeof SKILL_TREE_NODES==='undefined'||typeof SKILL_MAP==='undefined'||typeof KEYS_VOICES==='undefined')return;
  let x=430,y=-320;
  for(let n=1;n<=KEYS_VOICES.length;n++){
    const node={
      id:'key_lvl_'+n,
      icon:'🎹',
      name:n===1?'Buddy Keys':('Voice: '+KEYS_VOICES[n-1].name),
      desc:n===1?'Swaps your drum pads for a keyboard your buddies sing on, one key per note. ×1.2 drum multiplier. Paid in energy.'
                :'Adds the '+KEYS_VOICES[n-1].name+' voice. Your buddies sing every note in it, and the drum multiplier climbs ×1.2. Paid in energy.',
      cost:keysLadderCost(n-1),
      // the keyboard itself: after the sequencer. The voices: on the Quad Sun II branch, after its first continent,
      //   trailing up and left along the planet branch so they read as more sounds found there.
      requires:[n===1?'seq_lvl_1':(n===2?'cont_om':('key_lvl_'+(n-1)))],
      x:n===1?430:(-475-96*(n-1)),y:n===1?-320:(-830-96*(n-1)),branch:n===1?'points':'planets',mult:0,gemMult:0,pay:'j',gear:'key'
    };
    SKILL_TREE_NODES.push(node);SKILL_MAP[node.id]=node;
    x+=108;y-=6;
  }

  // ── THE KEYS EFFECT RACK (v0.2.328) ──
  //  Five bubbles straight after BUDDY KEYS, and the thing they switch on is audible: every key note runs through one
  //  shared chain (see keysBus() above), so the keyboard stops being a dry beep and becomes an instrument.
  const RACK=[
    ['kr_reverb', '🏛', 'Reverb', 'A room behind the keyboard: every note rings on for a moment, like playing in a hall.'],
    ['kr_echo',   '📣', 'Echo',   'Each note comes back once, a beat later, like calling into a cave.'],
    ['kr_chorus', '🌊', 'Chorus', 'Thickens every note with a twin that drifts slightly out of tune, so one key sounds like several.'],
    ['kr_filter', '🎚', 'Filter', 'Softens the top off the keyboard: warm and round instead of bright and thin.'],
    ['kr_tremolo','〰', 'Tremolo', 'The volume pulses gently as you hold a note, like a slow wobble in the air.'],
  ];
  let rx=430+108*KEYS_VOICES.length,ry=-320-6*KEYS_VOICES.length;
  RACK.forEach(([id,icon,name,desc],i)=>{
    const node={
      id,icon,name,desc:'Adds '+name.toUpperCase()+' to the keyboard: '+desc+' ×1.2 Alien Gems.',
      cost:[40,60,90,130,180][i],requires:[i===0?'key_lvl_1':RACK[i-1][0]],
      x:rx,y:ry,branch:'points',mult:0,gemMult:1.2
    };
    SKILL_TREE_NODES.push(node);SKILL_MAP[node.id]=node;
    rx+=96;ry+=10;
  });
  if(typeof GEAR_TRAILS!=='undefined')GEAR_TRAILS.push({
    kind:'key',pref:'key_lvl_',max:KEYS_VOICES.length,start:1,parent:'sun_points',card:'keysCard',always:true,
    have:()=>(typeof shop!=='undefined'&&shop.keysLevel)||0
  });
})();

