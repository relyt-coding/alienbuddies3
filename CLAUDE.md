# Alien Buddies: notes for building

<!-- ship:auto:start -->
- Version: 0.2.394 · shipped 2027-01-01
- Last change: NEW: give every bunker its own song. Save the beat you're playing to a…
<!-- ship:auto:end -->

**In flight / next:** the Vault is EMPTY on purpose — Tyler is writing the entries and their recall questions himself in the
editor (`/vault`), so `vault/entries.json` is `{}` and `vault/library.json` is back to its original 354 items with no `ask`
fields. The 184 questions once written here are only in git (commit of v0.2.263) if he ever wants them back. The recall
mechanic itself is live and ready (js/68 + js/84 + the editor's question field).
**Off limits:** (none)

Live at **alienbuddies.space** (Netlify deploys `main` of `relyt-coding/alienbuddies3`). Plain HTML/CSS/JS, no build step.
README.md covers the file layout, test mode and vocals in depth; this file is the quick working guide.

## Shipping a build
`tools/ship.mjs` does the whole ritual — do not push by hand.
1. Finish the change and play it in a browser.
2. Bump `GAME_VERSION` in `js/01-constants.js` by exactly one patch (0.2.231 → 0.2.232). Only when shipping, not for in-progress edits.
3. Add a `## v0.2.x - YYYY-MM-DD HH:MM` entry at the top of `CHANGELOG.md`, written for players (plain words, no code names), with at least one line under it.
4. Run `node tools/ship.mjs`. It checks the tree, version step, changelog entry, JS syntax and `index.html` load order; rewrites the CURRENT STATE block above; commits `v<version>: <first changelog line>`; tags `v<version>`; pushes `main` and the tag; then waits for alienbuddies.space to serve the new version.
   `--dry` checks only · `--no-live` skips the wait · `--zip <path>` writes a backup zip.
5. Report the version, commit, tag and live status.

Pushing is deploying. Never force-push, never reuse a version number, never delete a release tag.
If `ship.mjs` warns `Live site shows <old version>` after 120 s, check `git log origin/main` first: if the commit is there, it is Netlify, not git.
Open the Netlify usage page (build minutes / credits), then retrigger with an empty commit (`git commit --allow-empty -m "netlify: retrigger deploy"` + push) — topping up does not re-run deploys that were skipped.
`AGENTS.md` holds the two-assistant handshake (pull before you start, push before you stop, one editor at a time, branches for big work, rollback).

## How the code is put together
- `js/NN-name.js` load in number order as plain `<script>` tags (all globals, no modules). Top-level code may only use things from
  files that load earlier; later files hook in by wrapping globals (e.g. `66-early-game` wraps `startGame`).
- `00-bootstrap.js` must stay first: `IS_DESKTOP`, `IS_MOBILE_DEVICE`, `_autoParticleAccum` must be the first declarations.
- New features usually get a **new numbered file** with a header comment explaining the design, and plug in via globals, intervals and body classes.
- Saves: add a field to the save object in `js/02-save-and-state.js` (the big object around line 40), declare its `let` near the other state, and
  read it in the loader with a safe default (old saves won't have it). New files start from the defaults object at the top of that file.
- Useful body classes: `game-active`, `desktop-mode`, `phone-land` (sideways phone), `nav-locked` (before the first buddy: BUNKER/SHOP hidden),
  `store-open`, `bunker-open`, `cockpit-open`, `stats-open`, `intro-run`. `overlayUp()` (07-tips) says if any full screen covers the pads.
- The opening (js/65 `playNewFileIntro`) plays on EVERY file open from 10-home-screen: 'pads' before the first buddy, else 'all'; when the pages land, `floatBuddiesIn()` (js/11) drifts the buddies in from off screen. The FIRST buddy is hidden (`nav-locked` / `buddy-hold` hide #alienLayer) until the nav cutscene ends, then `releaseBuddies()` (js/66) floats it in. `floatBuddiesIn()` starts each buddy just off screen and moves it at its normal drift speed (`b._enter` = no walls until inside). `window.__noIntro=true` skips it (smoke.py sets it).
- Hint pop-ups are switched OFF: `HINT_POPUPS_ON=false` in `17-nav-fullscreen.js` (`showHint` / `showHintModal` return early). Teach with
  on-screen cues instead.
- The Knowledge Vault (`68-knowledge-vault.js`) reads tips from `TIPS_DATA` (07-tips; tab per tip in `VAULT_TIP_TAB`), its own LEARN cards and
  MUSIC WORDS lists, and every skill-tree node's `fact` (`SKILL_TREE_NODES`, tab picked by `vaultTabForNode`). Add a `fact` to a node and it
  shows up in the Vault automatically. Five tabs need a skill node first (`req` in `VAULT_TABS`: Core → Music Words, Quad Suns →
  Sounds / Effects / Piano Roll / Vocals); tips in a locked tab can't be bought yet (`vaultTipLocked`). Since v0.2.159 tabs only appear when unlocked AND non-empty (`vaultTabShown`), nothing hints at locked content, and the boost explanation is the `vaultHelp()` pop-up behind the ? button only. Since v0.2.175 the Vault body is a 4-per-row grid of tiles (`.vb-grid` / `.vb-tile`); buying or tapping an owned tile opens `vaultPop()`. Lessons / facts / words cost points
  (`vaultEntryCost(e)`: a FIXED price per entry = about the energy a player holds when its feature unlocks, from the `VAULT_PRICE` table in js/74; buying never changes another price) and give ×1.05 each (`vaultOwned`, `vaultMult` in `sharedMultiplier`). On phones the Vault is swipe
  page 6 (`#vaultView`, body class `vault-open`); on desktop it's the `#vaultModal` window.
- Upright phones get body class `thumb-nav` (js/69): BUNKER / SETTINGS / EDIT PADS / SHOP in one bottom row. The PARTY button (`.pb-small`) is
  placed next to ♪ by `placeViewButtons` (06-sequencer); tapping opens `openPartyMenu`. Level 1 egg / level 2 sequencer teaser live in
  66-early-game (the bunker/shop unlock plays js/65's 'nav' cutscene; a new file plays the short 'pads' intro; `IMODES` in js/65); the level 3 disco ball (`#partyTeaser`) in 69; the level 4 gem ring (`#gemRing`, 30 s after the party; HOLD unlocks the
  galaxies via `wireGalaxyHold` from js/59, then tap opens the map / hold replays the launch) in 71. Gems make no sounds. `#accountBtn` / `openAccountSheet()` (71) is the placeholder for sign-in and online play.
- Planets: nodes via `planet({...})` in 20-skill-tree (PLANET_TREE_2), sounds as `PLANET_SOUND_DEFS` entries (03b / 03c; pitched ones in
  `PITCHED_SOUNDS`), map spot in 62-tree-layout `PLANETS`, picker names in 05-pads `PA_PLANET_NAMES` / `PA_CONT_NAMES`, cutscene look in 63 `THEMES`
  (key = id without `planet_`). Order so far: Mantra → Hyphae → Timbra → Alloy → 808 → Zephyr → ??? (planet_next placeholder).
- Buddy Keys (js/60): notes go through `playNote(id,t,f,vel)` = a per-note fade gain + reverb send; voices must `g.connect(out);g._out=out;` and return `{stop:T=>release(g,oscs,T,r)}` (never cancel the voice envelope: old Safari clicks). Scale is pentatonic (A minor pent with no song key). STARS is voice 0 since v0.2.177 (`keysV2` save flag shifts old saves up one).
- Matching-card art: `ICONS` in `48-match-art.js`, drawn in a 100×100 box, then pixelated (alpha under ~100 is dropped, so use solid fills).

- Skill tree 3D (js/35, real camera since v0.2.179): `stPanX / stPanY / stScale` keep their flat meaning; js/35 `stApply3D()` turns them into a camera
  (target under `stAnchor()`, `stYaw`, `stTilt`) with `perspective` on `#skillTreeCanvas`. Move the map with `stPanBy(dx,dy)` (never `stPanX +=`), turn with `stTurn()`.
  Use `scale3d`, not `scale`, on the map (a 2D scale squashes the upright bubbles). Flat things (links SVG, rings, glows, docks) are moved to `#skillTreeGround`
  by `stSplitGround()` after every render so they never draw across the bubbles; bubbles face the camera through the `--st-bb` custom property (`rotate`).
  `.st-node` is 124px wide and `pointer-events:none` (children catch taps): anything overflowing a node to the left is cut off in 3D.
  Suns / planets / continents are dressed by `stDressNode` (`PLANET_LOOK` in js/35: add a new planet's colours there).
- Vault content batches: js/73 pushes extra lessons and words onto `VAULT_LEARN` / `VAULT_WORDS` (writing rules in its header). 334 entries with everything
  unlocked. After adding entries or changing the economy, rebuild the prices: `python3 tools/vault_prices.py` runs the test-mode bot (via the `window.__tmHook` call in js/28) and rewrites js/74. Until then a new entry costs the same as the one before it in its tab.

## Files 34–71 (34+ aren't listed in README) · plus 03c (Planet 808 + Planet Zephyr sounds)
34 wide layouts (sideways phone / desktop DAW) · 35 solar skill tree · 36 party styles · 37 store unlock ladders · 38–39 Worm Whack ·
40–41 Planet Hop · 42 shared minigame feel · 43 your beats as levels · 44 minigame hub + Cockpit · 45 Beat Defense · 46 buddy drawing ·
47 Alien Designer (accessories / Pigment Lab / Shape Shifter) · 48 matching art · 49 shop grid · 50 egg hatch reveal · 51 buddy accessories · 52 Best Buddy · 53 accessory puzzles ·
54 theme songs · 55 audio wake-up · 56 settings VIEW · 57 shop without emoji · 58 name card keyboard · 59 galaxy intro · 60 Buddy Keys ·
61 keyboard steady · 62 tree layout · 63–64 unlock cutscenes · 65 new-file intro + unlock FX · 66 early game ("level 1") · 67 (removed in v0.2.157: the background groove) ·
68 Knowledge Vault · 69 thumb nav (bottom row on upright phones) + PARTY menu + level 3 disco-ball teaser ·
70 Alien Gem look (Gem Buddy) · 71 level 4 gem ring + gems flying off buddies + MY ACCOUNT sheet ·
73 Vault big batch (lessons + music words) · 74 Vault price table (generated) · 75 whole-bunker scroll + floating games dock ·
76 Alien Awakening trails + speed · 77 Egg Incubator + racers · 78 DNA Splice · 79 Buddy Race + Gold Records · 80 extra bunkers · 81 memory diet (3D tree culling) · 82 name-your-file card · 83 corner egg (one at a time to 10 buddies) · 84 hand-picked Vault (editor at /vault) · 85 shop power bars · 86 v0.2.201 touches (free sequencer dots, tracker gap) · 87 YOUR SHIP (skill-tree middle) · 88 (removed in v0.2.236: hold-to-buy reverted to a normal press) · 89 one screen at a time (Fusebox lock + teaser, Vault card) · 90 buddy sounds · 91 space bar unlocks · 92 matching-game keys + controllers ·
72 energy/gem math/party corner + file-select hum (`titleHum`): `openGemStats()` (bunker + shop gem counters), PARTY pill top-left (`.pb-corner`), MY ACCOUNT in Settings only, sequencer tracker ACTIVATE (`seqTrackerActive`, `SEQ_TRACKER_COST`)

- Bunker (v0.2.181, js/75): `.bunker-body` is the scroll box (the grid wrapper no longer scrolls; it only clips the grid's pinch-zoom).
  `#bunkerDock` (position:sticky; bottom:0) holds `#mgList` / `#bbOpenBtn` / `#mgGamesBtn` so they float while you scroll. The scroll box
  ends ABOVE the bottom buttons (margin-bottom, not padding: sticky respects padding, so content would show through under the dock).
  Matching Game: BUDDIES ON/OFF (`#matchBuddyBtn`, js/08) adds body class `match-hide-buddies`; remembered in localStorage `ab2_matchBuddiesOff`.
- OFFICIAL RUN (v0.2.182, js/02 `startOfficialRun`): `writeSlot` stamps every save `run:OFFICIAL_RUN`. On load, any 0.2 slot without the stamp is
  moved to `ab2_prerun_slotN` (+ `_name`; hidden, for recovery only) and the slot starts empty; js/10 shows a one-time `#runNotice`
  (`ab2_runNotice`). 0.1 saves (`ab_slotN`), test-mode saves (`ab2t_*`) and device settings are never touched. Never write saves without writeSlot.
- Designer split (v0.2.182, js/47): node `buddy_designer` is now ALIEN DESIGNER (HAT / GLASSES / SHOES tabs → `alienData[i].acc`),
  `pigment_lab` adds the six colour tabs, `shape_shifter` adds SHAPE (antenna length, eye size); locked tabs are hidden. Starter pieces are
  appended to the accessory lists (`buddyAcc.STARTER`, js/51) so puzzle k still gives item k; `bbItemOwned` (js/52) grants them with buddy_designer.
- Alien Awakening (v0.2.183, js/76): `#trailCanvas` is the first child of #alienLayer; each bouncer keeps a path history (`b._trH`) and draws its trail
  (`alienData[i].trail`, default 'glow', 'none' = off; picked in the designer's TRAIL tab). `trailsOn` / `alienSpeedMult` are saved (js/02); js/11 multiplies
  the float step by `alienSpeedMult`. TRAILS + SPEED are appended to `openPartyMenu` by a wrapper. The 19 `trail_<id>` nodes are pushed by js/76 AFTER js/20's
  costBalance/gemsOnly, so their prices (×8 already) and "×1.02 Alien Gems" text are written there. Music trails open their own analyser only while on screen.
  Quality `Q` drops on slow frames (fewer particles, thinner lines, no soft glow passes).
- Egg Incubator (v0.2.184, js/77; node id is still `ascension`, now BEFORE dna_splice): `#eggArea` (lamps strip + waiting tray) is inserted at the top of
  `.bunker-body`, `#racerRow` just above the grid; hidden until an egg exists or the node is owned. State (js/02): `incEggs` (slot -1 = tray, heat 0..1, taps,
  beat {s:[3 sound ids], p:3×16}), `incRacers`, `incLampsBought` (0–6), `incAllow` (0–3), `founderEggGiven`. Egg kinds in `EGG_KINDS` (founder from a 0.1
  `ab_slotN` that filled its bunker; light from the 99-alien reward via `#eggRewardClose`). Warming draws `INC_LAMP_FRAC` (10%) of live income per lamp
  (income = js/34 `_rateAdd` gains over 10 s, wrapped) and covers 3+2×incAllow lamps at full speed. Shop cards (`#incLampCard` / `#incAllowCard`) are priced
  off `alienCost(98)`. The egg page fades `drumMasterReal` and plays egg sounds via `SOUND_MAP[id].fn` with `drumMasterGain` swapped to a private bus.
  `window.__inc` is a test hook (set `__inc.income`). The light buddy look uses `fx.glass` (see-through fur) and `fx.halo` (js/46).
- DNA Splice (v0.2.186, js/78): `#spliceBtn` sits at the end of `#eggArea`; `#spliceView` + `#splicePick` (parents = racers, then bunker buddies).
  `makeChild(A,B)` picks each of `SPLICE_GENES` from one parent (12% blend), ant / eyeSize from one, a parent's fx 35%. The egg (kind 'splice') carries
  look / pal / label / name / gen / need (1500 s × 1.5^(gen-1)) / power (1 + .5(gen-1)) / parents; js/77 `incKindOf(e)` lays those over `EGG_KINDS.splice`
  and racers keep look / gen / parents. Price `spliceCost()` = 1,500 💎 × 1.5^spliceCount (saved in js/02). `window.__splice` is a test hook.
- Buddy Race (v0.2.187, js/79): `#raceBtn` under `#racerRow`; `#raceOverlay` = lobby / race canvas / results. 110 BPM, 64 beats, the same obstacles
  (on beats / half-beats) in all 4 lanes, equal speed; a miss = exactly one lost beat (`stumbleTo`), so obstacles stay on the beat. Jump = 0.9 beat in the air.
  CPUs miss 8 / 13 / 18%. Ties = random PHOTO FINISH. 1st place → `goldRecords` +1 = GOLD RECORD COINS (the rare money, saved up for now; nothing spends it yet. The creator wants to make them as real coins one day, so keep the drawn design to one metal + relief) and `raceStats` (both js/02).
  The main sequencer is stopped during a race and restarted after. `drawGoldRecord(g,x,y,r,rot)` draws the coin (reeded rim, grooves, embossed ♪ label). `window.__race` is a test hook.
- Extra bunkers (v0.2.188, js/80): Tier 3 card `#bxShopCard` (shows at 99 buddies) raises `bunkersOwned` (1–10, js/02); `bunkerMeta[v]={name,theme}`;
  `alienData[i].box` = bunker (missing → floor(i/99)). Use `bunkerIds(v)` / `bunkerOf(i)` / `bunkerCapacity()`; js/12 renderBunkerView draws `bunkerIds(viewingBunker)`
  and finds cells by `cell._globalIdx` (never by index maths). js/16 buyAlien calls `bunkerAssign`. Past 99: `alienCost(n)` = alienCost(98)×1.12^(n-98) and
  `alienMultiplier()` counts only the first 99 at full strength (+×1.01 each after), because the old curves overflow to Infinity. `#bxNav` (‹ name n/N › theme)
  replaces `#bunkerNumberLabel` when there's more than one bunker; `#anmMoveRow` on the buddy card moves buddies.
- Memory (v0.2.190, js/81): iPhone Safari reloads the tab (back to file select) when memory runs out. Every 3D-standing tree bubble is its own ~1 MB layer
  on a 3× iPhone, so js/81 hides (`.st-cull`, display:none) bubbles/labels farther than ~1.3 screens from the camera target and caps phones at the 70 nearest
  (nodes carry `el._mx/_my`, set in js/20 renderSkillTree). `body.tree-open` hides #alienLayer under the tree; the trail canvas (js/76) and the intro canvas
  (js/65) shrink to 1×1 / 0×0 when idle. Keep new full-screen canvases and per-element 3D transforms in mind: they all cost memory on phones.
- Early economy (v0.2.191): PAD_COSTS pads 2–5 = 5 / 10 / 25 / 100 units (0.5 / 1 / 2.5 / 10 mJ); drum tracker ACTIVATE = `DRUM_TRACKER_COST` (10 = 1 mJ, v0.2.192); alienCost(1) = 50,000 (5 J); soundLibCost(2) (shaker) = 80,000 (8 J);
  `dotBase(-1)` = 2 (dot rows ×2, ×6, ×12…), each DOTS upgrade +1. The Vault price table (js/74) was built on the old pace: rerun tools/vault_prices.py if it feels off.
  js/82 asks an unnamed slot "what's your name?" once at 25 J (small bottom card, `ab2_nameAsked_N`). Vault BACK sits top-right like the Bunker's.
- First eggs (v0.2.193): the level-1 egg rolls in at `EGG_AT`=100 (10 mJ, js/66) and costs alienCost(0)=250 (25 mJ). js/83: 10 s after the first hatch
  (once nav-locked / buddy-hold are gone) two `.twinEgg`s roll in either side of the score, each a different `buddyPickFor` pick, alienCost(1)=500 (50 mJ), alienCost(2)=1000 (100 mJ, v0.2.212); tapping one writes its pick to alienData[n].base and calls buyAlien. Score text (`scoreParts`) stays in a unit until 10,000 of it; jParts /
  formatMult / fmtJoulesExact never show more than 2 decimals.
- STORE SALE (v0.2.194): `SHOP_SALE`=.5 in js/01 multiplies the unlock constants and, via wrappers at the end of js/01, alienCost (except buddies 1–3 and
  100+, which derive from 98), soundLibCost, seqTrackCost, alienBoost / multiClick / dot / seqMultiClick costs; js/37 halves PARTY_LADDER + SEQ_FEATS.
  Pads and the first three buddies are hand-set and NOT on sale. Prices quoted elsewhere in these notes are from before the sale.
- VAULT CONTENT (v0.2.194, js/84): the Vault shows ONLY /vault/entries.json ({id,name,tab,price in units,text}), written by the editor at /vault
  (vault/index.html: library = vault/library.json, the old content; PUBLISH commits entries.json via the GitHub API with the creator's token; PREVIEW
  makes the game on that browser use the draft, localStorage ab2_vaultPreview / ab2_vaultDraft). js/84 overrides vaultEntries / vaultTipsIn /
  vaultEntryCost / vaultCounts; ids are 'c_'+id. js/68 / 73 / 74 content is no longer read.
- Corner egg (v0.2.199, js/83, replaces the two eggs and v0.2.198's always-on egg): after the first hatch (+10 s) ONE egg sits top-left (`.cornerEgg`, until 99 buddies since v0.2.222; fixed on desktop at the top-left of `#gameView .app`, after EDIT PADS on
  sideways phones, under the PARTY pill if that's in the corner) until 10 buddies (`LAST`); then `#eggShopNote` once per slot (`ab2_eggShopNote_N`).
  `#shopEgg` wiggles on the Shop's PET ALIEN BUDDY card; both eggs share one pick per buddy number and a capture listener on #alienBuyBtn sets `alienData[n].base`.
- Shop power bars (v0.2.199, js/85): jHtml / fmtJh are wrapped to tag the unit span with `data-u` (raw units). Any visible price with a class in its `SEL`
  gets a 7px strip (`.spb`, no number) at the bottom of its button / card (host gets +7px bottom padding). 💎 prices fill against alienGems. MAX / text = no bar.
- Desktop pad fit (v0.2.199, js/18 fitPadArea): after the size estimate, it measures the real grid bottom and shrinks until it ends 24px above the window
  and the centred column no longer spills.
- YOUR SHIP (v0.2.201, js/87): the 'core' node is now the ship: owned free once skillTreeUnlocked (so the Quad Suns are the first buys), drawn as an SVG
  ship (`.st-ship`), moved with CSS `translate` (+ `el._mx/_my` for js/81). `shipFlyTo(id)`; wraps stFocusNode / openStDetail (owned nodes) /
  renderSkillTree; it circles its target (suns: chases the orbit). Tap = fly home.
- Pads 5–8 (v0.2.201, js/05 rebuildPadGrid): outlines come two at a time and pads are placed by grid-row/column: 5 BR, 6 TR, 7 BL, 8 TL around the 2×2
  (not in daw-wide: one row there, js/86). PAD_COSTS 6–8 = 2.5 / 25 / 250 J (v0.2.202). `body.pads-wide` (5+ pads) makes the desktop column stack from the top.
- Sequencer dots (v0.2.201, js/86): owning a sequencer track sets `seqTrackerActive` and `shop.seqDotsUnlocked`; `#seqTrackerOverlay` is hidden.
- First-press ring (v0.2.203, js/65 wake): `.pad.intro-hi` (infinite) only on the 'pads' intro of a fresh file (no buddies, score 0), removed on the first
  pointerdown/keydown. EDIT PADS is hidden (`body.edit-pads-off`, js/86) until drum.pads >= 3.
- Hold to buy (v0.2.204, js/88) was REMOVED in v0.2.236: a normal press on `#stDetailBuyBtn` buys again (the gem ring's
  tap opens openGemStats; the gem math no longer mentions holding). Party unlock song: js/65 `partySong(S,t)` locks to `window._seqMark` / seqBpm and stretches the light show to fit.
- FUSEBOX (v0.2.205): the shop's player-facing name (ids/classes/code still say store/shop). js/89: `body.fuse-locked` until drum.seqTracks>=1; the
  first buddy plays js/65 'navB' (bunker only), the sequencer plays 'navS' (fusebox only) ~2.6 s later; files opened while locked use 'allB'.
  `pageLocked(id)` drops locked pages from js/22's swipe order; openStore is a no-op while locked. Vault: `vaultUnlocked` (js/02), `body.vault-locked`
  hides #tipsBtn + the swipe page; `#vaultBuyCard` sits before the DRUM PAD section, VAULT_COST = 150 J (v0.2.215).
- FILL (v0.2.205, js/34): `#dawFillBtn` (top-left) / `#dawFillBtnR` (top-right) per empty side; one side filled with the other empty = '0px 2fr 1fr'
  (game 2/3, a blank 1/3 kept for future side-by-side views), both = `daw-full`; hold 2 s = both. Closing both panels never auto-fills.
- Heat lamp (v0.2.205, js/50): `lampState/drawLampCone/drawLamp` in the egg reveal; taps wait LAMP_T (1.5 s) from `st.lampT0`; sways ±1.5°.
- Ghost pad key (v0.2.206, js/05): the next ghost pad shows `.pad-key.ghost-key` for index drum.pads; the global keydown buys it (unlockGhostPad) or shakes it.
- Device audit (v0.2.207): /home/claude/preview/audit.py runs stages A–J (fresh → buddy → sequencer/fusebox → bunker → late → egg → tree → detail → gem
  math → FILL) on 9 sizes and reports overlaps / off-screen / errors (tipsBtn and the full-width scoreEl box are known false positives).
  Fixes: js/18 phone pad sizing uses the real bottom-row button (sideways iPad); js/83 egg avoids the score on sideways phones and pads the score row /
  drops the sequencer on desktop to make room (`setEggPad` / `setEggDrop`); js/71 desktop gem ring falls back to the column's top-right.
- Score unit (v0.2.201): scoreParts shows MILLIJOULES below 10 J, then JOULES (≤2 decimals).
- v0.2.208: BUDDY SOUNDS (js/90): every buddy brings `alienData[i].snd` (default EXTRA_SOUNDS_ORDER[i], cycles); `unlockedSounds` = pad sounds + buddy
  sounds + planets; `drum.extraSounds` is synced to the distinct buddy-sound count (still ×1.2 each); #soundLibCard hidden. `buddyVoice(i,times)` plays it
  (hatch ×2 from js/50, hatch-screen taps, floating taps unless the target is clickable, #alienNamePreview, designer canvas via `bdCurrentIdx`).
  Future: an unlock to change a buddy's sound; planet/continent eggs that bring planet sounds. `SOUND_TRIM` (js/03) = per-sound level trims; master has a
  28 Hz high-pass + −2.5 dB shelf at 9 kHz. FUSEBOX is bought from `#fuseTeaser` (js/89, FUSE_COST 15 J, save `fuseboxOwned`); disco ball waits for it.
  `tzPlace` (js/89) places both teasers (desktop: hanging above the score). `openNewlyUnlocked('bunker'|'fuse'|'vault')` opens a page after its unlock;
  desktop file open leaves unlocked panels open. partyMult = 2×1.5^(lvl-1). js/18 phone pads: `body.pad-squeeze` shrinks the header when pads don't fit
  (Galaxy Fold / big system font); the grid is always clamped to the room left. audit.py now includes Fold / Flip sizes (Android UA).
- v0.2.209: Buddy Keys VOICE LIMIT (js/60 playNote: each note has a kill gain `k`; over MAXV (10 desktop / 7 phone / 5 lite) the oldest is
  `hardKill`ed: 12 ms fade + oscillators stopped; release() stores `o._oscs` / `o._end`). js/36 `seqBeatNow` returns null when audioCtx.currentTime
  stalls >150 ms, so party styles fall back to the steady clock instead of freezing. Eggs (js/50) have wavy ribbons + `sparkles()` (no polka dots /
  speckles: trypophobia). Match cards: no FOIL/HOLO label (js/48). Quad Suns cost 100 💎 (js/20 costBalance). Ship (js/87): new SVG with a buddy pilot;
  tap = `goHome()` (phone swipeNavGo(0,1), desktop closeSkillTree). js/16 buyNextPad fills a new pad with the first unlockedSounds() entry not on a pad.
  Corner egg (js/83): `.pe-lamp` + `.pe-wire` cord (clip-path fill = score/cost); tap lights it (`.lit`) then buyAlien with
  `__eggOpenOpts={landed,lampOn}` (js/50 starts lampT0 1.7 s back). Fuse teaser door (`door` 0..1 in js/89 paint). Vault cutscene `playVaultScene`
  (js/89, #vaultScene). daw-full hides both FILL/SHRINK buttons (js/34).
- v0.2.210: the next ghost pad has `.gp-bar` (a `.spb` strip, js/05 updateGhostPad, refreshed every 250 ms). js/91 SPACE = press the cheapest affordable
  on-screen unlock (drum/seq tracker ACTIVATE, #padEgg / .cornerEgg, #seqTeaser, #fuseTeaser, #partyTeaser) through its own handler; none
  affordable = the cheapest shakes; on #eggReveal it taps the egg / presses AWESOME. Skips text boxes, Buddy Race and the Cockpit. Add new teasers to its list.
- v0.2.211 SINGING: js/90 buddyVoice → `sing(i)` sets `BUDDY_SING[i]`; js/46 `buddySing(i)` = {m mouth 0..1, h hop 0..1} for 0.6 s and drawBuddy reads it
  for any call with an idx (mouth bead hole ×2.5, hop −10% size; float view skips the hop: floating sprites are repainted for 0.6 s + CSS `.bd-sing` hop).
  Calls without an idx pass `o.sing` themselves (js/47 designer).
- v0.2.212: drum ACTIVATE is `.act-btn` (index.html: dots / ACTIVATE / #drumActPrice / `.spb.ab-bar`); js/07 updateDrumTrackerOverlay toggles `.can`
  and fills the bar (every 250 ms); styles at the end of css/style.css. alienCost(2) = 1000 (100 mJ): first eggs 25 → 50 → 100 mJ, then 125 J.
- v0.2.246: **NO drum ACTIVATE in a normal game** — the loader forces `drumTrackerActive=true` (js/02), so dots climb from the first tap and
  `#drumTrackerOverlay` / `#arrowActivate` never show. The button, its overlay, the arrow and the old `#seqTrackerOverlay` stay in the DOM for
  New Game+ (`runFile` in js/02 is the switch — a run file honours the save and buys the tracker again). `SAVE_ERA` in js/02 wipes 0.2 slots
  once per era (0.1 `ab_slotN` + device settings never touched; the retired file is kept in `ab2_prerun_slotN`).
- v0.2.247: **NEW GAME+ (js/97)** — a run is a normal save with `ngp:1` (or `2` for NG++). Keys per slot n: `ab2_slotN` = what you are
  playing · `ab2_mainN` = the main game parked during a run · `ab2_runN` = the saved run while back in the main game. `js/02` sets
  `runFile`/`runKind` and honours the save's ACTIVATE flags; js/86's freeSeqDots is off in a run. `js/97` owns the node `ngp` (after
  beat_defense, 1.2M gems), the Cockpit card (`#ngpBtn` / `#ngpRestart`), start/resume/leave, the 99-buddy goal, the egg written into the
  parked save (`EGG_KINDS.ngp` / `ngpp`, `ngppReady` on the main save) and `window.__ngp`. Run extras must be added to `writeSlot`
  (js/97 wraps it) — `autoSave` only writes js/02's known fields. A run's buddies are cloned from a shuffled `ngpPool` of the main save.
- v0.2.248: **NEW GAME++** is the second run file (`ngp:2`), keys `ab2_main2N` / `ab2_run2N`, door `#ngppBtn` shown when the main save has
  `ngppReady` (set by finishing NG+). It is timed: the subtitle counts `ngpStart` → 99. 3 time-trial crystals live on the main save as
  `ngppCrystals:{t,ms}`, awarded once and re-graded by a faster replay (never re-awarded); the trophy hall gets a NEW GAME++ row (js/97 wraps
  `openCrystalHall`) and `crystalMult` adds `NGPP_BASE` (0 today = trophies only). The **MAIN_FLAGS** list in js/97 keeps the main file's
  run bookkeeping across autosaves — anything a run awards the main file must be added there and to `autoSave`'s known fields if it belongs there.
- v0.2.249: VAULT_COST = 450 J (3× v0.2.215's 150 J; js/89). Keyboard layer (js/92) now covers **the Vault** (arrows walk BACK → tabs → tiles,
  Space/Enter presses, ring starts on BACK when it opens, ring hidden by a tap; pop-ups take Space for their button) and **the pad sound list**
  (`#padAssignModal`: Up/Down walk `.pa-item`, Left/Right nudge that sound's volume, Space picks, Escape closes, ring starts on the pad's current
  sound). js/05: a pad hotkey on a pad with no sound calls `openPadPicker(i)` instead of a silent `firePad`, and pad keys are ignored while the
  list is open.
- v0.2.250: SHIFT + a pad's bound key opens that pad's sound list even when the pad already has a sound (plain key = play, empty pad = list).
- v0.2.251: the keyboard rings (`.pa-cur` in `#padAssignList`, `.vk-cur` in `#vaultBox`) are **inset** (`inset` box-shadow, no `outline`)
  because both lists are `overflow:auto` and an outside ring got cropped; the lists also carry a few px of padding for the soft glow.
  Keep new rings inset for the same reason.
- v0.2.252: **ENTER = SPACE everywhere**. js/91 accepts Space/Enter/NumpadEnter (unlocks, eggs, matching claim); js/79 Buddy Race and
  js/41 Planet Hop jumps accept it too; js/92's three layers already did. New Space features must accept Enter as well.
  The ring's outer halo is gone: only `inset` shadows, so nothing can reach a scrolling list's edge.
- v0.2.253: the corner egg (js/83) has **no delay** — `want()` (game-active, a buddy exists, no nav-locked / buddy-hold / intro-run) is the only
  gate, so it rolls in as the Bunker cutscene ends; on a phone it is already there when you swipe back to the pads. `.toast` font is
  `clamp(1rem,…,1.18rem)` with a 360px cap.
- v0.2.254: js/92 section 5 = the **hatch screen**: any arrow shows a ring over AWESOME / NAME IT (first arrow puts it on AWESOME, then
  it swaps), Space/Enter presses the ring or AWESOME when there is none, Shift = NAME IT — the ring is cleared by the `eWatch` observer
  whenever the reveal element (re)appears, since js/50 rebuilds it. Section 6 = **typing with a controller**: `#padKeys` (A-Z, 0-9, space,
  ⌫, DONE) is built into `#anmEditSection` and shown only when `navigator.getGamepads()` reports a connected pad; it types into
  `#bdyTagField`, blurs the real field so no OS keyboard covers it, and DONE clicks SAVE.
- v0.2.255: the pad sound list's keyboard ring now includes `#padKeybindDisplay` as its top row (computers only — `offsetParent` check); Enter
  or Shift there starts the bind (the click is deferred a tick so the same key can't bind itself), Shift on a sound row previews it through
  `playSound`, and rows carry `dataset.snd` for that (js/05). `cancelBinding` now removes the window listeners a bind session added — before
  this, Escape left them attached and the next keypress anywhere silently bound the pad.
- v0.2.256: `paFlashItem(item)` (js/05) puts a 0.46 s `pa-hit` glow on a sound row — called by the ▶ preview, by picking a row, and by
  SHIFT from js/92. Always give a preview a visual, not only a sound: Tyler plays muted.
- v0.2.257: the name card's keyboard layer now covers **every visible button in `#alienNameBox`** plus the grid cells (`.pk-cur` is the
  shared ring class); Space with no ring presses SAVE, Shift = SAVE, Escape = ✕ (B on a pad deletes a letter when the grid has the ring).
  Two more layers in js/92: **file select** (`#homeScreen .slot-card`, Space clicks the card's first child — the card itself has no
  handler) and **Cockpit** (`#cockpitView button`). Still uncovered on purpose: the skill tree (arrows already pan the map, js/20), the
  Fusebox cards and Settings rows (sliders/selects) — those need their own pass.
- v0.2.258: **Fusebox** (`#storeView button, .drum-buy-btn, .alien-store-card, .lock-btn, .vault-card`, arrows + Space; open only when
  `store-open` on a phone or the desktop sidebar is not collapsed — do NOT test `offsetParent` on `.view`, it is `position:fixed` and always
  null) and **Settings** (`#settingsBox` controls, ring drawn on `.settings-row`, Space presses, Left/Right nudges the focused range).
  **WASD flies the ship** by hand in the tree (js/87): `manual` bypasses the spring, `followShip()` walks the camera when the ship leaves a
  28 % dead zone, and `flyTo()` drops manual mode so tapping a node resumes autopilot.
- v0.2.259: Settings markup is grouped by `.settings-sec` headings (AUDIO · PLAY · DISPLAY · MORE) with chips (`.settings-chip`) for
  SOCIALS / ARCHIPELAGO / SUPPORT and a two-up footer (`.settings-actions`, SAVE & EXIT + DONE); the version moved to `.settings-foot`.
  Every id is unchanged (js/71 still injects MY ACCOUNT after `.settings-title`; js/56 uses `#settingsViewRow`; js/20 toggles
  `#settingsAlienLimitRow`). The desktop FULLSCREEN button is `.settings-mini-btn` and js/17 now labels it ENTER / EXIT.
- v0.2.260: `#settingsBgMusicRow` and `#settingsIntroRow` are **gone from Settings** — the hum switch now lives only in the soundboard
  (`#bgMusicToggle`), and re-opening a file from the file select replays the intro. Both ids are only ever looked up behind `if(el)` guards
  (js/04, js/10, js/18, js/65), so nothing breaks; do not add them back.
- v0.2.261: **Planet Hop bosses** (js/41 `arenaUpdate` / `drawBossArena`). The arena state carries `dodged/total/wind/recoil/downT`;
  waves are one per 2 beats and, from `ceil(total/2)+1`, every third wave adds a second strike **1.25 beats later** (a jump is 0.9 beat,
  so that is the fair minimum). Every attack is drawn as a ground ring closing on its impact (`a.hit`, `a.dodged`) plus a shadow under the
  incoming strike; the boss leans back by `wind` and recoils by `recoil`. `arenaWin()` now sets `downT` and calls `win()` after **1600 ms**
  so the defeat plays. HUD: `#phWave` (wave count, blank for the HP boss), pips at 33/66 %, and `#phZap.lit` pulses when full.
- v0.2.262: both boss models redrawn (`drawScorpion` / `drawLavaPlant`). They draw in a **unit space** scaled by `sc` — write coordinates
  in units, never multiply by `sc` by hand, and keep line widths ≥ .03 or they vanish at the ~45 px on-screen size. Silhouette first:
  the scorpion's shell sits at y −.68 so its legs show, one bold near pincer, a six-plate tail; the plant is stem → two leaf rings → throat.
- v0.2.213: showToast (js/04) also clears the ACTIVATE button's own rect (it's taller than #drumTrackerOverlay). Desktop `.pad-key` (not `.ghost-key`) is clickable:
  the pad's pointerdown opens openPadPicker(idx) when the target is the badge.
- v0.2.214: alienCost(3/4/5) = 10,000 / 50,000 / 250,000 (0.5 / 2.5 / 12.5 J on sale); n≥6 = `_alienCurve(n-3)` (the old curve, shifted 3 buddies later),
  so alienCost(98) = the old alienCost(95) (incubator lamps, extra bunkers and 100+ buddies are cheaper). Rerun tools/vault_prices.py if the Vault pace feels off.
- v0.2.215: PAD_COSTS[4] = 750 (75 mJ, after the first buddy). VAULT_COST = 1.5M (150 J). js/91 Space also buys #vaultBuyCard, starts the matching game
  (`#matchingGameBtn.match-glow`) when nothing is affordable, and clicks #matchVictoryClose on the win screen. js/83 setEggPad pads #scoreRow on BOTH sides.
  The Fusebox arrow (js/07 arrowShop) is off. Sequencer step toggles (js/06) no longer preview the sound.
- v0.2.216: js/05's document-level touchstart (the PAD_REACH "just outside the grid" helper) only counts touches whose target is inside #gameView and
  only when overlayUp() is false: full-screen layers appended to body (egg hatch, cutscenes, Vault door, minigames) never fire pads under them.
- v0.2.217: desktop `.seq-teaser` is calc(100% - 100px) wide, centred (clear of the edge tabs).
- v0.2.218: js/91 Space no longer includes #ghostPad (new pads only via their hotkey / tap).
- v0.2.219: PLANET HOP is bought in the bunker for MG_PRICE.ph = 5 💎 (js/44 mgBuy('ph'), via #planetHopBtn's click in js/41) → levels 1–3;
  mg_cockpit opens 4–5 (mgPhAccess / mgPhLockMsg). mgRefresh shows #planetHopBtn always, right after #matchingGameLock. Both buttons get SVG icons
  as `::before` data-URIs (css end; survives updateMatchingBtn's inline styles). Once the Cockpit is owned they move into it (unchanged).
- v0.2.220: js/91 Space starts the matching game only when #matchingGameBtn is visible on screen, no nav-locked / buddy-hold, and totalAliens ≥ 1.
- v0.2.221: js/65 nav / navB / navS cutscenes leave the panel they unlock OPEN (tuckSidebars skips it, its tab label is set when the cutscene opens it);
  js/89 openNew skips panels that are already open. Corner egg `.pe-tag` sits above `.pe-wire` with a solid background.
- v0.2.222: TOP-RIGHT SPOT: js/89 `cornerSpotR(w,h)` (viewport x/y) mirrors the corner egg; #fuseTeaser → #partyTeaser → #gemRing take it in turn and never
  follow the score. Fusebox buy → `fuseUnlockNow()` (js/89) starts navS ~0.6 s after the tap. Corner egg (js/83) LAST=99 (first bundle; the next 99 come
  from planets), then `.full` = a BUNKER button (`openBunkerNow`); the 10-buddy shop note is gone. #gemRing: tap = nothing/nudge before space, map after
  (label SPACE); hold = unlock / replay (js/59). Gem math only from the bunker/shop gem counters + the score breakdown. Shop card says HATCH ALIEN BUDDY.
- v0.2.223: js/91 won't start the matching game within 700 ms of `egg-reveal-closed` (js/50) or while `.cornerEgg.lit`: the press that closes a hatch never also opens a game.
- v0.2.224: default pad keys (js/05) by POSITION: top E R U I = pads 8 1 2 6, bottom D F J K = pads 7 3 4 5 (DEFAULT_KEYS by index R U F J K I D E;
  old untouched defaults migrate). daw-wide's one row uses CSS `order` (column by column: E D R F U J I K). Worm Whack CR_MAP matches. js/91 Space: big
  unlocks (seq/fuse/party teaser, Vault card) beat eggs when affordable; nothing while `.cornerEgg.lit` / `#fuseTeaser.flipped`.
- v0.2.225: #planetHopBtn `.ph-glow` (js/44 mgRefresh: affordable while locked, or an open level not cleared; css end). js/41 open(): first ever open (`phProgress.seen` unset, no best) starts level 1 directly.
- v0.2.226: Planet Hop select (js/41 showSelect) = tiles only: rules text / #phDetail hidden (css end), tabs hidden (`.ph-simple`) until mg_cockpit, bonus line only once >0, levels shown in rows of 5 up to the highest mgPhAccess level; tapping an open tile calls start(L).
- v0.2.227: `phGemVal(b,L)`: level 1 clear = +1.5× (others .5 / 1). js/40 phBuild adds `fill` hops (v0.2.230: only in the middle of a 4+ beat gap between acts, so about every other beat; open ground: nothing in (b, b+1.1), block = only its side wall); bot-checked, the fill before a death is removed. Max gap between presses is now 4 beats (low-gravity floats). js/41 geo(): desktop BP uses H*.22 (was .32) = zoomed out.
- v0.2.228 (js/92): matching-game cursor (`.mk-cur`; arrows move to the nearest card in that direction, Space/Enter clicks it; capture listener, skips the win screen so js/91 still claims). CONTROLLERS: gamepad polling turns D-pad/stick → arrow keys (repeat), A/Y → Space, X → Enter, B → Escape as synthetic KeyboardEvents (`fromPad`), so any keyboard feature works on a controller. `__padSend(type,code)` test hook.
- v0.2.229: js/91 candidates add #alienBuyBtn and skip `.cornerEgg.full`; the matching game never starts while a buddy is affordable (totalAliens<99, score>=alienCost). js/48 `ribbon` has a rounded nose; the shooting star's profile starts narrow inside the star.
- v0.2.351: js/89j hides #cdFuse (cart). js/89i: on `thumb-nav` #gemPill takes the bottom row's 4th slot (--tn-x3 / --tn-w, 2.6rem tall), fill --gp = gems/25; after skillTreeUnlocked it gets `.ex` and reads EXPLORE; #gemRing is hidden on thumb-nav.
- v0.2.352: js/89g STEPS start with party1 (buySeqTrack refuses track 2 before the party, v0.2.336), and press() refunds the cost when `s.have()` is still false after `s.buy()`.
- v0.2.353: tree billboard = `transform: var(--st-bbt)` (rotateZ(-yaw) rotateX(-tilt), set by js/35 next to --st-bb) instead of the `rotate` axis-angle property: iPhone Safari drew the whole tree flat on the disc. Don't put another transform on .st-node in 3D.
- v0.2.354: phones open the tree FLAT (js/35 `ST_3D_KEY` = `ab2_tree3dPhone`, default off; computers keep `ab2_tree3d`). Real 3D crashed iPhone Safari once v0.2.353 made it actually draw in 3D. js/81 `capNow()` = 24 standing bubbles on a phone in 3D (48 flat).
- v0.2.355 **CANVAS MAP + WORLDS (js/99c-tree-canvas.js)**. The tree is painted on ONE canvas (`#stCanvas` in #skillTreeCanvas). renderSkillTree
  (js/20) still builds the DOM map exactly as before but `#skillTreeModal.st-canvas` hides #skillTreeInner / #skillTreeGround; 99c READS that hidden
  DOM every re-render (state classes, sphere CSS vars, `.st-node-cost`, suns' / ship's `style.translate`, ground pieces incl. link `data-a/b`, nebula /
  halo `data-col` from js/62) and draws it with js/35's camera maths (`P()` = target → zoom → yaw → tilt → perspective at the anchor; checked to
  the pixel against the DOM). Bubbles are cached sprites (key = state+look), billboards, far→near. Taps: pointerdown/click on #skillTreeCanvas,
  `hit()` → `openStDetail(id, fakeEl)` (fake rect = drawn bubble); ship → its hidden circle's click. js/81 culling is off in canvas mode.
  WORLDS: `WORLD[member]=world` (buildWorlds: pad_kit, seq_lvl_1, key_lvl_1 incl. the Om voices, ab_lvl_1, mt_effects/key/piano/mastering/vocals/
  chops, ww_moon, party_lvl_1, buddy_designer, alien_awakening (trails), best_buddy (acc_p*), gem_harvester_1, ascension, planets → cont_,
  cont_ → snd_). `rep(id, level)` = what stands for id at a level; galaxy links are re-drawn between reps; inside, members sit on spiral arms
  (`interior(L)`, map coords = root + offset) and only unlocked/available members + their links show. `stWorldEnter/Exit/View`, ‹ BACK pill
  `#stWorldBack`, Escape / pinch-out exit; closing the map resets to the galaxy. stFocusNode is wrapped to focus the rep (or the interior spot).
  Phones default to 3D again (`ab2_tree3dP2`). Old DOM map for testing: localStorage `ab2_treeDom='1'`. New tree visuals must be drawn in 99c.
- v0.2.356: **MOTH FINALE** (js/40 phBuild, lvl 3): `lv.mothF`=end-10 (low-grav zone ends there, strikes stop before it), stair blocks at
  F+1.5/2.5/3.5 (h .8/1.6/2.4, bot acts F+1,2,3,5), `lv.mothX`=F+6.15 = the moth's head. Everything past the crystal is cleared on lvl 3.
  js/41: the moth chase now steps real physics (PH_DT, deaths = arenaHit); `mothStomp()` = touch near mothX at h .95–2.7 → `A.stomp`
  (bounce, moth sinks), passing it = a hit; after the stomp you run to lv.end and `win()` plays the portal jump (`bossEnd` false).
  The level-end dive crater is 9 deep and fades to black (no lit floor). Level 2 course: `C P p2 k rE`. #crystalHall box max-height 100%.
- v0.2.357: level 3 course gained 3 bars (`C rF D2 rA rF D2 rA`, end 56, mothF 46) so the chase fires exactly 5 strikes (at+4+3n, the last
  must land by mothF-1; `A.total` counts to mothF for the moth). drawBossArena flies the moth in from the top right over 2.5 beats
  (`enter`; its ground shadow stays at `gbx/gby` and fades in).
- v0.2.358 **DISCO BALL CORNER** (Tyler: bunker BL, egg TL, disco ball TR, EXPLORE BR — nothing else up there). js/69 `#partyTeaser`
  shows once a buddy exists and nav-locked / buddy-hold are gone (+3 s), carrying party1's price; once `shop.partyLevel>=1` it gets
  `.owned` (no tag) and stays: tap = openPartyMenu placed under the ball, double tap (<340 ms) or hold (520 ms) = `discoShowOff()` =
  playPartyUnlockFx. js/99d hides #fuseTeaser, #partyBtn.pb-corner, #cornerDock, #vaultBtn and makes playVaultScene a no-op; js/89's
  fuse tick returns early. js/89g's dotted #tuneNext now names EVERY non-party job (was tracks only); js/91 Space presses it.
- v0.2.359: js/55 also watches every AudioContext (`hook()`): leaving 'running' without the game asking (instance suspend() is wrapped to
  flag `onPurpose`, e.g. Planet Hop's pause) marks it `broken`, and the next touchend / pointerup / keydown / mouseup rebuilds the engine
  (inside a minigame `ww-open` it only resumes, the clock is the game). An alarm/call never hides the page, so the old visibility path
  never ran. Test hook `__audioWake.state()` / `.breakIt()`.
- v0.2.360: js/41 open() remembers `seqWasOn`; close() restarts the sequencer 120 ms later only if it was playing.
- v0.2.361: js/99c draws suns at r = 27×2.5 (sprite, hit area and label offset follow r) and every map label ×`TXT` (1.35), wrap 150.
- v0.2.362: js/99c `interior(L)` is a real tree: branches leaving the centre get a slice of the circle sized by their tip count
  (`tips`), a run of single children snakes back and forth across its slice (ARC 120 along a row, ROW 125 outward at the slice edge),
  splits share the slice; siblings are pushed out so their arc gap is >= MINARC. Parents still come from `requires` (first in-world one,
  else the centre). Test hook `__stInterior(L)` = {pos, par, R}.
- v0.2.363: js/99c **NEXT UP** (`#stNextUp`, top-left of #skillTreeCanvas; #stWorldBack moved to top:60px). `nuList()` = every 'available'
  node, ranked by cost ÷ what you hold of its money (skillPayJ → score, else alienGems); each press = the next one after the last pick
  (loops). `nuGo` exits/enters worlds along `chainOf(id)` (ship flies to the outer world first), then shipFlyTo + stFocusNode in the
  galaxy or a glide inside a world, and `nuMark` draws a 5 s pulsing ring. Hooks `stNextUp()`, `__stNextList()`.
  EXPLORE (#gemPill.ex on thumb-nav) is blue; the settings button + panel title read FUSEBOX (ids unchanged).
- v0.2.364: moth chase hides #bossHud (`A.step!==3`); the finale moth eases from its chase spot to `lv.mothX` over 6.1 beats
  (fe = 1-(1-x)^1.6) so it arrives as you land. World ends (L 3/7/11) set `R.room` instead of opening the DOM room: js/41 `drawRoom()`
  draws a crystal hall on the level's curve (`Q(s,h)` centred on W/2), the buddy flies out of a portal (0.35–1.15 s), lands, walks
  up to the vault crystal (tier colour), and at 2.25 s calls showCrystalRoom(w,null,cb,{scene:true}) — js/94's `.scene` mode is just
  the text + TAKE A SHARD over a bottom fade. The press sets `Rm.take`: a shard flies to the buddy, 1.5 s later the results.
- v0.2.365: moth strikes use `hit:t+1` (thrown on a beat, land on the next; a low-grav jump pressed on the beat peaks on the hit).
  drawBossArena's ring / projectile timing now keys off `a.hit` (hit-2.1 → hit, last .5 beat in flight), same look for the other bosses.
  The moth's glide starts at mothF-3 from its frozen chase spot (`A.mothC0`) and eases to mothX over 9.1 beats (1-(1-x)^1.8).
- v0.2.366: js/89g `spark()` draws an electric bolt on a throwaway full-screen canvas from #scoreEl's bottom straight down (same x) to
  #tuneNext (jagged line re-randomised every frame, glow + white core, flickering forks, landing ring; 560 ms + 260 ms fade).
  js/50 egg reveal: taps are ignored for the first 1.0 s (the drop + bounce always plays; `landed` only skips it when `hideMs` is set).
- v0.2.367 **ARRANGEMENT + FOLDERS**: js/06 top: `arrPat(v)` ('cur' = live `curPatObj()` from seqLayers/pianoRoll, else savedPatterns[v]),
  `arrBarLen(pat)` = max(STEPS, pattern), `arrStepOf` (short pattern: loop, or -1 after its end when `arrFit[i]==='once'`), `arrPlayBar`.
  Arrange + Song playback and js/19's WAV export all go through them; saved arrangements carry `.fit`. Saved: `arrFit`, `arrSeeded`,
  `patFolders`, `pattern.folder` (js/02). js/99e: `arrSeedCurrent()` (first arrange visit: empty bars → 'cur'), `openArrBarPicker`
  (CURRENT / EMPTY / MAIN + folders, LOOP ×n | PLAY ONCE toggle when short), `openPatLibrary` (js/06's SAVE/LOAD button defers to it),
  `patSettings(pi)` (name + folder, + NEW FOLDER). One folder level, inside MAIN; deleting a folder moves its patterns to MAIN.
- v0.2.368: **FOLDERS 3 DEEP + ARR/SONG LIBRARIES** (js/99e): a folder is a path 'A/B/C' (max 3, `MAXD`), items keep `.folder`;
  `K.pat/arr/song` = savedPatterns+patFolders / savedArrangements+arrFolders / savedSongs+songFolders (new saves in js/02, `let` in js/06).
  One library window (`lib(k,…)`, the #loadPatModal re-titled): `openPatLibrary` / `openArrLibrary` (seqSaveArrBtn, js/06 `openSaveArrModal`)
  / `openSongLibrary` (#seqSongLibBtn added by 99e). Deleting an arrangement fixes songSlots + savedSongs indices; deleting a folder moves its
  contents up one level. `openSongAddPicker` / `openSongSlotPicker` show arrangement folders. Party menu (js/69) has `.pm-next` = buy the next
  style (buyPartyNext(true,true) + unlockedSkills + playPartyUnlockFx; no toast). party_lvl_n requires party_lvl_(n-1) (js/37: a chain).
  js/99f: `--bsz` on #alienLayer scales `.bouncer` via the CSS `scale` property (6+ .95, 8+ .9, 13+ .85). js/89g spark lands mid
  #seqPatternView; party jobs skip it. js/48 battery + gem redrawn.
- v0.2.369: js/41 drawRoom has a FAR layer (slim dark crystals + haze, before the back wall) and a FOREGROUND (`drawFront` / `frontCrystal`:
  dark rim-lit crystals rising from below the floor at both sides + a low front row, drawn after the buddy); both drift a little (`drift`).
- v0.2.370: js/41 `drawRock(x,y,w,h,seed,[lit,mid,dark],rot)` / `rockPts(seed,n)` = the one irregular-rock drawer (Luna pebbles in 3 kinds, chasm
  lips, mid 'rocks'); the Luna sky belt is tumbling polygons. Crystal room: `drawCrystal(...,seed)` adds a glassy band + `glint()` twinkles
  (`crT` = room time), the vault crystal has rays + a floor reflection, `frontCrystal` bodies run off the bottom of the screen (never floating).
  js/89g spark lands on #tuneNext's centre (the unlock), sequencer middle is only the fallback. **No hold-to-unlock for the galaxies**: js/59
  `holdMode` is replay-only and `wireHold`'s click unlocks when armed; js/89i #gemPill reads `n/25` until unlocked, one press unlocks, a long
  hold (650 ms) = openGemStats. js/41 findNextWorld has one button, BACK TO THE PADS.
- v0.2.371: js/89g spark canvas is sized in px (innerWidth × innerHeight), not 100vw/100vh: iPhone Safari's 100vh is taller than the
  visible window, which stretched the drawing down so the bolt landed low. Full-screen canvases drawn in innerHeight units must use px too.
- v0.2.372: buddies float over the BUNKER on phones again (css: bunker-open dropped from the v0.2.185 fade list; `.bouncer` gets
  pointer-events:none while bunker-open on phones so taps reach the grid). Fusebox / Vault still fade them out.
- v0.2.373: js/89i #gemPill hides during `intro-run` / `buddy-hold` (cutscenes) and now SHOWS while bunker-open on thumb-nav.
  js/69 disco ball (unowned): on phones it never appears while bunker-open until it has shown once this file (`shownOnce`), and waits 5 s
  (was 3) after you're back on the pads.
- v0.2.374: js/69 disco ball on phones: hidden while bunker / store / vault / tree / cockpit / stats is open, then re-shown ~450 ms after you're
  back (`backAt`) so `ptDrop` replays from the top; the shimmer sound is skipped for those re-drops (`wasAway`).
- v0.2.375: js/99g COMPACT DOTS: on thumb-nav only the newest `.tier-row` of each tracker shows; tapping #tiersWrap moves it into
  `#dotsFull` (all rows, BACK, Escape/outside closes; a placeholder keeps the header height) — `openDotsFull` / `closeDotsFull`, body
  class `dots-full`. js/06 fitSeqScroll now finds the visible bottom-row button like js/18 (soundboardBtn is hidden on thumb-nav,
  which pinned the track list at 2½ rows).
- v0.2.376: js/99g compact dots only when thumb-nav AND drum.seqTracks>=2 (body `dots-compact`); a capped container (`.dc-cap`, 3+ rows)
  is --dc-h = 2.5 row pitches, pinned to the bottom with a top fade mask; tap opens #dotsFull. js/89d Explore toast says press (not hold).
- v0.2.377 **PLANET RESCUE (js/99h)**: one buddy per continent (`cont_*` of Mantra…Zephyr), rescued with a music game per planet
  (`GAME`: mantra/zephyr echo, hyphae/808 beat, timbra tune, alloy warm; `diff` 0..1 from planet order + continent index). Owned continent
  with its buddy out there = beacon arcs on the map (js/99c new hook `window.stDrawExtras(g,drawn,t)`, falls back to the planet / Quad Sun II
  bubble when the continent isn't drawn) + `#stRescueBtn` on its card (openStDetail wrapped). Win → `bringHome` = free buddy (look from
  `LOOK[pid]` in `alienData[i].look`, `.snd` = continent's first sound, `.planet`, name = continent) + openEggReveal. Bunker full →
  `planetRescued[id]='wait'`, it comes home on its own when there's room. Saved `planetRescued` (let in js/06, js/02 save/load).
  `#prView` (z 380) pauses the sequencer and restarts it on close; keys 1-4 / D F J K = pads, arrows = dial, Escape = back
  (capture listener swallows keys). Test hooks `openPlanetRescue(id)`, `__pr.{info,waiting,win,dbg,state}`.
- v0.2.378 **GROWING BUNKER + ZOOM (js/99i)**: renderBunkerView is wrapped; the grid shows `bunkerLayoutFor(n)` = 4×4 → 5×5 (8) → 6×6 (13) →
  7×7 (18) → 8×8 (25) → 9×9 (32) → 9×11 (41+), i.e. the next size once half full; extra cells get display:none (still 99 in the DOM).
  js/12: BZ_MIN .5 / BZ_MAX 4 (pinch), applyBunkerTransform calls `window.bunkerZoomed`, paintCellBuddy draws at dpr×bZoom (cap 3, 256px).
  `#bkZoomBar` (− % + FIT) sits above `.bunker-grid-wrap`; ctrl+wheel zooms at the pointer, mouse drag pans when zoomed; `bunkerZoomTo(z,cx,cy)`.
- v0.2.379: #closeBunkerBtn / #closeStoreBtn read PADS with an inline 2×2 `.pads-ico` SVG (index.html; css end). The Vault's BACK → still goes to the
  Bunker, so it keeps its word; minigame / Cockpit BACKs go back to where they came from.
- v0.2.380: Planet Hop HUD = ✕ + `.ph-dust` (`#phDust` / `#phDustT` = got / lv.dust.length) floating over the canvas; title, PROGRESS,
  ATTEMPT and the progress line are hidden (`.ph-hidden-stats` keeps the ids alive). js/41: the dive crater has jagged ledge walls + craggy lips (no
  smooth wall bands / rounded rims); drawPit widens narrow mouths (V grows under .9 beat, lip overhang `ov` shrinks); exit light: sky / hills
  gradients start clear just past the mouth and the wash is not clipped at it. `drawLanding` (cave levels, not custom): roof hole + beam from
  `beamImg(L)` (per-pixel canvas, stretched, so no banding or edges) + floor pool + dust + crystals; js/40 caveH starts at 8.6 for s<8, tunnel 4.2.
- v0.2.381: `drawLanding` (js/41) only draws the back crystals now: the roof hole, beam (`beamImg`), floor pool and dust are removed (Tyler: keep the hall enclosed).
- v0.2.382 (bug + security sweep): `saveFrozen` (js/02) blocks writeSlot after a RESTORE until the reload (pagehide's autoSave used to overwrite the restored
  file); writeSlot toasts when storage is full. js/89f `clean()` strips `<>"\`` from every string and forces colour fields to hex in a pasted save code: the
  Vault editor's GitHub token lives in the same origin's localStorage, so any save string that reaches innerHTML must be escaped. On phones #gemPill and
  #accountBtn are moved into #gameScreen (a z-index 10 stacking context) so pop-ups cover them; never append phone buttons to <body>.
  KNOWN WALL: with every upgrade owned the next buddy takes ~10 min at 25, ~1,200 h at 30 and never at 40+ (`_alienCurve` vs Alien Power's 7 levels):
  99 buddies, extra bunkers and NG+'s goal can't be reached by buying. Tyler to decide the pace.
- v0.2.383: the `audit/` screenshots (245 PNGs, 71 MB) are out of the repo and gitignored: Netlify publishes the whole folder. Keep test screenshots in /tmp.
- v0.2.384 **THE MAP ONLY SHOWS WHAT IT SELLS (js/97b)**: drum-screen unlocks (pad_lvl_*, seq_lvl_1-5, sf_lvl_1-4, key_lvl_1, party_lvl_*) and
  freebies (mg_matching, ph_luna, sd_lvl_1) are `retired`: never drawn / listed / sold, but still synced as owned in the save. Nodes that hung off them
  have `requires` = nearest visible parent (the drawn link) and `needs` = the retired step really waited for (skillAvailable). A new drum-screen unlock
  must NOT get a visible node: add it to `OFF`. Worlds (99c) now: seq_lvl_6 'More Tracks', sf_lvl_5 (step dots), sm_lvl_1, kr_reverb, key_lvl_2.
  js/89g nextJob no longer stops at the Vault, because skipped jobs can't be bought anywhere else. Party styles 2-7 = disco ball menu only.
- v0.2.385 **FIRST TWO MINUTES, part 1** (Tyler: people drift off). Bright pads = css end (`::before` colour, `::after` white flash, `.pad-new` burst);
  the 8 starter sounds have 8 distinct colours (js/03), shared with their sequencer rows. `joulesSeen` (js/01, saved js/02): the file switches mJ → J once at
  10 J (js/15 → js/82b `joulesArrive`), then score AND prices ≥ 1 J stay in joules. js/82 name card: Bunker on phones / 5 s without a pad hit on computers,
  leaves when drumming resumes (3 tries). Don't add toasts to the opening. NEXT (agreed list): a real kick/snare/hat beat by ~20 s, early taps snap to the
  beat, party at ~45 s, then every hatched buddy adds its sound to the loop. Bot timeline before: sequencer 49 s, party 100 s, track 2 at 131 s.
- v0.2.386 **THE FIRST BEAT (js/66b)** (Tyler: the grind before it sounds like music was too long). Normal files: seqTrackCost(0) = 600 units (60 mJ) and
  js/66b `join()`s kick, then snare one bar later as tracks 2-3 (state-driven, so a reload mid-build carries on; skipped once the party is owned).
  js/89g `EARLY` = party1 2 J, trk2 5 J, trk3 20 J (older files only), trk4 200 J, trk5 2 kJ; `s.cost` is a getter. HARD MODE = `runFile` (NG+ / NG++):
  old prices, one track at a time, no snapping. `earlySnap(t,idx)` (called in js/05 firePad) delays a tap by up to 75 ms to the next 16th while seqTracks
  is 1-3 (late taps can't be moved earlier); the pad flash is never delayed. Bot timeline: full beat 21 s, party 32 s at 5 taps/s; 36 s / 59 s at ~2.5.
  NEXT (agreed): every hatched buddy adds its sound to the loop and bounces when it plays.
- v0.2.387 **ONE TRACK PER UNLOCK** (Tyler: "I don't want multiple tracks to start at the same time"; replaces v0.2.386's auto-joining kick + snare).
  Order stays sequencer (hi-hat) → party → kick → snare. js/66b `starterTrack()` gives buySeqTrack (js/16) the next missing one of kick / snare with its
  steps; null in a run or past track 3. `EARLY` (js/89g): party1 100 mJ, trk2 300 mJ, trk3 800 mJ, trk4 30 J, trk5 400 J. No tune card for trk2 in
  normal files. Bot: 19 / 26 / 31 / 34 / 61 / 122 s at 5 taps/s; 32 / 41 / 46 / 54 / 82 s at ~2.5. Never grant several tracks at once.
- v0.2.388 **PARTY AFTER THE SNARE** (Tyler: "yeah party on snare"; replaces the v0.2.336 order in normal files). js/16 `partyGate()` = tracks you can own
  before the party (3; 1 in a run); js/15's shop card uses it too. js/89g `LINE` = trk2, trk3, party1, then the rest (a run walks `STEPS` = the old order).
  `EARLY`: trk2 100 mJ, trk3 300 mJ, party1 800 mJ. js/69: the ball drops 2.4 s after the snare (5 s in a run). Bot: sequencer / kick / snare / party =
  18 / 25 / 29 / 32 s at 5 taps/s, 31 / 42 / 47 / 55 s at ~2.5.
- v0.2.389: matching game last row is CENTRED (Tyler). js/08 layoutMatchGrid makes 2 half-columns per card (`grid-column:span 2`) and a
  `<style id="matchCentre">` moves the first leftover card in by (cols - extra) half-columns; cleared on the one-card intro. Card sizes unchanged.
- v0.2.390 **BUDDY PACE (js/16b)** (Tyler: 99 buddies in 30 h max; fixes the KNOWN WALL in v0.2.382). alienCost(n>=7) = seqEarningsPerSec() × wait(n)
  (1.5 → 23.5 min) × skill (.7-1.3 vs `TYPICAL` log10 income), rounded to 3 digits, latched per buddy in `buddyPrice {n,c}` (saved in js/02). `_alienCurve`
  is only used for buddies 1-7 now. alienCost(k) for k < totalAliens returns the latched price, k > totalAliens a typical file's. Past 99: 15 min each.
  Bunkers (20× a buddy) ≈ 5 h; lamps are still ×100 per step (a wall after the first). Sims: /home/claude/preview/pace.js + t_pace2.py (rewrites
  TYPICAL; rerun if upgrades / matching rewards change), t_99.py plays to 99 for real. Applies to New Game+ runs too.
- v0.2.391 **THE PLAYROOM (js/99j)** (Tyler: bunker = a few buddies playing "like Nintendogs", grid = a button). `#playRoom` = one canvas, first child of
  .bunker-body; `body.bk-room` = showing (hides stats / toggles / grid / zoom / progress, and #alienLayer on phones); `bunkerRoom(true|false)` switches, every
  bunker visit starts in the room. Cast = 4-6 of `bunkerIds(viewingBunker)`, newest always in, one swap per 30 s. Buddy states: idle walk leave hello dance
  tramp fall sleep pet tag flee fetch carry held; world x 0..1, z 0 back..1 glass, h px. Toys SPK / TRP / BED + `ball`. Beat from `_seqMark`.
  Closed eyes = drawBuddy t:12.08. `playRoomHold()` stops js/22 swipes while holding something; SPACE = `playRoomThrow()` when no egg is affordable,
  arrows = grid, ESC in the grid = room (js/99b). Hook `__room`; tests /home/claude/preview/t_room*.py. Pays nothing on purpose.
- v0.2.392 **PLAYROOM LOOK (js/99j-play-room-art.js, `roomArt`, loads before 99j-play-room.js)** (Tyler: "make it look 10 times better"). Everything that isn't a
  buddy: `paint(G)` bakes the room once per size; `back()` / `front()` are the live layers (stage tiles, bulbs, neon, disco ball when partyLevel>0, shafts,
  leaves); toys `speaker/tramp/bed(half)/ball`. Blur = drawn tiny and scaled up (no canvas `filter`). js/99j draws each buddy into its own sprite canvas,
  tints it with the room light and stamps it again upside down as a reflection when `hq`; `hq` switches off for good under ~38 fps, half frames under ~24
  (never at 30 = Low Power Mode). Look shots: /home/claude/preview/t_look.py.
- v0.2.393 **ONE CAMERA IN THE PLAYROOM** (Tyler: fix the perspective of the speaker and plant). js/99j art: `K()` = how squashed a floor circle looks (.42, .3
  sideways) and `at(x,y,s,right,away,up)` = the shared projection; stage, toys, pots and shadows all use them. The speaker is a turned box whose front is drawn flat
  and laid on with a canvas transform; `roomArt.woof` = woofer spot for the sound waves. New toys must use K / at, never their own ellipse ratio.
- v0.2.394 **BUNKER SONGS + SEQUENCER FLOOR (js/99k-bunker-songs.js)** (Tyler: "make a song for each bunker, or even a playlist, and the floor is a circular view
  of the sequencer"). `bunkerMeta[v].songs` (max 12; read by `bunkerMetaIn` in js/02, which drops unknown fields: add new bunker settings THERE) = {k:'beat',p} copies
  or {k:'pat'|'arr'|'song',u} links to a library item's `.uid`. js/06 seqRunStep calls `bunkerSongStep(at,quiet)`: true = it made the sound and the sequencer runs
  on silently, so income / energy / clock never change; music only switches on a bar line. Phones: auto on walking in; computers: the ▶ on `#bkSong`.
  `seqFloor()` feeds `drawDisc` (js/99j art): ring per track (first outside, max 8), 16 steps a turn, step 1 at the back. `_seqMark.st` now follows
  arrange / song mode too. Hook `__bks`; tests t_song.py / t_song2.py. NEXT: bunker customizing (Tyler wants "hella ways"): themes, furniture, floors, windows.
- Skill-tree descriptions: `gemsOnly` (js/20) strips any written "×N Alien Gems" and appends the node's REAL `gemMult`, so never hand-write gem amounts.

## Testing without a phone
Serve the folder (`python3 -m http.server`) and drive it with Playwright + `/usr/bin/google-chrome`, viewport 390×844 with an iPhone user agent
(otherwise it's treated as a too-small desktop). `startGame(slot)` opens a save slot; set state directly (`score`, `drum.pads`, `totalAliens`,
`unlockedSkills.x=true`) and screenshot. The first tap on a new file plays an intro (tap a few times to skip).

## Energy (joules)
Since v0.2.180 the score is ENERGY in joules (v0.2.162–179 called it watts). Watts are a rate (1 W = 1 J per second), so per-second numbers are J/s.
Internal numbers did NOT change: 1 internal unit = 0.1 mJ (`J_PER_UNIT` in js/01), so a plain tap on a new save is 0.1 mJ and every price keeps its
ratio to a tap; old saves need no conversion and the Vault price table (js/74) stays in internal units.
- Use `fmtJh(n)` / `jHtml(n)` / `scoreHtml(n)` / `fmtJpsH(n)` for anything on screen. Bebas Neue has NO lowercase, so a plain-text "mJ" renders as
  "MJ" (megajoules); the HTML versions put the unit in `.ju` (Space Mono) to keep its case. Set them with innerHTML. `showToast`, `spawnParticle`
  and `ssRow` switch to innerHTML automatically when the text contains a `.ju` span. Plain `fmtJ` / `fmtScore` / `fmtJps` are for console and test mode.
- Everything under 100 J shows in mJ (jParts, v0.2.195: "5,000 mJ"); the score spells out MILLIJOULES (up to 99,999) / JOULES (up to 9,999), then kJ, MJ … QJ, then scientific. Sideways phones use the short symbols.
  `fmtJoulesExact(n)` is the exact line under the score from 1 kJ up. Never write 'pts', 'points' or 'watts' for the score in player-facing text.
- Old names `fmtW` / `wHtml` / `wParts` are aliases of the joule versions. Gems keep `fmtGems`. The breakdown window (13 + js/72 CSS) uses
  `ssIconEl(key)` = black & white match art (`matchIconBW` in js/48): no emoji there.

## Things that bite
- Shop ladder boosts (v0.2.175): each ALIEN PARTY level and the first 3 SEQ_FEATS (BPM, 32, 64 steps) are ×1.5 energy (`shopLadderMult()` in `sharedMultiplier`, js/02).
- Per-sound volume: `soundVols[id]` defaults to `SOUND_VOL_DEFAULT` (.75 = normal level, 1 = a third louder); gain = v/.75 (js/03 `getSoundGainVal`). Old saves are scaled ×.75 once (`soundVolsV:2` in the save).
- Sequencer tracker (js/14 `scoreSeqStep`, v0.2.178): scores on every other step (8th notes); energy is banked in `_seqBank` and paid together (same income), dots fill at ×.5.
- Sequencer clock (js/14 `_seqClockTick`): the audio grid snaps back if it drifts >60 ms either way and never schedules two steps within 60% of a step; the audio wake-up rebuild (js/55) restarts the clock. Breakdown rows that are inactive and OFF/×1 are hidden (`trimLockedStats`, js/72).
- Old Safari (iOS 15 / iPhone 7) has no CSS `color-mix()`: give every color-mix declaration a fallback (see the `@supports not` block at the end
  of css/style.css). Avoid canvas `shadowBlur` in per-frame cutscene drawing (it halved Magmora's frame rate); use a wide faint stroke instead.
- Device smoke test: `/home/claude/preview/smoke.py`-style Playwright run over iPhone 7 (375×667, sideways 667×375), iPhone 14, iPad both ways,
  1280×720 and 1920×1080, checking page errors and overlapping buttons. Old-Safari syntax/API scan: parse js/ with acorn at ES2021.
- Must run on old iPhones (a playtester uses an iPhone 7): `21-legacy-safari.js` has fallbacks; keep effects cheap.
- Lists that close on finger-DOWN (js/05 pad sound list) leave a stray click for whatever is underneath: call `swallowTaps(ms)` (js/05) when closing them.
  Onboarding arrows (js/07) only show when `arrowTargetSeen(button)` and are re-checked on every tap.
- iPhone only shows the keyboard if `focus()` happens inside the tap itself, so open text boxes synchronously (no setTimeout).
- No 👽 emoji anywhere: buddies are drawn (46-buddies). The shop has no emoji except 💎, and js/70 draws every 💎 on screen as the
  Gem Buddy (`span.agem`; `.gem-icon` slots and `makeLiveAlienGem()` give the bobbing one). Keep writing 💎 in code: it's swapped automatically.

## Design rules the creator has set
- Teach, don't hand-hold: no signs explaining the obvious; cues only for new mechanics. No pop-ups that break the music.
- Rhythm games: no PERFECT/EARLY/LATE judgments, the beat never drops on a miss, hits sound musical.
- Progress should feel earned (later nodes and the second half of the shop cost more), but the early game should hook fast:
  level 1 = hatch the first egg, level 2 = unlock the sequencer.
- Long-term: the game becomes a full DAW that teaches every part of music, and an educational tool teachers can use in class.
