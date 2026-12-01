// ══════════════════════════════════════════════════════════════════════════════
//  RETIRING THE SHOP'S HATCH CARD (v0.2.294, trimmed down in v0.2.304)
//
//  v0.2.294 moved hatching out of the Fusebox and added a floating HATCH pill in the top left
//  corner of the game screen. That pill was a mistake: the corner egg (js/83) has been the hatch
//  button since v0.2.199 and already sits in that same corner, so the two landed on top of each
//  other showing the same price. The pill is gone as of v0.2.304.
//
//  What is left here is the one job that was real: the Fusebox's old HATCH ALIEN BUDDY card stays
//  hidden, because the page it lived on is the Explore tree now.
//
//  Hatching is the egg, and only the egg:
//    · #padEgg      the first buddy, on the drum pad screen (js/66)
//    · .cornerEgg   buddies 2 to 99, top left, with its heat lamp (js/83)
//    · the Bunker's incubator, once the first 99 are hatched
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  const $=id=>document.getElementById(id);
  function tick(){
    const card=$('alienBuyBtn');
    if(card&&card.style.display!=='none')card.style.display='none';
  }
  setInterval(tick,400);
  setTimeout(tick,0);
  window.hatchCardRetireTick=tick;
})();
