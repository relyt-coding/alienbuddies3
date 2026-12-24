// ══════════════════════════════════════════════
//  THE FIRST BEAT (v0.2.386)
//  Tyler: people drift off in the first two minutes, because it doesn't sound like music yet. In a normal file:
//    · the SEQUENCER costs FIRST_SEQ_COST (it used to be 5 J, a minute of tapping) and starts with the hi-hat.
//    · v0.2.387 (Tyler: "I don't want multiple tracks to start at the same time, keep them separate and cheaper"): then the
//      KICK, then the SNARE, then the party on top of the full beat (v0.2.388), each its own cheap unlock (prices: EARLY in js/89g). Every track arrives with its
//      part of the beat already in it, so you hear what you just bought.
//    · while that beat is all you have (up to 3 tracks), a tap that is a hair early waits for the next step, so anyone
//      sounds in time. Taps are never pulled further than SNAP seconds, and the pad lights up at once either way.
//      From track 4 on your timing is your own.
//  HARD MODE: a New Game+ / NG++ run (runFile, started from the Cockpit) has none of this: old prices, one track at a time.
// ══════════════════════════════════════════════
(function(){
  const KICK=[0,6,8,14],SNARE=[4,12];
  const hard=()=>typeof runFile!=='undefined'&&runFile;
  const FIRST_SEQ_COST=600;   // 60 mJ
  if(typeof window.seqTrackCost==='function'){const f=window.seqTrackCost;window.seqTrackCost=function(n){return n===0&&!hard()?FIRST_SEQ_COST:f.apply(this,arguments);};}

  const st=document.createElement('style');st.textContent=`
.seq-layer-row.seq-row-in{animation:seqRowIn .95s cubic-bezier(.2,1.4,.4,1);}
@keyframes seqRowIn{0%{transform:translateX(-26px) scale(.96);opacity:0;filter:brightness(3)}45%{opacity:1;filter:brightness(2)}100%{transform:none;filter:brightness(1)}}`;
  document.head.appendChild(st);

  // which sound the next track brings, and the beat already in it (js/16 buySeqTrack): the kick, then the snare. A file that
  //   already has one of them (older saves got the snare first) gets the other. null = the usual empty row.
  window.starterTrack=function(){
    if(hard()||drum.seqTracks>3)return null;
    const has=id=>seqLayers.some(l=>l.soundId===id),k=!has('kick')?['kick',KICK]:!has('snare')?['snare',SNARE]:null;
    return k&&{id:k[0],steps:Array.from({length:16},(_,i)=>k[1].includes(i))};
  };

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
