// ══════════════════════════════════════════════
//  THE FIRST BEAT (v0.2.386)
//  Tyler: people drift off in the first two minutes, because it doesn't sound like music yet. In a normal file:
//    · the SEQUENCER costs FIRST_SEQ_COST (it used to be 5 J, a minute of tapping) and arrives as a whole beat:
//      hi-hat + kick straight away, the snare joins one bar later. Those are tracks 1-3; track 4 is the next to save for.
//    · while that beat is all you have (up to 3 tracks), a tap that is a hair early waits for the next step, so anyone
//      sounds in time. Taps are never pulled further than SNAP seconds, and the pad lights up at once either way.
//      From track 4 on your timing is your own.
//  HARD MODE: a New Game+ / NG++ run (runFile, started from the Cockpit) has none of this: old prices, one track at a time.
// ══════════════════════════════════════════════
(function(){
  const KICK=[0,6,8,14],SNARE=[4,12];
  window.STARTER_KICK=KICK;window.STARTER_SNARE=SNARE;
  const hard=()=>typeof runFile!=='undefined'&&runFile;
  const FIRST_SEQ_COST=600;   // 60 mJ
  if(typeof window.seqTrackCost==='function'){const f=window.seqTrackCost;window.seqTrackCost=function(n){return n===0&&!hard()?FIRST_SEQ_COST:f.apply(this,arguments);};}

  const st=document.createElement('style');st.textContent=`
.seq-layer-row.seq-row-in{animation:seqRowIn .95s cubic-bezier(.2,1.4,.4,1);}
@keyframes seqRowIn{0%{transform:translateX(-26px) scale(.96);opacity:0;filter:brightness(3)}45%{opacity:1;filter:brightness(2)}100%{transform:none;filter:brightness(1)}}`;
  document.head.appendChild(st);

  function join(id,steps){
    drum.seqTracks++;
    addSeqLayer(id,Array.from({length:16},(_,i)=>steps.includes(i)));
    const L=seqLayers[seqLayers.length-1],row=L&&L.stepEls&&L.stepEls[0]&&L.stepEls[0].closest('.seq-layer-row');
    if(row){row.classList.add('seq-row-in');setTimeout(()=>row.classList.remove('seq-row-in'),1000);}
    if(typeof updateSeqAddBtn==='function')updateSeqAddBtn();
    if(typeof fitPadAreaSoon==='function')fitPadAreaSoon();
    if(typeof renderUI==='function')renderUI();if(typeof autoSave==='function')autoSave();
  }
  // reads the real state, so closing the game halfway through the build-up just carries on next time
  let nextAt=0;
  setInterval(()=>{
    try{
      if(typeof drum==='undefined'||hard()||!document.body.classList.contains('game-active'))return;
      if(!(drum.seqTracks>=1&&drum.seqTracks<3)||(shop.partyLevel||0)>0||seqLayers.length<drum.seqTracks||!seqPlaying){nextAt=0;return;}
      const now=performance.now();
      if(drum.seqTracks===1){join('kick',KICK);nextAt=now+16*seqStepMs();return;}
      if(!nextAt)nextAt=now+16*seqStepMs();
      if(now>=nextAt){nextAt=0;join('snare',SNARE);}
    }catch(e){}
  },60);

  // ── taps that land on the beat ──
  const SNAP=.075,used={};
  window.earlySnap=function(t,idx){
    try{
      if(hard()||typeof drum==='undefined'||drum.seqTracks<1||drum.seqTracks>3||!_seqRunning)return t;
      const step=seqStepMs()/1000,next=_seqAudioNext-Math.floor((_seqAudioNext-t)/step)*step;   // the first step at or after t
      const wait=next-t;
      if(!(wait>=0&&wait<=SNAP)||Math.abs((used[idx]||0)-next)<.01)return t;   // (two quick taps on one pad never pile onto one step)
      used[idx]=next;return next;
    }catch(e){return t;}
  };
})();
