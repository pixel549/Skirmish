# Skirmish
Turn-based tactics, random maps and foes. Separate from Grindstone and shares no code with it.
- `npm ci && node build.mjs` -> dist/Skirmish_v<version>.html (bump VERSION in build.mjs)
- `src/rules.js` rules and AI (no rendering), `src/view.js` 3D, `src/main.js` screens and input
- Tests: `node test/sim.mjs`, `node test/shot.cjs`, `node test/tap.cjs`
- `src/cast.js` every character and weapon, built from shapes in `src/kit.js`; add a kind there under the same name as in rules.js. `node test/cast.cjs` draws the line-up

## Look
"Printed comic": `src/ink.js`. Scenery uses the paper() material (flat colour, hard shadow, printed dots); InkPass adds ink lines, the paper edge round figures, background and grain. The picture's alpha marks what a pixel is (0 background, 0.5 scenery, 1 figure), so flat ground marks must use flat(). Palettes: BIOMES in `src/view.js`. Opening the page with `#hq` stops it lowering resolution on slow devices. `node test/look.cjs` photographs every map type.

## Terrain, maps and formations (v0.4)
- Everything a tile can hold is one line in `OBJ` in `src/rules.js` (can you stand on it, levels it lifts you, extra AP, cover, hp, how long it burns). Its model is in `prop()` and its foot height in `LIFT`, both in `src/view.js`.
- Maps: `draftMap` picks one theme, 1-3 points of interest and a few clusters, and `sound` throws out anything too full or not walkable. `node test/maps.mjs 1,2,3` prints maps as text and measures 2,000 of them.
- Enemy set-ups: `WARBANDS[].style` picks a pattern from `PLACE`.
- Rules run ahead of the picture; the view keeps its own copy of the board (`view.seen`) and changes it only through `tile` events. Anything that alters a tile must go through `put()`.
- Tests: also `node test/rules.mjs` (one scene per rule) and `node test/show.cjs` (photographs of everything).

## Kits, builds and bosses (v0.6)
- `LOADOUTS` (your classes; only the Vanguard has a choice so far), `BUILDS` (enemy variations and boss kits) and `SKILLS` in `src/rules.js`. A skill's reach is in `skillTargets`, the tiles it touches in `skillArea`, what it does in `useSkill`, and when the computer uses it in `aiStep`.
- Looks are `kind:id` in `src/cast.js` (e.g. `wolf:alpha`); every one in `LOOKS` must exist there.
- `node test/prep.cjs` photographs scouting, a boss card and the Vanguard's moves. `node test/sim.mjs` also prints win rates by kit and boss.

## All classes, and balance (v0.7)
- Every class has kits in `LOADOUTS` and a `stance` (`STANCES`) in place of Watch. Marksmen use the `lane` skill instead. Mages and Clerics spend `mp`.
- Pets (`PETS`) take their own turn after their owner and don't count towards winning or losing.
- The computer judges special moves by trying each on a copy of the board (`think`, `outlook`). Moves whose use comes later are listed in `LATER` and get simple rules at the end of `aiStep`. It barely uses Timed charge, Smoke bomb, Set barrel, Build crate or Ice wall.
- `node test/duel.mjs 3500 seed=100000` plays random squads against each other on flat and varied maps and prints win rates by class and kit. Aim for 45-55% a class. `node test/magic.cjs` photographs the newer moves. Kit looks are `KITS` in `src/cast.js`.

## v0.8: online matches
- `rules.js`, last section: `newMatch` (both squads and line-ups on one map), `openMatch` (kits in, first turn), `act(s, op)` (every move as a small object), `pack`/`unpack` (whole board as text, dice included). See v1.1 for whose turn it is.
- `net.js`: a Firebase Realtime Database room over plain fetch and EventSource. `match.js`: keeps a board in step with the room; its header explains the storage. `main.js`, "playing a mate online": the screens.
- Nothing in `rules.js` may use Math.random or a random sort: both phones replay the same moves with the same dice. If they ever differ, the stored board wins (`match.resyncs` counts it).
- Text from the other phone is checked in `match.js` (`readPlayer`, `board`) before it reaches the page. Keep it that way.
- `database.rules.json` goes in the database's Rules tab. `DB=https://... SITE=https://... node build.mjs` bakes in the addresses; `DB= node build.mjs` leaves it out, so the game asks once and passes it along in links; `test/online.cjs` needs that build, copied to dist/index.html. index.html at the top is what the website serves.
- Tests: `test/online.cjs` (two browsers, a whole match, with a closed tab, lost signal and a missed turn) and `test/fingers.cjs` (the screens by touch). Both use `test/mockdb.cjs`, which needs `npm i targaryen@3` somewhere and `TARGARYEN=` pointing at it.

## v0.9: the Android app
- `android/` is a thin window onto the website, so changes to the game reach the app without a new APK. The copy of index.html inside is only used if the site can't be reached. A new APK is only needed when `android/` changes: raise versionCode, run `android/build.sh`, update APK in build.mjs.
- The signing key is not in this repo, on purpose. The owner has it.
- If a change to `rules.js` alters what any move does, raise RULES in `match.js`, or two people on different versions will disagree about the board.
- `test/app.cjs`: the hub with a stand-in for the app's side.

## v1.0: turn alerts
- `TurnJob.java` looks at each match's `turn` (and `next`, for rematches) while the app is closed: about every 15 minutes, plus 1, 2, 4 and 8 minutes after leaving. `Turns.java` decides what's worth an alert. The page tells it which matches there are (`App.watch`) and what's been shown (`App.saw`).
- Everything the page asks of the app goes through `can('name')`, because older APKs stay installed. New bridge methods need the same. On a new APK raise versionCode and `build()` together (build.mjs checks); older apps then show an Update notice.

`plain.html` (from `src/plain.js`) is the online game as text and typed orders, on the same `match.js`. It's what browsers without WebGL are pointed to. Test: `test/plain.cjs`.

## v1.1: turn order by numbers, and playtest notes
- Online only: `rolls`, `sequence`, `nextSlot` and `isUp` in `rules.js`. Each player bins one of five numbers (from the map's seed) and gives out four. Split = average of all eight; higher total goes first; turns are first's lows, second's lows, first's highs, second's highs; first's lowest always opens; equal to the split is high. Fixed for the match (`u.num`, `u.late`, `s.slot`, `s.cut`). Empty turns are skipped, so one player can have two in a row.
- The second player loses 3 AP in round one (`SECOND_CUT`); without it they win 59%. `node test/versus.mjs 1500` checks this and compares ways of binning.
- Numbers travel inside `kits/<side>` as `n`, so the database rules didn't change. RULES is 2: unfinished v1.0 matches can't be carried on.
- Clerics can't heal themselves (Mend, Circle of life, leech) and have 3 MP (Lifebringer 4). Taunted units open their turn with a basic attack on the taunter (`goaded`).
- `statuses(s, u)` is the one list of what's affecting someone: badges, chips and notes all use it. `view.aim()` draws the target markers. An empty gun only reloads from a button that says so.
- `howTo()` in `main.js` is the How to play page. Keep it in step with the rules.
- `node test/notes.cjs` photographs all of this.
- The computer game still goes one fighter at a time.

## v1.2: a passive for every kit
- `pas` in `LOADOUTS` is the name and wording; `is(u, 'rogue:poison')` is how the rules ask who has it; anything a passive has to remember lives in `NOTES`, so it travels with the board. `test/rules.mjs` has one scene per passive and fails if a kit is missing one.
- `heal()` is the only way to heal (poison halves it). `reloadCost(u)`, not a bare 2. `view.spy()` shows a Trapper the enemy traps nearby.
- RULES is 3: unfinished v1.1 matches can't be carried on.
- Balance: `node test/duel.mjs 1800 seed=100000` (one fighter at a time) and `node test/versus.mjs 2500 kits` (the online order). The computer plays both sides, so treat anything within 5% of 50 as fine and don't read much into trap kits.
- v1.2.1: Mace and shield heals the Cleric 3 on every hit they land (`leech`), the one way a Cleric can heal themselves. It's set when the kit is handed out, so matches already going aren't affected and RULES stays 3.

## v1.3: a trait for every class
- `TRAITS` is the name and wording, `TUNE` the numbers, `traitOn(s, u)` says when the badge shows. What a trait has to remember is in `NOTES`. `test/rules.mjs` has a scene for them.
- Balance when released (computer on both sides): each trait moves its class's win rate by -0.7 to +1.9, classes win 48-52%. The side that gets the first kill still wins about 76%.
- `TUNE.off = (u) => ...` switches traits off for chosen units, for paired comparisons.
- RULES is 4: unfinished v1.2 matches can't be carried on.
The text version plays series: when a match ends, the host makes a rematch, writes its code to the old room's `next`, and both pages follow. One code shared once covers every game. Each side's squad box is read again for every rematch. No database rule changes. Test: `test/series.cjs`.

## v1.7: the course
- "Learn the ropes" on the start screens. `src/learn.js` holds the words, boards and goals (see the note above `LESSONS` for what a step is); `main.js`, "lessons, the target range and the practice yard", runs them on the real rules.
- `tell()` is the coach's commentary on each action. Work figures out from the rules, never type them in, so the lessons can't drift from the game.
- `stage()` and `lessonRound()` in `rules.js`: hand-laid boards, and the other side's go (live turrets shoot once; the surrounded drill always hits, for middling damage). Real matches use neither, so RULES stays 4.
- Rewind restores the dice too: same choice, same result.
- `SHOT=some/folder node test/learn.cjs` plays every step and photographs it. It takes about 10 minutes.

## v1.8: high ground is worth fighting over
- `handy()`: hand weapons work one level up or down; each level past that takes a tile off their reach (pits count as one down). `farther()` and `TUNE.high`: shots and throws go 1/3/5 tiles further from 1/2/3 up.
- `knock()`: forced falls leave you winded (`u.down`, AP still owed; `TUNE.wind`). `getUp()` pays it off. Falling again while down adds nothing.
- `settle()`: AP left at the end of a turn (up to 3) becomes `u.spare` (until their next turn) or `u.edge` (during it). `TUNE.spare` is the worth of each. Vanguard is half a point of damage per AP, rounded down: a full point made standing still the best defence.
- Towers have 14 HP, and the computer chops them down. Going down to 14 took a shooter's free start on a tower from 72% wins to 70% (`node test/height.mjs 1500 perch`; v1.7 was 66%).
- RULES is 5: unfinished v1.7 matches can't be carried on.
