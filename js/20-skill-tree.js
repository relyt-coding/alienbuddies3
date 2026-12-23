
// ══════════════════════════════════════════════
//  ALIEN GEMS + SKILL TREE
// ══════════════════════════════════════════════

// ── State ──
let alienGems = 0;
let skillTreeUnlocked = false;
let unlockedSkills = {}; // {skillId: true}
let gemInterval = null;
const GEM_UNLOCK_COST = 25; // costs 25 Alien Gems to Explore the Galaxies (was 50; originally 2.6e25 points)
const BASE_GEMS_PER_ALIEN_PER_MIN = 1;

// ── Key packs: every key is a major key + its relative minor (same notes). C major / A minor are free with the KEY hub.
// Packs go outward around the circle of fifths: the first ones change just one note from C major, the last ones change five.
// majors = relative-major roots (0 = C ... 11 = B)
const KEY_PACKS=[
  {majors:[7], label:'G / E min',            long:'G major and E minor',                     why:'1 sharp (F♯), just one note away from C major.'},
  {majors:[5], label:'F / D min',            long:'F major and D minor',                     why:'1 flat (B♭), just one note away from C major.'},
  {majors:[2], label:'D / B min',            long:'D major and B minor',                     why:'2 sharps (F♯, C♯).'},
  {majors:[10],label:'B♭ / G min',           long:'B♭ major and G minor',                    why:'2 flats (B♭, E♭).'},
  {majors:[9,4],label:'A / F♯ min · E / C♯ min',long:'A major, F♯ minor, E major and C♯ minor', why:'3 and 4 sharps: bright guitar keys.'},
  {majors:[3,8],label:'E♭ / C min · A♭ / F min',long:'E♭ major, C minor, A♭ major and F minor', why:'3 and 4 flats: warm, darker keys.'},
  {majors:[11,6],label:'B / G♯ min · F♯ / D♯ min',long:'B major, G♯ minor, F♯ major and D♯ minor',why:'5 and 6 sharps: the far side of the circle of fifths.'},
  {majors:[1], label:'D♭ / B♭ min',          long:'D♭ major and B♭ minor',                   why:'5 flats: the very last stop on the circle.'},
];
function musicHas(id){return !!(typeof unlockedSkills!=='undefined'&&unlockedSkills&&unlockedSkills[id]);}
// can this key be picked yet?
function keyUnlocked(root,minor){
  if(!musicHas('mt_key')||root==null)return false;
  const R=relMajorRoot(root,minor);
  if(R===0)return true;
  const i=KEY_PACKS.findIndex(p=>p.majors.includes(R));
  return i>=0&&musicHas('mt_keys'+(i+1));
}
function pianoRollLayers(){if(!musicHas('mt_piano'))return 0;let n=1;for(let L=2;L<=6;L++)if(musicHas('mt_piano'+L))n=L;return n;}

// ── Musical Toolkit nodes (built here so the positions can be laid out along the branch) ──
// The branch runs up and to the right from Tuning Fork. ax/ay = one step along the branch, px/py = sideways.
const MUSIC_TREE_NODES=(function(){
  const ax=Math.SQRT1_2,ay=-Math.SQRT1_2,px=Math.SQRT1_2,py=Math.SQRT1_2;
  const along=(o,d)=>({x:Math.round(o.x+ax*d),y:Math.round(o.y+ay*d)});
  const side=(o,d)=>({x:Math.round(o.x+px*d),y:Math.round(o.y+py*d)});
  const polar=(o,deg,r)=>({x:Math.round(o.x+Math.cos(deg*Math.PI/180)*r),y:Math.round(o.y+Math.sin(deg*Math.PI/180)*r)});
  // angle measured from the branch: 0 = sideways (+), 90 = forward along the branch, 180 = sideways (−), 270 = back
  const rel=(o,deg,r)=>{const a=deg*Math.PI/180,c=Math.cos(a)*r,sn=Math.sin(a)*r;return{x:Math.round(o.x+px*c+ax*sn),y:Math.round(o.y+py*c+ay*sn)};};
  const N=[];
  const hub=(id,icon,name,desc,fact,cost,req,pos,extra)=>{N.push(Object.assign({id,icon,name,desc,fact,cost,requires:[req],x:pos.x,y:pos.y,branch:'points',mult:0,gemMult:1.5,hub:true},extra||{}));return pos;};
  const br=(id,icon,name,desc,cost,req,pos,extra)=>{N.push(Object.assign({id,icon,name,desc,cost,requires:[req],x:pos.x,y:pos.y,branch:'points',mult:0,gemMult:1.2},extra||{}));return pos;};
  const fork={x:340,y:-300};

  // ── THE DRUM PAD HUB + ITS PADS (v0.2.291, re-parented v0.2.328) ──
  //  Tyler's order: Quad Sun I → DRUM PAD (the big hub bubble) → 2nd Pad → … → 8th Pad. The reading cards are a
  //  little side trail off the hub, so they never sit between the sun and your first pad.
  //  Same prices the Fusebox card used (PAD_COSTS), paid in ENERGY: each one runs buyNextPad(), so the drum multiplier,
  //  the default sound and the pad grid all behave exactly as they did in the shop.
  const PAD_NODE_NAMES=['','','2nd Pad','3rd Pad','4th Pad','5th Pad','6th Pad','7th Pad','8th Pad'];
  br('pad_what','🟪','Drum Pad','What a drum pad actually is: a rubber square that answers your tap with a sound. ×1.2 Alien Gems.',140,'pad_kit',rel(fork,180,220),
    {card:'cd_what',fact:'A drum pad is a square of rubber you hit with your finger, and a drum sound comes out. There is no drum skin and no stick: just a pad that listens for your tap and answers with a sound.'});
  br('pad_hard','✨','The Spark Inside','How a pad knows how hard you hit it: a thin disc that turns a tap into a tiny spark of electricity. ×1.2 Alien Gems.',220,'pad_what',rel(fork,165,320),
    {card:'cd_hard',fact:'Under every pad sits a thin disc of brass with a layer of crystal-like ceramic on it. Squeeze the ceramic and it makes a tiny spark of electricity, and the harder the tap the bigger the spark. The machine measures the spark and plays the sound at that strength.'});
  const pad_kit=br('pad_kit','🔲','Drum Pad','Your drum. Every pad you add hangs off this bubble: one more sound under your hands, and ×1.2 to your drum multiplier for each. ×1.2 Alien Gems.',300,
    'sun_points',rel(fork,150,410),{hub:true,
      card:'cd_kit',fact:'Real pad controllers put their pads in a square of four by four, because that is how many different sounds two hands can reach without looking. One small square holds a whole drum kit.'});

  let padPos=side(pad_kit,128);
  for(let n=2;n<=8;n++){
    const id='pad_lvl_'+n;
    br(id,'🥁',PAD_NODE_NAMES[n],'Builds '+PAD_NODE_NAMES[n].toLowerCase()+' on your drum: one more sound you can hit. Each pad adds ×1.2 to your drum multiplier. Paid in energy.',PAD_COSTS[n-1],n===2?'pad_kit':('pad_lvl_'+(n-1)),padPos,
      {pay:'j',gear:'pad',gemMult:0,fixedCost:true});
    padPos=side(padPos,104);
  }

  // ── THE SEQUENCER HUB (v0.2.292, hub v0.2.328) ──
  //  Back at DRUM PAD the loop grows: the sequencer first, then its tracks on one trail and its features on another.
  //  Track 1 is the sequencer itself, so buying it runs the same boot-up the shop card ran (starter beat, animation, sound).
  let seqPos=along(pad_kit,120);
  for(let n=1;n<=MAX_SEQ_TRACKS;n++){
    const id='seq_lvl_'+n;
    br(id,'🎛',n===1?'Sequencer':('Track '+n),
      n===1?'Builds the SEQUENCER: a loop of 16 steps that plays itself, and every step makes energy. Paid in energy.'
           :'Adds sequencer track '+n+': one more sound in the same loop. Your drum multiplier goes up ×1.2. Paid in energy.',
      seqTrackCost(n-1),n===1?'pad_kit':('seq_lvl_'+(n-1)),seqPos,
      {pay:'j',gear:'seq',gemMult:0,fixedCost:true,hub:n===1});
    seqPos=along(seqPos,112);
  }

  // EFFECTS — Reverb / Echo (+ Ping-Pong) on one side, a chain of sound-shaping effects on the other
  const fx=hub('mt_effects','🌀','Effects','Opens the world of audio effects. Unlock Reverb, Echo and a whole chain of sound-shaping effects from here. Effects work on sequencer tracks and piano roll layers. ×1.5 Alien Gems, ×1.5 points.',
    'Effects (FX) change a sound after it is made. Reverb and echo are "time-based" effects: they add copies of the sound that arrive a little later, so it feels like it is happening in a real space.',
    600,'neural_tap_1',along(fork,520),{mult:1.5});
  br('mt_reverb','🏛','Reverb','Unlocks REVERB in the EFFECTS window: room, hall and cathedral spaces. ×1.2 Alien Gems.',400,'mt_effects',rel(fx,205,185),
    {fact:'Reverb is the wash of thousands of tiny reflections bouncing off walls. A cathedral can ring for 5+ seconds.'});
  const echo=br('mt_echo','📣','Echo','Unlocks ECHO in the EFFECTS window: repeats that lock to the beat. ×1.2 Alien Gems.',400,'mt_effects',rel(fx,150,185),
    {fact:'Echo (also called delay) repeats a sound in time with the beat. Dub producers in 1970s Jamaica turned it into an instrument of its own.'});
  br('mt_pingpong','🏓','Ping-Pong','Adds PING-PONG to Echo: each repeat bounces between the left and right speaker. ×1.2 Alien Gems.',800,'mt_echo',rel(echo,165,140),
    {fact:'Ping-pong delay bounces each echo between the left and right speakers. It sounds best on headphones.'});
  const FX_CHAIN=[
    ['mt_filter','🎚','Filter','Unlocks FILTER: low-pass, high-pass and band-pass with a cutoff knob. ×1.2 Alien Gems.',700,
      'A low-pass filter lets low sounds through and cuts the highs. Slowly opening one up is the classic way DJs build tension before a drop.'],
    ['mt_distortion','🔥','Distortion','Unlocks DISTORTION: grit and crunch, great on bass and kicks. ×1.2 Alien Gems.',900,
      'Distorted guitar started with damaged amps and torn speakers in the 1950s. Players loved the sound, so pedals were built to do it on purpose.'],
    ['mt_chorus','🌊','Chorus','Unlocks CHORUS: makes one sound feel wide, like several playing at once. ×1.2 Alien Gems.',1200,
      'Chorus copies a sound and wobbles the copy\'s timing a tiny bit. Roland\'s Juno synths had it built in, and it became part of their famous 80s sound.'],
    ['mt_bitcrusher','👾','Bitcrusher','Unlocks BITCRUSH: crunchy 8-bit, lo-fi video game sound. ×1.2 Alien Gems.',1600,
      'Bit depth is how many steps a sound wave can use. The E-mu SP-1200 sampler only had 12 bits, which is a big part of classic 90s hip-hop grit.'],
    ['mt_flanger','✈','Flanger','Unlocks FLANGER: a sweeping jet-plane whoosh. ×1.2 Alien Gems.',2200,
      'Flanging was first made with two tape machines: pressing a finger on the rim (the flange) of one reel slowed it down for a sweeping whoosh.'],
    ['mt_phaser','🌀','Phaser','Unlocks PHASER: a swirly, spacey sweep. ×1.2 Alien Gems.',3000,
      'Phasers took off in the 1970s. The swooshing sweep on funk guitar and space-rock keyboards is very often a phaser.'],
    ['mt_tremolo','〰','Tremolo','Unlocks TREMOLO: the volume pulses in time with the beat. ×1.2 Alien Gems.',4000,
      'Tremolo is a volume wobble. Lots of guitar amps from the 1950s and 60s had it built in.'],
  ];
  let fprev='mt_effects',fpos=rel(fx,15,185);
  FX_CHAIN.forEach(([id,icon,name,desc,cost,fact],i)=>{
    if(i>0)fpos=along(side(fpos,128),i%2?-42:42);
    br(id,icon,name,desc,cost,fprev,fpos,{fact});
    fprev=id;
  });

  // KEY
  const key=hub('mt_key','🎼','Key','Unlocks the KEY button. Melodic sounds (bass, synths, bells, marimba…) now play in key: C major. Unlock more keys from here. ×1.5 Alien Gems, ×1.5 points.',
    'A key is the set of notes a song is built from. Every major key has a "relative minor" that uses the exact same 7 notes: C major and A minor share every note, they just feel at home on a different one.',
    1800,'mt_effects',along(fx,400),{mult:1.5});
  // 8 key packs, closest keys first (each pack = major keys + their relative minors, by how many notes they share with C major)
  KEY_PACKS.forEach((pk,i)=>{
    const ang=[5,185,35,215,65,245,95,275][i];
    br('mt_keys'+(i+1),'🎹',pk.label,'Unlocks '+pk.long+'. '+pk.why+' ×1.2 Alien Gems.',500+i*100,'mt_key',polar(key,ang,210));
  });

  // PIANO ROLL
  const pr=hub('mt_piano','🎹','Piano Roll','Unlocks the ROLL button: write melodies and chords with real notes on a grid that lines up with the sequencer steps. Comes with 4 instruments that hold for the whole note (Synth Bass, Keys, Warm Pad, Lead). Up to 7 notes at once. ×1.5 Alien Gems.',
    'The name comes from player pianos: they read songs from long rolls of paper with holes punched in them, one hole per note. Music software still draws notes the same way.',
    5400,'mt_key',along(key,480));
  let prev='mt_piano',pos=pr;
  for(let L=2;L<=6;L++){
    pos=side(pos,L===2?160:115);
    br('mt_piano'+L,'🎼','Roll Layer '+L,'Adds piano roll layer '+L+': one more instrument with its own melody. The ROLL button then asks which layer to show. ×1.2 Alien Gems.',1500+(L-2)*500,prev,pos,
      {fact:L===2?'A melody needs something under it: most songs layer a bassline, chords and a lead, each on its own instrument.':undefined});
    prev='mt_piano'+L;
  }

  // GROOVE
  const gr=hub('mt_groove','🥁','Groove','The rhythm hub: unlock Velocity from here. (Longer loops — 32 / 64 steps — are in the store, under the Sequencer.) ×1.5 Alien Gems.',
    'Groove is the feel that makes music move: tiny differences in timing and loudness between notes. Two drummers can play the same pattern and sound totally different because of it.',
    16200,'mt_piano',along(pr,420),{mult:1.5,seqBoost:1.5});
  br('mt_velocity','📶','Velocity','Unlocks the VELOCITY button: set how hard each step and each piano roll note hits. ×1.2 Alien Gems.',6000,'mt_groove',side(gr,-170),
    {fact:'Velocity comes from MIDI keyboards: it measures how fast a key is pressed, which is why harder hits play louder.'});
  // (32 / 64 steps moved to the store, under the Sequencer — this spot just anchors Mastering)
  const s32=side(gr,170);

  // MASTERING — mixing tools for each track, plus EQ / compression on the whole song (the MASTER channel)
  const ms=hub('mt_mastering','💽','Mastering','Opens the mixing and mastering tools: EQ, Compression, Panning and Sidechain. EQ and Compression also work on the MASTER channel (the whole song). ×1.5 Alien Gems, ×1.5 points.',
    'Mixing is balancing every track against the others. Mastering is the final polish on the whole song, so it sounds good everywhere, from phone speakers to club systems.',
    24000,'mt_groove',side(s32,380),{mult:1.5});
  br('mt_eq','📊','EQ','Unlocks EQ: turn the lows, mids and highs of a track (or the whole song) up or down. ×1.2 Alien Gems.',9000,'mt_mastering',rel(ms,-60,210),
    {fact:'EQ (equalization) turns certain frequencies up or down. Cutting a little low end from everything except the kick and bass is one of the oldest mixing tricks.'});
  br('mt_compression','🗜','Compression','Unlocks COMPRESSION: evens out loud and quiet moments so a track sits steady and punchy. ×1.2 Alien Gems.',10000,'mt_mastering',rel(ms,-15,210),
    {fact:'A compressor turns down the loudest moments so quiet and loud parts sit closer together. Almost every song on the radio uses it.'});
  br('mt_panning','↔','Panning','Unlocks PAN and AUTO-PAN: place a track left or right, or let it bounce between the speakers. ×1.2 Alien Gems.',11000,'mt_mastering',rel(ms,30,210),
    {fact:'Panning places a sound between the left and right speakers. Some early stereo mixes put the whole band on one side and the singer on the other.'});
  br('mt_sidechain','💓','Sidechain','Unlocks SIDECHAIN: a track ducks out of the way every time a kick hits, for that pumping dance-music feel. ×1.2 Alien Gems.',12000,'mt_mastering',rel(ms,75,210),
    {fact:'Sidechain makes other sounds duck every time the kick hits, creating the "pumping" feel of dance music. Stardust\'s "Music Sounds Better With You" (1998) made it famous.'});

  // ARRANGEMENT
  const ar=hub('mt_arrangement','🎬','Arrangement','The art of building a whole track out of patterns, and the road to Vocals. (The Arrangement and Song tabs are unlocked in the store, under the Sequencer.) ×1.5 Alien Gems.',
    'Arrangement is deciding what plays when: intro, verse, chorus, drop, outro. Most pop songs reuse only a handful of patterns, just in a smart order.',
    48600,'mt_groove',along(gr,420),{mult:2});

  // VOCALS — record your own voice on layers, then arrange the takes on the song timeline
  const vx=hub('mt_vocals','🎤','Vocals','Unlocks the VOX button: record your voice with your phone\'s or computer\'s mic (or one you plug in) on 2 vocal layers. Drag, trim, split and copy takes anywhere on the song. Every layer has its own effects rack, and vocal effects (Autotune, Voice Changer, Harmonizer, Vocoder) unlock from here. ×1.5 Alien Gems, ×1.5 points.',
    'Multitrack recording puts every part on its own track, so each one can be redone or changed later. Guitarist Les Paul pioneered it in the 1940s and 50s, stacking his guitar and Mary Ford\'s voice again and again on modified tape machines.',
    64800,'mt_arrangement',along(ar,430),{mult:1.5});
  const v4=br('mt_vox4','🎙','Backing Vocals','2 more vocal layers (4 in total): harmonies, ad-libs and doubles. ×1.2 Alien Gems.',18000,'mt_vocals',side(vx,170),
    {fact:'Double-tracking means singing the same part twice on two tracks: the tiny differences make a voice sound bigger. The Beatles did it so often that Abbey Road engineers invented ADT (artificial double tracking) in 1966 to fake it.'});
  const v7=br('mt_vox7','🎶','Vocal Stack','3 more vocal layers (7 in total). ×1.2 Alien Gems.',24000,'mt_vox4',side(v4,130),
    {fact:'Stacking means recording the same line many times and layering the takes. Big pop choruses often hide 10 or more vocal takes behind the lead.'});
  br('mt_vox10','👥','Choir','3 more vocal layers (10 in total): enough to be your own choir. ×1.2 Alien Gems.',32000,'mt_vox7',side(v7,130),
    {fact:'A classic choir has four parts: soprano, alto, tenor and bass (SATB). With 10 layers you can sing all four and still double them.'});
  // MULTIPLE TAKES → MICROFADE EDITS (recording tools, after Vocals)
  br('mt_takes','🔁','Multiple Takes','Unlocks LOOP recording and take folders: record a part again and again, then pick your best take with ◀ ▶. ×1.2 Alien Gems.',26000,'mt_vocals',rel(vx,30,330),
    {fact:'Comping (from "compiling") means recording several takes and stitching the best moments together. Most lead vocals you hear are comped from many passes.'});
  br('mt_fades','◢','Microfade Edits','Unlocks FADE IN / FADE OUT on every take (every cut already gets a click-free 2 ms fade). ×1.2 Alien Gems.',30000,'mt_takes',rel(vx,38,480),
    {fact:'Cutting audio in the middle of a wave makes a click. Engineers add tiny fades of a few milliseconds to every edit so nobody hears the joins.'});
  // VOCAL CHOPS (the next big section: slice takes into playable sounds)
  const ch=hub('mt_chops','✂','Vocal Chops','Unlocks ✂ CHOP: slice any vocal take into chops that play on your drum pads and sequencer tracks, like any other sound. Chop bank: 8 slots. ×1.5 Alien Gems, ×1.5 points.',
    'Chopping means slicing a recording into short pieces and playing them back in a new order. Vocal chops are all over house, hip-hop and future bass.',
    80000,'mt_vocals',along(vx,470),{mult:1.5});
  br('mt_chopauto','✨','Auto Slice','Adds ✨ AUTO to the chop editor: it cuts exactly where each syllable starts. ×1.2 Alien Gems.',26000,'mt_chops',rel(ch,20,190),
    {fact:'A transient is the sharp start of a sound, like a consonant or a drum hit. Samplers look for them to cut a recording right where each syllable begins.'});
  br('mt_choptricks','⏪','Chop Tricks','Unlocks REVERSE, PITCH and CHOKE for each chop in the chop bank. ×1.2 Alien Gems.',30000,'mt_chops',rel(ch,160,190),
    {fact:'Backwards vocals are an old studio trick: The Beatles ended "Rain" (1966) with a vocal played in reverse.'});
  br('mt_chopkeys','🎹','Chop Keys','Chops with a clear note become piano roll instruments, and they follow the song KEY like other melodic sounds. ×1.2 Alien Gems.',40000,'mt_chops',rel(ch,65,200),
    {fact:'Playing one recorded sound across a whole keyboard is how early samplers like the Fairlight CMI turned a single voice into a choir.'});
  br('mt_chopbank','🗃','Bigger Chop Bank','The chop bank grows from 8 to 24 slots. ×1.2 Alien Gems.',34000,'mt_chops',rel(ch,115,200),
    {fact:'Akai\'s MPC samplers put 16 pads under your fingers, and that 4×4 grid became the classic way to play chops.'});
  // MIDI KEYBOARD (Piano Roll upgrade)
  br('mt_midi','🎛','MIDI Keyboard','Plug in a MIDI keyboard: play the piano roll\'s instruments with velocity and the sustain pedal, and record straight into the roll while the sequencer plays. Works in Chrome / Edge (computers) and Chrome on Android. ×1.2 Alien Gems.',3000,'mt_piano',side(pr,-170),
    {fact:'MIDI (1983) lets instruments from any brand talk to each other. The same 5-pin standard still works today, now mostly over USB.'});
  // AUTOMATION (late upgrade off Effects)
  br('mt_automation','📈','Automation','Unlocks the AUTO button: draw how volume, filter, reverb, echo and pan change over the song on any track, roll layer, vocal layer or the master. ×1.2 Alien Gems.',150000,'mt_effects',rel(fx,300,230),
    {fact:'Automation lets settings move by themselves during a song, like a filter slowly opening before the drop. Big mixing desks of the late 1970s added motorized faders that could replay every move.'});

  // VOCAL EFFECTS (other side of the Vocals hub)
  const at=br('mt_autotune','🎯','Autotune','Unlocks AUTOTUNE for vocal layers: snaps your singing to the notes of the song key. Slow it down to sound natural, or set it to instant for the robotic pop sound. ×1.2 Alien Gems.',22000,'mt_vocals',side(vx,-170),
    {fact:'Auto-Tune was invented by Andy Hildebrand, an engineer who used the same math to read oil-field seismic data. Cher\'s "Believe" (1998) made its instant, robotic setting famous.'});
  br('mt_harmonizer','🎼','Harmonizer','Unlocks HARMONIZER: adds a second voice singing a 3rd, 5th or octave away, always in key. ×1.2 Alien Gems.',30000,'mt_autotune',side(at,-130),
    {fact:'Eventide\'s H910 Harmonizer (1975) was one of the first digital pitch shifters. Studios used it to thicken voices and to make new harmonies from a single take.'});
  br('mt_voicefx','🎭','Voice Changer','Unlocks the VOICE CHANGER: Alien, Chipmunk, Giant and Robot voices, or set the pitch and "throat size" yourself. ×1.2 Alien Gems.',20000,'mt_vocals',rel(vx,60,190),
    {fact:'Formants are the resonances of your throat and mouth: they make a voice sound like you. Shift them up and a voice sounds tiny, shift them down and it sounds huge, even at the same pitch.'});
  br('mt_vocoder','🤖','Vocoder','Unlocks the VOCODER: your voice shapes a synth, so it sings the notes of a piano roll layer (or a drone in the song key). ×1.2 Alien Gems.',36000,'mt_vocals',rel(vx,120,190),
    {fact:'The vocoder was invented at Bell Labs in the 1930s by Homer Dudley, to squeeze speech down phone lines. Decades later, bands like Kraftwerk made it sing.'});
  return N;
})();

// ── Planets Timbra (wood), Alloy (steel), 808 and Zephyr (woodwinds): planet → 5 continents → a trail of 5 sounds each (sounds: js/03b, js/03c).
// The x/y here are only a simple fallback: js/62-tree-layout.js grows every planet system into its final shape.
const PLANET_TREE_2=(function(){
  const N=[],D=Math.PI/180;
  function planet(p){
    N.push({id:p.id,icon:p.icon,name:p.name,desc:p.desc,cost:p.cost,requires:[p.req],x:p.x,y:p.y,branch:'planets',mult:1.5});
    p.conts.forEach((c,i)=>{
      const a=(p.head+(i-(p.conts.length-1)/2)*36)*D,cx=Math.round(p.x+Math.cos(a)*240),cy=Math.round(p.y+Math.sin(a)*240);
      N.push({id:'cont_'+c.key,icon:c.icon,name:'Continent: '+c.name,desc:c.desc,fact:c.fact,cost:p.contCost,requires:[p.id],x:cx,y:cy,branch:'planets',mult:1.5,sounds:c.snd.map(s=>s[0])});
      let prev='cont_'+c.key;
      c.snd.forEach(([sid,name,desc],j)=>{
        N.push({id:'snd_'+sid,icon:c.icon,name,desc,cost:p.sndCost,requires:[prev],x:Math.round(cx+Math.cos(a)*100*(j+1)),y:Math.round(cy+Math.sin(a)*100*(j+1)),branch:'planets',mult:1.5,soundUnlock:sid});
        prev='snd_'+sid;
      });
    });
  }
  planet({id:'planet_timbra',icon:'🌳',name:'Planet Timbra',req:'planet_hyphae',x:-1500,y:-500,head:-150,cost:800,contCost:400,sndCost:110,
    desc:'A forest world where every tree is an instrument. Unlocks 5 continents of wooden sound.',
    conts:[
      {key:'rosewood',icon:'🌹',name:'Rosewood',desc:'Marimbas and xylophones carved from hard rosewood. 5 sounds.',
       fact:'Concert marimba bars are usually rosewood. The tube hanging under each bar is cut to that bar\'s note, so the sound rings longer and louder.',
       snd:[['rw_marimba','Warm Marimba','A deep, mellow marimba note from a soft yarn mallet.'],
            ['rw_xylo','Xylophone','A bright, dry xylophone note. Its name is Greek for "wood sound".'],
            ['rw_balafon','Balafon','A West African marimba: gourds under the bars add a buzzy rattle to every note.'],
            ['rw_bass','Bass Marimba','A big low marimba bar with a long, round ring.'],
            ['rw_roll','Marimba Roll','Two mallets trading fast hits on one bar, the way marimba players hold a long note.']]},
      {key:'bamboo',icon:'🎋',name:'Bamboo',desc:'Hollow bamboo you tap, shake, stamp and tip over. 5 sounds.',
       fact:'An angklung group from Indonesia gives each player just one or two notes. Shaking them at the right moments, the group plays whole songs together, like a hand-bell choir.',
       snd:[['bm_tick','Bamboo Tick','A dry, hollow tick on a bamboo tube.'],
            ['bm_angklung','Angklung','A shaken frame of bamboo tubes tuned in octaves.'],
            ['bm_stamp','Stamp Tube','A bamboo tube stamped on the ground: a round, hollow "pung".'],
            ['bm_chimes','Bamboo Chimes','Hollow bamboo chimes clacking together in the breeze.'],
            ['bm_rain','Rain Stick','Pebbles trickling down through a rain stick.']]},
      {key:'oak',icon:'🌰',name:'Oak',desc:'Big wooden drums: slit drums, cajón and temple blocks. 5 sounds.',
       fact:'The cajón comes from Peru, where it began as a simple wooden box to sit on and slap. Hit the middle for a deep bass, the top edge for a sharp snap.',
       snd:[['ok_slit','Slit Drum','A hollow log with a slit cut in the top; each side of the slit plays its own note.'],
            ['ok_cajonbass','Cajón Bass','A slap in the middle of the cajón: a deep, boomy bass.'],
            ['ok_cajonslap','Cajón Slap','A slap on the cajón\'s top edge, where wires inside add a snare-like snap.'],
            ['ok_temple','Temple Block','A round, carved temple block: a bright, hollow knock.'],
            ['ok_thump','Oak Thump','A heavy wooden kick, like stomping on a big oak stage.']]},
      {key:'ebony',icon:'🥢',name:'Ebony',desc:'Little hardwood hand percussion: clicks, clacks and scrapes. 5 sounds.',
       fact:'Claves play the clave rhythm, a pattern of five hits that holds Cuban son and salsa together.',
       snd:[['eb_claves','Claves','Two hardwood sticks clicked together.'],
            ['eb_castanets','Castanets','Two wooden shells clacked together in the palm: a quick triple clack.'],
            ['eb_guiro','Güiro','A ridged gourd scraped with a stick: zzzip!'],
            ['eb_slap','Slapstick','Two wooden boards slapped shut, like a whip crack.'],
            ['eb_tok','Wood Tok','A tiny, high woodblock tok.']]},
      {key:'cedar',icon:'🌲',name:'Cedar',desc:'Wooden flutes, pipes and long drones. 5 sounds.',
       fact:'Many Native American flutes are carved from cedar. They have two chambers: a block on top steers your breath out of the first one and across a sharp edge into the second.',
       snd:[['cd_flute','Cedar Flute','A soft, breathy cedar flute with a gentle vibrato.'],
            ['cd_panpipe','Pan Pipe','A puff of air across the top of a pipe.'],
            ['cd_didge','Didgeridoo','A long wooden drone from northern Australia, shaped by the player\'s mouth into a "wow".'],
            ['cd_owl','Owl Hoot','A wooden owl whistle: hoo, hoooo.'],
            ['cd_creak','Wood Creak','An old wooden door creaking open.']]},
    ]});
  planet({id:'planet_alloy',icon:'⚙',name:'Planet Alloy',req:'planet_timbra',x:-1500,y:-1500,head:-90,cost:1200,contCost:550,sndCost:150,
    desc:'A shining steel world of pans, bells and forges. Unlocks 5 continents of metal sound.',
    conts:[
      {key:'chrome',icon:'🛢',name:'Chrome',desc:'The steel band: five steel pans, from highest to lowest. 5 sounds.',
       fact:'The steel pan was invented in Trinidad and Tobago in the 1930s and 40s, hammered out of old oil drums. Every bump on its surface is tuned to its own note.',
       snd:[['cr_tenor','Tenor Pan','The highest steel pan, the one that plays the melody.'],
            ['cr_double','Double Second','A pair of pans played together, for harmonies.'],
            ['cr_guitar','Guitar Pan','Guitar pans strum the chords in a steel band.'],
            ['cr_cello','Cello Pan','Deep, warm middle notes.'],
            ['cr_bass','Bass Pan','A whole oil drum for a handful of notes: the low end of the steel band.']]},
      {key:'cobalt',icon:'🔔',name:'Cobalt',desc:'Bells and chimes that ring for ages. 5 sounds.',
       fact:'Orchestras use tubular bells whenever a piece needs church bells: real church bells are far too heavy to bring on stage.',
       snd:[['cb_tubular','Tubular Bell','A long metal tube struck near the top: a church-bell ring.'],
            ['cb_glock','Glockenspiel','Little steel bars and hard mallets: sparkly and bright.'],
            ['cb_musicbox','Music Box','A metal comb plucked by tiny pins on a turning drum.'],
            ['cb_triangle','Triangle','A steel triangle: a long, silvery ring.'],
            ['cb_windchime','Wind Chimes','Metal wind chimes catching a breeze.']]},
      {key:'titan',icon:'🔨',name:'Titan',desc:'The forge: anvils, barrels, pipes, steam and springs. 5 sounds.',
       fact:'Verdi\'s opera Il Trovatore (1853) has a famous Anvil Chorus: a camp of singers keeps time by hammering on anvils.',
       snd:[['ti_anvil','Anvil','A blacksmith\'s hammer on an anvil: KLANG!'],
            ['ti_barrel','Oil Barrel','A boom on the side of an old oil barrel.'],
            ['ti_pipe','Pipe Clang','A long metal pipe struck with a mallet.'],
            ['ti_steam','Steam Snare','A snare drum that lets off a puff of steam.'],
            ['ti_spring','Spring Boing','A big metal spring: boi-oi-oing!']]},
      {key:'nickel',icon:'🥄',name:'Nickel',desc:'Small metal percussion: a thumb piano, bells, spoons and jingles. 5 sounds.',
       fact:'The kalimba is a modern cousin of the mbira, a thumb piano from Zimbabwe that has been played for many centuries.',
       snd:[['ni_kalimba','Kalimba','A thumb piano: steel tines plucked on a wooden box.'],
            ['ni_agogo','Agogo Bell','A bright metal bell from samba bands.'],
            ['ni_spoons','Spoons','Two spoons clacked back to back, a folk-music classic.'],
            ['ni_tamb','Tambourine','A shake and a hit: little metal jingles in a wooden ring.'],
            ['ni_ride','Ride Ping','The ping of a ride cymbal, ringing out under the beat.']]},
      {key:'bronze',icon:'🥉',name:'Bronze',desc:'The gamelan: shimmering metal bars and great gongs. 5 sounds.',
       fact:'In Balinese gamelan, the instruments come in pairs tuned slightly apart. Played together they make a fast shimmer called ombak, which means "wave".',
       snd:[['bz_gangsa','Gangsa','A Balinese metallophone with a shimmering twin.'],
            ['bz_bonang','Bonang','A row of small bronze kettle gongs, played with padded sticks.'],
            ['bz_saron','Saron','Thick bronze bars hit with a mallet: the gamelan\'s main melody.'],
            ['bz_kempul','Kempul','A hanging gong that marks the phrases of the music.'],
            ['bz_gong','Big Gong','The gong ageng: the biggest gong in the gamelan, struck at the end of each long cycle.']]},
    ]});
  // v0.2.155: Planet 808 (drum machine) and Planet Zephyr (woodwinds) · sounds: js/03c-planet-sounds-808-zephyr.js
  planet({id:'planet_808',icon:'🔊',name:'Planet 808',req:'planet_alloy',x:-200,y:-2800,head:-60,cost:1600,contCost:700,sndCost:190,
    desc:'A booming electronic world made of the most famous drum machine sounds. Unlocks 5 continents of 808 sound.',
    conts:[
      {key:'subquake',icon:'💥',name:'Subquake',desc:'808 kicks and long, booming 808 bass. 5 sounds.',
       fact:'The Roland TR-808 drum machine came out in 1980 and sold poorly at first, because its drums didn\'t sound like real ones. Its long, booming bass drum later became the foundation of hip-hop and trap.',
       snd:[['eo_kick','Boom Kick','The classic 808 kick: a sine wave that starts high and drops fast into a low boom.'],
            ['eo_sub','Long 808','A long 808 bass note that rings out. Producers tune it to play basslines.'],
            ['eo_glide','808 Glide','An 808 that slides down into its note, a sound all over trap music.'],
            ['eo_dist','Distorted 808','An 808 pushed so hard it growls. Distortion adds higher tones, so you hear it even on tiny speakers.'],
            ['eo_punch','Punch Kick','A short, tight kick that hits hard and gets out of the way.']]},
      {key:'claptrap',icon:'👏',name:'Claptrap',desc:'Snares, claps, rimshots and snaps. 5 sounds.',
       fact:'The 808\'s handclap isn\'t a recording. It\'s a burst of filtered noise fired a few times in a row, so it sounds like several people clapping a split second apart.',
       snd:[['eo_snare','808 Snare','Two tones plus a hiss of noise: the 808\'s bright, snappy snare.'],
            ['eo_clap','808 Clap','Three quick slaps of noise and a short tail.'],
            ['eo_rim','Rimshot','A stick hitting the rim of the drum: a sharp knock.'],
            ['eo_snap','Finger Snap','A crisp finger snap, the backbeat of a lot of chill songs.'],
            ['eo_bigclap','Stadium Clap','A huge clap that rings out like a whole crowd.']]},
      {key:'hatstack',icon:'🎩',name:'Hatstack',desc:'Hi-hats and cymbals: closed, open, rolls and crashes. 5 sounds.',
       fact:'Trap producers program hi-hat rolls: fast runs of 16th, 32nd and even 64th notes between the main hits. The 808\'s hats are made from six square waves at clashing pitches, which gives them that metallic sizzle.',
       snd:[['eo_chh','Closed Hat','A short, tight tick: the hi-hat closed shut.'],
            ['eo_ohh','Open Hat','The hi-hat left open, so it sizzles.'],
            ['eo_roll','Hat Roll','A fast roll of hats that gets louder: the trap hat roll.'],
            ['eo_pedal','Pedal Hat','The soft "chick" of a hi-hat closed with the foot pedal.'],
            ['eo_cymbal','808 Cymbal','A long, shimmering cymbal wash.']]},
      {key:'tomtom',icon:'🥁',name:'Tomtom',desc:'808 toms and congas, from low to high. 5 sounds.',
       fact:'Right after a drum is hit, its pitch drops a little: the hit stretches the skin tighter for a moment. The 808 copies this with a quick downward pitch sweep on its toms, congas and kick.',
       snd:[['eo_tomlo','Low Tom','A deep, round tom that drops into its note.'],
            ['eo_tommid','Mid Tom','The middle tom, for fills that roll across the kit.'],
            ['eo_tomhi','High Tom','A high, bright tom.'],
            ['eo_congahi','High Conga','A short, bouncy electronic conga.'],
            ['eo_congalo','Low Conga','A lower conga to answer the high one.']]},
      {key:'cowbella',icon:'🐄',name:'Cowbella',desc:'Cowbell, claves, maracas and electronic blips. 5 sounds.',
       fact:'The 808 cowbell is just two square waves, about 540 and 800 Hz, played together through a filter. Their clashing pitches give it its famous clanky sound.',
       snd:[['eo_cowbell','808 Cowbell','Two clashing tones: the most famous cowbell in music.'],
            ['eo_clave','808 Clave','A tiny, high "tock" from a single sine wave.'],
            ['eo_maracas','Maracas','A quick shake of bright noise.'],
            ['eo_zap','Laser Zap','A pitch that dives from high to low: pew!'],
            ['eo_blip','Blip','A short electronic beep you can play melodies with.']]},
    ]});
  planet({id:'planet_zephyr',icon:'🌬',name:'Planet Zephyr',req:'planet_808',x:-1300,y:-3300,head:-120,cost:2000,contCost:850,sndCost:230,
    desc:'A windy world where the breeze sings through reeds and pipes. Unlocks 5 continents of woodwind sound.',
    conts:[
      {key:'fluterra',icon:'🍃',name:'Fluterra',desc:'Flutes: concert flute, piccolo, alto flute, recorder and tin whistle. 5 sounds.',
       fact:'A flute has no reed. You blow across a hole, and the air splits on its sharp edge, just like blowing over the top of a bottle.',
       snd:[['zp_flute','Concert Flute','The silver flute of the orchestra: clear and breathy.'],
            ['zp_piccolo','Piccolo','A half-size flute that plays an octave higher: the highest voice in the orchestra.'],
            ['zp_altoflute','Alto Flute','A bigger flute with a soft, dark, breathy voice.'],
            ['zp_recorder','Recorder','The flute many people learn first at school: you blow into it instead of across it.'],
            ['zp_whistle','Tin Whistle','A small Irish whistle, with a quick flick of a grace note before the main note.']]},
      {key:'clarion',icon:'🎵',name:'Clarion',desc:'Clarinets, from the big bass clarinet to the little one. 5 sounds.',
       fact:'A clarinet has one reed, and its tube is closed at the reed end, so it plays mostly odd harmonics. That gives it its hollow, woody sound.',
       snd:[['zp_clarinet','Clarinet','A smooth, woody single-reed voice.'],
            ['zp_bassclar','Bass Clarinet','A big clarinet with a deep, velvety low end.'],
            ['zp_chalumeau','Low Clarinet','The clarinet\'s dark lowest register, called the chalumeau.'],
            ['zp_ebclar','Little Clarinet','A small, high clarinet with a bright, piercing tone.'],
            ['zp_trill','Clarinet Trill','Two notes swapped back and forth very fast: a trill.']]},
      {key:'reedwood',icon:'🌿',name:'Reedwood',desc:'Double reeds: oboe, English horn, bassoon, contrabassoon and duduk. 5 sounds.',
       fact:'Before a concert the whole orchestra tunes to an A played by the oboe, because its clear, steady sound carries over everyone else.',
       snd:[['zp_oboe','Oboe','Two reeds buzzing together: a bright, singing, slightly nasal voice.'],
            ['zp_cor','English Horn','A bigger, lower oboe with a warm, sad voice. It\'s neither English nor a horn.'],
            ['zp_bassoon','Bassoon','The low double reed of the orchestra, often the funny voice in cartoons.'],
            ['zp_contra','Contrabassoon','The lowest woodwind of all: its tube is over 5 metres long, folded up.'],
            ['zp_duduk','Duduk','An apricot-wood double reed from Armenia with a soft, mournful voice.']]},
      {key:'saxony',icon:'🎷',name:'Saxony',desc:'Saxophones: soprano, alto, tenor, baritone and a growl. 5 sounds.',
       fact:'The saxophone is made of brass but counts as a woodwind, because it makes its sound with a reed. Adolphe Sax invented it in the 1840s.',
       snd:[['zp_sopsax','Soprano Sax','The small, straight saxophone with a bright, singing tone.'],
            ['zp_altosax','Alto Sax','The most common saxophone: smooth with a little edge.'],
            ['zp_tenorsax','Tenor Sax','The big, warm voice of jazz and rock solos.'],
            ['zp_barisax','Baritone Sax','A huge saxophone with a deep, honking bottom end.'],
            ['zp_growl','Sax Growl','A note with a hum sung into the horn at the same time, for a raspy growl.']]},
      {key:'windlands',icon:'🗺',name:'Windlands',desc:'Winds from around the world: shakuhachi, ocarina, bansuri, bagpipes and hulusi. 5 sounds.',
       fact:'Vessel flutes like the ocarina are some of the oldest instruments people make: clay whistles like them have been found from thousands of years ago.',
       snd:[['zp_shaku','Shakuhachi','A Japanese bamboo flute: lots of breath, and notes that bend up into place.'],
            ['zp_ocarina','Ocarina','A round clay flute with a pure, hollow tone.'],
            ['zp_bansuri','Bansuri','A bamboo flute from India, with a grace note sliding into the main note.'],
            ['zp_bagpipe','Bagpipes','A melody pipe over steady drones, all fed from one bag of air.'],
            ['zp_hulusi','Hulusi','A gourd flute from southwest China with a soft, reedy hum.']]},
    ]});
  return N;
})();

// ── Skill Tree Data ──
// Layout: center at (0,0), branches go diagonally. These x / y are the "intent" layout: js/62-tree-layout.js grows the
// organic map from them (curving trails, planet systems, no overlaps) the first time the tree is drawn.
// Each node: {id, icon, name, desc, cost, requires, x, y, branch, placeholder}
const SKILL_TREE_NODES = [
  // ── CENTER ──
  {id:'core', icon:'✦', name:'Tucana Core', desc:'The heart of the Tucana Galaxy. All four Quad Sun paths begin here.', cost:50, requires:[], x:0, y:0, branch:'center', mult:0},

  // ── QUAD SUN II — Planet Atlas (↖) ──
  {id:'sun_planets', icon:'☀', name:'Quad Sun II', desc:'The second Quad Sun. Opens the Planet Atlas path: worlds and continents full of new sounds. Grants ×2 points.', cost:150, requires:['core'], x:-200, y:-200, branch:'planets', mult:2},

  // Planet Mantra
  {id:'planet_mantra', icon:'🌍', name:'Planet Mantra', desc:'First contact with Planet Mantra. Unlocks the Om continent and standard sounds. Grants ×1.5 points.', cost:300, requires:['sun_planets'], x:-260, y:-540, branch:'planets', mult:1.5},
  // Mantra continents
  {id:'cont_om', icon:'🔔', name:'Continent: Om', desc:'The spiritual heartland of Mantra. Enriches the standard drum kit with 4 new sounds. ×1.5 points.', cost:200, requires:['planet_mantra'], x:-475, y:-830, branch:'planets', mult:1.5,
    sounds:['om_bell','om_bowl','om_rim','om_shaker2']},
  {id:'cont_sohum', icon:'🥁', name:'Continent: So Hum', desc:'Lofi metallic instruments from the ancient forges of So Hum. 5 new sounds. ×1.5 points.', cost:200, requires:['planet_mantra'], x:-360, y:-830, branch:'planets', mult:1.5,
    sounds:['sh_metalclick','sh_tinpan','sh_steeldrum','sh_cymbal_lo','sh_chain']},
  {id:'cont_manas', icon:'🌀', name:'Continent: Manas', desc:'Abstract electronic pulses from the digital wastes of Manas. 5 new sounds. ×1.5 points.', cost:200, requires:['planet_mantra'], x:-160, y:-830, branch:'planets', mult:1.5,
    sounds:['mn_bitcrush','mn_glitchperc','mn_databend','mn_synthpop','mn_digitalsnare']},
  {id:'cont_floww', icon:'💧', name:'Continent: Floww', desc:'Water, marimba and soft bass from the ocean plains of Floww. 5 new sounds. ×1.5 points.', cost:200, requires:['planet_mantra'], x:-45, y:-830, branch:'planets', mult:1.5,
    sounds:['fw_waterdrip','fw_marimba2','fw_softbass','fw_wave','fw_woodblock']},

  // Sound nodes for Om
  {id:'snd_om_bell', icon:'🔔', name:'Om Bell', desc:'A pure resonant bell tone from the Om temples. ×1.5 points.', cost:50, requires:['cont_om'], x:-495, y:-925, branch:'planets', mult:1.5, soundUnlock:'om_bell'},
  {id:'snd_om_bowl', icon:'🎵', name:'Om Bowl', desc:'A singing bowl strike with long harmonic decay. ×1.5 points.', cost:50, requires:['snd_om_bell'], x:-455, y:-1020, branch:'planets', mult:1.5, soundUnlock:'om_bowl'},
  {id:'snd_om_rim', icon:'🥁', name:'Om Rim', desc:'A crisp rim knock on a ceremonial drum. ×1.5 points.', cost:50, requires:['snd_om_bowl'], x:-495, y:-1115, branch:'planets', mult:1.5, soundUnlock:'om_rim'},
  {id:'snd_om_shaker2', icon:'🎶', name:'Om Shaker', desc:'A soft organic shaker from Om rituals. ×1.5 points.', cost:50, requires:['snd_om_rim'], x:-455, y:-1210, branch:'planets', mult:1.5, soundUnlock:'om_shaker2'},

  // Sound nodes for So Hum
  {id:'snd_sh_metalclick', icon:'⚙', name:'Metal Click', desc:'A sharp metallic click from So Hum forges. ×1.5 points.', cost:50, requires:['cont_sohum'], x:-380, y:-925, branch:'planets', mult:1.5, soundUnlock:'sh_metalclick'},
  {id:'snd_sh_tinpan', icon:'🥫', name:'Tin Pan', desc:'A hollow tin pan strike with buzzy overtones. ×1.5 points.', cost:50, requires:['snd_sh_metalclick'], x:-340, y:-1020, branch:'planets', mult:1.5, soundUnlock:'sh_tinpan'},
  {id:'snd_sh_steeldrum', icon:'🎺', name:'Steel Drum', desc:'A warm steel drum tone from the So Hum markets. ×1.5 points.', cost:50, requires:['snd_sh_cymbal_lo'], x:-380, y:-1305, branch:'planets', mult:1.5, soundUnlock:'sh_steeldrum'},
  {id:'snd_sh_cymbal_lo', icon:'💿', name:'Lo Cymbal', desc:'A dark low cymbal wash, lofi and dusty. ×1.5 points.', cost:50, requires:['snd_sh_chain'], x:-340, y:-1210, branch:'planets', mult:1.5, soundUnlock:'sh_cymbal_lo'},
  {id:'snd_sh_chain', icon:'⛓', name:'Chain Rattle', desc:'A metallic chain rattle with industrial character. ×1.5 points.', cost:50, requires:['snd_sh_tinpan'], x:-380, y:-1115, branch:'planets', mult:1.5, soundUnlock:'sh_chain'},

  // Sound nodes for Manas
  {id:'snd_mn_bitcrush', icon:'💾', name:'Bit Crush', desc:'An 8-bit crunchy percussive hit. ×1.5 points.', cost:50, requires:['cont_manas'], x:-180, y:-925, branch:'planets', mult:1.5, soundUnlock:'mn_bitcrush'},
  {id:'snd_mn_glitchperc', icon:'📡', name:'Glitch Perc', desc:'A fragmented digital percussion burst. ×1.5 points.', cost:50, requires:['snd_mn_bitcrush'], x:-140, y:-1020, branch:'planets', mult:1.5, soundUnlock:'mn_glitchperc'},
  {id:'snd_mn_databend', icon:'🖥', name:'Data Bend', desc:'A data-corrupted tone with alien texture. ×1.5 points.', cost:50, requires:['snd_mn_glitchperc'], x:-180, y:-1115, branch:'planets', mult:1.5, soundUnlock:'mn_databend'},
  {id:'snd_mn_synthpop', icon:'🎹', name:'Synth Pop', desc:'A bright synthetic pop with punchy attack. ×1.5 points.', cost:50, requires:['snd_mn_digitalsnare'], x:-180, y:-1305, branch:'planets', mult:1.5, soundUnlock:'mn_synthpop'},
  {id:'snd_mn_digitalsnare', icon:'📟', name:'Digital Snare', desc:'A lo-fi digital snare crack. ×1.5 points.', cost:50, requires:['snd_mn_databend'], x:-140, y:-1210, branch:'planets', mult:1.5, soundUnlock:'mn_digitalsnare'},

  // Sound nodes for Floww
  {id:'snd_fw_waterdrip', icon:'💦', name:'Water Drip', desc:'A single water droplet with crystalline resonance. ×1.5 points.', cost:50, requires:['cont_floww'], x:-65, y:-925, branch:'planets', mult:1.5, soundUnlock:'fw_waterdrip'},
  {id:'snd_fw_marimba2', icon:'🪘', name:'Ocean Marimba', desc:'A soft watery marimba tone. ×1.5 points.', cost:50, requires:['snd_fw_wave'], x:-65, y:-1115, branch:'planets', mult:1.5, soundUnlock:'fw_marimba2'},
  {id:'snd_fw_softbass', icon:'🐋', name:'Soft Bass', desc:'A warm rounded bass note from deep Floww waters. ×1.5 points.', cost:50, requires:['snd_fw_woodblock'], x:-65, y:-1305, branch:'planets', mult:1.5, soundUnlock:'fw_softbass'},
  {id:'snd_fw_wave', icon:'🌊', name:'Wave Crash', desc:'A gentle wave crash with white noise tail. ×1.5 points.', cost:50, requires:['snd_fw_waterdrip'], x:-25, y:-1020, branch:'planets', mult:1.5, soundUnlock:'fw_wave'},
  {id:'snd_fw_woodblock', icon:'🪵', name:'Wood Block', desc:'A hollow wooden block strike with warm tone. ×1.5 points.', cost:50, requires:['snd_fw_marimba2'], x:-25, y:-1210, branch:'planets', mult:1.5, soundUnlock:'fw_woodblock'},

  // Planet Hyphae (branches from Mantra)
  {id:'planet_hyphae', icon:'🍄', name:'Planet Hyphae', desc:'A mushroom-covered world of organic textures. Unlocks 6 continents of fungal sound. ×1.5 points.', cost:500, requires:['sun_planets'], x:-570, y:-330, branch:'planets', mult:1.5},
  // Hyphae continents
  {id:'cont_enoki', icon:'🌿', name:'Continent: Enoki', desc:'Thin, high metallic taps and light woody clicks. Delicate and sparse. 5 sounds. ×1.5 points.', cost:300, requires:['planet_hyphae'], x:-860, y:-230, branch:'planets', mult:1.5,
    sounds:['en_tinktap','en_woodtap','en_highping','en_lightrim','en_softclick']},
  {id:'cont_morel', icon:'🌑', name:'Continent: Morel', desc:'Deep hollow thuds and earthy low tones. Warm and organic. 5 sounds. ×1.5 points.', cost:300, requires:['planet_hyphae'], x:-860, y:-115, branch:'planets', mult:1.5,
    sounds:['mo_earththud','mo_hollowboom','mo_deepmud','mo_lowknock','mo_caveboom']},
  {id:'cont_porcini', icon:'🟤', name:'Continent: Porcini', desc:'Rich mid-range woody percussion. Full-bodied and round. 5 sounds. ×1.5 points.', cost:300, requires:['planet_hyphae'], x:-860, y:0, branch:'planets', mult:1.5,
    sounds:['po_woodmid','po_roundbonk','po_treeknock','po_stump','po_logdrum']},
  {id:'cont_oyster', icon:'🦪', name:'Continent: Oyster', desc:'Smooth sliding tones and breathy textures. Airy and wet. 5 sounds. ×1.5 points.', cost:300, requires:['planet_hyphae'], x:-860, y:-430, branch:'planets', mult:1.5,
    sounds:['oy_breathslide','oy_airblow','oy_wetslap','oy_softbend','oy_shimmer']},
  {id:'cont_reishi', icon:'🪬', name:'Continent: Reishi', desc:'Slow ceremonial gongs and deep drones. Meditative and long decay. 5 sounds. ×1.5 points.', cost:300, requires:['planet_hyphae'], x:-860, y:-545, branch:'planets', mult:1.5,
    sounds:['re_gong','re_deepdrone','re_ceremony','re_lowbowl','re_resonance']},
  {id:'cont_bella', icon:'✨', name:'Continent: Bella', desc:'Bright snappy accents and quick woody snaps. Punchy and lively. 5 sounds. ×1.5 points.', cost:300, requires:['planet_hyphae'], x:-860, y:-660, branch:'planets', mult:1.5,
    sounds:['be_snap','be_woodsnap','be_brightpop','be_crackle','be_accent']},

  // Hyphae sound nodes (just a few representative ones — full set below)
  {id:'snd_en_tinktap', icon:'🌿', name:'Tink Tap', desc:'A delicate high metallic tap. ×1.5 points.', cost:80, requires:['cont_enoki'], x:-955, y:-250, branch:'planets', mult:1.5, soundUnlock:'en_tinktap'},
  {id:'snd_en_woodtap', icon:'🌿', name:'Wood Tap', desc:'A light woody click from Enoki forests. ×1.5 points.', cost:80, requires:['snd_en_lightrim'], x:-1240, y:-210, branch:'planets', mult:1.5, soundUnlock:'en_woodtap'},
  {id:'snd_en_highping', icon:'🌿', name:'High Ping', desc:'A bright metallic ping with quick decay. ×1.5 points.', cost:80, requires:['snd_en_tinktap'], x:-1050, y:-210, branch:'planets', mult:1.5, soundUnlock:'en_highping'},
  {id:'snd_en_lightrim', icon:'🌿', name:'Light Rim', desc:'A feather-light rim tap. ×1.5 points.', cost:80, requires:['snd_en_highping'], x:-1145, y:-250, branch:'planets', mult:1.5, soundUnlock:'en_lightrim'},
  {id:'snd_en_softclick', icon:'🌿', name:'Soft Click', desc:'A barely-there soft click. ×1.5 points.', cost:80, requires:['snd_en_woodtap'], x:-1335, y:-250, branch:'planets', mult:1.5, soundUnlock:'en_softclick'},

  {id:'snd_mo_earththud', icon:'🌑', name:'Earth Thud', desc:'A deep hollow earth thud. ×1.5 points.', cost:80, requires:['cont_morel'], x:-955, y:-135, branch:'planets', mult:1.5, soundUnlock:'mo_earththud'},
  {id:'snd_mo_hollowboom', icon:'🌑', name:'Hollow Boom', desc:'A cavernous boom from deep Morel earth. ×1.5 points.', cost:80, requires:['snd_mo_deepmud'], x:-1145, y:-135, branch:'planets', mult:1.5, soundUnlock:'mo_hollowboom'},
  {id:'snd_mo_deepmud', icon:'🌑', name:'Deep Mud', desc:'A thick low muddy thud. ×1.5 points.', cost:80, requires:['snd_mo_earththud'], x:-1050, y:-95, branch:'planets', mult:1.5, soundUnlock:'mo_deepmud'},
  {id:'snd_mo_lowknock', icon:'🌑', name:'Low Knock', desc:'A heavy low wood knock. ×1.5 points.', cost:80, requires:['snd_mo_caveboom'], x:-1335, y:-135, branch:'planets', mult:1.5, soundUnlock:'mo_lowknock'},
  {id:'snd_mo_caveboom', icon:'🌑', name:'Cave Boom', desc:'A resonant cave boom with long decay. ×1.5 points.', cost:80, requires:['snd_mo_hollowboom'], x:-1240, y:-95, branch:'planets', mult:1.5, soundUnlock:'mo_caveboom'},

  // Porcini sounds
  {id:'snd_po_woodmid', icon:'🟤', name:'Wood Mid', desc:'A full-bodied mid-range wood hit. ×1.5 points.', cost:80, requires:['cont_porcini'], x:-955, y:-20, branch:'planets', mult:1.5, soundUnlock:'po_woodmid'},
  {id:'snd_po_roundbonk', icon:'🟤', name:'Round Bonk', desc:'A round resonant bonk. ×1.5 points.', cost:80, requires:['snd_po_treeknock'], x:-1145, y:-20, branch:'planets', mult:1.5, soundUnlock:'po_roundbonk'},
  {id:'snd_po_treeknock', icon:'🟤', name:'Tree Knock', desc:'A hollow tree knock with bark resonance. ×1.5 points.', cost:80, requires:['snd_po_woodmid'], x:-1050, y:20, branch:'planets', mult:1.5, soundUnlock:'po_treeknock'},
  {id:'snd_po_stump', icon:'🟤', name:'Stump Hit', desc:'A heavy stump hit with warm thud. ×1.5 points.', cost:80, requires:['snd_po_roundbonk'], x:-1240, y:20, branch:'planets', mult:1.5, soundUnlock:'po_stump'},
  {id:'snd_po_logdrum', icon:'🟤', name:'Log Drum', desc:'A slap on a hollow log drum. ×1.5 points.', cost:80, requires:['snd_po_stump'], x:-1335, y:-20, branch:'planets', mult:1.5, soundUnlock:'po_logdrum'},

  // Oyster sounds
  {id:'snd_oy_breathslide', icon:'🦪', name:'Breath Slide', desc:'A breathy sliding exhale. ×1.5 points.', cost:80, requires:['cont_oyster'], x:-955, y:-450, branch:'planets', mult:1.5, soundUnlock:'oy_breathslide'},
  {id:'snd_oy_airblow', icon:'🦪', name:'Air Blow', desc:'A soft air blow with wispy texture. ×1.5 points.', cost:80, requires:['snd_oy_breathslide'], x:-1050, y:-410, branch:'planets', mult:1.5, soundUnlock:'oy_airblow'},
  {id:'snd_oy_wetslap', icon:'🦪', name:'Wet Slap', desc:'A wet percussive slap. ×1.5 points.', cost:80, requires:['snd_oy_shimmer'], x:-1335, y:-450, branch:'planets', mult:1.5, soundUnlock:'oy_wetslap'},
  {id:'snd_oy_softbend', icon:'🦪', name:'Soft Bend', desc:'A gentle pitch bend with smooth decay. ×1.5 points.', cost:80, requires:['snd_oy_airblow'], x:-1145, y:-450, branch:'planets', mult:1.5, soundUnlock:'oy_softbend'},
  {id:'snd_oy_shimmer', icon:'🦪', name:'Shimmer', desc:'A shimmering high texture. ×1.5 points.', cost:80, requires:['snd_oy_softbend'], x:-1240, y:-410, branch:'planets', mult:1.5, soundUnlock:'oy_shimmer'},

  // Reishi sounds
  {id:'snd_re_gong', icon:'🪬', name:'Gong', desc:'A ceremonial gong strike with long sustain. ×1.5 points.', cost:80, requires:['cont_reishi'], x:-955, y:-565, branch:'planets', mult:1.5, soundUnlock:'re_gong'},
  {id:'snd_re_deepdrone', icon:'🪬', name:'Deep Drone', desc:'A low resonant drone from Reishi caves. ×1.5 points.', cost:80, requires:['snd_re_lowbowl'], x:-1240, y:-525, branch:'planets', mult:1.5, soundUnlock:'re_deepdrone'},
  {id:'snd_re_ceremony', icon:'🪬', name:'Ceremony', desc:'A ritualistic ceremonial strike. ×1.5 points.', cost:80, requires:['snd_re_deepdrone'], x:-1335, y:-565, branch:'planets', mult:1.5, soundUnlock:'re_ceremony'},
  {id:'snd_re_lowbowl', icon:'🪬', name:'Low Bowl', desc:'A deep singing bowl with slow decay. ×1.5 points.', cost:80, requires:['snd_re_resonance'], x:-1145, y:-565, branch:'planets', mult:1.5, soundUnlock:'re_lowbowl'},
  {id:'snd_re_resonance', icon:'🪬', name:'Resonance', desc:'A pure resonant tone from Reishi crystals. ×1.5 points.', cost:80, requires:['snd_re_gong'], x:-1050, y:-525, branch:'planets', mult:1.5, soundUnlock:'re_resonance'},

  // Bella sounds
  {id:'snd_be_snap', icon:'✨', name:'Snap', desc:'A bright finger snap. ×1.5 points.', cost:80, requires:['cont_bella'], x:-955, y:-680, branch:'planets', mult:1.5, soundUnlock:'be_snap'},
  {id:'snd_be_woodsnap', icon:'✨', name:'Wood Snap', desc:'A crisp wood snap with quick attack. ×1.5 points.', cost:80, requires:['snd_be_snap'], x:-1050, y:-640, branch:'planets', mult:1.5, soundUnlock:'be_woodsnap'},
  {id:'snd_be_brightpop', icon:'✨', name:'Bright Pop', desc:'A bright poppy accent hit. ×1.5 points.', cost:80, requires:['snd_be_crackle'], x:-1240, y:-640, branch:'planets', mult:1.5, soundUnlock:'be_brightpop'},
  {id:'snd_be_crackle', icon:'✨', name:'Crackle', desc:'A snappy crackle with energy. ×1.5 points.', cost:80, requires:['snd_be_woodsnap'], x:-1145, y:-680, branch:'planets', mult:1.5, soundUnlock:'be_crackle'},
  {id:'snd_be_accent', icon:'✨', name:'Accent', desc:'A punchy accent note from Bella peaks. ×1.5 points.', cost:80, requires:['snd_be_brightpop'], x:-1335, y:-680, branch:'planets', mult:1.5, soundUnlock:'be_accent'},

  // Planets Timbra (wood) and Alloy (steel)
  ...PLANET_TREE_2,
  // the next world — placeholder at the end of the planet road
  {id:'planet_next', icon:'🌑', name:'???', desc:'An unknown world detected at the edge of the Tucana system. Coming in a future update.', cost:2400, requires:['planet_zephyr'], x:-1900, y:-2800, branch:'planets', mult:1.5, placeholder:true},

  // ── QUAD SUN I — Musical Toolkit (↗) ──
  // v0.2.327: the numbers swapped with the paths (Tyler): the musical branch is Sun I now, the planets are Sun II, so
  //   the first sun you light is the one that shows the pads, the sequencer and the music tools.
  {id:'sun_points', icon:'☀', name:'Quad Sun I', desc:'The first Quad Sun. Opens the Musical Toolkit path: the drum pads, the sequencer and every music tool. Grants ×2 points.', cost:150, requires:['core'], x:200, y:-200, branch:'points', mult:2},
  {id:'neural_tap_1', icon:'🎼', name:'Tuning Fork', desc:'The first tool in your Musical Toolkit: every music tool on this path grows from here.', cost:200, requires:['kr_tremolo'], x:340, y:-300, branch:'points', mult:1.5},
  // ── Musical Toolkit (v0.2.90): each big HUB opens a new idea, and its small branches unlock the actual features.
  //    Hubs: ×1.5 Alien Gems + a music fact. Branches: ×1.2 Alien Gems. Sequencer features stay hidden until bought.
  ...MUSIC_TREE_NODES,

  // ── QUAD SUN 3 — Minigames (↙) ──
  {id:'sun_minigames', icon:'☀', name:'Quad Sun III', desc:'The third Quad Sun. Opens the Minigame Nexus path. Grants ×2 points.', cost:150, requires:['core'], x:-200, y:200, branch:'minigames', mult:2},
  // (the Matching Game is bought in the bunker; this path opens the Cockpit with Planet Hop 1–5, then everything after it)
  // v0.2.328 (Tyler): the branch starts with the two games you already have by the time you can light a sun (the
  //   Matching Game and Planet Hop's first world), and the Cockpit is the third bubble. Both are earned, not sold:
  //   they light up on their own (see the sync at the end of js/44) and can never be bought here.
  {id:'mg_matching', icon:'🃏', name:'Matching Game', desc:'The emoji matching game in the Bunker. It arrives with your first alien buddy, so it is already yours.', cost:0, requires:['sun_minigames'], x:-300, y:250, branch:'minigames', mult:0, earned:true},
  {id:'ph_luna', icon:'🌙', name:'Planet Hop: Luna', desc:'Planet Hop on Luna, the first world: five levels of running round the planet to the beat.', cost:0, requires:['mg_matching'], x:-250, y:320, branch:'minigames', mult:0, earned:true},
  {id:'mg_cockpit', icon:'🚀', name:'Minigame Cockpit', desc:'Builds the COCKPIT: a new page left of the bunker (swipe right from the bunker, or press GAMES) where all your minigames live, and the shelves your crystals stand on.', cost:300, requires:['sun_minigames'], x:-340, y:300, branch:'minigames', mult:1.5},
  {id:'mg_select', icon:'🗂️', name:'Level Select', desc:'Adds a SELECT button beside the MATCHING GAME: replay any level you have cleared to chase a faster time and a better crystal. Crystals boost Alien Gems and energy for good.', cost:400, requires:['mg_cockpit'], x:-200, y:390, branch:'minigames', mult:1.5},
  {id:'ph_ice', icon:'❄️', name:'Ice Planet', desc:'Opens GLACIA in Planet Hop: levels 4–7 — bounce pads, falling icicles, ice scorpions and crystal bells you ring with BOUNCE.', cost:450, requires:['mg_cockpit'], x:-480, y:370, branch:'minigames', mult:1.5},
  {id:'ww_moon', icon:'🪱', name:'Worm Whack', desc:'Unlocks WORM WHACK levels 1–5: whack space worms on a rocky moon to the beat. Every win boosts your Alien Gems.', cost:650, requires:['ph_ice'], x:-600, y:470, branch:'minigames', mult:1.5},
  {id:'ph_magma', icon:'🌋', name:'Magmora', desc:'Opens MAGMORA in Planet Hop: levels 8–11, ending at the volcano portal.', cost:900, requires:['ww_moon'], x:-720, y:560, branch:'minigames', mult:1.5},
  {id:'beat_defense', icon:'🛸', name:'Beat Defense', desc:'Unlocks BEAT DEFENSE: guard your ship from lizards and scorpions with drum towers. Where you build a tower decides which beat it fires on — your defense is your beat.', cost:1300, requires:['ph_magma'], x:-860, y:650, branch:'minigames', mult:1.5},
  {id:'grand_tournament', icon:'🏆', name:'Grand Tournament', desc:'Coming soon — weekly challenge mode.', cost:5000, requires:['beat_defense'], x:-990, y:740, branch:'minigames', mult:1.5, placeholder:true},
  // the Wyrm Moon: a later planet with a side trail that opens Worm Whack five levels at a time
  {id:'ww_deep', icon:'🌒', name:'Wyrm Moon', desc:'A later world for WORM WHACK: opens levels 6–10, and a trail of upgrades that opens five more levels each.', cost:1100, requires:['ph_magma'], x:-640, y:700, branch:'minigames', mult:1.5},
  {id:'ww_t1', icon:'🪱', name:'Wyrm Trail I', desc:'Worm Whack levels 11–15.', cost:1500, requires:['ww_deep'], x:-560, y:820, branch:'minigames', mult:1.5},
  {id:'ww_t2', icon:'🪱', name:'Wyrm Trail II', desc:'Worm Whack levels 16–20.', cost:2000, requires:['ww_t1'], x:-470, y:925, branch:'minigames', mult:1.5},
  {id:'ww_t3', icon:'🪱', name:'Wyrm Trail III', desc:'Worm Whack levels 21–25.', cost:2600, requires:['ww_t2'], x:-380, y:1030, branch:'minigames', mult:1.5},
  {id:'ww_t4', icon:'👑', name:'Wyrm Trail IV', desc:'Worm Whack levels 26–30 and the Wyrm King.', cost:3300, requires:['ww_t3'], x:-290, y:1135, branch:'minigames', mult:1.5},

  // ── QUAD SUN 4 — Alien Evolution (↘) ──
  {id:'sun_aliens', icon:'☀', name:'Quad Sun IV', desc:'The fourth Quad Sun. Opens the Alien Evolution path. Grants ×2 points.', cost:150, requires:['core'], x:200, y:200, branch:'aliens', mult:2},
  {id:'buddy_designer', icon:'🎨', name:'Alien Designer', desc:'Dress your alien buddies: hats, glasses and shoes. Comes with a starter piece of each; more come from the Best Buddy puzzles. Open any alien in the Bunker and tap ALIEN DESIGNER.', cost:120, requires:['party_lvl_1'], x:340, y:300, branch:'aliens', mult:1.5},
  {id:'pigment_lab', icon:'🧪', name:'Pigment Lab', desc:'Recolour your buddies in the Alien Designer: body, eyes, mouth, antennae, tips and feet.', cost:250, requires:['buddy_designer'], x:190, y:360, branch:'aliens',
    fact:'Pigments make colour by soaking up some light and bouncing the rest back: a red pigment reflects red light and absorbs the others. That\'s why mixing paints makes colours darker, while mixing coloured lights makes them brighter.'},
  {id:'shape_shifter', icon:'📏', name:'Shape Shifter', desc:'Change your buddies\' antenna length and eye size in the Alien Designer.', cost:400, requires:['pigment_lab'], x:110, y:450, branch:'aliens',
    fact:'Real antennae are super-senses: insects use them to smell, touch and even hear. A male mosquito hears the hum of another mosquito\'s wings through the tiny hairs on its feathery antennae.'},
  {id:'gem_harvester_1', icon:'💎', name:'Gem Harvester I', desc:'Gem rate ×1.5 per alien per minute.', cost:200, requires:['buddy_designer'], x:460, y:360, branch:'aliens', mult:1.5},
  {id:'gem_harvester_2', icon:'💎', name:'Gem Harvester II', desc:'Gem rate ×2 per alien per minute.', cost:400, requires:['gem_harvester_1'], x:600, y:420, branch:'aliens', mult:1.5},
  {id:'alien_awakening', icon:'🌟', name:'Alien Awakening', desc:'Coming soon: your buddies glow and leave trails, and you can turn up their speed from the party menu.', cost:350, requires:['gem_harvester_1'], x:680, y:340, branch:'aliens', mult:1.5},
  // v0.2.184: the Egg Incubator now comes BEFORE DNA Splice (spliced eggs need somewhere to warm). Ids unchanged.
  {id:'ascension', icon:'🥚', name:'Egg Incubator', desc:'Three heat lamps appear at the top of your Bunker. They warm special eggs with your energy, and what hatches becomes a racer.', cost:600, requires:['alien_awakening'], x:800, y:440, branch:'aliens', mult:1.5},
  {id:'dna_splice', icon:'🧬', name:'DNA Splice', desc:'Mix two buddies into a brand-new egg: every colour comes from one parent, and sometimes two blend. Each splice costs more Alien Gems, and spliced eggs need more heat.', fact:'You get half of your DNA from each parent. That is why you can have one parent\'s eyes and the other\'s hair, and why brothers and sisters can look so different.', cost:900, requires:['ascension'], x:880, y:520, branch:'aliens', mult:1.5},
];
// ── The skill tree only boosts Alien Gems (no point bonuses) ──
// Balance (v0.2.113): every gem bonus multiplies your gems PER MINUTE (never the gems you already have), and the bonuses
// stack by multiplying — so they're kept small or the tree snowballs (the old ×2/×4 suns and ×1.05–×1.5 nodes added up
// to ×1.4 billion, and the test bot bought all 136 nodes in about a minute).
//   Tucana Core ×1.5 · each Quad Sun ×1.5 · music hubs ×1.1 · music branches ×1.02 · planet sounds ×1.01 · others ×1.02
//   (Gem Harvester I / II keep their own ×1.5 / ×2.)  Whole tree together ≈ ×200.
(function gemsOnly(){
  const fmt=v=>'×'+(+v.toFixed(2));
  SKILL_TREE_NODES.forEach(n=>{
    let gm=n.gemMult||1;
    if(n.id==='core')gm=1.5;
    else if(/^sun_/.test(n.id))gm=1.5;
    else if(n.hub)gm=1.1;
    else if(n.gemMult)gm=1.02;
    else if(n.mult>0)gm=n.branch==='planets'?1.01:1.02;
    n.mult=0;delete n.seqBoost;
    if(gm!==1)n.gemMult=gm;
    let d=(n.desc||'').replace(/\s*Grants ×[\d.]+ points\.?/i,'').replace(/,?\s*×[\d.]+ points\.?/gi,'').replace(/\s*×[\d.]+ Alien Gems\.?/gi,'').trim();
    if(gm!==1)d=(d&&!/[.!?]$/.test(d)?d+'.':d)+' '+fmt(gm)+' Alien Gems.';
    d=d.trim();if(d&&!/[.!?]$/.test(d))d+='.';
    n.desc=d;
  });
})();
// Prices (v0.2.113): tuned with the test-mode bot so the tree is a long road, not a shopping spree.
// Minigame path ≈ Cockpit + Planet Hop 1–5 ~45 min · Ice Planet ~1h15 · Worm Whack ~1h45 · Magmora ~2h30 · Beat Defense ~3h30 · Wyrm trail after.
(function costBalance(){
  // v0.2.327: the four suns, cheapest first, and any order (they only need the Core).
  const SUN_COST={sun_points:5,sun_planets:25,sun_minigames:50,sun_aliens:100};
  const MG={mg_cockpit:500,ph_ice:12000,ww_moon:45000,ph_magma:150000,beat_defense:500000,ww_deep:300000,ww_t1:600000,ww_t2:1e6,ww_t3:1.6e6,ww_t4:2.5e6,grand_tournament:5e6};
  // v0.2.236: the first music planets were 3,000 / 5,000 gems; Tyler wanted 1,000 / 2,500
  const FIRST={planet_mantra:1000,planet_hyphae:2500};
  const BR={planets:10,aliens:8,points:5};
  SKILL_TREE_NODES.forEach(n=>{
    if(n.id==='core')return;
    // v0.2.327: Tyler's sun prices: the first sun is a cheap 5 gems so its ignition comes early and shows you the
    //   music branch you already own; then 25, 50 and 100 further out. Any order.
    if(/^sun_/.test(n.id)){n.cost=SUN_COST[n.id];return;}
    if(MG[n.id]!=null){n.cost=MG[n.id];return;}
    if(FIRST[n.id]!=null){n.cost=FIRST[n.id];return;}
    if(!n.id.startsWith('mt_')&&!n.fixedCost&&BR[n.branch])n.cost=Math.round(n.cost*BR[n.branch]);
  });
})();
const SKILL_MAP = {};
SKILL_TREE_NODES.forEach(n => SKILL_MAP[n.id] = n);

// Branch colors
const BRANCH_COLORS = {
  center: '#44aaff',
  planets: '#aa66ff',
  points:  '#ffcc00',
  minigames: '#ff6644',
  aliens: '#44eebb',
};

// ── Prices ──
// Musical Toolkit nodes get pricier as you go: every music node you own makes the remaining ones ×1.2.
// That matches the ×1.2 gem bonus each branch node gives, so later unlocks keep taking real time instead of
// snowballing (simulated with 10 aliens: Effects ~30 min, Key ~6 h, Piano Roll ~17 h, whole branch ~3 days).
const MUSIC_COST_GROWTH=1.2;
// v0.2.136: past the first MUSIC_SOFT_N music nodes each one only adds ×MUSIC_LATE_GROWTH, so the last vocal nodes
// (Vocal Stack → Choir → Vocoder) stop turning into multi-hour gem waits
let MUSIC_SOFT_N=28,MUSIC_LATE_GROWTH=1.04;
function musicCostScale(n){return Math.pow(MUSIC_COST_GROWTH,Math.min(n,MUSIC_SOFT_N))*Math.pow(MUSIC_LATE_GROWTH,Math.max(0,n-MUSIC_SOFT_N));}
function musicOwnedCount(){let n=0;for(const k in unlockedSkills)if(unlockedSkills[k]&&k.startsWith('mt_'))n++;return n;}
function _round2(v){if(v<100)return Math.round(v);const p=Math.pow(10,Math.floor(Math.log10(v))-1);return Math.round(v/p)*p;}
function skillCost(node){
  if(typeof node==='string')node=SKILL_MAP[node];
  if(!node)return Infinity;
  if(!node.id.startsWith('mt_'))return node.cost;
  return _round2(node.cost*musicCostScale(musicOwnedCount()));
}
function fmtGems(v){return v<100000?Math.round(v).toLocaleString():formatStore(v);}

// ── v0.2.291: GEAR nodes ──
//  The tree now holds two kinds of node. Idea nodes (the history and music cards) are paid for in Alien Gems, the way
//  everything here always was. Gear nodes are the things the Fusebox used to sell (a pad, then sounds, sequencer
//  tracks, keys) and are paid for in ENERGY, so joules still have somewhere to go every time you tap.
//  A gear node never applies its own effect: it runs the same purchase code the shop card ran, so the two can never
//  disagree about what you own.
function skillPayJ(node){return !!node&&node.pay==='j';}
function skillPriceHtml(node,n){return skillPayJ(node)?fmtJh(n):'💎 '+fmtGems(n);}
function skillHaveJ(){return typeof score==='number'?Math.floor(score):0;}
// ── gear trails (v0.2.292) ──
//  Every ladder the Fusebox used to sell is described once, here: the node prefix, how many levels, the node it hangs
//  from, and the shop card that retires when the branch takes over. Adding the next ladder is one line.
const GEAR_TRAILS=[
  {kind:'pad', pref:'pad_lvl_', max:8, start:2, parent:'pad_kit', card:'padButtonsCard', have:()=>drum.pads},
  // v0.2.309: the tuning script (js/89g) hands the sequencer tracks out now, so this ladder's Fusebox card
  // is retired for good: `always` means "hide it whether or not the tree node was ever bought".
  {kind:'seq', pref:'seq_lvl_', max:MAX_SEQ_TRACKS, start:1, parent:'pad_kit', card:'seqCard', always:true, have:()=>drum.seqTracks}
];
// gear bought in the Fusebox before the tree opened already owns its node
function stSyncGearNodes(){
  if(typeof drum==='undefined'||typeof skillTreeUnlocked==='undefined'||!skillTreeUnlocked)return false;
  let changed=false;
  GEAR_TRAILS.forEach(t=>{
    const have=t.have();
    for(let n=(t.start||2);n<=t.max;n++){const id=t.pref+n;if(n<=have&&!unlockedSkills[id]){unlockedSkills[id]=true;changed=true;}}
  });
  // v0.2.328: the sequencer features are bought one at a time and the branch order is not the old ladder order any
  //   more, so each one is matched by its own FLAG (seqFeatHas), never by how many are owned.
  SKILL_TREE_NODES.forEach(n=>{
    if(n.featId&&!unlockedSkills[n.id]&&typeof seqFeatHas==='function'&&seqFeatHas(n.featId)){unlockedSkills[n.id]=true;changed=true;}
  });
  return changed;
}
// The shop card retires only once the branch can actually sell those things: the player owns the node the trail hangs
// from. Until then the Fusebox keeps selling them, so nobody is ever stuck with no way to buy one.
function stRetireShopGear(){
  GEAR_TRAILS.forEach(t=>{
    // some cards in the Fusebox have no id of their own: they are found from a button inside them
    let card=t.card?document.getElementById(t.card):null;
    if(!card&&t.cardBtn){const btn=document.getElementById(t.cardBtn);card=btn&&btn.closest?btn.closest('.upgrade-card'):null;}
    if(!card)return;
    const gone=t.always||(typeof skillTreeUnlocked!=='undefined'&&skillTreeUnlocked&&!!unlockedSkills[t.parent]);
    if(gone&&card.style.display!=='none')card.style.display='none';
    else if(!gone&&card.style.display==='none')card.style.display='';
  });
}
// opening the Fusebox checks both, so the swap happens the first time you look after unlocking the galaxies
if(typeof openStore==='function'){
  const _osOpen=openStore;
  window.openStore=function(){stSyncGearNodes();stRetireShopGear();return _osOpen.apply(this,arguments);};
}

// ── Gem rate calculation ──
function gemsPerMinute(){
  let rate = totalAliens * BASE_GEMS_PER_ALIEN_PER_MIN;
  if(unlockedSkills['gem_harvester_2']) rate *= 2;
  else if(unlockedSkills['gem_harvester_1']) rate *= 1.5;
  rate *= skillGemMultiplier();
  if(typeof mgGemBonus==='function')rate*=mgGemBonus();   // minigame wins
  return rate;
}
// every skill node with a gem bonus multiplies the gem rate per minute (see gemsOnly: Core and Quad Suns ×1.5, music hubs ×1.1, …)
function skillGemMultiplier(){
  let m=1;
  SKILL_TREE_NODES.forEach(n=>{if(n.gemMult&&unlockedSkills[n.id])m*=n.gemMult;});
  return m;
}

// ── Gem interval ──
function startGemInterval(){
  if(gemInterval) clearInterval(gemInterval);
  // Tick every 5 seconds, award proportional gems
  gemInterval = setInterval(()=>{
    if(totalAliens <= 0) return;
    const perTick = gemsPerMinute() / 12; // 60s / 5s = 12 ticks per minute
    alienGems += perTick;
    updateGemDisplays();
    autoSave();
  }, 5000);
}

function fmtGemRate(v){return v>=1000?Math.round(v).toLocaleString():String(Math.round(v*100)/100);}
function updateGemDisplays(){
  const disp = Math.floor(alienGems);
  const el1 = document.getElementById('gemCountBunker');
  const el2 = document.getElementById('gemCountTree');
  if(el1) el1.textContent = disp.toLocaleString();
  if(el2) el2.textContent = disp.toLocaleString();
  // Show rate display
  const rate = gemsPerMinute();
  const rateEl = document.getElementById('gemRateDisplay');
  // the minigame boost (Planet Hop / Worm Whack / Beat Defense wins) shown right where gems are earned
  const mgB=typeof mgGemBonus==='function'?mgGemBonus():1,mgTxt=mgB>1?` · 🎮 ×${Math.round(mgB*100)/100} from minigames`:'';
  if(rateEl && totalAliens > 0){
    rateEl.textContent = `(${totalAliens} aliens × ${fmtGemRate(rate/totalAliens)}💎/min = ${fmtGemRate(rate)}/min${mgTxt})`;
  }
  const tb=document.getElementById('treeMgBoost');if(tb){tb.textContent=mgB>1?'🎮 ×'+(Math.round(mgB*100)/100):'';tb.style.display=mgB>1?'':'none';}
  // Shop header copy of the gem info (under the balance)
  const sc=document.getElementById('gemCountShop'),sr=document.getElementById('gemRateShop'),sw=document.getElementById('gemInfoShop');
  if(sc)sc.textContent=disp.toLocaleString();
  if(sr&&totalAliens>0)sr.textContent=`(${totalAliens} aliens × ${fmtGemRate(rate/totalAliens)}💎/min = ${fmtGemRate(rate)}/min${mgTxt})`;
  if(sw)sw.style.display=totalAliens>0?'block':'none';   // v0.2.283: block, so the "tap for gem stats" arrow sits after the text instead of on its own line
  if(typeof updateSkillTreeBtn==='function')updateSkillTreeBtn();
  // Show gem counter in bunker once player has any aliens
  const bc = document.getElementById('gemCounterBunker');
  if(bc) bc.style.display = totalAliens > 0 ? 'flex' : 'none';
  // v0.2.287: a skill card that is open keeps up with the gems (its buy button used to freeze at the old count)
  if(typeof window.stRefreshDetail==='function')window.stRefreshDetail();
}

// ── Skill effects ──
function applySkillEffects(){
  // Neural Tap I/II — boost clicksPerTap via multiplier stored on shop
  // Synaptic Chain — handled in doTap
  // Quantum Strike — handled in seqStepMultiplier()
  // Singularity — handled in totalMultiplier
  // Alien Awakening — visual handled in spawnBouncer
  // v0.2.328: the Buddy Keys effect rack is switched live from the tree (js/60 owns the bus)
  if(typeof window.keysRackApply==='function')try{window.keysRackApply();}catch(e){}
}

// ── Check if skill can be unlocked ──
function skillAvailable(id){
  const node = SKILL_MAP[id];
  if(!node) return false;
  if(unlockedSkills[id] || node.retired) return false;
  if(node.needs && !node.needs.every(r => !!unlockedSkills[r])) return false;   // v0.2.384: steps taken off the map (js/97b)
  return node.requires.every(r => !!unlockedSkills[r]); // the Tucana Core itself now has to be bought first (50 gems)
}

// ── Buy skill ──
function buySkill(id){
  const node = SKILL_MAP[id];
  if(!node || unlockedSkills[id]) return;
  if(node.earned){ if(typeof showToast==='function')showToast('That one arrives on its own: play to earn it.'); return; }
  if(!skillAvailable(id)) { showToast('Unlock the required skills first!'); return; }
  const price = skillCost(node);
  // v0.2.291: GEAR is paid for in energy and buys the real thing through its own purchase code
  if(skillPayJ(node)){
    if(skillHaveJ() < price) { showToast('Not enough energy!'); return; }
    // v0.2.328: a sequencer feature bought on its own bubble. The tree charges that upgrade's price and switches it
    //   on through the same tuneGrantFeat the drum screen used, so BPM → ARR → SONG → 32 → 64 can be taken in that
    //   order (the old ladder forced 32 steps before arrangement).
    if(node.featId){
      score-=price;
      if(typeof tuneGrantFeat==='function')tuneGrantFeat(node.featId);
    }
    if(node.gear==='pad'){
      const want = parseInt(String(id).replace('pad_lvl_',''),10);   // the pad number this node builds
      if(drum.pads >= want){ unlockedSkills[id]=true; renderSkillTree(); autoSave(); return; }
      if(drum.pads !== want-1) { showToast('Build the pad before it first.'); return; }
      const before = drum.pads;
      buyNextPad();                       // this is the only place that knows how a pad is added
      if(drum.pads === before) { showToast('That pad is not ready yet.'); return; }
    }
    if(node.gear==='seq'){
      const want = parseInt(String(id).replace('seq_lvl_',''),10);   // tracks owned after this purchase
      if(drum.seqTracks >= want){ unlockedSkills[id]=true; renderSkillTree(); autoSave(); return; }
      if(drum.seqTracks !== want-1) { showToast('Build the track before it first.'); return; }
      const before = drum.seqTracks;
      buySeqTrack();                      // boots the sequencer on the first one, adds a track after that
      if(drum.seqTracks === before) { showToast('That track is not ready yet.'); return; }
    }
    if(node.gear==='key'){
      const want = parseInt(String(id).replace('key_lvl_',''),10);   // voices owned after this purchase
      const have = (typeof shop!=='undefined'&&shop.keysLevel)||0;
      if(have >= want){ unlockedSkills[id]=true; renderSkillTree(); autoSave(); return; }
      if(have !== want-1) { showToast('Unlock the voice before it first.'); return; }
      if(typeof buyNextKeyVoice!=='function' || !buyNextKeyVoice()) { showToast('That voice is not ready yet.'); return; }
    }
    if(node.gear==='party'){
      const want = parseInt(String(id).replace('party_lvl_',''),10);   // styles owned after this purchase
      const have = (typeof shop!=='undefined'&&shop.partyLevel)||0;
      if(have >= want){ unlockedSkills[id]=true; renderSkillTree(); autoSave(); return; }
      if(have !== want-1) { showToast('Unlock the style before it first.'); return; }
      if(typeof buyPartyNext!=='function') { showToast('That party style is not ready yet.'); return; }
      buyPartyNext();
      if(((shop.partyLevel||0)) === have) { showToast('That party style is not ready yet.'); return; }
    }
    if(node.gear==='seqfeat'){
      const want = parseInt(String(id).replace('sf_lvl_',''),10);   // upgrades owned after this purchase
      const have = (typeof shop!=='undefined'&&shop.seqFeat)||0;
      if(have >= want){ unlockedSkills[id]=true; renderSkillTree(); autoSave(); return; }
      if(have !== want-1) { showToast('Unlock the upgrade before it first.'); return; }
      if(typeof buySeqFeatNext!=='function') { showToast('That upgrade is not ready yet.'); return; }
      buySeqFeatNext();
      if(((shop.seqFeat||0)) === have) { showToast('That upgrade is not ready yet.'); return; }
    }
    // v0.2.295: the five power trails own their own buy logic (js/47b), so the tree stays generic here
    if(node.mulGear&&typeof stBuyMultGear==='function'){ stBuyMultGear(id); return; }
    unlockedSkills[id] = true;
    applySkillEffects();
    updateGemDisplays(); renderSkillTree(); updateSkillTreeBtn(); renderUI(); autoSave();
    showToast(`✨ ${node.name} built!`);
    return;
  }
  if(Math.floor(alienGems) < price) { showToast('Not enough Alien Gems!'); return; }
  if(node.placeholder && id !== 'memory_boost') { showToast('🔒 Coming in a future update!'); return; }
  alienGems -= price;
  unlockedSkills[id] = true;
  // Unlock sound if this node grants one
  if(node.soundUnlock){unlockPlanetSound(node.soundUnlock);if(typeof playUnlockPreview==='function')playUnlockPreview(node.soundUnlock,350);} // hear the new sound after the unlock effect
  // Musical Toolkit: show the newly unlocked sequencer feature
  if(typeof applyMusicUnlocks==='function') applyMusicUnlocks(id);
  // quantum_strike is read live by seqStepMultiplier(), nothing to restart
  applySkillEffects();
  updateGemDisplays();
  renderSkillTree();
  updateSkillTreeBtn();
  renderUI();
  autoSave();
  // the Tucana Core, the Quad Suns and the planets get a cutscene (js/63-unlock-cutscenes.js); afterwards the map
  // glides over to the new node. (Test-mode autoplay buys quietly.)
  if(!window.__stQuietBuy && typeof hasUnlockCutscene==='function' && hasUnlockCutscene(id)){
    playUnlockCutscene(id, ()=>{ showToast(`✨ ${node.name} unlocked!`); if(id!=='core' && typeof stFocusNode==='function') stFocusNode(id); });
    return;
  }
  showToast(`✨ ${node.name} unlocked!`);
}

// ── Skill Tree Button render ──
const SKILL_TREE_COST_STR = '25 💎';
function updateSkillTreeBtn(){
  const btn = document.getElementById('skillTreeUnlockBtn');
  const costEl = document.getElementById('skillTreeUnlockCost');
  if(!btn) return;
  if(skillTreeUnlocked){
    btn.className = 'unlocked';
    const nm=btn.querySelector('.st-name');if(nm)nm.textContent = 'EXPLORE THE GALAXIES';
    if(costEl) costEl.textContent = 'OPEN';
  } else {
    const canAfford = Math.floor(alienGems) >= GEM_UNLOCK_COST;
    btn.className = canAfford ? 'can-afford' : '';
    if(costEl) costEl.textContent = canAfford ? `LAUNCH — ${SKILL_TREE_COST_STR}` : `UNLOCK — ${SKILL_TREE_COST_STR}`;
  }  if(typeof window.refreshPageDots==='function') window.refreshPageDots();
}

// ── Skill Tree Modal ──
let stPanX = 0, stPanY = 0, stScale = 1;
let stDragging = false, stLastX = 0, stLastY = 0;
let stPinchDist = 0, stPinchAng = null, stTurning = false;

function openSkillTree(){
  const modal = document.getElementById('skillTreeModal');
  if(!modal) return;
  modal.classList.add('open');
  updateGemDisplays();
  renderSkillTree();
  // Center the tree
  const canvas = document.getElementById('skillTreeCanvas');
  if(canvas){
    stPanX = canvas.clientWidth / 2;
    stPanY = canvas.clientHeight * ((typeof stIs3D==='function'&&stIs3D()) ? ST_ANCHOR_Y : 0.5); // 3D: the camera looks at the core from a little below the middle
    // desktop: start at a zoom that matches the window scale
    stScale = (typeof IS_DESKTOP!=='undefined'&&IS_DESKTOP)?Math.max(.8,Math.min(1.35,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds'))||1)):1;
    // 3D solar system on a narrow screen: start zoomed out enough that the whole sun orbit fits across
    // (v0.2.279: floor raised from 0.30 to 0.66 — at 0.54 the node names were about 5px tall and the whole tree
    //  read as a flat smear, which is what made the 3D view look broken on a phone)
    if(typeof stIs3D==='function'&&stIs3D()) stScale = Math.min(stScale, Math.max(0.66, Math.min(canvas.clientWidth/720, canvas.clientHeight/520))); // (a sideways phone is short: fit the orbit's height too)
    applyStTransform();
    if(typeof stCamIntro==='function') stCamIntro(); // 3D: the camera swoops down into place
  }
}
function closeSkillTree(){
  const modal = document.getElementById('skillTreeModal');
  if(modal) modal.classList.remove('open');
  closeStDetail();
}

const ST_MIN_SCALE = 0.3, ST_MAX_SCALE = 2.5;
// v0.2.330: below this zoom the little names and prices are too small to read, so the map shows bubbles only
const ST_LABEL_SCALE = 0.62;
function applyStTransform(){
  const inner = document.getElementById('skillTreeInner');
  // 3D view: js/35-solar-tree.js turns the pan / zoom into a camera (target, yaw, tilt); flat view: a plain pan + zoom
  if(inner && !(typeof stApply3D==='function' && stApply3D())) inner.style.transform = `translate(${stPanX}px,${stPanY}px) scale(${stScale})`;
  // v0.2.330: one class drives the label fade (see css/style.css), in both the flat and the 3D view
  const modal = document.getElementById('skillTreeModal');
  if(modal) modal.classList.toggle('st-far', (stScale || 1) < ST_LABEL_SCALE);
  const sl = document.getElementById('stZoomSlider');
  if(sl){ // slider position is on a log scale so each notch feels like the same amount of zoom
    const v = Math.log(stScale/ST_MIN_SCALE)/Math.log(ST_MAX_SCALE/ST_MIN_SCALE)*100;
    sl.value = String(Math.round(Math.min(100,Math.max(0,v))));
  }
}
// slide the map by a screen distance (3D: the ground under the camera's target follows, whichever way the camera faces)
function stPanBy(dx, dy){
  if(typeof stCamStop==='function') stCamStop();
  const v = typeof stScreenToPan==='function' ? stScreenToPan(dx, dy) : {x:dx, y:dy};
  stPanX += v.x; stPanY += v.y;
  stClampPan();
}
// v0.2.245: you can't fly off the galaxy. The world point under the camera's target has to stay inside the map's own
// bounds plus about half a screen, so a long drag (or a phone turned sideways) can never leave you staring at empty space.
let _stBoxN=-1,_stBox=null;
function stBox(){
  if(_stBoxN===(typeof SKILL_TREE_NODES!=='undefined'?SKILL_TREE_NODES.length:0)) return _stBox;
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  if(typeof SKILL_TREE_NODES!=='undefined') SKILL_TREE_NODES.forEach(n=>{x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y);});
  if(x0>x1){x0=-800;y0=-800;x1=800;y1=800;}
  _stBoxN=typeof SKILL_TREE_NODES!=='undefined'?SKILL_TREE_NODES.length:0;
  _stBox={x0:x0,y0:y0,x1:x1,y1:y1};
  return _stBox;
}
function stClampPan(){
  const canvas=document.getElementById('skillTreeCanvas'); if(!canvas) return;
  const a=typeof stAnchor==='function'?stAnchor(canvas):{x:canvas.clientWidth/2,y:canvas.clientHeight/2};
  const b=stBox(), s=stScale||1;
  if(!(s>0)||!isFinite(stPanX)||!isFinite(stPanY)){ stPanX=a.x; stPanY=a.y; return; }
  const m=Math.max(canvas.clientWidth,canvas.clientHeight)*.55/s;   // half a screen of slack, whatever the zoom
  const wx=(a.x-stPanX)/s, wy=(a.y-stPanY)/s;
  const cx=Math.min(b.x1+m,Math.max(b.x0-m,wx)), cy=Math.min(b.y1+m,Math.max(b.y0-m,wy));
  if(cx!==wx||cy!==wy){ stPanX=a.x-cx*s; stPanY=a.y-cy*s; }
}
// zoom around the middle of the map (used by the slider, the +/- buttons and the keyboard)
function stZoomTo(newScale){
  const canvas = document.getElementById('skillTreeCanvas'); if(!canvas) return;
  newScale = Math.min(ST_MAX_SCALE, Math.max(ST_MIN_SCALE, newScale));
  const _a = typeof stAnchor==='function' ? stAnchor(canvas) : {x:canvas.clientWidth/2, y:canvas.clientHeight/2};
  const mx = _a.x, my = _a.y;
  if(typeof stCamStop==='function') stCamStop();
  stPanX = mx - (mx - stPanX) * (newScale / stScale);
  stPanY = my - (my - stPanY) * (newScale / stScale);
  stScale = newScale;
  stClampPan();
  applyStTransform();
}

// ── Draw connector line between two nodes ──
function drawLine(inner, x1, y1, x2, y2, active){
  const dx = x2-x1, dy = y2-y1;
  const len = Math.sqrt(dx*dx+dy*dy);
  const angle = Math.atan2(dy, dx) * 180/Math.PI;
  const line = document.createElement('div');
  line.className = 'st-line' + (active?' active':'');
  line.style.cssText = `left:${x1}px;top:${y1}px;width:${len}px;transform:rotate(${angle}deg);`;
  inner.appendChild(line);
}

// ── Curved links (one SVG layer). Each link is coloured by how far you've got:
//    lit = you own the node · next = you can buy it now (a dotted line flowing towards it) · dim = the ??? one step further · ghost = still hidden
function drawLinks(inner, stateOf){
  const NS='http://www.w3.org/2000/svg';
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  SKILL_TREE_NODES.forEach(n=>{x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y);});
  x0-=300;y0-=300;x1+=300;y1+=300;
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('class','st-links');svg.setAttribute('viewBox',`${x0} ${y0} ${x1-x0} ${y1-y0}`);
  svg.style.cssText=`left:${x0}px;top:${y0}px;width:${x1-x0}px;height:${y1-y0}px;`;
  if(typeof stDrawGround==='function') stDrawGround(svg);
  const groups={ghost:[],dim:[],lit:[],next:[]};
  SKILL_TREE_NODES.forEach(node=>{if(node.retired)return;node.requires.forEach(reqId=>{
    if(!SKILL_MAP[reqId]) return;
    if(reqId==='core' && /^sun_/.test(node.id)) return; // the orbit ring replaces core → sun spokes
    const st=stateOf(node.id);
    groups[st==='unlocked'?'lit':st==='available'?'next':st==='silhouette'?'dim':'ghost'].push([reqId,node]);
  });});
  ['ghost','dim','lit','next'].forEach(kind=>groups[kind].forEach(([reqId,node])=>{
    const path=document.createElementNS(NS,'path');
    path.setAttribute('d',stLinkPath(reqId,node.id));path.setAttribute('class','st-link '+kind);
    // v0.2.341: the ends, so the memory diet can hide a line that is nowhere near the camera
    path.dataset.a=reqId;path.dataset.b=node.id;
    if(kind==='lit'||kind==='next') path.style.stroke=BRANCH_COLORS[node.branch]||'#44eebb';
    svg.appendChild(path);
  }));
  inner.appendChild(svg);
}

// ── Render the tree ──
function renderSkillTree(){
  const inner = document.getElementById('skillTreeInner');
  if(!inner) return;
  // v0.2.291: gear bought in the Fusebox before the galaxies opened already owns its node, and the shop retires them
  if(stSyncGearNodes()){if(typeof autoSave==='function')try{autoSave();}catch(e){}}
  stRetireShopGear();
  inner.innerHTML = '';
  if(typeof stLayoutEnsure==='function') stLayoutEnsure(); // js/62-tree-layout.js grows the organic map (once)

  // Visibility state for each node: unlocked -> available -> hidden.
  // v0.2.327 (Tyler): only the bubbles that are next show, nothing further. The old "silhouette" step (the row of "?"
  //   bubbles one past what you can buy) is gone, so you can never see a chain you have not reached yet.
  // v0.2.309: nodes the tuning script hands out (js/89g) are `retired`, so they never show and never sell.
  const availableIds = new Set(
    SKILL_TREE_NODES.filter(n => !n.retired && !n.earned && !unlockedSkills[n.id] && skillAvailable(n.id)).map(n=>n.id)
  );
  // v0.2.327 (Tyler): a path stays completely hidden until its own Quad Sun is lit, even for things you already own
  //   (they are revealed by that sun's ignition, not shown straight away). The suns and the Core themselves are open.
  const SUN_OF_BRANCH={planets:'sun_planets',points:'sun_points',minigames:'sun_minigames',aliens:'sun_aliens'};
  const sunOpen=node=>{
    if(!node||node.id==='core'||/^sun_/.test(node.id))return true;
    const sun=SUN_OF_BRANCH[node.branch];
    return !sun||!!unlockedSkills[sun];
  };

  const silhouetteIds = new Set();   // (kept for the renderer below: nothing is a silhouette any more)
  const stateOf = id => {
    const n=SKILL_MAP[id];
    if(n&&!sunOpen(n))return 'hidden';          // its Quad Sun is not lit yet: the whole path is still dark
    if(unlockedSkills[id])return 'unlocked';
    return availableIds.has(id)?'available':'hidden';
  };
  // soft nebula glow around the explored parts of the galaxy, and orbit rings round the planets (behind everything)
  if(typeof stDrawDecor==='function') stDrawDecor(inner, stateOf);

  // Draw branch labels
  const branchLabels = [
    {text:'🪐 PLANET ATLAS', x:-250, y:-330, color:BRANCH_COLORS.planets, branch:'planets'},
    {text:'🎵 MUSICAL TOOLKIT', x:200, y:-80, color:BRANCH_COLORS.points, branch:'points'},
    {text:'🃏 MINIGAMES', x:-340, y:60, color:BRANCH_COLORS.minigames, branch:'minigames'},
    {text:'🛸 ALIEN EVO', x:200, y:60, color:BRANCH_COLORS.aliens, branch:'aliens'},
  ];
  // v0.2.327 (Tyler): a path stays completely hidden until its own Quad Sun is lit, even for things you already own
  //   (they are revealed by that sun's ignition, not shown straight away). The suns and the Core themselves are open.
  branchLabels.forEach(bl=>{
    if(bl.branch&&unlockedSkills[SUN_OF_BRANCH[bl.branch]]===undefined)return;   // (never happens; keeps older builds safe)
    if(bl.branch&&!unlockedSkills[SUN_OF_BRANCH[bl.branch]])return;              // the sun is not lit: no sign post yet
    const lbl = document.createElement('div');
    lbl.className = 'st-branch-label';
    lbl.style.cssText = `left:${bl.x}px;top:${bl.y}px;color:${bl.color};transform:translateX(-50%);`;
    lbl.textContent = bl.text;
    inner.appendChild(lbl);
  });

  // The four Quad Suns orbit the core on a ring (js/35-solar-tree.js); the paths stay put and start from the ring
  if(typeof stDrawOrbit==='function') stDrawOrbit(inner);

  // Draw connector lines first (behind nodes): smooth curves when the organic layout is loaded, straight lines otherwise
  if(typeof stLinkPath==='function') drawLinks(inner, stateOf);
  else SKILL_TREE_NODES.forEach(node=>{
    node.requires.forEach(reqId=>{
      const req = SKILL_MAP[reqId];
      if(!req) return;
      if(reqId==='core' && /^sun_/.test(node.id)) return; // the orbit ring replaces core → sun spokes
      const active = unlockedSkills[node.id] || unlockedSkills[reqId];
      // Line from center of req node to center of this node
      drawLine(inner, req.x, req.y, node.x, node.y, active);
    });
  });

  // Draw nodes
  SKILL_TREE_NODES.forEach(node=>{
    if(node.retired) return;   // v0.2.384: drum-screen unlocks and freebies are off the map (js/97b)
    if(!sunOpen(node)) return; // hidden until its Quad Sun is lit
    const isCenter = node.id === 'core';
    const isUnlocked = !!unlockedSkills[node.id];
    const isAvailable = availableIds.has(node.id);
    const isSilhouette = !isCenter && !isUnlocked && !isAvailable && silhouetteIds.has(node.id);
    // Skip nodes that are too far away
    if(!isCenter && !isUnlocked && !isAvailable && !isSilhouette) return;

    const el = document.createElement('div');
    el.className = 'st-node' +
      (isCenter ? ' center' : '') +
      (node.hub ? ' hub' : '') +
      (isUnlocked ? ' unlocked' : '') +
      (isAvailable ? ' available' : '') +
      (isSilhouette ? ' silhouette' : '') +
      (!isUnlocked && !isAvailable && !isSilhouette && !isCenter ? ' locked' : '');
    const isHub = !!node.hub;
    const r = isCenter ? 36 : isHub ? 42 : 27;
    el.style.cssText = `left:${node.x - r}px;top:${node.y - r}px;`;
    el._mx = node.x; el._my = node.y;   // map position, for the 3D view's off-screen culling (js/81)

    const circle = document.createElement('div');
    circle.className = 'st-node-circle';
    if(isUnlocked) circle.style.borderColor = '#44eebb';
    else if(isSilhouette) circle.style.borderColor = '#0a0a0f';
    else circle.style.borderColor = BRANCH_COLORS[node.branch] || '#333';
    // Silhouette shows ? instead of icon
    if(isSilhouette){ circle.textContent = '?'; }
    else if(typeof window.stIconURL==='function'){
      // v0.2.288: a drawn picture instead of the emoji (see js/99b-skill-icons.js)
      const _u = window.stIconURL(node.id);
      if(_u){ const _ic = document.createElement('span'); _ic.className = 'st-ico'; _ic.style.backgroundImage = 'url(' + _u + ')'; circle.appendChild(_ic); }
      else circle.textContent = node.icon;
    } else circle.textContent = node.icon;

    const check = document.createElement('div');
    check.className = 'st-node-check';
    check.textContent = '✓';
    circle.appendChild(check);

    const label = document.createElement('div');
    label.className = 'st-node-label';
    // Silhouette hides name
    label.textContent = isSilhouette ? '???' : node.name;

    const costEl = document.createElement('div');
    costEl.className = 'st-node-cost';
    // v0.2.291: gear nodes show their energy price instead of gems
    costEl.innerHTML = skillPayJ(node) ? fmtJh(skillCost(node)) : `💎 ${fmtGems(skillCost(node))}`;

    el.appendChild(circle);
    el.appendChild(label);
    if(!isSilhouette) el.appendChild(costEl); // (hidden by CSS once unlocked)

    el.addEventListener('click', e=>{
      e.stopPropagation();
      if(isSilhouette) return; // silhouettes aren't clickable
      openStDetail(node.id, el);
    });

    el.dataset.node = node.id;
    if(/^sun_/.test(node.id)) el.dataset.sun = node.id;
    if(typeof stDressNode==='function') stDressNode(el, node, isUnlocked ? 'unlocked' : isAvailable ? 'available' : 'silhouette'); // suns, planets and continents become lit spheres
    inner.appendChild(el);
  });
  if(typeof stSplitGround==='function') stSplitGround(); // links, rings and glows move to the ground layer under the bubbles (js/35)
  if(typeof stOrbitRefresh==='function') stOrbitRefresh();
}

// ── Node detail popup ──
let _stDetailNode = null;
function openStDetail(id, fromEl){
  const node = SKILL_MAP[id];
  if(!node) return;
  const isUnlocked = !!unlockedSkills[id];
  const isAvailable = !isUnlocked && skillAvailable(id);
  // Don't open for silhouette/hidden nodes
  if(!isUnlocked && !isAvailable) return;
  _stDetailNode = id;
  const price = skillCost(node);
  const payJ = skillPayJ(node);
  const have = payJ ? skillHaveJ() : Math.floor(alienGems);
  const canAfford = have >= price;
  const isPlaceholder = node.placeholder;

  const _icEl = document.getElementById('stDetailIcon');
  if(_icEl && typeof window.stIconURL === 'function'){
    _icEl.textContent = '';
    const _s = document.createElement('span'); _s.className = 'st-ico-big'; _s.style.backgroundImage = 'url(' + window.stIconURL(node.id) + ')';
    _icEl.appendChild(_s);
  } else document.getElementById('stDetailIcon').textContent = node.icon;
  document.getElementById('stDetailName').textContent = node.name;
  document.getElementById('stDetailDesc').textContent = node.desc;
  const factEl = document.getElementById('stDetailFact');
  if(factEl){
    factEl.style.display = node.fact ? '' : 'none';
    factEl.innerHTML = '';
    if(node.fact){
      const h = document.createElement('div'); h.className = 'st-fact-head'; h.textContent = node.hub ? '💡 MUSIC 101' : '💡 DID YOU KNOW?';
      const t = document.createElement('div'); t.className = 'st-fact-text'; t.textContent = node.fact;
      factEl.appendChild(h); factEl.appendChild(t);
    }
  }
  document.getElementById('stDetailCost').innerHTML = isUnlocked ? '✓ UNLOCKED' : (payJ ? fmtJh(price) + ' ENERGY' : `💎 ${fmtGems(price)} GEMS`);

  // v0.2.287: the buy button used to freeze at the gem count it opened with — the counter kept ticking but the
  // card still said NEED N MORE GEMS, so you had to close and reopen it. This repaints the button on demand.
  function stPaintDetailBuy(node, id){
    const isUnlocked = !!unlockedSkills[id], price = skillCost(node);
    const payJ = skillPayJ(node);
    const have = payJ ? skillHaveJ() : Math.floor(alienGems);
    const canAfford = have >= price;
    const txt = (el, s) => { if(el && el.textContent !== s) el.textContent = s; };
    const costEl = document.getElementById('stDetailCost');
    if(costEl){const s = isUnlocked ? '✓ UNLOCKED' : (payJ ? fmtJh(price) + ' ENERGY' : `💎 ${fmtGems(price)} GEMS`); if(costEl.innerHTML !== s) costEl.innerHTML = s;}
    const buyBtn = document.getElementById('stDetailBuyBtn');
    if(!buyBtn) return;
    const money = payJ ? fmtJ(price) : '💎 ' + fmtGems(price);
    const short = payJ ? fmtJ(price - have) : fmtGems(price - have) + ' GEMS';
    let label = '', cls = '', off = false;
    if(isUnlocked && typeof hasUnlockCutscene==='function' && hasUnlockCutscene(id)){
      label = '▶ WATCH AGAIN'; cls = 'replay'; off = false;      // replay its unlock cutscene
    } else if(isUnlocked){
      label = '✓ UNLOCKED'; cls = 'owned'; off = true;
    } else if(node.placeholder && id !== 'memory_boost'){
      label = '🔒 COMING SOON'; cls = ''; off = true;
    } else if(!skillAvailable(id)){
      label = '🔒 LOCKED'; cls = ''; off = true;
    } else if(!canAfford){
      label = `NEED ${short} MORE`; cls = ''; off = true;
    } else {
      label = `UNLOCK - ${money}`; cls = ''; off = false;
    }
    txt(buyBtn, label);
    if(buyBtn.className !== cls) buyBtn.className = cls;
    if(buyBtn.disabled !== off) buyBtn.disabled = off;
  }
  window.stRefreshDetail = function(){
    const id = _stDetailNode; if(!id) return;
    const pop = document.getElementById('stDetailPop');
    if(!pop || !pop.classList.contains('open')) return;
    const node = SKILL_MAP[id]; if(node) stPaintDetailBuy(node, id);
  };

  const buyBtn = document.getElementById('stDetailBuyBtn');
  stPaintDetailBuy(node, id);

  const pop = document.getElementById('stDetailPop');
  pop.classList.add('open');

  // Position next to the node, always fully on screen (uses the popup's real size)
  const canvas = document.getElementById('skillTreeCanvas');
  const cr = canvas ? canvas.getBoundingClientRect() : {left:0,top:0,width:window.innerWidth,height:window.innerHeight};
  let sx = cr.left + stPanX + node.x * stScale;
  let sy = cr.top + stPanY + node.y * stScale;
  let nodeR = (node.id==='core' ? 36 : node.hub ? 42 : 27) * stScale;
  // use where the bubble really is on screen (3D view, orbiting suns)
  if(!fromEl || !fromEl.querySelector) fromEl = document.querySelector('#skillTreeInner .st-node[data-node="'+id+'"]');
  const _circ = fromEl ? fromEl.querySelector('.st-node-circle') : null;
  if(_circ){ const b=_circ.getBoundingClientRect(); if(b.width>0){ sx=b.left+b.width/2; sy=b.top+b.height/2; nodeR=b.width/2; } }
  const vw = window.innerWidth, vh = window.innerHeight, M = 8;
  pop.style.maxHeight = (vh - M*2) + 'px';
  pop.style.overflowY = 'auto';
  pop.style.left = '0px'; pop.style.top = '0px';
  const pw = Math.min(pop.offsetWidth, vw - M*2), ph = Math.min(pop.offsetHeight, vh - M*2);
  const gap = 14, labelH = 34 * stScale; // room for the node's name + price under the bubble
  const clampX = x => Math.max(M, Math.min(vw - pw - M, x));
  const clampY = y => Math.max(M, Math.min(vh - ph - M, y));
  let left, top;
  const below = sy + nodeR + labelH + gap, above = sy - nodeR - gap - ph;
  if(below + ph <= vh - M){ left = clampX(sx - pw/2); top = below; }
  else if(above >= M){ left = clampX(sx - pw/2); top = above; }
  else if(sx + nodeR + gap + pw <= vw - M){ left = sx + nodeR + gap; top = clampY(sy - ph/2); }
  else if(sx - nodeR - gap - pw >= M){ left = sx - nodeR - gap - pw; top = clampY(sy - ph/2); }
  else {
    // no room anywhere (phones): slide the map so the bubble sits just above the popup at the bottom of the screen
    const wantSy = vh - M - ph - gap - labelH - nodeR;
    const topLimit = cr.top + nodeR + 4;
    if(wantSy >= topLimit){ stPanBy(0, wantSy - sy); applyStTransform(); left = clampX(sx - pw/2); top = vh - M - ph; }
    else { left = clampX((vw - pw)/2); top = clampY((vh - ph)/2); } // tiny screens: centre it
  }
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}
function closeStDetail(){
  document.getElementById('stDetailPop').classList.remove('open');
  _stDetailNode = null;
}

// ── Zoom slider + arrow-key panning ──
(function(){
  const sl = document.getElementById('stZoomSlider');
  sl && sl.addEventListener('input', ()=>{
    stZoomTo(ST_MIN_SCALE * Math.pow(ST_MAX_SCALE/ST_MIN_SCALE, (+sl.value)/100));
  });
  const zin = document.getElementById('stZoomIn'), zout = document.getElementById('stZoomOut');
  zin && zin.addEventListener('click', ()=>stZoomTo(stScale*1.25));
  zout && zout.addEventListener('click', ()=>stZoomTo(stScale/1.25));
  // arrow keys glide the map (hold to keep moving); + / - zoom
  const held = {};
  let raf = 0, lastT = 0;
  function treeOpen(){ const m = document.getElementById('skillTreeModal'); return !!(m && m.classList.contains('open')); }
  function step(t){
    raf = 0;
    if(!treeOpen()){ for(const k in held) delete held[k]; return; }
    const dt = Math.min(48, t - lastT || 16); lastT = t;
    const sp = 0.7 * dt; // px per frame-ms
    let moved = false;
    if(held.ArrowLeft){ stPanBy(sp, 0); moved = true; }
    if(held.ArrowRight){ stPanBy(-sp, 0); moved = true; }
    if(held.ArrowUp){ stPanBy(0, sp); moved = true; }
    if(held.ArrowDown){ stPanBy(0, -sp); moved = true; }
    if(moved) applyStTransform();
    if(Object.keys(held).length) raf = requestAnimationFrame(step);
  }
  window.addEventListener('keydown', e=>{
    if(!treeOpen()) return;
    const tg = e.target && e.target.tagName;
    if(tg === 'INPUT' && e.target.type !== 'range') return;
    if(tg === 'TEXTAREA' || tg === 'SELECT') return;
    if(e.key.startsWith('Arrow')){
      e.preventDefault(); e.stopPropagation();
      held[e.key] = true;
      if(!raf){ lastT = performance.now(); raf = requestAnimationFrame(step); }
    } else if(e.key === '+' || e.key === '='){ e.preventDefault(); stZoomTo(stScale*1.15); }
    else if(e.key === '-' || e.key === '_'){ e.preventDefault(); stZoomTo(stScale/1.15); }
    else if(e.key === 'Escape'){ closeSkillTree(); }
  }, true);
  window.addEventListener('keyup', e=>{ delete held[e.key]; });
  window.addEventListener('blur', ()=>{ for(const k in held) delete held[k]; });
})();

// ── Pan/drag the canvas ──
function initSkillTreePan(){
  const canvas = document.getElementById('skillTreeCanvas');
  if(!canvas) return;

  // Mouse drag
  canvas.addEventListener('mousedown', e=>{
    if(e.target.closest('.st-node')) return;
    stDragging = true; stLastX = e.clientX; stLastY = e.clientY;
    stTurning = (e.button === 2 || e.shiftKey) && typeof stIs3D==='function' && stIs3D(); // 3D: right-drag / shift-drag turns the camera
    canvas.classList.add('dragging');
  });
  window.addEventListener('mousemove', e=>{
    if(!stDragging) return;
    if(stTurning){ if(typeof stCamStop==='function') stCamStop(); stTurn((e.clientX - stLastX) * -.35, (e.clientY - stLastY) * -.25); }
    else stPanBy(e.clientX - stLastX, e.clientY - stLastY);
    stLastX = e.clientX; stLastY = e.clientY;
    applyStTransform();
  });
  window.addEventListener('mouseup', ()=>{ stDragging = false; canvas.classList.remove('dragging'); if(typeof stBBForce==='function') stBBForce(); applyStTransform(); });

  // Touch drag (1 finger) and pinch (2 fingers)
  canvas.addEventListener('touchstart', e=>{
    if(e.touches.length === 1 && !e.target.closest('.st-node')){
      stDragging = true;
      stLastX = e.touches[0].clientX; stLastY = e.touches[0].clientY;
    }
    if(e.touches.length === 2){
      stDragging = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      stPinchDist = Math.sqrt(dx*dx+dy*dy);
      stPinchAng = Math.atan2(dy, dx);
    }
  },{passive:true});
  canvas.addEventListener('touchmove', e=>{
    if(e.touches.length === 1 && stDragging){
      stPanBy(e.touches[0].clientX - stLastX, e.touches[0].clientY - stLastY);
      stLastX = e.touches[0].clientX; stLastY = e.touches[0].clientY;
      applyStTransform();
    }
    if(e.touches.length === 2){
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx*dx+dy*dy);
      if(stPinchDist > 0){
        // pinch zooms around the camera's target; twisting the two fingers turns the camera (3D only)
        const newScale = Math.min(ST_MAX_SCALE, Math.max(ST_MIN_SCALE, stScale * dist / stPinchDist));
        const a = typeof stAnchor==='function' ? stAnchor(canvas) : null;
        if(a && typeof stIs3D==='function' && stIs3D()){
          if(typeof stCamStop==='function') stCamStop();
          stPanX = a.x - (a.x - stPanX) * (newScale / stScale); stPanY = a.y - (a.y - stPanY) * (newScale / stScale);
          const ang = Math.atan2(dy, dx);
          if(stPinchAng !== null){ let d = (ang - stPinchAng) * 180 / Math.PI; if(d > 180) d -= 360; if(d < -180) d += 360; if(Math.abs(d) < 40) stTurn(d); }
          stPinchAng = ang;
        }
        stScale = newScale;
        applyStTransform();
      }
      stPinchDist = dist;
    }
  },{passive:true});
  canvas.addEventListener('touchend', ()=>{ stDragging = false; stPinchDist = 0; stPinchAng = null; if(typeof stBBForce==='function') stBBForce(); applyStTransform(); },{passive:true});

  // Scroll wheel zoom (desktop)
  canvas.addEventListener('wheel', e=>{
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    // Zoom toward cursor position
    const r = canvas.getBoundingClientRect();
    let mx = e.clientX - r.left;
    let my = e.clientY - r.top;
    if(typeof stIs3D==='function' && stIs3D()){ const a = stAnchor(canvas); mx = a.x; my = a.y; if(typeof stCamStop==='function') stCamStop(); } // 3D: zoom towards what the camera looks at
    const newScale = Math.min(ST_MAX_SCALE, Math.max(ST_MIN_SCALE, stScale * delta));
    // Adjust pan so zoom centres on cursor
    stPanX = mx - (mx - stPanX) * (newScale / stScale);
    stPanY = my - (my - stPanY) * (newScale / stScale);
    stScale = newScale;
    applyStTransform();
  }, {passive: false});

  // Close detail on canvas click (not on node)
  canvas.addEventListener('click', e=>{
    if(!e.target.closest('.st-node') && !e.target.closest('#stDetailPop')) closeStDetail();
  });
}

// ── Wire buttons ──
document.getElementById('skillTreeUnlockBtn')&&document.getElementById('skillTreeUnlockBtn').addEventListener('click',()=>{
  if(document.body.classList.contains('galaxy-intro')) return;   // the release that finished a hold-to-launch
  if(skillTreeUnlocked){ openSkillTree(); return; }
  if(Math.floor(alienGems) < GEM_UNLOCK_COST){ showToast('Need 25 💎 Alien Gems to Explore the Galaxies!'); return; }
  // affordable: the unlock happens by holding the button (js/59-galaxy-intro.js); a quick tap just nudges it
  if(typeof window.stHoldNudge==='function'){ window.stHoldNudge(); return; }
  window.doSkillTreeUnlock();
});
window.doSkillTreeUnlock=function(){
  if(skillTreeUnlocked||Math.floor(alienGems) < GEM_UNLOCK_COST) return;
  alienGems -= GEM_UNLOCK_COST;
  updateGemDisplays();
  skillTreeUnlocked = true;
  renderUI();
  autoSave();
  updateSkillTreeBtn();
  // a short hyperspace intro, then the tree opens underneath it as it fades
  if(typeof playGalaxyIntro==='function')playGalaxyIntro(()=>openSkillTree(),()=>showToast('🌌 Explore the Galaxies unlocked! Find it at the top of the Fusebox.'));
  else{showToast('🌌 Explore the Galaxies unlocked! Find it at the top of the Fusebox.');openSkillTree();}
};
document.getElementById('skillTreeCloseBtn')&&document.getElementById('skillTreeCloseBtn').addEventListener('click', closeSkillTree);
document.getElementById('stDetailBuyBtn')&&document.getElementById('stDetailBuyBtn').addEventListener('click',()=>{
  const id=_stDetailNode;
  if(id && unlockedSkills[id] && typeof hasUnlockCutscene==='function' && hasUnlockCutscene(id)){ closeStDetail(); playUnlockCutscene(id); return; } // WATCH AGAIN
  if(id) buySkill(id); closeStDetail(); });
const _stDetailClose = document.getElementById('stDetailClose');
if(_stDetailClose){
  _stDetailClose.onclick = closeStDetail;
  _stDetailClose.ontouchend = (e)=>{ e.preventDefault(); closeStDetail(); };
}

// Init pan
initSkillTreePan();

// ── Hook into renderUI for skill tree button state ──
const _stOrigRenderUI = renderUI;

// ── Apply skill tree multipliers to game systems ──
// Injected into existing functions via checks

// ── Level Adjust Mode ──
let levelAdjMode=false;
let _velLayer=null,_velStep=-1,_velBtn=null;

function setLevelAdjMode(on){
  levelAdjMode=on;
  const b=document.getElementById('seqLevelAdjBtn');
  const bf=document.getElementById('seqFullLevelAdjBtn');
  if(b){b.classList.toggle('active',on);b.style.borderColor=on?'#a0a8ff':'#2a2a4a';b.style.color=on?'#a0a8ff':'';}
  if(bf){bf.classList.toggle('active',on);bf.style.borderColor=on?'#a0a8ff':'#2a2a4a';bf.style.color=on?'#a0a8ff':'';}
  if(!on)closeVelPopover();
}

function openVelPopover(layer,si,btn){
  _velLayer=layer;_velStep=si;_velBtn=btn;
  const vol=layer.vols[si]||100;
  const slider=document.getElementById('velSlider');
  const valEl=document.getElementById('velValue');
  if(slider)slider.value=vol;
  if(valEl)valEl.textContent=vol;
  // Position near the button
  const pop=document.getElementById('velPopover');
  if(!pop)return;
  const r=btn.getBoundingClientRect();
  const pw=168,ph=110;
  let left=r.left+(r.width/2)-(pw/2);
  let top=r.top-ph-8;
  if(top<8)top=r.bottom+8;
  if(left<8)left=8;
  if(left+pw>window.innerWidth-8)left=window.innerWidth-pw-8;
  pop.style.left=left+'px';
  pop.style.top=top+'px';
  pop.style.display='flex';
}

function closeVelPopover(){
  const pop=document.getElementById('velPopover');
  if(pop)pop.style.display='none';
  _velLayer=null;_velStep=-1;_velBtn=null;
}

const _velSlider=document.getElementById('velSlider');
const _velValue=document.getElementById('velValue');
const _velConfirm=document.getElementById('velConfirm');

_velSlider&&_velSlider.addEventListener('input',()=>{if(_velValue)_velValue.textContent=_velSlider.value;});

_velConfirm&&_velConfirm.addEventListener('click',()=>{
  if(!_velLayer||_velStep<0)return;
  const v=parseInt(_velSlider.value)||100;
  _velLayer.vols[_velStep]=v;
  const opacity=String(0.3+0.7*(v/100));
  if(_velBtn){_velBtn.style.opacity=opacity;}
  if(_velLayer.fullStepEls[_velStep])_velLayer.fullStepEls[_velStep].style.opacity=opacity;
  if(_velLayer.stepEls[_velStep])_velLayer.stepEls[_velStep].style.opacity=opacity;
  closeVelPopover();
  autoSave();
});

// Close popover on outside click
document.addEventListener('pointerdown',e=>{
  const pop=document.getElementById('velPopover');
  if(pop&&pop.style.display!=='none'&&!pop.contains(e.target))closeVelPopover();
},{capture:true,passive:true});

const _lvlBtn=document.getElementById('seqLevelAdjBtn');
const _lvlBtnFull=document.getElementById('seqFullLevelAdjBtn');
_lvlBtn&&_lvlBtn.addEventListener('click',()=>setLevelAdjMode(!levelAdjMode));
_lvlBtnFull&&_lvlBtnFull.addEventListener('click',()=>setLevelAdjMode(!levelAdjMode));
// Reset level adj mode when closing full modal

// ── Reset Sequencer ──
function openSeqResetModal(){
  closeSettings();
  document.getElementById('seqResetModal').style.display='flex';
}
function closeSeqResetModal(){
  document.getElementById('seqResetModal').style.display='none';
}

function clearCurrentNotes(){
  if(typeof clearRollLayers==='function')clearRollLayers('all');
  // Clear all steps in all current editor layers
  seqLayers.forEach(layer=>{
    layer.steps.fill(false);
    layer.stepEls.forEach(el=>el.classList.remove('on'));
    layer.fullStepEls&&layer.fullStepEls.forEach(el=>el.classList.remove('on'));
  });
  closeSeqResetModal();
  showToast('🎛 Current pattern cleared');
  autoSave();
}

function clearSavedPatternsAndArrangements(){
  savedPatterns=[];
  savedArrangements=[];
  songSlots=[];
  arrangement=[];
  buildPatLibrary&&buildPatLibrary();
  buildArrGrid&&buildArrGrid();
  closeSeqResetModal();
  showToast('🎛 Patterns, arrangements & songs cleared');
  autoSave();
}

function fullSeqReset(){
  if(typeof pianoRoll!=='undefined'){pianoRoll={layers:[]};if(typeof refreshRollUI==='function')refreshRollUI();}
  if(typeof voxLoad==='function')voxLoad(null); // vocal takes go too (the audio is cleaned up next time the game loads)
  if(typeof automationLoad==='function')automationLoad(null);
  // Clear current notes
  seqLayers.forEach(layer=>{
    layer.steps.fill(false);
    layer.stepEls.forEach(el=>el.classList.remove('on'));
    layer.fullStepEls&&layer.fullStepEls.forEach(el=>el.classList.remove('on'));
  });
  // Clear saved
  savedPatterns=[];savedArrangements=[];songSlots=[];arrangement=[];
  // Reset BPM
  seqBpm=100;updateBpmDisplay();
  if(seqPlaying){stopSeq();startSeq();}
  // Restore default sounds on pads
  for(let i=0;i<padSounds.length;i++) padSounds[i]=i<drum.pads?(PAD_DEFAULT_SOUNDS[i]||null):null;
  rebuildPadGrid();
  // Rebuild sequencer with default first layer
  if(drum.seqTracks>0){
    seqLayersContainer.innerHTML='';seqLayers=[];
    addSeqLayer('hihat');
    ensureAllTracks();
    updateSeqAddBtn();
  }
  closeSeqResetModal();
  showToast('🎛 Sequencer fully reset to defaults');
  autoSave();
}

document.getElementById('settingsSeqResetBtn')&&document.getElementById('settingsSeqResetBtn').addEventListener('click',openSeqResetModal);
document.getElementById('seqResetSteps')&&document.getElementById('seqResetSteps').addEventListener('click',()=>{if(confirm('Clear all current notes in the pattern editor?'))clearCurrentNotes();});
document.getElementById('seqResetPatterns')&&document.getElementById('seqResetPatterns').addEventListener('click',()=>{if(confirm('Delete all saved patterns, arrangements and songs? This cannot be undone.'))clearSavedPatternsAndArrangements();});
document.getElementById('seqResetFull')&&document.getElementById('seqResetFull').addEventListener('click',()=>{if(confirm('Full sequencer reset? Clears all notes, patterns, arrangements, resets BPM and pad sounds. Cannot be undone.'))fullSeqReset();});
document.getElementById('seqResetCancel')&&document.getElementById('seqResetCancel').addEventListener('click',closeSeqResetModal);
document.getElementById('seqResetModal')&&document.getElementById('seqResetModal').addEventListener('click',e=>{if(e.target===document.getElementById('seqResetModal'))closeSeqResetModal();});
document.getElementById('settingsPanel')&&document.getElementById('settingsPanel').addEventListener('click',function(e){
  if(e.target===this) closeSettings();
});

// Settings open button (the new bottom-left button)
document.getElementById('settingsOpenBtn')&&document.getElementById('settingsOpenBtn').addEventListener('click',openSettings);
document.getElementById('settingsOpenBtn')&&document.getElementById('settingsOpenBtn').addEventListener('touchend',function(e){e.preventDefault();openSettings();});

// Patch the existing particle spawn to respect settings
const _origSpawnParticle = typeof spawnParticle==='function' ? spawnParticle : null;
// We'll patch via the doTap path — intercept at CSS level with a body class
function applyParticleSetting(){
  document.body.classList.toggle('no-particles', !v5Settings.particles);
}

// Patch spawnParticle calls via CSS: hide particles when disabled
// Add the CSS rule dynamically
(function(){
  const style=document.createElement('style');
  style.textContent='body.no-particles .particle{display:none!important;}';
  document.head.appendChild(style);
})();

// ── Init sequence ──
(function initV5(){
  loadV5Settings();
  applyParticleSetting();
  applyDesktopMode();

  // After layout settles, position collapse buttons
  requestAnimationFrame(()=>{
    repositionCollapseButtons();
    // Watch for sidebar transitions to reposition
    ['storeView','bunkerView'].forEach(id=>{
      const el=document.getElementById(id);
      if(el) el.addEventListener('transitionend', repositionCollapseButtons);
    });
  });

  // Re-check on resize (e.g. user resizes browser window)
  window.addEventListener('resize',()=>{
    repositionCollapseButtons();
  });
})();

// ── Egg Reward ──
const eggRewardClose=document.getElementById('eggRewardClose');
eggRewardClose&&eggRewardClose.addEventListener('click',()=>{
  const m=document.getElementById('eggRewardModal');
  if(m)m.style.display='none';
  hasReceivedEgg=true;
  buildIncubatorGrid();
  updateIncubatorVisibility();
  autoSave();
  showToast('Your light egg is waiting at the top of the Bunker!');
});
// Close on backdrop tap
const eggModal=document.getElementById('eggRewardModal');
eggModal&&eggModal.addEventListener('click',e=>{if(e.target===eggModal){/* don't close on backdrop — force them to click Claim */}});

// ── Contextual Hints ──
function checkContextualHints(){
  if(activeSlot<0)return;
  if(document.body.classList.contains('nav-locked'))return;   // no bunker yet (it opens with the first buddy)
  // Only show one at a time; check in priority order
  if(score>=750000&&!shownHints.tips){
    shownHints.tips=true;autoSave();
    showHintModal('💡',"Open the VAULT in the Bunker: tips that earn Point Multipliers, plus music lessons and words that grow as you play!");
    return;
  }
  if(typeof mgBought!=='undefined'&&!mgBought.match&&alienGems>=1&&!shownHints.matchingIntro&&matchLevelsCompleted<0){
    shownHints.matchingIntro=true;shownHints.matchingGame=true;autoSave();
    showHintModal('🃏','Unlock the Matching Game in the Bunker for 1 Alien Gem to gain Point Multipliers!');
    return;
  }
}

let _hintCanDismiss=false;
let _hintDismissTimer=null;

function showHintModal(emoji,text){
  if(typeof HINT_POPUPS_ON!=='undefined'&&!HINT_POPUPS_ON)return;   // pop-ups off for now (js/17)
  const el=document.getElementById('hintModal');
  const em=document.getElementById('hintModalIcon');
  const tx=document.getElementById('hintModalText');
  const btn=document.getElementById('hintModalClose');
  if(!el)return;
  if(em)em.textContent=emoji;
  if(tx)tx.textContent=text;
  el.style.display='flex';
  // Lock dismiss briefly (0.5s) so a stray tap can't skip it, but speedrunners aren't held up
  _hintCanDismiss=false;
  if(btn){btn.style.opacity='.35';btn.style.pointerEvents='none';}
  if(_hintDismissTimer)clearTimeout(_hintDismissTimer);
  _hintDismissTimer=setTimeout(()=>{
    _hintCanDismiss=true;
    if(btn){btn.style.opacity='';btn.style.pointerEvents='';}
  },500);
}

function closeHintModal(){
  if(!_hintCanDismiss)return;
  document.getElementById('hintModal').style.display='none';
}

const _hintDismiss=document.getElementById('hintModalClose');
if(_hintDismiss){
  _hintDismiss.addEventListener('click',closeHintModal);
  _hintDismiss.addEventListener('touchend',e=>{e.preventDefault();closeHintModal();});
}
const _hintModalEl=document.getElementById('hintModal');
if(_hintModalEl){
  _hintModalEl.addEventListener('click',e=>{if(e.target===_hintModalEl)closeHintModal();});
}

// Mark tips as seen when tips button clicked
const _tipsBtnHint=document.getElementById('tipsBtn');
if(_tipsBtnHint){_tipsBtnHint.addEventListener('click',()=>{shownHints.tips=true;},{capture:true,passive:true});}

// Mark matching as seen when matching game opens
const _matchBtnHint=document.getElementById('matchingBtn');
if(_matchBtnHint){_matchBtnHint.addEventListener('click',()=>{shownHints.matchingIntro=true;shownHints.matchingGame=true;},{capture:true,passive:true});}


// ── Version + layout mode (Settings) ──
(function(){
  const ver=document.getElementById('settingsVersion');if(ver)ver.textContent='v'+GAME_VERSION;
  const hv=document.getElementById('homeVersion');if(hv)hv.textContent='v'+GAME_VERSION;
  const sel=document.getElementById('settingsLayoutSel'),info=document.getElementById('settingsLayoutInfo');
  if(!sel)return;
  function paint(){
    sel.value=v5Settings.layoutMode||'auto';
    if(info)info.textContent='NOW: '+(IS_DESKTOP?'DESKTOP':'MOBILE')+' · WINDOW '+innerWidth+'PX';
  }
  paint();
  sel.addEventListener('change',()=>{
    v5Settings.layoutMode=sel.value;saveV5Settings();
    recheckDesktopMode();paint();
    showToast('Layout: '+sel.value.toUpperCase()+' → now '+(IS_DESKTOP?'desktop':'mobile'));
  });
  window._paintLayoutSetting=paint; // called whenever Settings opens
})();

// ── "More than 10 aliens on screen" setting ──
(function(){
  const t=document.getElementById('settingsMoreAliens');
  const row=document.getElementById('settingsAlienLimitRow');
  const inp=document.getElementById('settingsAlienLimit');
  if(!t||!inp)return;
  const clamp=v=>Math.max(1,Math.min(100,Math.round(+v)||10));
  function paint(){t.checked=!!v5Settings.moreAliens;row.style.display=t.checked?'flex':'none';inp.value=v5Settings.bouncerLimit||20;}
  function apply(){
    if(bouncerPicks&&bouncerPicks.length>bouncerMax())bouncerPicks=bouncerPicks.slice(0,bouncerMax());
    syncBouncers(false);if(typeof autoSave==='function')autoSave();
  }
  paint();
  t.addEventListener('change',()=>{
    if(t.checked){
      if(!confirm('Warning: showing more than 10 alien buddies at once might affect game performance. Turn it on?')){t.checked=false;return;}
      v5Settings.moreAliens=true;v5Settings.bouncerLimit=v5Settings.bouncerLimit||20;
    }else v5Settings.moreAliens=false;
    saveV5Settings();paint();apply();
  });
  function setLimit(v){v5Settings.bouncerLimit=clamp(v);saveV5Settings();inp.value=v5Settings.bouncerLimit;apply();}
  inp.addEventListener('change',()=>setLimit(inp.value));
  // mouse wheel over the number (or its − / + buttons) changes it
  inp.parentElement.addEventListener('wheel',e=>{e.preventDefault();setLimit((v5Settings.bouncerLimit||20)+(e.deltaY<0?1:-1));},{passive:false});
  document.getElementById('settingsAlienMinus').addEventListener('click',()=>setLimit((v5Settings.bouncerLimit||20)-1));
  document.getElementById('settingsAlienPlus').addEventListener('click',()=>setLimit((v5Settings.bouncerLimit||20)+1));
})();

// ── "Earn while tab hidden" toggle ──
(function(){
  const t=document.getElementById('settingsEarnHidden');
  if(!t)return;
  t.checked=true;
  t.addEventListener('change',()=>{
    v5Settings.earnHidden=t.checked;saveV5Settings();
    showToast(t.checked?'🌙 Earning continues while this tab is hidden':'🌙 Earning pauses while this tab is hidden');
  });
})();
