// ══════════════════════════════════════════════
//  BUDDY PACE (v0.2.390)
//  Tyler: "fixing the buddy wall is pretty important, getting 99 shouldn't take longer than 30 hours max".
//  The old price curve ran away from what anyone can earn: 60 hours of play got you 33-45 buddies, and 99 never came.
//
//  From buddy 8 on, a buddy costs MINUTES OF YOUR OWN SEQUENCER'S INCOME instead of a number off a curve:
//      price = income per second (js/14 seqEarningsPerSec) x wait(n) x skill
//    wait(n)  climbs from about 1.5 to 24 minutes (all 99 add up to about 20 hours)
//    skill    0.7 to 1.3: how your income compares with a typical file that has this many buddies (TYPICAL). Upgrades, party
//             styles and matching levels make every later buddy quicker; skipping them all makes each one 30% slower.
//  The price is worked out ONCE, when a buddy hatches, and then stays put (saved as buddyPrice {n,c}): anything you gain after that
//  (an upgrade, a matching level, tapping) makes the buddy you are saving for arrive sooner. It never drops below the last one.
//  Because it follows income, no mix of upgrades can bring the wall back. Checked with /home/claude/preview/pace.js:
//  never upgrading ~27 h, upgrades only ~21.5 h, typical ~18 h, playing hard ~16.5 h.
//  TYPICAL comes from the same script (t_pace2.py): rerun it if upgrades or matching rewards change.
//  Buddies 1-7 keep their hand-set prices (js/01). Past 99 each one waits a flat 15 minutes.
// ══════════════════════════════════════════════
(function(){
  const FROM=7;                       // alienCost(7) = buddy 8 is the first one priced this way
  // log10 of a typical file's sequencer income (units/s) at [buddies owned]
  const TYPICAL=[[7,6.3],[10,9.7],[13,16.2],[16,21.2],[20,27.4],[25,33.2],[30,38.5],[35,43.8],[40,48.0],[50,57.9],[60,66.7],[70,74.8],[80,83.4],[90,91.9],[98,100.4]];
  const typical=n=>{const T=TYPICAL;if(n<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(n<=T[i][0]){const[a,x]=T[i-1],[b,y]=T[i];return x+(y-x)*(n-a)/(b-a);}return T[T.length-1][1];};
  const wait=n=>n>98?900:60*(1.5+22*Math.pow(Math.max(0,n-8)/90,.8));
  const skill=(n,inc)=>{const L=Math.log10(Math.max(1,inc)),t=typical(n);return L<t?.9+.4*Math.min(1,(1-L/t)/.5):Math.max(.7,.9-.07*(L-t));};
  const old=window.alienCost;
  let loading=false;
  window.buddyPrice=null;             // {n: buddies owned when it was set, c: the price}
  window.alienCost=function(n){
    if(n<FROM||typeof totalAliens!=='number'||typeof drum==='undefined'||!drum||drum.seqTracks<1)return old(n);
    const P=window.buddyPrice;
    if(P&&P.n===totalAliens&&n<=totalAliens)return P.c;
    if(n>totalAliens)return Math.round(Math.pow(10,typical(n))*wait(n));   // a look ahead (incubator prices): a typical file's price
    const inc=seqEarningsPerSec(),floor=P&&P.n<totalAliens?P.c:0;
    let c=Math.max(1000,floor,inc*wait(totalAliens)*skill(totalAliens,inc));
    if(!isFinite(c))c=1e300;
    {const p=Math.pow(10,Math.floor(Math.log10(c))-2);c=Math.ceil(c/p)*p;}   // three clean digits
    if(!loading)window.buddyPrice={n:totalAliens,c};
    return c;
  };
  if(typeof window.loadFromSave==='function'){const f=window.loadFromSave;window.loadFromSave=function(data){
    loading=true;window.buddyPrice=null;
    try{return f.apply(this,arguments);}
    finally{loading=false;const b=data&&data.buddyPrice;window.buddyPrice=b&&b.n===totalAliens&&isFinite(b.c)&&b.c>0?{n:b.n,c:+b.c}:null;}};}
  window.__buddyPace={wait,skill,typical};
})();
