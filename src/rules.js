// Tactics rules: no rendering in here, so it can be played thousands of times in Node (test/sim.mjs).
// Every action returns a list of events for the view to act out.
export const AP = 6;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];

// range in tiles (diagonals count as 1 for melee only); ammo 0 = never reloads
export const WEAPONS = {
  daggers: { name: 'Daggers', ap: 2, dmg: [3, 6], acc: 85, range: 1, crit: 15, art: 'blade' },
  sword: { name: 'Sword', ap: 3, dmg: [6, 10], acc: 85, range: 1, crit: 8, art: 'blade' },
  axe: { name: 'Great axe', ap: 4, dmg: [9, 15], acc: 75, range: 1, crit: 8, art: 'axe' },
  club: { name: 'Club', ap: 3, dmg: [5, 8], acc: 80, range: 1, crit: 5, art: 'blunt' },
  spear: { name: 'Spear', ap: 3, dmg: [5, 9], acc: 82, range: 2, crit: 6, art: 'polearm' },
  fangs: { name: 'Fangs', ap: 3, dmg: [4, 8], acc: 80, range: 1, crit: 10, art: 'fists' },
  bow: { name: 'Bow', ap: 3, dmg: [5, 9], acc: 80, range: 7, crit: 10, art: 'bow', shot: 'arrow', near: -15 },
  crossbow: { name: 'Crossbow', ap: 3, dmg: [8, 13], acc: 85, range: 7, crit: 10, art: 'crossbow', shot: 'arrow', ammo: 1, near: -10 },
  pistol: { name: 'Pistol', ap: 3, dmg: [5, 10], acc: 75, range: 5, crit: 12, art: 'pistol', shot: 'bullet', ammo: 6 },
  rifle: { name: 'Long rifle', ap: 4, dmg: [10, 16], acc: 88, range: 10, crit: 18, art: 'rifle', shot: 'bullet', ammo: 3, near: -30 },
  shotgun: { name: 'Scattergun', ap: 4, dmg: [11, 18], acc: 90, range: 4, crit: 5, art: 'shotgun', shot: 'pellets', ammo: 2, falloff: 3 },
  hatchet: { name: 'Hatchets', ap: 2, dmg: [4, 7], acc: 84, range: 1, crit: 10, art: 'axe' },
  tossed: { name: 'Thrown hatchet', ap: 2, dmg: [5, 9], acc: 85, range: 5, crit: 12, art: 'axe', shot: 'arrow' },
  maul: { name: 'Maul', ap: 4, dmg: [9, 14], acc: 78, range: 1, crit: 6, art: 'blunt', crush: 2 },
  sickle: { name: 'Sickle', ap: 3, dmg: [6, 10], acc: 85, range: 1, crit: 8, art: 'blade' },
  longbow: { name: 'Longbow', ap: 3, dmg: [5, 9], acc: 80, range: 9, crit: 10, art: 'bow', shot: 'arrow', near: -20 },
  firebow: { name: 'Fire arrows', ap: 3, dmg: [3, 6], acc: 80, range: 7, crit: 8, art: 'bow', shot: 'arrow', near: -15, fire: true },
  shortbow: { name: 'Shortbow', ap: 2, dmg: [3, 6], acc: 80, range: 5, crit: 10, art: 'bow', shot: 'arrow' },
  pistols: { name: 'Twin pistols', ap: 3, dmg: [3, 7], acc: 65, range: 5, crit: 10, art: 'pistol', shot: 'bullet', ammo: 5, twin: true },
  sawnoff: { name: 'Sawn-off', ap: 3, dmg: [8, 14], acc: 92, range: 2, crit: 8, art: 'shotgun', shot: 'pellets', ammo: 3, knock: 1 },
  piercer: { name: 'Piercing rifle', ap: 4, dmg: [8, 13], acc: 88, range: 10, crit: 15, art: 'rifle', shot: 'bullet', ammo: 3, near: -30, pierce: true },
  carbine: { name: 'Carbine', ap: 3, dmg: [6, 10], acc: 84, range: 7, crit: 12, art: 'rifle', shot: 'bullet', ammo: 5 },
  flamer: { name: 'Flamethrower', ap: 3, dmg: [5, 9], acc: 100, range: 2, crit: 0, art: 'shotgun', ammo: 3, none: true },
  turretgun: { name: 'Turret', ap: 3, dmg: [3, 6], acc: 78, range: 6, crit: 5, art: 'pistol', shot: 'bullet' },
  ballista: { name: 'Ballista', ap: 4, dmg: [12, 18], acc: 92, range: 13, crit: 15, art: 'ballista', shot: 'arrow', near: -40 },
  hurled: { name: 'Boulder', ap: 4, dmg: [9, 14], acc: 85, range: 6, crit: 5, art: 'blunt', shot: 'rock' },
  thrown: { name: 'Thrown spear', ap: 3, dmg: [8, 13], acc: 88, range: 5, crit: 15, art: 'polearm', shot: 'arrow' },
  shields: { name: 'Twin shields', ap: 2, dmg: [2, 4], acc: 90, range: 1, crit: 0, art: 'blunt', none: true },   // no normal attack
  staff: { name: 'Staff bolt', ap: 3, dmg: [5, 9], acc: 85, range: 6, crit: 5, art: 'staff', shot: 'bolt' },
};

// skill: cd = turns before it can be used again
export const SKILLS = {
  swipe: { name: 'Swipe', ap: 3, cd: 2, range: 1, on: 'dir', tip: 'Cuts all three tiles in front of you, scenery included.' },
  thrust: { name: 'Thrust', ap: 3, cd: 2, range: 1, on: 'dir', tip: 'Runs through both tiles in a line ahead.' },
  throw: { name: 'Throw spear', ap: 3, cd: 0, range: 5, on: 'foe', tip: 'Hits hard, but you can\u2019t attack until you fetch it. +2 AP a turn while it\u2019s gone.' },
  heave: { name: 'Shove 2', ap: 3, cd: 2, range: 1, on: 'foe', tip: 'Push a neighbour back two tiles.' },
  slam: { name: 'Shield slam', ap: 3, cd: 3, range: 0, on: 'self', tip: 'Throws everyone beside you back two tiles. Friends included.' },
  bunker: { name: 'Bunker down', ap: 2, cd: 2, range: 1, on: 'corner', tip: 'Pick a corner: nothing can hurt you from those two sides until your next turn. Ends your turn.' },
  taunt: { name: 'Taunt', ap: 2, cd: 3, range: 0, on: 'self', tip: '60% chance on each enemy within 4 tiles (bosses 30%): their next turn starts with a basic attack on you, using their AP. If they can\u2019t reach, they can only go for you that turn.' },
  sweep: { name: 'Sweep', ap: 3, cd: 2, range: 1, on: 'dir', tip: 'Hits three tiles in front and knocks everyone back one.' },
  whirl: { name: 'Whirlwind', ap: 4, cd: 2, range: 0, on: 'self', tip: 'Hits everyone beside it.' },
  hurl: { name: 'Hurl boulder', ap: 4, cd: 2, range: 6, on: 'foe', tip: 'Throws a boulder up to 6 tiles. It breaks into rubble.' },
  leap: { name: 'Leap attack', ap: 4, cd: 3, range: 3, on: 'foe', tip: 'Jump up to 3 tiles and land swinging.' },
  toss: { name: 'Throw hatchet', ap: 2, cd: 2, range: 5, on: 'foe', tip: 'Throw one, keep one.' },
  quake: { name: 'Quake', ap: 4, cd: 3, range: 1, on: 'dir', tip: 'Splits 4 tiles in a line: hurts enemies and leaves rubble.' },
  drag: { name: 'Hook', ap: 3, cd: 2, range: 4, on: 'foe', tip: 'Drags someone up to 4 tiles towards you, through anything nasty on the way.' },
  smoke: { name: 'Smoke bomb', ap: 2, cd: 3, range: 4, on: 'tile', tip: 'Nobody can shoot into, out of or through a 3×3 cloud. Lasts 2 rounds.' },
  trap: { name: 'Hidden spikes', ap: 2, cd: 1, range: 3, on: 'empty', tip: 'The next enemy to step there takes 9 damage and stops.' },
  snare: { name: 'Tripwire', ap: 2, cd: 2, range: 3, on: 'empty', tip: 'The next enemy to step there is caught fast for a turn.' },
  garrotte: { name: 'Garrotte', ap: 3, cd: 3, range: 1, on: 'foe', tip: 'Holds them: half AP, no moving and no special moves next turn. Certain from behind or from long grass, 60% otherwise.' },
  volley: { name: 'Volley', ap: 4, cd: 3, range: 9, on: 'tile', tip: 'Arrows rain on a 3×3 area. Friends included.' },
  flare: { name: 'Light it up', ap: 2, cd: 1, range: 7, on: 'tile', tip: 'Sets a tile alight, even bare ground.' },
  ricochet: { name: 'Ricochet', ap: 4, cd: 2, range: 5, on: 'foe', tip: 'Hits them, then bounces to someone within 3 tiles, ignoring cover.' },
  duel: { name: 'Call them out', ap: 1, cd: 1, range: 8, on: 'foe', tip: 'You do 40% more damage to them; they do 20% more to you.' },
  lane: { name: 'Long watch', ap: 3, cd: 0, range: 1, on: 'dir', tip: 'Pick a direction. Shoots everyone who moves in that lane until you\u2019re out of bullets. Ends your turn.' },
  pierce: { name: 'Run through', ap: 5, cd: 2, range: 12, on: 'foe', tip: 'One bullet through everyone in the line, half cover or not.' },
  spot: { name: 'Mark target', ap: 2, cd: 1, range: 12, on: 'foe', tip: 'They get no cover from anyone until your next turn.' },
  breach: { name: 'Breach', ap: 3, cd: 2, range: 1, on: 'dir', tip: 'Point blank: triple damage to scenery, or blows an enemy back a tile.' },
  charge: { name: 'Timed charge', ap: 3, cd: 2, range: 2, on: 'empty', tip: 'Goes off at the start of your next turn. Big 3×3 blast.' },
  keg: { name: 'Set barrel', ap: 2, cd: 3, range: 1, on: 'empty', tip: 'Puts a powder barrel down beside you.' },
  roll: { name: 'Roll barrel', ap: 2, cd: 0, range: 1, on: 'barrel', tip: 'Send a barrel beside you rolling up to 6 tiles. It blows on whatever it hits.' },
  build: { name: 'Build crate', ap: 2, cd: 1, range: 1, on: 'empty', tip: 'Instant half cover.' },
  turret: { name: 'Turret', ap: 4, cd: 4, range: 1, on: 'empty', tip: 'A little gun with its own turn. One at a time.' },
  flame: { name: 'Burn', ap: 3, cd: 0, range: 1, on: 'dir', tip: 'A cone of fire: the tile ahead and three beyond it. Uses fuel.' },
  flamewall: { name: 'Wall of flame', ap: 3, cd: 0, mp: 2, range: 5, on: 'tile', tip: 'Three tiles of fire across your line of aim, for 3 rounds.' },
  freeze: { name: 'Freeze', ap: 3, cd: 0, mp: 3, range: 6, on: 'tile', tip: '3×3: hurts and slows enemies (−2 AP), puts out fires and turns water to ice.' },
  icewall: { name: 'Ice wall', ap: 3, cd: 0, mp: 2, range: 5, on: 'tile', tip: 'Three blocks of ice across your line of aim. Full cover until broken.' },
  chain: { name: 'Lightning', ap: 4, cd: 0, mp: 3, range: 6, on: 'foe', tip: 'Never misses. Jumps to two more nearby, and to everyone in the same water.' },
  raise: { name: 'Raise ground', ap: 2, cd: 0, mp: 1, range: 6, on: 'tile', tip: 'Lifts a tile one level, and whoever is on it.' },
  lower: { name: 'Lower ground', ap: 2, cd: 0, mp: 1, range: 6, on: 'tile', tip: 'Drops a tile one level. Whoever is on it takes the fall.' },
  boulder: { name: 'Boulder', ap: 3, cd: 0, mp: 2, range: 6, on: 'tile', tip: 'Drop a boulder: on a head it hurts and shatters, on bare ground it stays.' },
  massheal: { name: 'Circle of life', ap: 4, cd: 0, mp: 3, range: 0, on: 'self', tip: 'Heals friends within 3 tiles for 8. Not you.' },
  revive: { name: 'Revive', ap: 4, cd: 0, mp: 4, range: 2, on: 'fallen', tip: 'Brings a fallen friend back with 40% HP. Once a fight.' },
  bless: { name: 'Zeal', ap: 2, cd: 0, mp: 1, range: 5, on: 'mate', tip: 'A friend gets +2 AP next turn.' },
  smite: { name: 'Smite', ap: 3, cd: 0, mp: 2, range: 5, on: 'foe', tip: 'Never misses. Double damage to the undead. Strips blocks, stances and healing.' },
  rally: { name: 'Orders', ap: 2, cd: 3, range: 0, on: 'self', tip: 'Friends within 5 tiles get +2 AP next turn.' },
  shove: { name: 'Shove', ap: 2, cd: 2, range: 1, on: 'foe', tip: 'Push a neighbour back a tile. Falls and barrels hurt.' },
  pin: { name: 'Pinning shot', ap: 3, cd: 3, range: 7, on: 'foe', tip: 'Light damage; the target cannot move next turn.' },
  fan: { name: 'Fan the hammer', ap: 4, cd: 3, range: 4, on: 'foe', tip: 'Three wild shots. Uses 3 rounds.' },
  steady: { name: 'Deadeye', ap: 5, cd: 3, range: 12, on: 'foe', tip: 'One shot that cannot miss.' },
  grenade: { name: 'Grenade', ap: 3, cd: 3, range: 5, on: 'tile', tip: 'Blast a 3×3 area. Friends included.' },
  fireball: { name: 'Fireball', ap: 4, cd: 0, mp: 3, range: 6, on: 'tile', tip: 'Burn a 3×3 area. Friends included.' },
  dash: { name: 'Vault', ap: 1, cd: 2, range: 4, on: 'empty', tip: 'Leap to any open tile nearby, ignoring height and cover.' },
  mend: { name: 'Mend', ap: 3, cd: 0, mp: 2, range: 4, on: 'friend', tip: 'Heal a friend for 8\u201313. It doesn\u2019t work on you.' },
};

// what replaces Watch: each ends the turn and lasts until your next one
export const STANCES = {
  watch: { name: 'Watch', ap: 0, tip: 'Attacks the first enemy to move into reach.' },
  defend: { name: 'Defend', ap: 1, tip: 'Runs up to half your spare AP to take one hit for a friend.' },
  retal: { name: 'Retaliate', ap: 2, tip: 'Hits back at the first enemy to hit you by hand.' },
  slip: { name: 'Slip away', ap: 2, tip: 'Dodges the first attack completely and steps back a tile.' },
  quick: { name: 'Quick draw', ap: 3, tip: 'Shoots first at the next enemy to attack you. If they drop, so does their attack.' },
  dug: { name: 'Dig in', ap: 2, tip: 'Half cover on every side until you move.' },
  ward: { name: 'Ward', ap: 2, tip: 'Soaks up the next 8 damage.' },
  guardian: { name: 'Guardian', ap: 2, tip: 'Heals the next friend hurt within 6 tiles for 9.' },
};
export const CLASSES = {
  vanguard: { name: 'Vanguard', hp: 38, move: 1, init: 4, armour: 2, weapon: 'sword', off: 'shield', skill: 'shove', head: 'helm', body: 'armour', stance: 'defend' },
  reaver: { name: 'Reaver', hp: 46, move: 1, init: 5, armour: 1, weapon: 'axe', skill: 'shove', body: 'armour', stance: 'retal' },
  rogue: { name: 'Rogue', hp: 37, move: 1.34, init: 9, armour: 1, weapon: 'daggers', off: 'blade', skill: 'dash', body: 'light', stance: 'slip' },
  ranger: { name: 'Ranger', hp: 26, move: 1, init: 7, armour: 0, weapon: 'bow', skill: 'pin', body: 'light', stance: 'watch' },
  gunslinger: { name: 'Gunslinger', hp: 35, move: 1, init: 8, armour: 0, weapon: 'pistol', skill: 'fan', body: 'coat', hat: 'tricorn', stance: 'quick' },
  marksman: { name: 'Marksman', hp: 19, move: 1, init: 3, armour: 0, weapon: 'rifle', skill: 'steady', body: 'coat', hat: 'hood', stance: null },
  sapper: { name: 'Sapper', hp: 27, move: 1, init: 5, armour: 1, weapon: 'shotgun', skill: 'grenade', body: 'work', stance: 'dug' },
  mage: { name: 'Mage', hp: 20, move: 1, init: 6, armour: 0, weapon: 'staff', skill: 'fireball', body: 'robe', hat: 'pointed', stance: 'ward', mp: 6 },
  cleric: { name: 'Cleric', hp: 28, move: 1, init: 4, armour: 1, weapon: 'club', off: 'shield', skill: 'mend', body: 'robe', stance: 'guardian', mp: 3 },
};

// Loadouts, chosen once you've seen the map. hp and ap change the class's own numbers; block halves the first hit each round.
export const LOADOUTS = {
  vanguard: [
    { id: 'sword', name: 'Sword and shield', weapon: 'sword', hp: -2, block: true, skills: ['shove', 'swipe', 'taunt'], tip: 'All-rounder. Blocks, and swipes at crowds.', pas: { name: 'Shieldwall', tip: 'Friends beside you count as in half cover.' } },
    { id: 'spear', name: 'Sword and spear', weapon: 'spear', hp: -4, dm: 1, skills: ['shove', 'thrust', 'throw', 'taunt'], tip: 'Reach. Attacks from 2 tiles away, or throws the spear and runs after it.', pas: { name: 'Keep off', tip: 'The first enemy to step into your reach each round gets poked.' } },
    { id: 'shields', name: 'Twin shields', weapon: 'shields', hp: 14, ap: 0, dm: 2, block: true, skills: ['shove', 'heave', 'slam', 'bunker', 'taunt'], tip: 'No normal attack. Throws people into things and refuses to die.', pas: { name: 'Immovable', tip: 'Can\u2019t be shoved or dragged.' } },
  ],
  reaver: [
    { id: 'axe', name: 'Great axe', weapon: 'axe', dm: 2, skills: ['leap', 'whirl'], tip: 'Big hits, and one big hit all round.', pas: { name: 'Next!', tip: 'A kill gives you 2 AP back.' } },
    { id: 'hatchets', name: 'Twin hatchets', weapon: 'hatchet', dm: 1, hp: -9, ap: 1, skills: ['leap', 'toss'], tip: 'Lots of quick chops, and one to throw.', pas: { name: 'Rhythm', tip: 'Each hit in a row on the same target does 1 more damage, up to +3.' } },
    { id: 'maul', name: 'Maul', weapon: 'maul', hp: 2, skills: ['leap', 'quake'], tip: 'Wrecks scenery, and splits the ground.', pas: { name: 'Can opener', tip: 'Your hits ignore armour.' } },
    { id: 'hook', name: 'Chain hook', weapon: 'sickle', skills: ['leap', 'drag'], tip: 'Pulls people off their perch, or through a fire.', pas: { name: 'Off balance', tip: '+3 damage to anyone you\u2019ve dragged this turn.' } },
  ],
  rogue: [
    { id: 'daggers', name: 'Daggers', weapon: 'daggers', dm: 3, fl: ['backstab'], skills: ['dash'], tip: 'Double damage from behind. Watch which way they\u2019re facing.', pas: { name: 'Unseen', tip: 'Watch and Long watch can\u2019t touch you.' } },
    { id: 'poison', name: 'Smoke and poison', weapon: 'daggers', dm: 2, fl: ['venom'], skills: ['dash', 'smoke'], tip: 'Poison does 3 damage a turn for 2 turns.', pas: { name: 'Venom', tip: 'Every hit poisons, and poisoned enemies get half healing.' } },
    { id: 'trapper', name: 'Trapper', weapon: 'daggers', dm: 3, hp: -2, skills: ['dash', 'trap', 'snare'], tip: 'Enemies can\u2019t see your traps.', pas: { name: 'Trap sense', tip: 'You see enemy traps within 3 tiles. Traps and spikes can\u2019t hurt you.' } },
    { id: 'garrotte', name: 'Garrotte', weapon: 'daggers', dm: 3, skills: ['dash', 'garrotte'], tip: 'Takes one enemy out of the fight for a turn.', pas: { name: 'In the weeds', tip: 'In long grass, nobody more than 5 tiles away can target you.' } },
  ],
  ranger: [
    { id: 'longbow', name: 'Longbow', weapon: 'longbow', skills: ['pin', 'volley'], tip: 'Reaches 9 tiles, and rains arrows.', pas: { name: 'Long shot', tip: '+1 damage for every 4 tiles to the target.' } },
    { id: 'fire', name: 'Fire arrows', weapon: 'firebow', skills: ['pin', 'flare'], tip: 'Weak arrows, but everything they touch burns.', pas: { name: 'Fireproof', tip: 'You can\u2019t be set alight.' } },
    { id: 'shortbow', name: 'Shortbow', weapon: 'shortbow', hp: 3, ap: 1, dm: 1, skills: ['pin'], tip: 'Quick shots for 2 AP, up to 5 tiles.', pas: { name: 'Light feet', tip: 'The first tile you walk after shooting is free.' } },
    { id: 'hound', name: 'Hunting hound', weapon: 'bow', hp: -6, pet: 'hound', skills: ['pin'], tip: 'Brings a dog with its own turn.', pas: { name: 'Good dog', tip: '+10% to hit anyone beside your hound.' } },
  ],
  gunslinger: [
    { id: 'six', name: 'Six-shooter', weapon: 'pistol', dm: 2, skills: ['fan', 'ricochet'], tip: 'Trick shots round corners.', pas: { name: 'Last bullet', tip: 'The last round in the gun always crits if it hits.' } },
    { id: 'twin', name: 'Twin pistols', weapon: 'pistols', hp: 3, dm: 1, skills: ['fan'], tip: 'Every attack shoots twice, at two people if it can.', pas: { name: 'Fast hands', tip: 'Reloading costs 1 AP.' } },
    { id: 'sawnoff', name: 'Sawn-off', weapon: 'sawnoff', dm: 2, skills: ['fan'], tip: 'Two tiles\u2019 range. Knocks people flying.', pas: { name: 'Spare shell', tip: 'A kill reloads one shell.' } },
    { id: 'duellist', name: 'Duellist', weapon: 'pistol', dm: 1, skills: ['fan', 'duel'], tip: 'Single out one enemy for extra damage, both ways.', pas: { name: 'One on one', tip: '+15% to hit an enemy with no friends within 3 tiles.' } },
  ],
  marksman: [
    { id: 'rifle', name: 'Long rifle', weapon: 'rifle', dm: -1, skills: ['steady', 'lane'], tip: 'The longest reach, and a second shot is a better one.', pas: { name: 'Dialled in', tip: 'Miss someone and your next shot at them gets +20%.' } },
    { id: 'pierce', name: 'Piercing rounds', weapon: 'piercer', skills: ['steady', 'pierce', 'lane'], tip: 'Half cover means nothing.', pas: { name: 'Demolisher', tip: 'Your shots do double damage to scenery.' } },
    { id: 'spotter', name: 'Spotter', weapon: 'rifle', dm: -1, skills: ['steady', 'spot', 'lane'], tip: 'Strips an enemy\u2019s cover for the whole squad.', pas: { name: 'Called shot', tip: 'Anyone you hit is marked: the next friend to attack them ignores their cover.' } },
    { id: 'carbine', name: 'Carbine', weapon: 'carbine', ap: 1, dm: 1, skills: ['steady', 'lane'], tip: 'Fine up close. Reaches 7 tiles.', pas: { name: 'Close quarters', tip: '+15% to hit anyone within 2 tiles.' } },
  ],
  sapper: [
    { id: 'scatter', name: 'Scattergun', weapon: 'shotgun', hp: 2, skills: ['grenade', 'breach'], tip: 'Walls are a suggestion.', pas: { name: 'Shrapnel', tip: 'Scenery you break does 4 damage to everyone else beside it.' } },
    { id: 'demo', name: 'Demolitions', weapon: 'pistol', hp: -4, skills: ['grenade', 'charge', 'keg', 'roll'], tip: 'Charges, barrels, and barrels that roll.', pas: { name: 'Used to it', tip: 'Explosions do you half damage.' } },
    { id: 'engineer', name: 'Engineer', weapon: 'pistol', hp: -2, skills: ['grenade', 'build', 'turret'], tip: 'Brings the cover, and a gun to put behind it.', pas: { name: 'Running repairs', tip: 'Cover and turrets beside you are patched up each turn.' } },
    { id: 'flamer', name: 'Flamethrower', weapon: 'flamer', skills: ['grenade', 'flame'], tip: 'Burns whole groups, and keeps them busy.', pas: { name: 'Smoulder', tip: 'Burning enemies within 4 tiles start their turn with 1 less AP.' } },
  ],
  mage: [
    { id: 'fire', name: 'Fire', weapon: 'staff', skills: ['fireball', 'flamewall'], tip: 'Burn it all.', pas: { name: 'Kindling', tip: 'Gain 1 MP when an enemy catches fire.' } },
    { id: 'frost', name: 'Frost', weapon: 'staff', skills: ['freeze', 'icewall'], tip: 'Slows enemies, bridges water, blocks the way.', pas: { name: 'Cold shoulder', tip: 'Anyone who attacks you by hand is chilled: 2 less AP next turn.' } },
    { id: 'storm', name: 'Storm', weapon: 'staff', hp: -2, skills: ['chain'], tip: 'Lightning that jumps. Look for wet feet.', pas: { name: 'Conductor', tip: '+1 damage to anyone in water or wearing armour.' } },
    { id: 'earth', name: 'Earth', weapon: 'staff', hp: 2, skills: ['raise', 'lower', 'boulder'], tip: 'Reshapes the map.', pas: { name: 'Sure footing', tip: 'Climbing costs you nothing extra.' } },
  ],
  cleric: [
    { id: 'mace', name: 'Mace and shield', weapon: 'club', block: true, fl: ['leech'], skills: ['mend'], tip: 'Every hit you land heals you for 3, so get in there.', pas: { name: 'Shared shield', tip: 'Blocking a hit heals the nearest friend for 2.' } },
    { id: 'life', name: 'Lifebringer', weapon: 'club', mp: 1, dm: -2, skills: ['mend', 'massheal', 'revive'], tip: 'Heals everyone, and can undo one death.', pas: { name: 'Not today', tip: 'Once a match, a friend within 3 tiles survives a killing blow on 1 HP.' } },
    { id: 'zealot', name: 'Zealot', weapon: 'club', hp: 2, dm: 2, skills: ['mend', 'bless'], tip: 'Winds friends up.', pas: { name: 'Vengeance', tip: '+1 damage for each fallen friend.' } },
    { id: 'exorcist', name: 'Exorcist', weapon: 'club', skills: ['mend', 'smite'], tip: 'Bad news for the dead, and for anyone hiding behind a shield.', pas: { name: 'Steady hearts', tip: 'Friends beside you can\u2019t be taunted or silenced.' } },
  ],
};
export const loadoutsOf = (kind) => LOADOUTS[kind] || [];
// Every kit has one passive (`pas` above). is(u, 'rogue:poison') asks whether this is someone with that kit.
const is = (u, k) => !!u.loadout && k === u.kind + ':' + u.loadout;
export const passive = (u) => (u.loadout && loadoutsOf(u.kind).find((q) => q.id === u.loadout)?.pas) || null;
export const reloadCost = (u) => (is(u, 'gunslinger:twin') ? 1 : 2);
const beside = (s, u, k) => s.units.some((q) => q !== u && q.hp > 0 && q.side === u.side && is(q, k) && dist(q, u) <= 1);
// helpers with their own turn, who don't count as one of the squad
export const PETS = {
  hound: { name: 'Hound', hp: 9, init: 7, armour: 0, weapon: 'fangs', dm: -2, move: 2 },
  turret: { name: 'Turret', hp: 8, init: 0, armour: 1, weapon: 'turretgun', move: 1 },
};
// model = the name Grindstone's model code dresses the figure from
export const FOES = {
  goblin: { name: 'Goblin', model: 'goblin', cost: 2, hp: 14, init: 8, armour: 0, weapon: 'daggers', move: 1 },
  gobarcher: { name: 'Goblin archer', model: 'goblin', cost: 2, hp: 12, init: 7, armour: 0, weapon: 'bow', move: 1 },
  bandit: { name: 'Bandit', model: 'bandit', cost: 2, hp: 20, init: 6, armour: 0, weapon: 'sword', move: 1 },
  gunhand: { name: 'Bandit gunhand', model: 'hired thug', cost: 3, hp: 18, init: 6, armour: 0, weapon: 'pistol', move: 1 },
  deadeye: { name: 'Poacher', model: 'raider', cost: 3, hp: 16, init: 3, armour: 0, weapon: 'rifle', move: 1 },
  skeleton: { name: 'Skeleton', model: 'bone sentry', cost: 2, hp: 18, init: 3, armour: 1, weapon: 'sword', move: 1 },
  bonebow: { name: 'Skeleton arbalist', model: 'skeleton', cost: 3, hp: 16, init: 3, armour: 0, weapon: 'crossbow', move: 1 },
  wolf: { name: 'Dire wolf', model: 'dire wolf', cost: 3, hp: 22, init: 9, armour: 0, weapon: 'fangs', move: 2 },
  zombie: { name: 'Zombie', model: 'zombie', cost: 2, hp: 28, init: 1, armour: 0, weapon: 'club', move: 0.67 },
  orc: { name: 'Orc', model: 'orc', cost: 4, hp: 34, init: 4, armour: 2, weapon: 'axe', move: 1 },
  spear: { name: 'Orc spearwife', model: 'orc spearwife', cost: 4, hp: 28, init: 5, armour: 1, weapon: 'spear', move: 1 },
  hag: { name: 'Mire hag', model: 'mire hag', cost: 4, hp: 22, init: 5, armour: 0, weapon: 'staff', move: 1 },
  soldier: { name: 'Shieldman', cost: 3, hp: 24, init: 4, armour: 2, weapon: 'sword', move: 1 },
  crossman: { name: 'Arbalest', cost: 3, hp: 17, init: 4, armour: 0, weapon: 'crossbow', move: 1 },
  warlord: { name: 'Black knight', cost: 7, hp: 48, init: 5, armour: 2, weapon: 'axe', move: 1, boss: true },
  troll: { name: 'Bog troll', model: 'bog troll', cost: 7, hp: 64, init: 2, armour: 2, weapon: 'club', move: 1, boss: true },
  captain: { name: 'Bandit captain', model: 'bandit captain', cost: 6, hp: 44, init: 7, armour: 2, weapon: 'shotgun', move: 1, boss: true },
};
// Variations on a foe. `w` is how common; everything else is added to, or replaces, the plain version above.
export const BUILDS = {
  soldier: [
    { id: 'sword', name: 'Swordsman', w: 2, weapon: 'sword', dm: 3, armour: 1 }, { id: 'spear', name: 'Pikeman', w: 2, weapon: 'spear', dm: 2, armour: 1 },
    { id: 'shield', name: 'Shieldman', w: 3, weapon: 'sword', block: true }, { id: 'spearshield', name: 'Phalanx guard', w: 2, weapon: 'spear', block: true, cost: 1 }],
  skeleton: [{ id: 'sword', name: 'Skeleton', w: 2, dm: 2 }, { id: 'shield', name: 'Skeleton guard', w: 2, block: true }, { id: 'spear', name: 'Skeleton lancer', w: 2, weapon: 'spear', dm: 1 }],
  bandit: [{ id: 'cutlass', name: 'Bandit', w: 3, dm: 1 }, { id: 'buckler', name: 'Bandit bruiser', w: 2, block: true, hp: 3 }, { id: 'knives', name: 'Cutthroat', w: 2, weapon: 'daggers', dm: 1, hp: -3, move: 1.34 }],
  goblin: [{ id: 'knives', name: 'Goblin', w: 3 }, { id: 'spear', name: 'Goblin poker', w: 2, weapon: 'spear', dm: -1 }],
  orc: [{ id: 'shield', name: 'Orc shieldbearer', w: 2, block: true, weapon: 'sword', dm: 1 }, { id: 'axe', name: 'Orc', w: 3 }],
  wolf: [{ id: 'grown', name: 'Dire wolf', w: 5 }, { id: 'young', name: 'Juvenile wolf', w: 3, hp: -7, dm: -2, move: 2.7, init: 2, cost: -1 }, { id: 'alpha', name: 'Pack alpha', w: 2, one: true, hp: 12, dm: 3, cost: 2 }],
  // bosses: a full kit each, shown on a card before the fight
  troll: [
    { id: 'trunk', name: 'Bog troll', title: 'The Sweeper', w: 1, dm: 3, skills: ['sweep'], heavy: true, regen: 4 },
    { id: 'boulder', name: 'Bog troll', title: 'The Quarryman', w: 1, dm: 2, skills: ['hurl'], heavy: true, regen: 4 }],
  captain: [
    { id: 'gun', name: 'Bandit captain', title: 'The Powder King', w: 1, skills: ['grenade'] },
    { id: 'orders', name: 'Bandit captain', title: 'The Ringleader', w: 1, weapon: 'sword', dm: 2, block: true, skills: ['rally', 'swipe'] }],
  warlord: [
    { id: 'axe', name: 'Black knight', title: 'The Reaper', w: 1, skills: ['whirl'], heavy: true },
    { id: 'shield', name: 'Black knight', title: 'The Wall', w: 1, weapon: 'sword', dm: 2, block: true, skills: ['slam', 'swipe'], heavy: true }],
};
export const LOOKS = [...Object.keys(PETS), ...Object.keys(CLASSES).flatMap((k) => (LOADOUTS[k] ? LOADOUTS[k].map((l) => k + ':' + l.id) : [k])), ...Object.keys(FOES).flatMap((k) => (BUILDS[k] ? BUILDS[k].map((b) => k + ':' + b.id) : [k]))];
// style: how they set up (see PLACE)
const WARBANDS = [
  { name: 'Goblin raiders', style: 'mob', biome: ['wild', 'mire'], pool: ['goblin', 'goblin', 'gobarcher'], boss: 'troll' },
  { name: 'Wolf pack', style: 'flank', biome: ['wild', 'mire'], pool: ['wolf', 'wolf', 'goblin'], boss: 'troll' },
  { name: 'Bandit gang', style: 'spread', biome: ['wild', 'town', 'ruin'], pool: ['bandit', 'bandit', 'gunhand', 'deadeye'], boss: 'captain' },
  { name: 'Iron company', style: 'ranks', biome: ['wild', 'town', 'ruin'], pool: ['soldier', 'crossman', 'soldier', 'crossman'], boss: 'warlord' },
  { name: 'Restless dead', style: 'horde', biome: ['ruin', 'mire'], pool: ['skeleton', 'skeleton', 'bonebow', 'zombie'], boss: 'troll' },
  { name: 'Orc war party', style: 'wedge', biome: ['wild', 'ruin', 'town'], pool: ['orc', 'spear', 'goblin', 'gobarcher'], boss: 'troll' },
  { name: 'The hag\u2019s pets', style: 'lair', biome: ['mire'], pool: ['zombie', 'wolf', 'goblin'], must: 'hag', boss: 'troll' },
];

// ---------- terrain ----------
// A tile is { h: ground level 0-3, o: what's on it, g: long grass, fire: rounds left burning, hp: damage left before o breaks }.
// Everything that can be on a tile. stand: can you be on it. top: levels it lifts you. slow: extra AP to enter.
// block: levels it hides behind it (1 half cover, 2+ full cover and blocks sight). burn: rounds it burns for. bad: nobody walks through it by choice.
export const OBJ = {
  crate: { name: 'Crate', stand: true, top: 1, block: 1, hp: 6, burn: 3, tip: 'Climb on, or hide behind.' },
  rock: { name: 'Boulder', stand: true, top: 1, slow: 1, block: 1, hp: 14, tip: 'Awkward to climb. Breaks into rubble.' },
  wall: { name: 'Wall', stand: true, top: 2, block: 2, hp: 22, tip: 'Flat on top, but a hard climb. Breaks into rubble.' },
  tower: { name: 'Watchtower', stand: true, top: 3, block: 0, hp: 14, burn: 4, rail: true, tip: 'A ladder up: long view, and a railing for cover. It burns, and anyone can chop it down.' },
  barrel: { name: 'Powder barrel', stand: false, block: 1, hp: 1, burn: 1, tip: 'Explodes if hit or burnt.' },
  tree: { name: 'Tree', stand: false, block: 3, hp: 14, burn: 3, tip: 'Blocks sight. Burns down to a stump.' },
  pillar: { name: 'Pillar', stand: false, block: 3, hp: 16, tip: 'Blocks sight. A blast topples it away from the bang.' },
  stump: { name: 'Stump', stand: true, slow: 1, tip: 'In the way, but no cover.' },
  rubble: { name: 'Rubble', stand: true, slow: 1, tip: 'Slow going, no cover.' },
  water: { name: 'Water', stand: true, slow: 1, tip: 'Puts out fire. Slow, and you can\u2019t attack from it.' },
  pit: { name: 'Pit', stand: true, top: -2, bad: true, tip: 'Shove someone in: it hurts, and it\u2019s a slow climb out.' },
  spikes: { name: 'Spike trap', stand: true, bad: true, tip: '6 damage to anyone who ends up on it.' },
  ice: { name: 'Ice', stand: true, tip: 'Frozen solid. Walk and fight on it as you like.' },
  iceblock: { name: 'Ice block', stand: false, block: 2, hp: 10, tip: 'Full cover while it lasts.' },
  oil: { name: 'Oil slick', stand: true, burn: 4, tip: 'One spark and it\u2019s a bonfire.' },
  cache: { name: 'Supplies', stand: true, tip: 'First one there heals 12, reloads and readies their special move.' },
  ballista: { name: 'Ballista', stand: true, tip: 'Whoever stands here can fire it: huge range and damage.' },
};
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIR8 = [...DIR4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const key = (x, y) => x + y * 64;
export const inside = (s, x, y) => x >= 0 && y >= 0 && x < s.W && y < s.D;
export const tileAt = (s, x, y) => s.map[x + y * s.W];
export const obj = (t) => (t.o ? OBJ[t.o] : null);
export const unitAt = (s, x, y) => s.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
export const alive = (s, side) => s.units.filter((u) => u.hp > 0 && (side == null || u.side === side));
export const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const reach = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const walkable = (t) => !!t && (!t.o || OBJ[t.o].stand);
export const bad = (t) => t.fire > 0 || !!(t.o && OBJ[t.o].bad);   // fire, spikes, pits
// the level your feet are on, and the level a tile hides things up to
export const stand = (t) => t.h + ((t.o && OBJ[t.o].stand && OBJ[t.o].top) || 0);
// for fighting by hand and for falls a pit counts as one level down, not two: you can still stab someone in it
const footing = (t) => stand(t) + (t.o === 'pit' ? 1 : 0);
// By hand, one level up or down makes no odds. Each level past that takes a tile off your reach: a sword (1) can't touch
// someone two up, a spear (2) can if it's right beside them.
export const handy = (s, a, b, range = 1) => dist(a, b) <= range - Math.max(0, Math.abs(footing(tileAt(s, a.x, a.y)) - footing(tileAt(s, b.x, b.y))) - 1);
// extra tiles for anything shot or thrown at someone 1, 2 or 3 levels below
export const farther = (s, a, b) => TUNE.high[Math.max(0, Math.min(3, stand(tileAt(s, a.x, a.y)) - stand(tileAt(s, b.x, b.y))))];
const FLUNG = ['throw', 'toss', 'pin', 'fan', 'steady', 'hurl', 'ricochet', 'pierce'];
const wallTop = (t) => t.h + ((t.o && OBJ[t.o].block) || 0);

// ---------- maps ----------
// One main idea per map, a few loose clusters, one to three points of interest, and open ground between them.
const THEMES = { wild: ['meadow', 'river', 'hill', 'hill'], mire: ['river', 'pools', 'meadow', 'pools'], ruin: ['compound', 'colonnade', 'hill', 'chasm'], town: ['compound', 'yard', 'river', 'hill'] };
const CLUSTERS = {
  wild: [['tree', 'tree', 'g', 'g', 'tree'], ['rock', 'rock', 'g'], ['tree', 'rock', 'g', 'g'], ['crate', 'crate', 'barrel']],
  mire: [['tree', 'g', 'g', 'g'], ['rock', 'g', 'tree'], ['rock', 'rock'], ['stump', 'stump', 'tree']],
  ruin: [['wall', 'wall', 'rubble'], ['pillar', 'rubble', 'rock'], ['pillar', 'pillar'], ['rock', 'rock', 'barrel'], ['wall', 'crate', 'crate']],
  town: [['crate', 'crate', 'barrel'], ['crate', 'crate', 'crate'], ['wall', 'wall', 'crate'], ['barrel', 'crate', 'oil', 'oil'], ['tree', 'g', 'g']],
};
const POIS = { wild: ['tower', 'cache', 'ballista', 'pits', 'spikes'], mire: ['cache', 'spikes', 'tower', 'pits'], ruin: ['ballista', 'cache', 'spikes', 'pits', 'tower'], town: ['tower', 'ballista', 'cache', 'oil', 'spikes'] };
const SOLID = { crate: 1, rock: 1, barrel: 1, tree: 1, wall: 1, pillar: 1, tower: 1 };

function draftMap(r, biome, W, D) {
  const s = { W, D, map: Array.from({ length: W * D }, () => ({ h: 0, o: null, g: false, fire: 0 })) }, at = (x, y) => tileAt(s, x, y), area = W * D;
  const int = (a, b) => a + Math.floor(r() * (b - a + 1)), open = (x, y) => inside(s, x, y) && !at(x, y).o && !at(x, y).g;
  const set = (x, y, o) => { if (!open(x, y)) return false; if (o === 'g') at(x, y).g = true; else at(x, y).o = o; return true; };
  const hill = (cx, cy, rx, ry, tall) => { for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1) at(x, y).h = Math.max(at(x, y).h, tall && d < 0.55 ? 2 : 1); } };
  const blob = (o, cx, cy, n) => { let x = cx, y = cy; for (let i = 0; i < n * 4 && n > 0; i++) { if (set(x, y, o)) n--; const [dx, dy] = pick(r, DIR4); if (inside(s, x + dx, y + dy)) { x += dx; y += dy; } } };
  const theme = pick(r, THEMES[biome]), midY = () => int(Math.floor(D * 0.35), Math.floor(D * 0.65));
  // high ground
  const hills = theme === 'hill' ? 2 : r() < 0.6 ? 1 : 0;
  for (let i = 0; i < hills; i++) hill(int(1, W - 2), int(4, D - 5), 1.7 + r() * W * 0.13, 1.6 + r() * D * 0.1, i === 0 && theme === 'hill');
  // the main idea
  if (theme === 'river') {
    const y0 = midY(), a = 0.6 + r() * 1.4, f = 0.25 + r() * 0.4, ph = r() * 6, wide = area > 260 && r() < 0.6, fords = [int(1, Math.floor(W / 2) - 1), int(Math.ceil(W / 2), W - 2)];
    for (let x = 0; x < W; x++) { const y = Math.round(y0 + Math.sin(x * f + ph) * a); for (let k = 0; k <= (wide ? 1 : 0); k++) if (inside(s, x, y + k)) { const t = at(x, y + k); t.h = 0; if (!fords.includes(x)) t.o = 'water'; } }
  } else if (theme === 'pools') { for (let i = 0; i < 2 + area / 150; i++) { const x = int(1, W - 2), y = int(3, D - 4); blob('water', x, y, int(3, 6)); } }
  else if (theme === 'meadow') { for (let i = 0; i < 2 + area / 130; i++) blob('g', int(1, W - 2), int(3, D - 4), int(6, 10)); }
  else if (theme === 'compound') {
    const w = int(4, Math.min(7, W - 4)), d = int(4, 5), x0 = int(1, W - w - 1), y0 = Math.max(4, midY() - 2);
    for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) { const rim = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + d - 1; if (!inside(s, x, y)) continue; at(x, y).h = 0; if (rim) { const c = r(); set(x, y, c < 0.5 ? 'wall' : c < 0.62 ? 'rubble' : null); } }
    set(x0 + (w >> 1), y0 + (d >> 1), r() < 0.6 ? 'cache' : 'pillar');
  } else if (theme === 'colonnade') { const x0 = int(1, W - 5), y0 = int(3, 4), n = Math.floor((D - 7) / 2); for (let i = 0; i < n; i++) for (const x of [x0, x0 + 3]) if (r() < 0.75) set(x, y0 + i * 2, 'pillar'); }
  else if (theme === 'chasm') { const y0 = midY(), gap = int(1, W - 3); for (let x = 0; x < W; x++) if (Math.abs(x - gap) > 1 && r() < 0.6) { at(x, y0).h = 0; set(x, y0, 'pit'); } }
  else if (theme === 'yard') { const x0 = int(1, W - 5), y0 = midY() - 1; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) blob(r() < 0.8 ? 'crate' : 'barrel', x0 + x * 3, y0 + y * 3, 2); }
  // points of interest, kept apart
  const spots = [], far = (x, y, n) => spots.every((q) => dist(q, { x, y }) >= n);
  let want = 1 + Math.floor(area / 170 + r() * 0.9); const kinds = POIS[biome].slice().sort(() => r() - 0.5);
  for (let i = 0; i < 60 && want > 0 && kinds.length; i++) {
    const x = int(1, W - 2), y = int(4, D - 5), k = kinds[0]; if (!open(x, y) || !far(x, y, 5)) continue;
    if (k === 'pits') { set(x, y, 'pit'); set(x + pick(r, [1, -1]), y, 'pit'); } else if (k === 'spikes') blob('spikes', x, y, int(2, 4)); else if (k === 'oil') { blob('oil', x, y, int(4, 6)); } else set(x, y, k);
    spots.push({ x, y }); kinds.shift(); want--;
  }
  // loose clusters until there's enough about, which is sometimes not much
  const target = 0.045 + r() * 0.075, solid = () => s.map.filter((t) => SOLID[t.o]).length / area;
  for (let i = 0; i < 60 && solid() < target; i++) {
    const x = int(0, W - 1), y = int(2, D - 4); if (!open(x, y) || !far(x, y, 3)) continue;
    spots.push({ x, y }); let cx = x, cy = y; for (const o of pick(r, CLUSTERS[biome])) { for (let k = 0; k < 6; k++) { if (set(cx, cy, o)) break; const [dx, dy] = pick(r, DIR8); cx = x + dx; cy = y + dy; } }
  }
  s.theme = theme; return s;
}
// how full is it, for the generator's own check and for test/maps.mjs
export function census(s) { const n = (f) => s.map.filter(f).length / s.map.length; return { solid: n((t) => SOLID[t.o]), hazard: n((t) => t.o && OBJ[t.o].bad), water: n((t) => t.o === 'water'), grass: n((t) => t.g), clear: n((t) => !t.o && !t.g) }; }
function sound(s) {   // everyone can walk from one end to the other without climbing walls or touching a hazard
  const q = [], seen = new Set(), ok = (x, y) => inside(s, x, y) && !bad(tileAt(s, x, y)) && walkable(tileAt(s, x, y));
  for (let x = 0; x < s.W; x++) if (ok(x, s.D - 1)) { q.push([x, s.D - 1]); seen.add(key(x, s.D - 1)); }
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIR4) { const X = x + dx, Y = y + dy; if (ok(X, Y) && !seen.has(key(X, Y)) && Math.abs(stand(tileAt(s, X, Y)) - stand(tileAt(s, x, y))) <= 1) { seen.add(key(X, Y)); q.push([X, Y]); } } }
  let top = 0; for (let x = 0; x < s.W; x++) if (seen.has(key(x, 0))) top++;
  const c = census(s); return top >= s.W * 0.6 && c.solid <= 0.17 && c.hazard <= 0.05 && c.water <= 0.2 && c.clear >= 0.55;
}
export function makeMap(r, biome, W, D) { let s; for (let i = 0; i < 80; i++) { s = draftMap(r, biome, W, D); if (sound(s)) return s; } s.map.forEach((t) => { t.o = null; }); return s; }

// ---------- setting up ----------
// Where each kind of band wants its people, as { x, y } with y counted back from their front line.
// melee and shooters come in order; `R` is the spawn depth in rows.
const PLACE = {
  ranks(r, m, a, W, R) { const c = 2 + r() * (W - 5); return [...m.map((_, i) => ({ x: c + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1, y: Math.floor(i / 4) })), ...a.map((_, i) => ({ x: c + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1, y: 2 + Math.floor(i / 4) }))]; },
  spread(r, m, a, W, R) { const n = m.length + a.length, sl = Array.from({ length: n }, (_, i) => (i + 0.2 + r() * 0.6) / n * W).sort(() => r() - 0.5); return sl.map((x, i) => ({ x, y: i < m.length ? r() * R * 0.6 : R * 0.4 + r() * R * 0.6 })); },
  flank(r, m, a, W, R) { return [...m.map((_, i) => ({ x: i % 2 ? W - 1 - (i >> 2) - r() : (i >> 2) + r(), y: Math.floor(i / 2) % 2 })), ...a.map(() => ({ x: W * (0.3 + r() * 0.4), y: R - 1 - r() * 2 }))]; },
  mob(r, m, a, W, R) { const hubs = [r() * W, r() * W, r() * W].slice(0, m.length + a.length > 5 ? 3 : 2), near = (i, y) => ({ x: hubs[i % hubs.length] + (r() - 0.5) * 3, y }); return [...m.map((_, i) => near(i, r() * 2)), ...a.map((_, i) => near(i, 2 + r() * 2))]; },
  horde(r, m, a, W, R) { return [...m.map((_, i) => ({ x: (i + 0.5 + r() * 0.6 - 0.3) / m.length * W, y: r() * R * 0.8 })), ...a.map(() => ({ x: r() * W, y: R - 1 - r() }))]; },
  wedge(r, m, a, W, R) { const c = 2 + r() * (W - 4); return [...m.map((_, i) => ({ x: c + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.4, y: Math.ceil(i / 2) })), ...a.map((_, i) => ({ x: c + (i % 2 ? 2 : -2), y: 3 + r() }))]; },
  lair(r, m, a, W, R) { const c = 2 + r() * (W - 4); return [...m.map((_, i) => { const q = i / Math.max(1, m.length - 1) * Math.PI; return { x: c - Math.cos(q) * 2.6, y: R - 2 - Math.sin(q) * 2.6 }; }), ...a.map((_, i) => ({ x: c + i, y: R - 1 }))]; },
};
export const FORM = 3;   // your starting grid is 3 by 3
export function defaultForm(party) {
  const out = {}, front = [[1, 0], [0, 0], [2, 0]], back = [[1, 2], [0, 2], [2, 2], [1, 1]];
  party.forEach((k) => { out[k] = (WEAPONS[CLASSES[k].weapon].shot || !front.length ? back : front).shift(); }); return out;
}
// form: { class: [column 0-2, row 0 front - 2 back] }
export function newFight(seed, party, depth = 1, form = defaultForm(party), size = null) {
  const r = rng(seed), band = pick(r, WARBANDS), biome = pick(r, band.biome), k = Math.sqrt(size || 1 + r() * 2);
  const W = Math.round(10 * k), D = Math.round(13 * k), s = makeMap(r, biome, W, D);
  const units = [], rows = Math.min(6, Math.floor(D * 0.42)); let id = 1;
  Object.assign(s, { seed, depth, band: band.name, style: band.style, biome, units, order: [], turn: -1, round: 0, over: null, r, ev: [], rows });
  // round one gives everyone more AP the further apart the two sides are
  s.bonus = Math.max(0, Math.round((D - 13) * 0.6));
  // your grid goes down somewhere along your edge; its ground is cleared and level
  const x0 = Math.floor(r() * (W - FORM + 1)); s.start = { x: x0, y: D - FORM };
  for (let y = 0; y < FORM; y++) for (let x = 0; x < FORM; x++) Object.assign(tileAt(s, x0 + x, D - FORM + y), { h: 0, o: null, g: false });
  party.forEach((cls) => { const c = CLASSES[cls], [fx, fy] = form[cls]; units.push(unit(id++, 'hero', cls, c, { x: x0 + fx, y: D - FORM + fy }, c.hp)); equip(s, units[units.length - 1], loadoutsOf(cls)[0].id); });
  // the warband is bought with a budget that grows each fight; every third fight has its boss
  let budget = 13.5 + depth * 1.4; const foes = [], built = [];
  const variant = (q) => { const L = (BUILDS[q] || [{ id: '' }]).filter((b) => (b.cost || 0) + FOES[q].cost <= Math.max(budget, FOES[q].cost) && !(b.one && built.includes(b))); let n = r() * L.reduce((a, b) => a + (b.w || 1), 0); const b = L.find((v) => (n -= v.w || 1) < 0) || L[0]; built.push(b); return b; };
  if (depth % 3 === 0) { foes.push({ q: band.boss, b: variant(band.boss) }); budget -= Math.ceil(FOES[band.boss].cost * 0.75); }
  if (band.must) { foes.push({ q: band.must, b: variant(band.must) }); budget -= FOES[band.must].cost; }
  for (let i = 0; foes.length < 9; i++) {
    const can = band.pool.filter((q) => FOES[q].cost <= budget); if (!can.length) break;
    const q = band.style === 'ranks' && i < 4 && FOES[band.pool[i]].cost <= budget ? band.pool[i] : pick(r, can); const b = variant(q); foes.push({ q, b }); budget -= FOES[q].cost + (b.cost || 0);   // soldiers come as a proper squad
  }
  const shoots = (f) => !!WEAPONS[f.b.weapon || FOES[f.q].weapon].shot, big = (a, b) => FOES[b.q].cost - FOES[a.q].cost;
  const m = foes.filter((q) => !shoots(q)).sort(big), a = foes.filter(shoots).sort(big), want = PLACE[band.style](r, m, a, W, rows);
  [...m, ...a].forEach((q, i) => {
    let to = { x: want[i].x, y: rows - 1 - want[i].y }; const shot = shoots(q);
    const free = []; for (let y = 0; y < rows; y++) for (let x = 0; x < W; x++) { const t = tileAt(s, x, y); if (walkable(t) && !bad(t) && t.o !== 'water' && !units.some((u) => u.x === x && u.y === y)) free.push({ x, y, up: stand(t), t }); }
    // some shooters take the best perch or gun in their area instead of their place in the pattern
    if (shot && r() < 0.4) { const perch = free.filter((f) => f.up >= 1 || f.t.o === 'ballista').sort((p, z) => z.up - p.up || reach(p, to) - reach(z, to))[0]; if (perch && reach(perch, to) < 7) to = perch; }
    const p = free.sort((p, z) => reach(p, to) + (p.up > 1 && !shot ? 2 : 0) - reach(z, to) - (z.up > 1 && !shot ? 2 : 0))[0], f = FOES[q.q], b = q.b, hp = f.hp + (b.hp || 0);
    const u = unit(id++, 'foe', q.q, { ...f, ...b, init: f.init + (b.init || 0), weapon: b.weapon || f.weapon }, p, hp + Math.floor((depth - 1) * f.hp * 0.05));
    u.boss = !!f.boss; u.title = b.title; if (b.id) u.look = q.q + ':' + b.id; units.push(u);
  });
  s.order = units.slice().sort((p, z) => z.init + r() * 4 - (p.init + r() * 4)).map((u) => u.id);
  return s;
}
// A hand-laid board for lessons and practice. Places are steps from the middle of a flat, bare map.
// heroes: [{ kind, kit, x, y }], scenery: [[x, y, { o, h, g }]]
// foes: [{ q, x, y, hp, kit, live }]. q is an enemy, a class or 'turret'. Only live ones ever do anything; see lessonRound.
export function stage(heroes, foes, scenery = [], seed = 1) {
  const s = newFight(1, ['vanguard', 'ranger', 'mage', 'rogue'], 1, undefined, 2.2), cx = s.W >> 1, cy = s.D >> 1;
  s.map.forEach((t) => { delete t.hp; Object.assign(t, { h: 0, o: null, g: false, fire: 0, smoke: 0, ash: false }); });
  for (const [x, y, q] of scenery) { const t = tileAt(s, cx + x, cy + y); Object.assign(t, q); if (t.o && OBJ[t.o].hp) t.hp = OBJ[t.o].hp; }
  Object.assign(s, { traps: [], charges: [], drops: [], bonus: 0, round: 1, over: null }); dice(s, seed);
  s.units = heroes.map((h, i) => unit(i + 1, 'hero', h.kind, CLASSES[h.kind], { x: cx + h.x, y: cy + h.y }, CLASSES[h.kind].hp));
  foes.forEach((f, i) => {
    const t = FOES[f.q] || PETS[f.q] || CLASSES[f.q], u = unit(100 + i, 'foe', f.q, t, { x: cx + f.x, y: cy + f.y }, t.hp); s.units.push(u);
    if (BUILDS[f.q]) u.look = f.q + ':' + BUILDS[f.q][0].id; if (CLASSES[f.q]) equip(s, u, f.kit);
    if (f.hp) u.hp = u.max = f.hp; u.fixed = f.q === 'turret'; if (!f.live) { u.apMax = 0; u.name = 'Target'; }
  });
  s.units.filter((u) => u.side === 'hero').forEach((u, i) => equip(s, u, heroes[i].kit));
  for (const u of alive(s, 'hero')) begin(s, u);
  s.order = s.units.map((u) => u.id); s.turn = 0; return s;
}
// The other side's go in a lesson: live ones shoot or swing once from where they stand, then fires spread and your people start a new turn.
// crowd: they walk up to three tiles first, never miss, never crit and do middling damage, so two tries can be compared.
// Returns { ev, hits: [{ by, to, chance, why, n, had }] }, one entry for each attack.
export function lessonRound(s, crowd = false) {
  const ev = [], hits = []; for (const u of alive(s, 'hero')) settle(u);
  for (const u of alive(s, 'foe')) {
    if (u.hp <= 0) continue; if (crowd) u.taunt = null; s.ev = []; const up = begin(s, u); ev.push(...s.ev); if (!up || !u.apMax || u.hp <= 0) continue; u.poke = false;
    const all = alive(s, 'hero').filter((v) => !v.pet);
    if (crowd) { const v = all[0], p = v && plan(s, u, v); if (!v || p.why) continue; if (p.node) ev.push(...move(s, u, p.node.x, p.node.y)); if (u.hp <= 0 || !canHit(s, u, v)) continue; const had = v.hp, o = odds(s, u, v, { sure: true }); strike(s, u, v, ev, { sure: true, plain: true }); hits.push({ by: u.id, to: v.id, chance: o.hit, why: o.why, n: had - v.hp, had }); continue; }
    const v = all.filter((q) => canHit(s, u, q)).sort((a, b) => odds(s, u, b).hit - odds(s, u, a).hit)[0]; if (!v) continue;
    const o = odds(s, u, v), had = v.hp; ev.push(...attack(s, u, v)); hits.push({ by: u.id, to: v.id, chance: o.hit, why: o.why, n: had - v.hp, had });
  }
  for (const u of alive(s, 'foe')) settle(u); s.ev = []; s.round++; spreadFire(s, s.ev); for (const u of alive(s, 'hero')) begin(s, u); ev.push(...s.ev); s.ev = []; return { ev, hits };
}
// squad against squad, for testing balance: each side is [{ kind, id }]
export function newDuel(seed, A, B, { flat = false, size = null } = {}) {
  const s = newFight(seed, A.map((q) => q.kind), 1, undefined, size), form = defaultForm(B.map((q) => q.kind)), x0 = Math.floor(s.r() * (s.W - FORM + 1)); if (flat) s.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false }));
  s.units = s.units.filter((u) => u.side === 'hero'); for (let y = 0; y < FORM; y++) for (let x = 0; x < FORM; x++) Object.assign(tileAt(s, x0 + x, y), { h: 0, o: null, g: false });
  B.forEach((q, i) => { const c = CLASSES[q.kind], [fx, fy] = form[q.kind]; s.units.push(unit(100 + i, 'foe', q.kind, c, { x: x0 + fx, y: FORM - 1 - fy }, c.hp)); });
  s.order = s.units.slice().sort((p, z) => z.init + s.r() * 4 - (p.init + s.r() * 4)).map((u) => u.id); [...A, ...B].forEach((q, i) => equip(s, s.units.filter((u) => !u.pet)[i], q.id)); return s;
}
const FLAGS = { backstab: false, venom: false, leech: false };
// Traits: one per class, on top of the kit's passive. Each switches on with a condition, gives something and costs something,
// and changes with one other class in the squad. Numbers live in TUNE so the simulator can try others.
export const TRAITS = {
  vanguard: { name: 'Last Wall', tip: 'Taunt gets surer as the team is hurt. Past 75%, 1 less armour. With a Ranger or Marksman, taunted enemies get no cover from them.' },
  reaver: { name: 'Red Mist', tip: 'Below half HP: +3 damage, but healing is halved. With a Cleric: +2 damage and full healing.' },
  rogue: { name: 'Lone Knife', tip: 'No friend within 3: +20% crit, but takes 1 more damage. With a Vanguard, enemies he has taunted count as flanked.' },
  ranger: { name: 'Patience', tip: 'Didn\u2019t move last turn: +10% to hit, but moving costs double. With a Sapper, +2 damage to anyone a blast has just caught.' },
  gunslinger: { name: 'Showboat', tip: 'A crit or kill makes the next attack 1 AP cheaper, but no cover until next turn. With a Marksman, hitting a marked enemy does it too.' },
  marksman: { name: 'Cold Nerves', tip: 'Unhurt since last turn: +12% crit. Hurt: -15% to hit for a turn. Beside a Vanguard, the first scratch doesn\u2019t count.' },
  sapper: { name: 'Short Fuse', tip: 'Team down a third of its HP: grenades cost 2 AP, but 1 in 4 lands a tile off. With a Mage, they leave fire.' },
  mage: { name: 'Meteor Storm', tip: 'A friend takes a critical hit: for 2 turns, area spells are bigger but each tile only has a 60% chance. Spares a Vanguard.' },
  cleric: { name: 'Martyr', tip: 'Friend below half HP: once a turn, Mend reaches anyone in sight and heals 4 more, for 3 of your own HP. A mended Reaver gets +1 AP.' },
};
// high: see farther(). wind: AP to recover from a forced fall of 1 level, and of more. spare: what each AP left at the end of a turn is worth, see settle()
export const TUNE = { off: null, high: [0, 1, 3, 5], wind: [3, 6], downHit: 15, spareMax: 3, spare: { vanguard: 0.5, rogue: 8, cleric: 5, reaver: 1, ranger: 5, gunslinger: 5, marksman: 1, sapper: 1, mage: 0.5 }, taunt: 0.6, tauntTop: 0.9, mist: 3, mistCleric: 2, loneCrit: 20, loneHurt: 1, patience: 10, blasted: 2, show: 1, nerves: 12, rattled: 15, fuseAp: 1, fuseMiss: 0.25, storm: 0.6, martyr: 4, martyrCost: 3 };
const tr = (u, k) => u.kind === k && !u.pet && !(TUNE.off && TUNE.off(u));
const squadHas = (s, u, k) => s.units.some((q) => q !== u && q.hp > 0 && !q.pet && q.side === u.side && q.kind === k);
const lost = (s, side) => { let h = 0, m = 0; for (const u of s.units) if (u.side === side && !u.pet) { h += Math.max(0, u.hp); m += u.max; } return m ? 1 - h / m : 0; };
const low = (u) => u.hp > 0 && u.hp <= u.max / 2;
export const tauntOdds = (s, u) => (tr(u, 'vanguard') ? Math.min(TUNE.tauntTop, TUNE.taunt + lost(s, u.side) * 0.6) : TUNE.taunt);
const armourOf = (s, v) => (v.armour && tr(v, 'vanguard') && tauntOdds(s, v) > 0.75 ? v.armour - 1 : v.armour) + (v.spare && v.kind === 'vanguard' ? Math.floor(v.spare * TUNE.spare.vanguard) : 0);
const lone = (s, u) => tr(u, 'rogue') && !s.units.some((q) => q !== u && q.hp > 0 && !q.pet && q.side === u.side && dist(q, u) <= 3);
const patient = (u) => tr(u, 'ranger') && u.still && !u.moved;
const tauntedBy = (s, v, side) => { const q = v.taunt && byId(s, v.taunt); return q && q.side === side && tr(q, 'vanguard') ? q : null; };
const stormy = (u) => tr(u, 'mage') && u.storm > 0;
const martyr = (u, v) => tr(u, 'cleric') && !u.gave && u.hp > TUNE.martyrCost && v && low(v);
const apOf = (u, id) => SKILLS[id].ap - (id === 'grenade' && u.fuse && tr(u, 'sapper') ? TUNE.fuseAp : 0);
// which traits are switched on right now
export function traitOn(s, u) {
  const mates = () => s.units.filter((q) => q !== u && q.hp > 0 && !q.pet && q.side === u.side);
  if (tr(u, 'vanguard')) return tauntOdds(s, u) > TUNE.taunt + 0.05;
  if (tr(u, 'reaver')) return low(u);
  if (tr(u, 'rogue')) return lone(s, u);
  if (tr(u, 'ranger')) return patient(u);
  if (tr(u, 'gunslinger')) return u.show > 0 || u.bare;
  if (tr(u, 'marksman')) return !u.rattled && !u.stung && s.round > 1;
  if (tr(u, 'sapper')) return u.fuse;
  if (tr(u, 'mage')) return u.storm > 0;
  if (tr(u, 'cleric')) return u.hp > TUNE.martyrCost && mates().some(low);
  return false;
}
// what the passives and traits need to remember
const NOTES = { down: 0, spare: 0, edge: 0, poke: false, combo: 0, comboOn: 0, yank: 0, free: false, sore: 0, mark: 0, saved: false, storm: 0, still: false, show: 0, bare: false, stung: false, rattled: false, grazed: false, blasted: false, fuse: false, gave: false };
const CLEAR = { ...FLAGS, watching: false, retal: false, slip: false, quick: false, dug: false, guardian: false };
function unit(id, side, kind, t, p, hp) {
  return { id, side, kind, look: kind, name: t.name, x: p.x, y: p.y, hp, max: hp, init: t.init, armour: t.armour, weapon: t.weapon, skills: t.skills || (t.skill ? [t.skill] : []), cds: {}, move: t.move, dm: t.dm || 0, block: !!t.block, guard: !!t.block, heavy: !!t.heavy, regen: t.regen || 0,
    ap: 0, apMax: AP, ammo: WEAPONS[t.weapon].ammo || 0, watch: false, pinned: 0, burn: 0, defend: null, bunker: null, taunt: null, extra: 0, unarmed: false,
    mp: 0, mpMax: 0, ward: 0, poison: 0, slow: 0, held: 0, silenced: false, spotted: 0, duel: null, lane: null, moved: false, spent: false, face: { dx: 0, dy: side === 'hero' ? -1 : 1 }, ...CLEAR, ...NOTES };
}
// give one of your people a loadout (before the fight starts)
export function equip(s, u, id) {
  const c = CLASSES[u.kind], l = loadoutsOf(u.kind).find((q) => q.id === id) || loadoutsOf(u.kind)[0];
  Object.assign(u, { loadout: l.id, weapon: l.weapon, skills: l.skills, block: !!l.block, guard: !!l.block, dm: l.dm || 0, apMax: AP + (l.ap || 0), ammo: WEAPONS[l.weapon].ammo || 0, look: LOADOUTS[u.kind] ? u.kind + ':' + l.id : u.kind });
  u.hp = u.max = c.hp + (l.hp || 0) + (s.depth - 1) * 3; u.stance = c.stance; Object.assign(u, FLAGS, NOTES); (l.fl || []).forEach((q) => { u[q] = true; }); u.mp = u.mpMax = c.mp ? c.mp + (l.mp || 0) : 0;
  s.units.filter((p) => p.owner === u.id).forEach((p) => { s.units.splice(s.units.indexOf(p), 1); s.order = s.order.filter((q) => q !== p.id); }); if (l.pet) addPet(s, u, l.pet);
}
// a helper beside its owner, taking its turn straight after them
function addPet(s, u, kind, at) {
  const spot = at || [...DIR8, ...DIR8.map(([a, b]) => [a * 2, b * 2])].map(([a, b]) => ({ x: u.x + a, y: u.y + b })).find((p) => inside(s, p.x, p.y) && walkable(tileAt(s, p.x, p.y)) && !bad(tileAt(s, p.x, p.y)) && !unitAt(s, p.x, p.y)); if (!spot) return null;
  const p = unit(Math.max(...s.units.map((q) => q.id)) + 1, u.side, kind, PETS[kind], spot, PETS[kind].hp + (s.depth - 1)); p.pet = true; p.owner = u.id; p.late = !!u.late; p.fixed = kind === 'turret'; p.stance = 'watch'; s.units.push(p); const i = s.order.indexOf(u.id); if (i >= 0) { s.order.splice(i + 1, 0, p.id); if (s.turn > i) s.turn++; } return p;
}
// plain-English notes on someone, for scouting and the boss card
export function traits(u) {
  const w = WEAPONS[u.weapon], out = [];
  if (!w.none) out.push(`${w.name}: ${Math.max(1, w.dmg[0] + u.dm)}–${w.dmg[1] + u.dm} damage, range ${w.range}`);
  if (u.block) out.push('Blocks: halves the first hit each round, unless flanked'); if (u.armour) out.push(`Armour ${u.armour}: takes that much off every hit`);
  const p = passive(u); if (p) out.push(`${p.name}: ${p.tip.replace(/\.$/, '')}`);
  if (u.move > 1.2) out.push('Fast on their feet'); if (u.move < 1) out.push('Slow'); if (u.regen) out.push(`Heals ${u.regen} HP a turn unless on fire`); if (u.heavy) out.push('Heavy: gets shoved one tile less');
  return out;
}
// what's affecting someone right now: [icon, name, what it means, good for them?]
export function statuses(s, u) {
  const out = [], add = (on, icon, name, tip, good) => { if (on) out.push({ icon, name, tip, good: !!good }); }, by = (id) => byId(s, id)?.name || 'someone', w = WEAPONS[u.weapon];
  add(TRAITS[u.kind] && !u.pet && traitOn(s, u), '\u2728', TRAITS[u.kind]?.name, TRAITS[u.kind]?.tip, true); add(u.burn, '\u{1F525}', 'On fire', `3 damage at the start of each turn, ${u.burn} to go. Water or a roll puts it out.`); add(u.poison, '\u2620\uFE0F', 'Poisoned', `3 damage at the start of each turn, ${u.poison} to go. Healing only half works.`);
  add(u.down, '\u{1F4AB}', 'Winded', `Knocked down. ${u.down} AP to get up, and anyone beside them gets +${TUNE.downHit}% to hit.`); add(spareTip(u, u.spare || u.edge), '\u{1F4AA}', 'Spare AP', `${spareTip(u, u.spare || u.edge) || 'Not enough to help'}, from ${u.spare || u.edge} AP left last turn.`, true);
  add(u.held, '\u{1F517}', 'Garrotted', 'Half AP next turn, no moving, no special moves.'); add(!u.held && (u.pinned || u.rooted), '\u{1F4CC}', 'Pinned', u.rooted && !u.pinned ? 'Can\u2019t move this turn.' : 'Can\u2019t move next turn.'); add(u.slow, '\u2744\uFE0F', 'Chilled', '2 less AP next turn.'); add(u.silenced, '\u{1F910}', 'Silenced', 'No special moves this turn.');
  add(u.taunt, '\u{1F4A2}', 'Taunted', `Goes for the ${by(u.taunt)} at the start of their turn.`); add(u.spotted, '\u{1F3AF}', 'Marked', 'Cover does nothing for them.'); add(u.unarmed, '\u2757', 'No weapon', 'Has to fetch it before attacking.'); add(w.ammo && !u.ammo, '\u{1FAAB}', 'Empty', `Must reload (${reloadCost(u)} AP) before shooting.`);
  add(u.mark, '\u{1F3AF}', 'Called out', `The next friend of the ${by(u.mark)} to attack ignores their cover.`); add(u.combo && byId(s, u.comboOn)?.hp > 0, '\u{1F941}', 'Rhythm', `+${u.combo} damage to the ${by(u.comboOn)} until a miss or a change of target.`, true); add(u.free, '\u{1F45F}', 'Light feet', 'The next tile is free.', true); add(u.sore && byId(s, u.sore)?.hp > 0, '\u{1F52D}', 'Dialled in', `+20% on the next shot at the ${by(u.sore)}.`, true);
  const d = u.duel && byId(s, u.duel); add(d && d.hp > 0, '\u{1F91D}', 'Duelling', `40% more damage to the ${d ? d.name : ''}, 20% more from them.`, true);
  add(u.defend != null, '\u{1F6E1}\uFE0F', 'Defending', 'Runs in to take one hit for a friend.', true); add(u.bunker, '\u{1F6E1}\uFE0F', 'Bunkered', 'Nothing gets through from two sides.', true); add(u.dug, '\u{1F6E1}\uFE0F', 'Dug in', 'Half cover on every side until they move.', true);
  add(u.ward, '\u{1F52E}', 'Warded', `Soaks up the next ${u.ward} damage.`, true); add(u.retal, '\u2694\uFE0F', 'Retaliating', 'Hits back at the first enemy to hit them by hand.', true); add(u.slip, '\u{1F4A8}', 'Slippery', 'Dodges the first attack completely.', true);
  add(u.quick, '\u26A1', 'Quick draw', 'Shoots first at the next enemy to attack them.', true); add(u.guardian, '\u{1F49B}', 'Guardian', 'Heals the next friend hurt within 6 tiles.', true); add(u.lane, '\u{1F441}\uFE0F', 'Long watch', 'Shoots anyone who moves down their lane.', true); add(u.watch, '\u{1F441}\uFE0F', 'Watching', 'Attacks the first enemy to move into reach.', true); add(u.extra > 0, '\u23EB', 'Fired up', `+${u.extra} AP next turn.`, true);
  // what the ground is doing for (or to) them
  const t = tileAt(s, u.x, u.y), feet = stand(t), up = feet - Math.min(feet, ...s.units.filter((q) => q.hp > 0 && q.side !== u.side).map((q) => stand(tileAt(s, q.x, q.y))));
  add(up > 0, '\u26F0\uFE0F', 'High ground', `Up to +${Math.min(3, up) * 8}% to hit and +${Math.min(3, up)} damage against enemies below, and extra range for anything you shoot or throw.`, true);
  const side = Math.max(0, ...DIR4.filter(([dx, dy]) => inside(s, u.x + dx, u.y + dy)).map(([dx, dy]) => Math.min(2, wallTop(tileAt(s, u.x + dx, u.y + dy)) - feet)));
  add(side === 2, '\u{1F9F1}', 'Full cover', '\u221240% to shots coming from that side.', true); add(side === 1, '\u{1FAB5}', 'Half cover', '\u221220% to shots coming from that side.', true);
  add(t.g, '\u{1F33F}', 'In long grass', 'Half cover from shots on every side.', true); add(t.o && OBJ[t.o].rail, '\u{1F5FC}', 'Behind the railing', 'Half cover from shots on every side.', true);
  add(beside(s, u, 'vanguard:sword'), '\u{1F530}', 'Shieldwall', 'A friend beside them counts as half cover.', true);
  add(t.o === 'water', '\u{1F4A7}', 'In water', 'Can\u2019t attack from here.'); add(t.smoke > 0, '\u{1F32B}\uFE0F', 'In smoke', 'Can\u2019t be shot, or shoot out, unless next to each other.');
  return out;
}
export const byId = (s, id) => s.units.find((u) => u.id === id);
export const current = (s) => byId(s, s.order[s.turn]);

function checkOver(s) {
  if (!s.over) { if (!s.units.some((u) => u.hp > 0 && u.side === 'foe' && !u.pet)) s.over = 'win'; else if (!s.units.some((u) => u.hp > 0 && u.side === 'hero' && !u.pet)) s.over = 'loss'; }
  return s.over;
}
// Starts the next living unit's turn. What happens on the way (fires spreading, burning) is left in s.ev for the view.
export function nextTurn(s) {
  s.ev = []; if (s.turn >= 0) { current(s).taunt = null; settle(current(s)); }
  if (checkOver(s)) return null;
  for (let i = 0; i < s.order.length * 2 + 2; i++) {
    s.turn = (s.turn + 1) % s.order.length;
    if (s.turn === 0) { s.round++; if (s.round > 1) spreadFire(s, s.ev); if (checkOver(s)) return null; }
    const u = current(s); if (begin(s, u)) return u; if (s.over) return null;
  }
  return null;
}

// everything that happens to someone as their turn starts; false if they don't live to take it
function begin(s, u) {
  for (const c of (s.charges || []).filter((q) => q.id === u.id)) { s.charges.splice(s.charges.indexOf(c), 1); s.ev.push({ t: 'unmark', k: 'c' + c.x + ',' + c.y }); blast(s, c.x, c.y, 11, 17, s.ev, 0xffa040); } if (checkOver(s)) return false;
  for (const q of s.units) if (q.spotted === u.id) q.spotted = 0; for (const q of s.units) if (q.side === u.side) q.blasted = false;
  if (u.hp <= 0) return false;
  u.ap = u.apMax + (s.round === 1 ? s.bonus - (s.versus && s.side !== s.first ? SECOND_CUT : 0) : 0) + u.extra + (u.unarmed ? 2 : 0); u.extra = 0; u.watch = false; u.defend = null; u.bunker = null; u.still = s.round > 1 && !u.moved; u.rattled = u.stung; u.stung = false; u.grazed = false; u.bare = false; u.gave = false; if (u.storm > 0) u.storm--; u.fuse = tr(u, 'sapper') && lost(s, u.side) >= 1 / 3; u.guard = u.block; u.ward = 0; u.lane = null; u.moved = false; u.watching = u.retal = u.slip = u.quick = u.guardian = false; u.silenced = u.held > 0; if (u.held > 0) { u.ap = Math.floor(u.ap / 2); u.held = 0; u.pinned = Math.max(1, u.pinned); } if (u.slow) { u.ap = Math.max(2, u.ap - 2); u.slow = 0; } u.poke = is(u, 'vanguard:spear'); u.yank = 0; u.free = false; if (u.silenced && beside(s, u, 'cleric:exorcist')) u.silenced = false; if (u.burn && s.units.some((q) => q.hp > 0 && q.side !== u.side && is(q, 'sapper:flamer') && dist(q, u) <= 4)) u.ap = Math.max(0, u.ap - 1); if (is(u, 'sapper:engineer')) patch(s, u); u.mp = Math.min(u.mpMax, u.mp + (s.round > 1 ? 1 : 0));
  for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
  if (u.edge && !u.pet) { if (u.kind === 'marksman' || u.kind === 'sapper') u.ap += Math.min(2, u.edge) * TUNE.spare[u.kind]; if (u.kind === 'mage') u.mp = Math.min(u.mpMax, u.mp + Math.floor(u.edge * TUNE.spare.mage)); } u.spare = 0;
  if (u.down) { getUp(u, s.ev); if (u.down) { u.guard = false; u.poke = false; } }
  u.rooted = u.pinned > 0; if (u.pinned > 0) u.pinned--;
  if (tileAt(s, u.x, u.y).fire > 0) light(s, u, s.ev);
  if (u.burn > 0) { u.burn--; hurt(s, u, 3, s.ev, { fire: true }); if (u.hp > 0 && !u.burn) s.ev.push({ t: 'burn', id: u.id, on: false }); if (checkOver(s)) return false; if (u.hp <= 0) return false; }
  if (u.poison > 0) { u.poison--; hurt(s, u, 3, s.ev, { poison: true }); if (checkOver(s)) return false; if (u.hp <= 0) return false; }
  if (u.regen && !u.burn && u.hp < u.max) heal(s, u, u.regen, s.ev);
  return goaded(s, u);
}
// What AP left at the end of a turn is good for: cover until their next one (spare), or a better next one (edge).
function settle(u) {
  const n = CLASSES[u.kind] && !u.pet && u.hp > 0 && !u.down ? Math.min(TUNE.spareMax, u.ap) : 0, now = u.kind === 'vanguard' || u.kind === 'rogue' || u.kind === 'cleric';
  u.ap = 0; u.spare = now ? n : 0; u.edge = now ? 0 : n;
}
// in words, for the badge and the End turn button
export function spareTip(u, n = Math.min(TUNE.spareMax, u.ap)) {
  const k = TUNE.spare[u.kind] * n; if (!n || u.pet || !CLASSES[u.kind]) return '';
  return { vanguard: k >= 1 ? `takes ${Math.floor(k)} less a hit` : '', rogue: `+${k}% dodge`, cleric: `+${k}% dodge`, reaver: `+${k} damage next turn`, ranger: `+${k}% to hit next turn`, gunslinger: `+${k}% crit next turn`, marksman: `+${Math.min(2, n)} AP next turn`, sapper: `+${Math.min(2, n)} AP next turn`, mage: k >= 1 ? `+${Math.floor(k)} MP next turn` : '' }[u.kind];
}
// an Engineer's turn starts with 5 HP back on every bit of cover beside them, and on their turret
function patch(s, u) {
  for (const [dx, dy] of DIR8) { const x = u.x + dx, y = u.y + dy; if (!inside(s, x, y)) continue; const t = tileAt(s, x, y), m = t.o && OBJ[t.o].hp, v = unitAt(s, x, y); if (m && t.hp < m) put(s, s.ev, x, y, { hp: Math.min(m, t.hp + 5) }); if (v && v.owner === u.id && v.kind === 'turret') heal(s, v, 5, s.ev); }
}
// all healing comes through here: poison halves it
function heal(s, v, n, ev) { if (v.poison > 0) n = Math.ceil(n / 2); if (tr(v, 'reaver') && low(v) && !squadHas(s, v, 'cleric')) n = Math.ceil(n / 2); n = Math.min(n, v.max - v.hp); if (v.hp <= 0 || n <= 0) return; v.hp += n; ev.push({ t: 'heal', id: v.id, n, hp: v.hp }); }
// taunted: the turn opens with a basic attack on whoever did it, if they can get there. If not, the taunt holds all turn (see dared)
function goaded(s, u) {
  const v = u.taunt && byId(s, u.taunt); if (!v || v.hp <= 0 || v.side === u.side) return true;
  if (plan(s, u, v).why) return true;
  s.ev.push({ t: 'say', id: u.id, text: 'Right, you!' }); s.ev.push(...engage(s, u, v)); u.taunt = null; return !checkOver(s) && u.hp > 0;
}

// ---------- fire, falling and breaking things ----------
function put(s, ev, x, y, change) { const t = tileAt(s, x, y); Object.assign(t, change); if ('o' in change) delete t.hp; ev.push({ t: 'tile', x, y, tile: { ...t } }); }
function light(s, u, ev) { if (tileAt(s, u.x, u.y).o === 'water' || is(u, 'ranger:fire')) return; if (!u.burn) { ev.push({ t: 'burn', id: u.id, on: true }); for (const m of alive(s)) if (m.side !== u.side && is(m, 'mage:fire')) m.mp = Math.min(m.mpMax, m.mp + 1); } u.burn = 3; }
const burns = (t) => !t.fire && t.o !== 'water' && ((t.g && 3) || (t.o && OBJ[t.o].burn) || 0);
export function ignite(s, x, y, ev) {
  if (!inside(s, x, y)) return; const t = tileAt(s, x, y), n = burns(t); if (!n) return;
  if (t.o === 'barrel') return smash(s, x, y, ev);
  put(s, ev, x, y, { fire: n }); const u = unitAt(s, x, y); if (u) light(s, u, ev);
}
function spreadFire(s, ev) {
  const hot = []; for (let y = 0; y < s.D; y++) for (let x = 0; x < s.W; x++) if (tileAt(s, x, y).fire > 0) hot.push([x, y]);
  s.map.forEach((t, i) => { if (t.smoke > 0) { t.smoke--; if (!t.smoke) put(s, ev, i % s.W, Math.floor(i / s.W), {}); } });
  for (const [x, y] of hot) for (const [dx, dy] of DIR4) if (inside(s, x + dx, y + dy) && burns(tileAt(s, x + dx, y + dy)) && s.r() < 0.6) ignite(s, x + dx, y + dy, ev);
  for (const [x, y] of hot) {
    const t = tileAt(s, x, y); if (!t.fire) continue; t.fire--; if (t.fire > 0) continue;
    if (t.o === 'tower') { put(s, ev, x, y, { fire: 0, g: false }); smash(s, x, y, ev); }
    else { const u = unitAt(s, x, y), was = stand(t); put(s, ev, x, y, { fire: 0, g: false, ash: true, o: t.o === 'tree' ? 'stump' : t.o && OBJ[t.o].burn ? null : t.o }); if (u) drop(s, u, was - stand(t), ev); }
  }
}
function drop(s, u, levels, ev) { if (levels > 0 && u.hp > 0) { hurt(s, u, levels * 3, ev); knock(s, u, levels, ev); } }
// Down and winded after a fall they didn't choose. u.down is the AP it'll take to get up; it's paid as soon as they have any, over
// as many turns as it takes, and falling again while down doesn't add to it.
function knock(s, u, levels, ev) {
  if (levels < 1 || u.hp <= 0 || u.fixed || tileAt(s, u.x, u.y).o === 'water') return; const n = TUNE.wind[levels > 1 ? 1 : 0]; if (!n || u.down >= n) return;
  Object.assign(u, { down: n, watch: false, watching: false, defend: null, bunker: null, lane: null, guard: false, retal: false, slip: false, quick: false, dug: false, guardian: false, poke: false, free: false }); ev.push({ t: 'say', id: u.id, text: 'Winded!' }); getUp(u, ev);
}
function getUp(u, ev) { if (!u.down) return; const n = Math.min(u.down, u.ap); u.ap -= n; u.down -= n; if (n && !u.down) ev.push({ t: 'say', id: u.id, text: 'Back up' }); }
// rubble where it stood, and on one or two tiles beside it
function crumble(s, x, y, n, ev) {
  put(s, ev, x, y, { o: 'rubble', g: false });
  // keyed, not sorted at random: two phones must agree on the order
  const near = DIR8.map(([dx, dy]) => [x + dx, y + dy]).filter(([X, Y]) => inside(s, X, Y) && !tileAt(s, X, Y).o).map((q) => [s.r(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]).slice(0, n);
  near.forEach(([X, Y]) => put(s, ev, X, Y, { o: 'rubble', g: false }));
}
// break whatever is on a tile; `from` is where the force came from
export function smash(s, x, y, ev, from) {
  const t = tileAt(s, x, y), o = t.o, u = unitAt(s, x, y), was = stand(t);
  if (o === 'barrel') { put(s, ev, x, y, { o: null }); blast(s, x, y, 8, 14, ev, 0xff7a2a); return; }
  if (o === 'crate') put(s, ev, x, y, { o: null, fire: 0 });
  else if (o === 'tree') put(s, ev, x, y, { o: 'stump', fire: 0 });
  else if (o === 'rock' || o === 'wall') crumble(s, x, y, 1 + Math.floor(s.r() * 2), ev);
  else if (o === 'tower') { t.fire = 0; crumble(s, x, y, 2, ev); }
  else if (o === 'pillar') {   // comes down in a line
    put(s, ev, x, y, { o: 'rubble', g: false }); const dx = from ? Math.sign(x - from.x) : 0, dy = from ? Math.sign(y - from.y) : 1;
    for (let i = 1; i <= 2 && (dx || dy); i++) { const X = x + dx * i, Y = y + dy * i; if (!inside(s, X, Y)) break; const b = tileAt(s, X, Y), v = unitAt(s, X, Y); if (b.o === 'barrel') { smash(s, X, Y, ev); break; } if (!b.o) put(s, ev, X, Y, { o: 'rubble', g: false }); if (v) hurt(s, v, 9, ev); }
  } else return;
  if (u) drop(s, u, was - stand(tileAt(s, x, y)), ev);
}
// what a tile does to someone who arrives on it, on foot or not
function arrive(s, u, ev) {
  const t = tileAt(s, u.x, u.y);
  if (t.o === 'water' && u.burn) { u.burn = 0; ev.push({ t: 'burn', id: u.id, on: false }, { t: 'say', id: u.id, text: 'Psssh' }); }
  if (t.fire > 0) light(s, u, ev);
  if (t.o === 'spikes' && !is(u, 'rogue:trapper')) hurt(s, u, 6, ev);
  const d = (s.drops || []).find((q) => q.id === u.id && q.x === u.x && q.y === u.y); if (d && u.hp > 0) { s.drops.splice(s.drops.indexOf(d), 1); u.unarmed = false; ev.push({ t: 'pick', id: u.id }, { t: 'say', id: u.id, text: 'Got it!' }); }
  if (t.o === 'cache') { put(s, ev, u.x, u.y, { o: null }); u.cds = {}; u.ammo = WEAPONS[u.weapon].ammo || 0; ev.push({ t: 'say', id: u.id, text: 'Supplies!' }); heal(s, u, 12, ev); }
  if (u.burn && t.g && !t.fire) ignite(s, u.x, u.y, ev);   // running through grass on fire is a bad idea
}
export function douse(s, u) { if (!u.burn || u.ap < 2) return []; u.ap -= 2; u.burn = 0; return [{ t: 'burn', id: u.id, on: false }, { t: 'say', id: u.id, text: 'Stop, drop, roll' }]; }

// ---------- movement ----------
// AP to step between neighbours: 1, +1 to climb a level, +3 for two, a ladder is +2, plus whatever the ground adds
export function stepCost(s, u, x, y, nx, ny) {
  if (!inside(s, nx, ny) || (u && u.fixed)) return Infinity;
  const a = tileAt(s, x, y), b = tileAt(s, nx, ny); if (!walkable(b)) return Infinity;
  const who = u && unitAt(s, nx, ny); if (who && who.side !== u.side) return Infinity;
  const up = stand(b) - stand(a), ladder = a.o === 'tower' || b.o === 'tower';
  if (up > 2 && !(ladder && up <= 4)) return Infinity; if (up < -3 && !ladder) return Infinity;
  const climb = u && is(u, 'mage:earth') ? 0 : ladder && up > 1 ? 2 : up === 2 ? 3 : up === 1 ? 1 : up < -1 ? 1 : 0;
  return (1 + climb + ((b.o && OBJ[b.o].slow) || 0)) / ((u && u.move) || 1) * (u && u.still && tr(u, 'ranger') ? 2 : 1);
}
// cheapest way to every tile within `limit` AP: Map key -> { x, y, cost, from }. Hazards can be ended on, never walked through.
export function paths(s, u, limit = u.ap) {
  const start = { x: u.x, y: u.y, cost: 0, from: null }, best = new Map([[key(u.x, u.y), start]]), q = [start];
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (q[i].cost < q[bi].cost) bi = i;
    const n = q.splice(bi, 1)[0]; if (best.get(key(n.x, n.y)) !== n || (n.from && bad(tileAt(s, n.x, n.y)))) continue;
    for (const [dx, dy] of DIR4) {
      const x = n.x + dx, y = n.y + dy, step = stepCost(s, u, n.x, n.y, x, y), c = n.cost + (u.free && n === start && step < Infinity ? 0 : step); if (c > limit + 0.01) continue;
      const old = best.get(key(x, y)); if (old && old.cost <= c) continue;
      const m = { x, y, cost: c, from: n }; best.set(key(x, y), m); q.push(m);
    }
  }
  return best;
}
export const routeTo = (node) => { const out = []; for (let n = node; n && n.from; n = n.from) out.unshift(n); return out; };
export const moveCost = (node) => Math.ceil(node.cost - 0.01);

// The quickest way to a tile that may be many turns off: { path, stop, turns }, where stop is as far as you'd get now.
export function trek(s, u, x, y) {
  if (u.rooted) return null; const end = paths(s, u, 200).get(key(x, y)); if (!end || !end.from || unitAt(s, x, y)) return null;
  const path = routeTo(end); let stop = null; for (const n of path) if (moveCost(n) <= u.ap && !unitAt(s, n.x, n.y)) stop = n;
  return { path, stop, turns: 1 + Math.max(0, Math.ceil((end.cost - (stop ? stop.cost : 0) - 0.01) / u.apMax)) };
}
// a strip three wide in the direction they're watching
function inLane(o, u) { const dx = u.x - o.x, dy = u.y - o.y, l = o.lane, d = Math.hypot(l.dx, l.dy), along = (dx * l.dx + dy * l.dy) / d; return along > 0 && Math.abs(dx * l.dy - dy * l.dx) / d <= 1.6; }
// moving past an enemy on overwatch draws their shot
export function move(s, u, x, y) {
  if (u.rooted || u.down) return [];
  const node = paths(s, u).get(key(x, y));
  if (!node || !node.from || unitAt(s, x, y)) return [];
  const ev = []; let leg = [], spent = 0, prev = { x: u.x, y: u.y }; u.free = false; const flush = () => { if (leg.length) ev.push({ t: 'move', id: u.id, path: leg }); leg = []; };
  for (const n of routeTo(node)) {
    u.face = { dx: n.x - u.x, dy: n.y - u.y }; u.x = n.x; u.y = n.y; u.moved = true; u.dug = false; spent = n.cost; leg.push({ x: n.x, y: n.y }); const was = prev; prev = { x: n.x, y: n.y };
    if (s.units.some((o) => o !== u && o.hp > 0 && o.x === n.x && o.y === n.y)) continue;   // passing a friend
    const t = tileAt(s, n.x, n.y); if (t.o === 'cache' || t.o === 'spikes' || t.fire || u.unarmed || (u.burn && (t.g || t.o === 'water'))) { flush(); arrive(s, u, ev); if (u.hp <= 0) break; }
    const trap = (s.traps || []).find((q) => q.side !== u.side && q.x === u.x && q.y === u.y && !is(u, 'rogue:trapper'));
    if (trap) { flush(); s.traps.splice(s.traps.indexOf(trap), 1); ev.push({ t: 'unmark', k: 't' + u.x + ',' + u.y }, { t: 'say', id: u.id, text: 'Trap!' }); if (trap.kind === 'trap') hurt(s, u, 9, ev); else if (u.hp > 0) { u.pinned = 1; u.rooted = true; } if (u.hp > 0) { u.ap = Math.max(0, u.ap - Math.ceil(spent - 0.01)); checkOver(s); return ev; } break; }
    const watchers = alive(s).filter((o) => o.side !== u.side && (((o.watch || (o.lane && inLane(o, u))) && !is(u, 'rogue:daggers')) || (o.poke && dist(o, was) > WEAPONS[o.weapon].range)) && canHit(s, o, u));
    if (watchers.length) {
      flush();
      for (const o of watchers) { if (u.hp <= 0) break; const poke = !o.watch && !o.lane; if (poke) o.poke = false; o.watch = false; ev.push({ t: 'say', id: o.id, text: poke ? 'Keep off!' : 'Overwatch!' }); strike(s, o, u, ev, { mod: o.lane || poke ? 0 : -10 }); }
      if (u.hp <= 0) break;
    }
  }
  flush(); u.ap = Math.max(0, u.ap - Math.ceil(spent - 0.01)); checkOver(s); return ev;
}

// ---------- sight, cover, height and odds ----------
export function sight(s, a, b) {
  const ha = stand(tileAt(s, a.x, a.y)) + 1.25, hb = stand(tileAt(s, b.x, b.y)) + 1.05, n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 4;
  if (dist(a, b) > 1 && (tileAt(s, a.x, a.y).smoke > 0 || tileAt(s, b.x, b.y).smoke > 0)) return false;
  for (let i = 1; i < n; i++) {
    const k = i / n, x = Math.round(a.x + (b.x - a.x) * k), y = Math.round(a.y + (b.y - a.y) * k);
    if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue;
    if (tileAt(s, x, y).smoke > 0 || wallTop(tileAt(s, x, y)) > ha + (hb - ha) * k) return false;
  }
  return true;
}
// Cover from a shot: 0 none, 1 half, 2 full. Anything beside you, on the shooter's side, that stands taller than your feet
// (scenery or a ledge). It's no use against someone well above it.
export function cover(s, from, at) {
  const me = tileAt(s, at.x, at.y), feet = stand(me), eye = stand(tileAt(s, from.x, from.y)), ax = Math.abs(from.x - at.x), ay = Math.abs(from.y - at.y);
  if (ax <= 1 && ay <= 1) return 0;
  let best = me.g || at.dug || (me.o && OBJ[me.o].rail) ? 1 : 0;
  for (const [dx, dy, on] of [[Math.sign(from.x - at.x), 0, ax * 2 >= ay], [0, Math.sign(from.y - at.y), ay * 2 >= ax]]) {
    if (!on || !(dx || dy) || !inside(s, at.x + dx, at.y + dy)) continue;
    const top = wallTop(tileAt(s, at.x + dx, at.y + dy)); if (eye >= top + 1) continue;
    best = Math.max(best, Math.min(2, top - feet));
  }
  return best;
}
export const COVER = [0, 20, 40];
// too well hidden in the grass to be picked out from there
const unseen = (s, v, from) => is(v, 'rogue:garrotte') && !!tileAt(s, v.x, v.y).g && reach(from, v) > 5;
// can this side see that trap?
export const knows = (s, side, t) => t.side === side || s.units.some((u) => u.hp > 0 && u.side === side && is(u, 'rogue:trapper') && dist(u, t) <= 3);
export const canAct = (s, u) => tileAt(s, u.x, u.y).o !== 'water';
export function canHit(s, u, v, from = u) {
  const w = WEAPONS[u.weapon];
  if (tileAt(s, from.x, from.y).o === 'water' || w.none || u.unarmed || (w.ammo && !u.ammo)) return false;
  if (!w.shot) return handy(s, from, v, w.range) && (w.range === 1 || dist(from, v) === 1 || sight(s, from, v));
  return !unseen(s, v, from) && reach(from, v) <= w.range + 0.5 + farther(s, from, v) && sight(s, from, v);
}
const behind = (from, v) => { const dx = from.x - v.x, dy = from.y - v.y, d = Math.hypot(dx, dy) * Math.hypot(v.face.dx, v.face.dy); return d > 0 && (dx * v.face.dx + dy * v.face.dy) / d < -0.6; };
// { hit, lo, hi, crit, why: [] }
export function odds(s, u, v, opt = {}, from = u) {
  const w = WEAPONS[u.weapon], why = [], bare = v.bare || (w.shot && (u.kind === 'ranger' || u.kind === 'marksman') && tauntedBy(s, v, u.side)), up = Math.max(-3, Math.min(3, stand(tileAt(s, from.x, from.y)) - stand(tileAt(s, v.x, v.y))));
  let hit = w.acc + (opt.mod || 0), lo = w.dmg[0] + (u.dm || 0), hi = w.dmg[1] + (u.dm || 0), crit = w.crit;
  if (up > 0) { hit += up * 8; lo += up; hi += up; crit += up * 4; why.push(`high ground +${up}`); }
  if (up < 0) { hit += up * 8; why.push('uphill'); }
  if (w.shot) {
    const far = reach(from, v);
    hit -= Math.max(0, Math.round((far - 3) * 4));
    if (far < 1.5 && w.near) { hit += w.near; why.push('too close'); }
    if (w.falloff && far > 2) { const k = far > w.falloff ? 0.5 : 0.75; lo = Math.round(lo * k); hi = Math.round(hi * k); why.push('spread'); }
    const wall = dist(from, v) > 1 && cover(s, from, v) < 1 && beside(s, v, 'vanguard:sword'), c = opt.nocover || bare || v.spotted || (v.mark && v.mark !== u.id) ? 0 : Math.max(0, (wall ? 1 : cover(s, from, v)) - (w.pierce ? 1 : 0)); if (c) { hit -= COVER[c]; why.push(wall ? 'behind a shield' : c === 2 ? 'full cover' : tileAt(s, v.x, v.y).g ? 'in long grass' : 'half cover'); }
  } else if ((tr(u, 'rogue') && tauntedBy(s, v, u.side)) || alive(s, u.side).some((m) => m !== u && !WEAPONS[m.weapon].shot && m.x === 2 * v.x - from.x && m.y === 2 * v.y - from.y)) { hit += 15; crit += 15; why.push('flanked'); }
  if (u.backstab && !w.shot && behind(from, v)) { lo *= 2; hi *= 2; why.push('backstab'); }
  const more = (n, k) => { if (n) { lo += n; hi += n; why.push(k); } };
  if (is(u, 'reaver:hatchets') && u.comboOn === v.id) more(u.combo, `rhythm +${u.combo}`); if (u.yank === v.id) more(3, 'off balance'); if (is(u, 'ranger:longbow') && w.shot) more(Math.floor((reach(from, v) + 0.01) / 4), 'long shot'); if (is(u, 'cleric:zealot')) more(fallen(s, u), 'vengeance'); if (is(u, 'mage:storm')) more(charged(s, v), 'conductor');
  if (is(u, 'ranger:hound') && s.units.some((q) => q.owner === u.id && q.hp > 0 && dist(q, v) <= 1)) { hit += 10; why.push('good dog'); } if (is(u, 'gunslinger:duellist') && !alive(s, v.side).some((q) => q !== v && dist(q, v) <= 3)) { hit += 15; why.push('on their own'); }
  if (tr(u, 'reaver') && low(u)) more(squadHas(s, u, 'cleric') ? TUNE.mistCleric : TUNE.mist, 'red mist');
  if (lone(s, u)) { crit += TUNE.loneCrit; why.push('lone knife'); }
  if (patient(u) && from.x === u.x && from.y === u.y) { hit += TUNE.patience; why.push('patience'); }
  if (tr(u, 'ranger') && v.blasted && squadHas(s, u, 'sapper')) more(TUNE.blasted, 'shaken');
  if (tr(u, 'marksman')) { if (u.rattled || u.stung) { hit -= TUNE.rattled; why.push('rattled'); } else if (s.round > 1) { crit += TUNE.nerves; why.push('cold nerves'); } }
  if (u.sore === v.id) { hit += 20; why.push('dialled in'); } if (is(u, 'marksman:carbine') && dist(from, v) <= 2) { hit += 15; why.push('close quarters'); } if (is(u, 'gunslinger:six') && u.ammo === 1 && !opt.echo && w.ammo) { crit = 100; why.push('last bullet'); }
  if (u.duel === v.id || v.duel === u.id) { const q = u.duel === v.id ? 1.4 : 1.2; lo = Math.round(lo * q); hi = Math.round(hi * q); why.push('duel'); }
  if (v.down && dist(from, v) <= 1) { hit += TUNE.downHit; why.push('winded'); }
  if (v.spare && v.kind !== 'vanguard') { hit -= v.spare * TUNE.spare[v.kind]; why.push('on their toes'); }
  if (u.edge && u.kind === 'reaver') more(u.edge * TUNE.spare.reaver, 'wound up'); if (u.edge && u.kind === 'ranger') { hit += u.edge * TUNE.spare.ranger; why.push('steady'); } if (u.edge && u.kind === 'gunslinger') { crit += u.edge * TUNE.spare.gunslinger; why.push('itchy finger'); }
  if (opt.aim === 'head') { hit -= 25; crit += 40; why.push('head shot'); }
  if (opt.aim === 'legs') { hit -= 10; why.push('cripples'); }
  if (bunkered(v, from)) return { hit: 0, lo: 0, hi: 0, crit: 0, why: ['bunkered down on that side'] };
  if (v.block && v.guard && !why.includes('flanked')) why.push('will block half');
  return { hit: opt.sure ? 100 : Math.max(5, Math.min(95, hit)), lo: Math.max(1, lo - armourTo(s, u, v)), hi: Math.max(1, hi - armourTo(s, u, v)), crit, why };
}
const fallen = (s, u) => s.units.filter((q) => q.side === u.side && !q.pet && q.hp <= 0).length;
const charged = (s, v) => (v.armour || tileAt(s, v.x, v.y).o === 'water' ? 1 : 0);
const armourTo = (s, u, v) => (is(u, 'reaver:maul') ? 0 : armourOf(s, v));
function hurt(s, v, n, ev, how = {}) {
  if (v.hp <= 0 || n <= 0) return;
  if (v.ward > 0) { const q = Math.min(v.ward, n); v.ward -= q; n -= q; ev.push({ t: 'say', id: v.id, text: `Ward −${q}` }); if (!n) return; }
  if (n >= v.hp && !v.pet) { const g = s.units.find((q) => q !== v && q.hp > 0 && q.side === v.side && !q.saved && is(q, 'cleric:life') && dist(q, v) <= 3); if (g) { g.saved = true; n = v.hp - 1; ev.push({ t: 'say', id: g.id, text: 'Not today' }); if (!n) return; } }
  if (lone(s, v)) n += TUNE.loneHurt;
  v.hp = Math.max(0, v.hp - n);
  if (tr(v, 'marksman')) { if (!v.grazed && s.units.some((q) => q.hp > 0 && q !== v && q.side === v.side && q.kind === 'vanguard' && dist(q, v) <= 1)) v.grazed = true; else v.stung = true; }
  if (how.crit) for (const m of alive(s, v.side)) if (m !== v && tr(m, 'mage')) { m.storm = 3; ev.push({ t: 'say', id: m.id, text: 'Meteor storm!' }); }
  ev.push({ t: 'hurt', id: v.id, n, hp: v.hp, crit: how.crit, fire: how.fire });
  if (v.hp <= 0) { v.watch = false; v.burn = 0; v.lane = null; ev.push({ t: 'die', id: v.id }); }
  else { const g = s.units.find((q) => q.hp > 0 && q.guardian && q !== v && q.side === v.side && dist(q, v) <= 6); if (g) { g.guardian = false; ev.push({ t: 'say', id: g.id, text: 'Guardian' }); heal(s, v, 9, ev); } }
}
// behind both shields: nothing gets through from the two sides they face
export function bunkered(v, from) {
  if (!v.bunker) return false; const dx = from.x - v.x, dy = from.y - v.y, ax = Math.abs(dx), ay = Math.abs(dy); if (!ax && !ay) return false;
  return (ax >= ay && Math.sign(dx) === v.bunker.dx) || (ay >= ax && Math.sign(dy) === v.bunker.dy);
}
// a Vanguard who is Defending runs in and takes the blow
function intercept(s, u, v, ev) {
  let best = null;
  for (const d of alive(s, v.side)) {
    if (d === v || d.defend == null) continue;
    for (const n of (d.rooted ? [{ x: d.x, y: d.y, cost: 0, from: null }] : paths(s, d, d.defend).values())) {
      const who = unitAt(s, n.x, n.y); if ((who && who !== d) || (n.from && (bad(tileAt(s, n.x, n.y)) || tileAt(s, n.x, n.y).o === 'water')) || Math.min(dist(n, u), dist(n, v)) > 1) continue;
      if (!best || n.cost < best.n.cost) best = { d, n };
    }
  }
  if (!best) return v; const { d, n } = best; d.defend = null; ev.push({ t: 'say', id: d.id, text: 'Not today!' });
  if (n.from) { ev.push({ t: 'move', id: d.id, path: routeTo(n).map((q) => ({ x: q.x, y: q.y })) }); d.x = n.x; d.y = n.y; arrive(s, d, ev); }
  return d.hp > 0 ? d : v;
}
function strike(s, u, v, ev, opt = {}) {
  if (v.side !== u.side) v = intercept(s, u, v, ev);
  if (v.quick && !opt.back && canHit(s, v, u)) { v.quick = false; ev.push({ t: 'say', id: v.id, text: 'Quick draw!' }); strike(s, v, u, ev, { back: true }); if (u.hp <= 0) return false; }
  const w = WEAPONS[u.weapon], o = odds(s, u, v, opt); u.face = { dx: v.x - u.x, dy: v.y - u.y };
  if (w.shot && is(u, 'ranger:shortbow') && !opt.back) u.free = true; if (v.mark && v.mark !== u.id && v.side !== u.side) v.mark = 0; if (!w.shot && v.side !== u.side && is(v, 'mage:frost') && !u.slow) { u.slow = 1; ev.push({ t: 'say', id: u.id, text: 'Chilled' }); }
  if (v.slip && !opt.back) {
    v.slip = false; if (w.ammo) u.ammo--; if (!opt.quiet) ev.push({ t: 'attack', id: u.id, to: v.id, shot: w.shot || null, weapon: u.weapon, hit: false }); ev.push({ t: 'say', id: v.id, text: 'Too slow!' });
    const b = DIR8.map(([a, c]) => ({ x: v.x + a, y: v.y + c })).filter((p) => inside(s, p.x, p.y) && walkable(tileAt(s, p.x, p.y)) && !bad(tileAt(s, p.x, p.y)) && !unitAt(s, p.x, p.y) && Math.abs(stand(tileAt(s, p.x, p.y)) - stand(tileAt(s, v.x, v.y))) <= 1).sort((p, q) => reach(q, u) - reach(p, u))[0]; if (b) { v.x = b.x; v.y = b.y; ev.push({ t: 'leap', id: v.id, x: b.x, y: b.y }); arrive(s, v, ev); } return false;
  }
  if (w.ammo) u.ammo--;
  const hit = s.r() * 100 < o.hit, crit = hit && !opt.plain && s.r() * 100 < o.crit;
  if (!opt.quiet) ev.push({ t: 'attack', id: u.id, to: v.id, shot: w.shot || null, weapon: u.weapon, hit });
  if (is(u, 'reaver:hatchets')) { u.combo = hit ? (u.comboOn === v.id ? Math.min(2, u.combo) : 0) + 1 : 0; u.comboOn = hit ? v.id : 0; } if (is(u, 'marksman:rifle')) u.sore = hit ? 0 : v.id;
  if (!hit) { ev.push({ t: 'say', id: v.id, text: bunkered(v, u) ? 'Clang!' : 'Miss' }); return false; }
  let n = opt.plain ? Math.round((o.lo + o.hi) / 2) : o.lo + Math.floor(s.r() * (o.hi - o.lo + 1));
  if (opt.scale) n = Math.max(1, Math.round(n * opt.scale));
  if (crit) n = Math.round(n * 1.6);
  if (v.block && v.guard && !o.why.includes('flanked')) { v.guard = false; n = Math.ceil(n / 2); ev.push({ t: 'say', id: v.id, text: 'Blocked' }); if (is(v, 'cleric:mace')) { const m = alive(s, v.side).filter((q) => q !== v && q.hp < q.max).sort((a, b) => reach(a, v) - reach(b, v))[0]; if (m) heal(s, m, 2, ev); } }
  const marked = (v.mark || v.spotted) && squadHas(s, u, 'marksman');
  hurt(s, v, n, ev, { crit });
  if (tr(u, 'gunslinger') && v.side !== u.side && (crit || v.hp <= 0 || marked)) { u.show = TUNE.show; u.bare = true; ev.push({ t: 'say', id: u.id, text: 'Showboat' }); }
  if (v.hp <= 0 && v.side !== u.side && u.hp > 0) { if (is(u, 'reaver:axe') && !opt.back) { u.ap += 2; ev.push({ t: 'say', id: u.id, text: 'Next!' }); } if (is(u, 'gunslinger:sawnoff') && w.ammo) u.ammo = Math.min(w.ammo, u.ammo + 1); }
  if (u.leech && v.side !== u.side) heal(s, u, 3, ev);
  if (v.hp > 0 && is(u, 'marksman:spotter') && v.side !== u.side) { v.mark = u.id; ev.push({ t: 'say', id: v.id, text: 'Called out' }); }
  if (v.hp > 0 && u.venom) { v.poison = 2; ev.push({ t: 'say', id: v.id, text: 'Poisoned' }); }
  if (w.fire) { if (v.hp > 0) light(s, v, ev); ignite(s, v.x, v.y, ev); }
  if (w.knock && v.hp > 0) push(s, v, Math.sign(v.x - u.x), Math.sign(v.y - u.y), w.knock, ev, 0);
  if (v.retal && !w.shot && v.hp > 0 && u.hp > 0 && !opt.back && canHit(s, v, u)) { v.retal = false; ev.push({ t: 'say', id: v.id, text: 'Right back!' }); strike(s, v, u, ev, { back: true }); }
  if (opt.aim === 'legs' && v.hp > 0) { v.pinned = 1; ev.push({ t: 'say', id: v.id, text: 'Crippled' }); }
  return true;
}
export const attackCost = (u, aim) => WEAPONS[u.weapon].ap + (aim ? 1 : 0) - (u.show && tr(u, 'gunslinger') ? u.show : 0);
// in a match between people a taunt is an order: only the taunter can be attacked
export const dared = (s, u, v) => !!(s.versus && u.taunt && u.taunt !== v.id && byId(s, u.taunt)?.hp > 0);
export function attack(s, u, v, aim) {
  if (dared(s, u, v)) return [];
  const cost = attackCost(u, aim);
  if (u.ap < cost || v.hp <= 0 || v.side === u.side || !canHit(s, u, v)) return [];
  u.ap -= cost; u.show = 0; const ev = []; strike(s, u, v, ev, { aim });
  if (WEAPONS[u.weapon].twin && u.hp > 0) { u.ammo++; const o = alive(s).filter((q) => q.side !== u.side && q !== v && canHit(s, u, q)).sort((a, b) => a.hp - b.hp)[0] || (v.hp > 0 && canHit(s, u, v) ? v : null); if (o) strike(s, u, o, ev, {}); else u.ammo--; }
  checkOver(s); return ev;
}
// the ballista: a borrowed weapon for whoever stands on it
export const atGun = (s, u, from = u) => tileAt(s, from.x, from.y).o === 'ballista';
export const gunner = (u) => Object.assign({}, u, { weapon: 'ballista', ammo: 0 });
export const canGun = (s, u, v, from = u) => atGun(s, u, from) && canHit(s, gunner(u), v, from);
export function fireGun(s, u, v) {
  if (u.ap < WEAPONS.ballista.ap || !canGun(s, u, v) || dared(s, u, v)) return [];
  u.ap -= WEAPONS.ballista.ap; const ev = [], own = u.weapon; u.weapon = 'ballista'; strike(s, u, v, ev); u.weapon = own; checkOver(s); return ev;
}
export function reload(s, u) {
  const w = WEAPONS[u.weapon]; if (!w.ammo || u.ammo >= w.ammo || u.ap < reloadCost(u)) return [];
  u.ap -= reloadCost(u); u.ammo = w.ammo; return [{ t: 'say', id: u.id, text: 'Reload' }];
}
export function stanceReady(s, u) {
  const q = STANCES[u.stance]; if (!q || !canAct(s, u) || u.ap < q.ap) return false;
  return u.stance === 'watch' || u.stance === 'quick' || u.stance === 'retal' ? u.ap >= WEAPONS[u.weapon].ap && !WEAPONS[u.weapon].none && !u.unarmed && !(WEAPONS[u.weapon].ammo && !u.ammo) : true;
}
export function overwatch(s, u) {
  if (!stanceReady(s, u)) return []; if (u.stance === 'defend') return defend(s, u);
  u.ap = 0; if (u.stance === 'watch') u.watch = true; else if (u.stance === 'ward') u.ward = 8; else u[u.stance] = true;
  return [{ t: 'say', id: u.id, text: STANCES[u.stance].name }];
}

// half of what's left, rounded down, is how far they can run to take a hit for someone; once a round
export const defendSteps = (u) => Math.floor(u.ap / 2);
export function defend(s, u) { if (u.ap < 1 || !canAct(s, u)) return []; u.defend = defendSteps(u); u.ap = 0; return [{ t: 'say', id: u.id, text: 'Defending' }]; }

// What it takes to attack v this turn: reload if empty, walk if out of range. Returns { node, reload, cost } or { why }.
export function plan(s, u, v, aim) {
  const w = WEAPONS[u.weapon], load = !!w.ammo && !u.ammo, fire = attackCost(u, aim), spare = u.ap - fire - (load ? reloadCost(u) : 0);
  if (dared(s, u, v)) return { why: `Taunted: can only go for the ${byId(s, u.taunt).name} this turn.` };
  if (u.unarmed) return { why: 'No spear! Fetch it first.' }; if (w.none) return { why: 'No normal attack with this kit. Use a special move.' };
  if (spare < 0) return { why: `Needs ${fire + (load ? reloadCost(u) : 0)} AP${load ? ' with the reload' : ''}; you have ${u.ap}.` };
  const loaded = load ? Object.assign({}, u, { ammo: w.ammo }) : u;
  if (canHit(s, loaded, v)) return { node: null, reload: load, cost: fire + (load ? reloadCost(u) : 0) };
  if (u.rooted) return { why: 'Out of reach, and you are pinned.' };
  let best = null, score = -1e9;
  for (const n of paths(s, u, spare).values()) {
    if (!n.from || unitAt(s, n.x, n.y) || bad(tileAt(s, n.x, n.y)) || !canHit(s, loaded, v, n)) continue;
    const sc = odds(s, loaded, v, { aim }, n).hit - moveCost(n) * 4; if (sc > score) { score = sc; best = n; }
  }
  if (!best) return { why: canAct(s, u) ? `Can't get ${w.shot ? 'a shot' : 'close enough'} this turn and still attack.` : 'You can\u2019t attack from the water.' };
  return { node: best, reload: load, cost: fire + (load ? reloadCost(u) : 0) + moveCost(best) };
}
export function engage(s, u, v, aim) {
  const p = plan(s, u, v, aim); if (p.why || v.hp <= 0 || v.side === u.side) return [];
  const ev = [];
  if (p.reload) ev.push(...reload(s, u));
  if (p.node) ev.push(...move(s, u, p.node.x, p.node.y));
  if (u.hp > 0 && !s.over) ev.push(...attack(s, u, v, aim));
  return ev;
}

// ---------- blasts, and hitting scenery ----------
// Meteor Storm: which of the bigger area actually gets hit
const meteors = (s, u, id, x, y) => skillArea(s, u, id, x, y).filter((t) => { const q = unitAt(s, t.x, t.y); return s.r() < TUNE.storm && !(q && q.side === u.side && q.kind === 'vanguard'); }).map((t) => [t.x, t.y]);
function blast(s, x, y, lo, hi, ev, colour, by, only) {
  ev.push({ t: 'boom', x, y, colour }); const at = { x, y, by }, cells = only || [[x, y], ...DIR8.map(([dx, dy]) => [x + dx, y + dy])].filter(([X, Y]) => inside(s, X, Y));
  for (const [X, Y] of cells) { const v = unitAt(s, X, Y); if (v && bunkered(v, at)) ev.push({ t: 'say', id: v.id, text: 'Clang!' }); else if (v) hurt(s, v, Math.max(1, Math.round((lo + Math.floor(s.r() * (hi - lo + 1))) * (is(v, 'sapper:demo') ? 0.5 : 1)) - armourOf(s, v)), ev); if (v) v.blasted = v.hp > 0; }
  for (const [X, Y] of cells) {
    const t = tileAt(s, X, Y), o = t.o; if (o === 'barrel') continue;
    if (o && OBJ[o].hp) batter(s, X, Y, lo + Math.floor(s.r() * (hi - lo + 1)), ev, at);
    if (t.o === o) ignite(s, X, Y, ev);   // still standing: it may catch
  }
  for (const [X, Y] of cells) if (tileAt(s, X, Y).o === 'barrel') smash(s, X, Y, ev);
}
// damage to scenery, from anything: it breaks when its HP runs out
function batter(s, x, y, n, ev, from) {
  const t = tileAt(s, x, y), max = OBJ[t.o].hp; t.hp = Math.max(0, (t.hp ?? max) - n); ev.push({ t: 'chip', x, y, n, hp: t.hp, max });
  if (t.hp > 0) return; smash(s, x, y, ev, from); const u = from && (from.by || from);
  if (u && is(u, 'sapper:scatter')) for (const [dx, dy] of DIR8) { const v = unitAt(s, x + dx, y + dy); if (v && v !== u) hurt(s, v, 4, ev); }
}
// attack scenery itself: blades and arrows are half as good at it
const crush = (w) => w.crush || (['axe', 'blunt', 'shotgun', 'rifle', 'pistol', 'staff'].includes(w.art) ? 1 : 0.5);
export function canBreak(s, u, x, y) {
  const w = WEAPONS[u.weapon], t = tileAt(s, x, y); if (!t.o || !OBJ[t.o].hp || !canAct(s, u) || w.none || u.unarmed || u.ap < w.ap || (w.ammo && !u.ammo) || (x === u.x && y === u.y)) return false;
  return w.shot ? reach(u, { x, y }) <= w.range + 0.5 && sight(s, u, { x, y }) : dist(u, { x, y }) <= w.range;
}
export function breakIt(s, u, x, y) {
  if (!canBreak(s, u, x, y)) return [];
  const w = WEAPONS[u.weapon], t = tileAt(s, x, y); u.ap -= w.ap; if (w.ammo) u.ammo--;
  const ev = [{ t: 'attack', id: u.id, x, y, shot: w.shot || null, weapon: u.weapon, hit: true }], n = Math.max(1, Math.round((w.dmg[0] + s.r() * (w.dmg[1] - w.dmg[0])) * crush(w) * (is(u, 'marksman:pierce') ? 2 : 1)));
  batter(s, x, y, n, ev, u);
  checkOver(s); return ev;
}

export function skillReady(u, id) {
  const k = SKILLS[id];
  if (u.silenced || (k && k.mp > u.mp) || (id === 'revive' && u.spent) || ((id === 'flame' || id === 'ricochet' || id === 'pierce' || id === 'lane') && !u.ammo) || (id === 'leap' && u.rooted)) return false;
  return !!k && !(u.cds[id] > 0) && u.ap >= apOf(u, id) && !(id === 'fan' && u.ammo < 3) && !(id === 'steady' && !u.ammo) && !(id === 'dash' && u.rooted) && !(u.unarmed && (id === 'thrust' || id === 'throw'));
}
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
// the tiles a skill would touch if aimed at x, y
export function skillArea(s, u, id, x, y) {
  const at = (l) => l.filter(([X, Y]) => inside(s, X, Y)).map(([X, Y]) => ({ x: X, y: Y })), dx = Math.sign(x - u.x), dy = Math.sign(y - u.y);
  if (stormy(u) && (id === 'fireball' || id === 'freeze')) return at([-2, -1, 0, 1, 2].flatMap((a) => [-2, -1, 0, 1, 2].map((b) => [x + a, y + b])));
  if (stormy(u) && id === 'boulder') return at([[x, y], ...RING.map(([a, b]) => [x + a, y + b])]);
  if (['grenade', 'fireball', 'smoke', 'volley', 'freeze', 'charge'].includes(id)) return at([[x, y], ...RING.map(([a, b]) => [x + a, y + b])]);
  if (id === 'swipe' || id === 'sweep') { const i = RING.findIndex(([a, b]) => a === dx && b === dy); return at([7, 0, 1].map((q) => RING[(i + q) % 8]).map(([a, b]) => [u.x + a, u.y + b])); }
  if (id === 'thrust') return at([[u.x + dx, u.y + dy], [u.x + dx * 2, u.y + dy * 2]]);
  if (id === 'quake') return at([1, 2, 3, 4].map((q) => [u.x + dx * q, u.y + dy * q]));
  if (id === 'flame') { const i = RING.findIndex(([a, b]) => a === dx && b === dy), side = [RING[(i + 7) % 8], RING[(i + 1) % 8]]; return at([[u.x + dx, u.y + dy], [u.x + dx * 2, u.y + dy * 2], ...side.map(([a, b]) => [u.x + dx + a, u.y + dy + b])]); }
  if (id === 'flamewall' || id === 'icewall') { const ax = Math.abs(x - u.x) >= Math.abs(y - u.y); return at((stormy(u) && id === 'flamewall' ? [-2, -1, 0, 1, 2] : [-1, 0, 1]).map((q) => (ax ? [x, y + q] : [x + q, y]))); }
  if (id === 'lane') { const l = []; for (let Y = 0; Y < s.D; Y++) for (let X = 0; X < s.W; X++) if (reach(u, { x: X, y: Y }) <= WEAPONS[u.weapon].range + 0.5 && inLane({ x: u.x, y: u.y, lane: { dx, dy } }, { x: X, y: Y })) l.push([X, Y]); return at(l); }
  if (id === 'pierce') return pierced(s, u, x, y);
  if (id === 'massheal') { const l = []; for (let Y = u.y - 3; Y <= u.y + 3; Y++) for (let X = u.x - 3; X <= u.x + 3; X++) l.push([X, Y]); return at(l); }
  if (id === 'bunker') return at([[u.x + dx, u.y], [u.x, u.y + dy], [u.x + dx, u.y + dy]]);
  if (id === 'slam' || id === 'whirl') return at(RING.map(([a, b]) => [u.x + a, u.y + b]));
  if (id === 'taunt' || id === 'rally') { const n = id === 'taunt' ? 4 : 5, l = []; for (let Y = u.y - n; Y <= u.y + n; Y++) for (let X = u.x - n; X <= u.x + n; X++) l.push([X, Y]); return at(l); }
  return [{ x, y }];
}
// the tiles a bullet crosses, on past the target to the end of its range or a full wall
function pierced(s, u, x, y) {
  const far = reach(u, { x, y }), n = WEAPONS[u.weapon].range + 0.5 + farther(s, u, { x, y }), out = [], ha = stand(tileAt(s, u.x, u.y)) + 1.25, slope = (stand(tileAt(s, x, y)) + 0.8 - ha) / far;
  for (let d = 0.5; d <= n; d += 0.25) { const X = Math.round(u.x + (x - u.x) / far * d), Y = Math.round(u.y + (y - u.y) / far * d); if (!inside(s, X, Y)) break; if (X === u.x && Y === u.y) continue; const t = tileAt(s, X, Y); if (d > far - 0.4 && wallTop(t) >= t.h + 2) break; if (t.h > ha + slope * d + 0.3) break; if (!out.some((q) => q.x === X && q.y === Y)) out.push({ x: X, y: Y }); } return out;
}
const level = (s, a, b) => Math.abs(footing(tileAt(s, a.x, a.y)) - footing(tileAt(s, b.x, b.y))) <= 1;   // near enough in height to hit by hand
// every tile this skill can be aimed at
export function skillTargets(s, u, id) {
  const k = SKILLS[id], out = [];
  if (!skillReady(u, id) || (!canAct(s, u) && k.on !== 'friend' && k.on !== 'empty')) return out;
  if (k.on === 'self') return [{ x: u.x, y: u.y }];
  if (k.on === 'dir' || k.on === 'corner') return RING.filter(([a, b]) => k.on === 'dir' || (a && b)).map(([a, b]) => ({ x: u.x + a, y: u.y + b })).filter((t) => inside(s, t.x, t.y));
  if (k.on === 'barrel') return RING.map(([a, b]) => ({ x: u.x + a, y: u.y + b })).filter((t) => inside(s, t.x, t.y) && tileAt(s, t.x, t.y).o === 'barrel');
  if (k.on === 'fallen') return s.units.filter((q) => q.hp <= 0 && q.side === u.side && !q.pet && reach(q, u) <= k.range + 0.5).map((q) => ({ x: q.x, y: q.y }));
  const hand = id === 'shove' || id === 'heave' || id === 'garrotte';
  for (let y = 0; y < s.D; y++) for (let x = 0; x < s.W; x++) {
    const v = unitAt(s, x, y), far = reach(u, { x, y });
    if (far > k.range + 0.5 + (FLUNG.includes(id) ? farther(s, u, { x, y }) : 0) && !(id === 'mend' && martyr(u, v))) continue; const ti = tileAt(s, x, y);
    if (k.on === 'foe' && !(v && v.side !== u.side && !dared(s, u, v) && !unseen(s, v, u))) continue;
    if (k.on === 'friend' && !(v && v !== u && v.side === u.side && v.hp < v.max)) continue;
    if (k.on === 'mate' && !(v && v !== u && v.side === u.side)) continue; if ((id === 'build' || id === 'keg') && (ti.o || ti.fire)) continue; if (id === 'leap' && !landing(s, u, v)) continue; if ((id === 'raise' && ti.h >= 3) || (id === 'lower' && ti.h <= 0)) continue;
    if (k.on === 'empty' && !(walkable(ti) && !bad(ti) && !v)) continue;
    if (hand && (dist(u, v) > 1 || !level(s, u, v))) continue;
    if (k.on !== 'empty' && !hand && !sight(s, u, { x, y })) continue;
    out.push({ x, y });
  }
  return out;
}
// where a leap at v would land: the free tile beside them nearest you
function landing(s, u, v) { return RING.map(([a, b]) => ({ x: v.x + a, y: v.y + b })).filter((p) => inside(s, p.x, p.y) && walkable(tileAt(s, p.x, p.y)) && !bad(tileAt(s, p.x, p.y)) && tileAt(s, p.x, p.y).o !== 'water' && (!unitAt(s, p.x, p.y) || unitAt(s, p.x, p.y) === u) && level(s, p, v)).sort((p, q) => reach(p, u) - reach(q, u))[0]; }
// damage from a spell or tool: never misses, armour counts, shields don't
function zap(s, u, v, lo, hi, ev, how) { if (bunkered(v, u)) { ev.push({ t: 'say', id: v.id, text: 'Clang!' }); return; } hurt(s, v, Math.max(1, lo + Math.floor(s.r() * (hi - lo + 1)) + (is(u, 'mage:storm') ? charged(s, v) : 0) - armourTo(s, u, v)), ev, how); }
function lay(s, x, y, n, ev) { const t = tileAt(s, x, y); if (t.o === 'water' || t.o === 'pit') return; if (t.o === 'barrel') return smash(s, x, y, ev); put(s, ev, x, y, { fire: Math.max(t.fire || 0, n) }); const v = unitAt(s, x, y); if (v) light(s, v, ev); }   // fire on anything, even bare ground
// knock someone back n tiles; they stop at the first thing in the way, and suffer whatever they land in
function push(s, v, dx, dy, n, ev, base = 2) { const was = footing(tileAt(s, v.x, v.y)), x = v.x, y = v.y; shift(s, v, dx, dy, n, ev, base); if (v.x !== x || v.y !== y) knock(s, v, was - footing(tileAt(s, v.x, v.y)), ev); }
function shift(s, v, dx, dy, n, ev, base) {
  if (v.hp <= 0 || !n || (!dx && !dy)) return; if (v.fixed) { hurt(s, v, base, ev); return; } if (bunkered(v, { x: v.x - dx, y: v.y - dy })) { ev.push({ t: 'say', id: v.id, text: 'Clang!' }); return; }
  if (is(v, 'vanguard:shields')) { ev.push({ t: 'say', id: v.id, text: 'Won\u2019t budge' }); if (base) hurt(s, v, base, ev); return; }
  if (v.heavy) n--; if (n < 1) { ev.push({ t: 'say', id: v.id, text: 'Too heavy' }); hurt(s, v, base, ev); return; }
  let hit = base;
  for (let i = 0; i < n && v.hp > 0; i++) {
    const nx = v.x + dx, ny = v.y + dy, was = stand(tileAt(s, v.x, v.y));
    if (!inside(s, nx, ny) || unitAt(s, nx, ny)) { hurt(s, v, hit + 3, ev); return; }
    const t = tileAt(s, nx, ny);
    if (t.o === 'barrel') { hurt(s, v, base, ev); smash(s, nx, ny, ev); return; }
    if (!walkable(t) || stand(t) > was) { hurt(s, v, hit + 3, ev); return; }   // into something solid
    v.x = nx; v.y = ny; ev.push({ t: 'push', id: v.id, x: nx, y: ny });
    const fall = (was - stand(t)) * 4, last = i === n - 1 || t.o === 'water' || t.o === 'pit';
    if (t.o !== 'water') { const d = fall + (last ? hit : 0); if (d) hurt(s, v, d, ev); if (last) hit = 0; }
    if (v.hp > 0) arrive(s, v, ev); if (last) return;
  }
}
// one swing across several tiles: enemies get hit, scenery gets knocked about
function cleave(s, u, id, x, y, ev, scale, back = 0) {
  const w = WEAPONS[u.weapon]; ev.push({ t: 'attack', id: u.id, x, y, shot: null, weapon: u.weapon, hit: true, spin: id === 'whirl' });
  for (const t of skillArea(s, u, id, x, y)) {
    const v = unitAt(s, t.x, t.y), q = tileAt(s, t.x, t.y); if (id === 'thrust' ? !handy(s, u, t, 2) : !level(s, u, t)) continue;
    if (v && v.side !== u.side) { const dx = Math.sign(v.x - u.x), dy = Math.sign(v.y - u.y); if (strike(s, u, v, ev, { quiet: true, scale }) && back) push(s, v, dx, dy, back, ev, 0); }
    else if (!v && q.o && OBJ[q.o].hp) batter(s, t.x, t.y, Math.max(1, Math.round(w.dmg[0] * crush(w))), ev, u);
    if (u.hp <= 0) return;
  }
}
export function useSkill(s, u, id, x, y) {
  if (!skillTargets(s, u, id).some((t) => t.x === x && t.y === y)) return [];
  const k = SKILLS[id], v = unitAt(s, x, y), ev = [], dx = Math.sign(x - u.x), dy = Math.sign(y - u.y);
  u.ap -= apOf(u, id); u.mp -= k.mp || 0; u.cds[id] = k.cd ? k.cd + 1 : 0; if (dx || dy) u.face = { dx: x - u.x, dy: y - u.y };
  ev.push({ t: 'say', id: u.id, text: id === 'taunt' ? 'COME ON THEN!' : k.name });
  if (id === 'shove' || id === 'heave') { ev.push({ t: 'attack', id: u.id, to: v.id, shot: null, weapon: u.weapon, hit: true }); push(s, v, dx, dy, id === 'heave' ? 2 : 1, ev, 2 + u.dm); }
  else if (id === 'swipe') cleave(s, u, id, x, y, ev, 0.85);
  else if (id === 'sweep') cleave(s, u, id, x, y, ev, 0.85, 1);
  else if (id === 'whirl') cleave(s, u, id, x, y, ev, 0.85);
  else if (id === 'thrust') cleave(s, u, id, x, y, ev, 1);
  else if (id === 'slam') { ev.push({ t: 'quake', id: u.id }); for (const t of skillArea(s, u, id, x, y)) { const q = unitAt(s, t.x, t.y), o = tileAt(s, t.x, t.y); if (q && level(s, u, q)) push(s, q, Math.sign(q.x - u.x), Math.sign(q.y - u.y), 2, ev, 3); else if (!q && o.o && OBJ[o.o].hp) batter(s, t.x, t.y, 5, ev, u); } }
  else if (id === 'bunker') { u.bunker = { dx, dy }; u.ap = 0; }
  else if (id === 'taunt') { for (const q of alive(s)) if (q.side !== u.side && dist(q, u) <= 4 && !beside(s, q, 'cleric:exorcist') && s.r() < (q.boss ? 0.3 : tauntOdds(s, u))) { q.taunt = u.id; ev.push({ t: 'say', id: q.id, text: '!?' }); } }
  else if (id === 'rally') { for (const q of alive(s, u.side)) if (q !== u && dist(q, u) <= 5) { q.extra = 2; ev.push({ t: 'say', id: q.id, text: '+2 AP' }); } }
  else if (id === 'leap') { const p = landing(s, u, v); u.x = p.x; u.y = p.y; u.moved = true; u.dug = false; ev.push({ t: 'leap', id: u.id, x: p.x, y: p.y }); arrive(s, u, ev); if (u.hp > 0) strike(s, u, v, ev, { mod: 5 }); }
  else if (id === 'toss') { const own = u.weapon; u.weapon = 'tossed'; strike(s, u, v, ev); u.weapon = own; }
  else if (id === 'quake') { ev.push({ t: 'quake', id: u.id }); for (const t of skillArea(s, u, id, x, y)) { const q = unitAt(s, t.x, t.y), o = tileAt(s, t.x, t.y); if (o.o && OBJ[o.o].hp) batter(s, t.x, t.y, 12, ev, u); else if (!o.o) put(s, ev, t.x, t.y, { o: 'rubble', g: false }); if (q && q.side !== u.side) zap(s, u, q, 6, 10, ev); } }
  else if (id === 'drag') { ev.push({ t: 'zap', from: u.id, to: v.id, colour: 0x8a93a8 }); hurt(s, v, 3, ev); const from = key(v.x, v.y); for (let i = 0; i < 4 && v.hp > 0 && dist(u, v) > 1; i++) { const a = v.x, b = v.y; push(s, v, Math.sign(u.x - v.x), Math.sign(u.y - v.y), v.heavy ? 2 : 1, ev, 0); if (v.x === a && v.y === b) break; } if (key(v.x, v.y) !== from) u.yank = is(u, 'reaver:hook') ? v.id : 0; }
  else if (id === 'smoke') { ev.push({ t: 'lob', id: u.id, x, y, colour: 0xb8b4c4 }); for (const t of skillArea(s, u, id, x, y)) put(s, ev, t.x, t.y, { smoke: 2 }); }
  else if (id === 'trap' || id === 'snare') { (s.traps ||= []).push({ x, y, side: u.side, kind: id }); ev.push({ t: 'mark', k: 't' + x + ',' + y, x, y, kind: id, side: u.side }); }
  else if (id === 'garrotte') { ev.push({ t: 'attack', id: u.id, to: v.id, shot: null, weapon: u.weapon, hit: true }); hurt(s, v, 4, ev); if (v.hp > 0 && (behind(u, v) || tileAt(s, u.x, u.y).g || s.r() < 0.6)) { if (v.boss) v.pinned = 1; else v.held = 1; ev.push({ t: 'say', id: v.id, text: v.boss ? 'Pinned' : 'Held!' }); } else if (v.hp > 0) ev.push({ t: 'say', id: v.id, text: 'Wriggled free' }); }
  else if (id === 'volley') { ev.push({ t: 'attack', id: u.id, x, y, shot: 'arrow', weapon: u.weapon, hit: true }); for (const t of skillArea(s, u, id, x, y)) { const q = unitAt(s, t.x, t.y); if (q) { if (s.r() < 0.75) zap(s, u, q, 5, 8, ev); else ev.push({ t: 'say', id: q.id, text: 'Miss' }); } } }
  else if (id === 'flare') { ev.push({ t: 'attack', id: u.id, x, y, shot: 'arrow', weapon: u.weapon, hit: true }); lay(s, x, y, burns(tileAt(s, x, y)) || 2, ev); }
  else if (id === 'ricochet') { strike(s, u, v, ev); const o = alive(s).filter((q) => q.side !== u.side && q !== v && dist(q, v) <= 3).sort((a, b) => reach(a, v) - reach(b, v))[0]; if (o && u.hp > 0) { ev.push({ t: 'zap', from: v.id, to: o.id, colour: 0xffe28a }); u.ammo++; strike(s, u, o, ev, { quiet: true, nocover: true, echo: true, scale: 0.75 }); } }
  else if (id === 'duel') { u.duel = v.id; ev.push({ t: 'say', id: v.id, text: 'Me?' }); }
  else if (id === 'lane') { u.lane = { dx, dy }; u.ap = 0; }
  else if (id === 'pierce') { const L = pierced(s, u, x, y).map((t) => unitAt(s, t.x, t.y)).filter((q) => q && q.side !== u.side); L.forEach((q, i) => { if (i) u.ammo++; if (u.hp > 0) strike(s, u, q, ev, { quiet: i > 0, scale: i ? 0.8 : 1 }); }); }
  else if (id === 'spot') { v.spotted = u.id; ev.push({ t: 'say', id: v.id, text: 'Spotted' }); }
  else if (id === 'breach') { ev.push({ t: 'attack', id: u.id, x, y, shot: 'pellets', weapon: u.weapon, hit: true }); const o = tileAt(s, x, y); if (o.o && OBJ[o.o].hp) batter(s, x, y, 36, ev, u); if (v) { zap(s, u, v, 8, 13, ev); push(s, v, dx, dy, 1, ev, 0); } }
  else if (id === 'charge') { (s.charges ||= []).push({ x, y, id: u.id }); ev.push({ t: 'mark', k: 'c' + x + ',' + y, x, y, kind: 'charge', side: u.side }); }
  else if (id === 'keg') put(s, ev, x, y, { o: 'barrel', g: false });
  else if (id === 'build') put(s, ev, x, y, { o: 'crate', g: false });
  else if (id === 'roll') {
    put(s, ev, x, y, { o: null }); let X = x, Y = y; for (let i = 0; i < 6; i++) { const a = X + dx, b = Y + dy; if (!inside(s, a, b)) break; const t = tileAt(s, a, b), w = unitAt(s, a, b); if (t.o === 'pit' || t.o === 'water') { X = a; Y = b; break; } if (w || (t.o && OBJ[t.o].block) || t.h > tileAt(s, X, Y).h) { X = a; Y = b; break; } X = a; Y = b; }
    ev.push({ t: 'roll', from: { x, y }, to: { x: X, y: Y } }); blast(s, X, Y, 8, 14, ev, 0xff7a2a);
  } else if (id === 'turret') { s.units.filter((q) => q.owner === u.id && q.kind === 'turret' && q.hp > 0).forEach((q) => hurt(s, q, 99, ev)); const p = addPet(s, u, 'turret', { x, y }); if (p) ev.push({ t: 'spawn', id: p.id }); }
  else if (id === 'flame') { u.ammo--; const L = skillArea(s, u, id, x, y); ev.push({ t: 'spray', id: u.id, tiles: L }); for (const t of L) { if (!sight(s, u, t) && dist(u, t) > 1) continue; const q = unitAt(s, t.x, t.y); if (q && q !== u) { zap(s, u, q, 4, 7, ev, { fire: true }); if (q.hp > 0) light(s, q, ev); } ignite(s, t.x, t.y, ev); } }
  else if (id === 'flamewall') for (const t of skillArea(s, u, id, x, y)) { if (!stormy(u) || s.r() < TUNE.storm) lay(s, t.x, t.y, 3, ev); }
  else if (id === 'freeze') { ev.push({ t: 'lob', id: u.id, x, y, colour: 0x9fe8ff }, { t: 'boom', x, y, colour: 0x9fe8ff, quiet: true }); for (const t of stormy(u) ? meteors(s, u, id, x, y).map(([X, Y]) => ({ x: X, y: Y })) : skillArea(s, u, id, x, y)) { const o = tileAt(s, t.x, t.y), q = unitAt(s, t.x, t.y); if (o.fire || o.o === 'water') put(s, ev, t.x, t.y, { fire: 0, ...(o.o === 'water' ? { o: 'ice' } : {}) }); if (!q) continue; if (q.burn) { q.burn = 0; ev.push({ t: 'burn', id: q.id, on: false }); } if (q.side !== u.side) { zap(s, u, q, 3, 5, ev); if (q.hp > 0) { q.slow = 1; ev.push({ t: 'say', id: q.id, text: 'Slowed' }); } } } }
  else if (id === 'icewall') { for (const t of skillArea(s, u, id, x, y)) { const o = tileAt(s, t.x, t.y); if (!unitAt(s, t.x, t.y) && (!o.o || o.o === 'water' || o.o === 'rubble')) put(s, ev, t.x, t.y, { o: 'iceblock', g: false, fire: 0 }); } }
  else if (id === 'chain') {
    const hit = [v], jump = (from, scale) => { const o = alive(s).filter((q) => q.side !== u.side && !hit.includes(q) && dist(q, from) <= (stormy(u) ? 5 : 3)).sort((a, b) => reach(a, from) - reach(b, from))[0]; if (!o) return; hit.push(o); ev.push({ t: 'zap', from: from.id, to: o.id, colour: 0xffe84a }); zap(s, u, o, Math.round(7 * scale), Math.round(11 * scale), ev); return o; };
    ev.push({ t: 'zap', from: u.id, to: v.id, colour: 0xffe84a }); zap(s, u, v, 7, 11, ev); const b = jump(v, 0.7); if (b) jump(b, 0.5);
    const pool = new Set(), q = hit.filter((w) => tileAt(s, w.x, w.y).o === 'water').map((w) => [w.x, w.y]); while (q.length) { const [a, c] = q.pop(); if (pool.has(key(a, c))) continue; pool.add(key(a, c)); for (const [e, g] of DIR4) if (inside(s, a + e, c + g) && tileAt(s, a + e, c + g).o === 'water') q.push([a + e, c + g]); } for (const w of alive(s)) if (pool.has(key(w.x, w.y)) && !hit.includes(w)) { ev.push({ t: 'say', id: w.id, text: 'Bzzt' }); zap(s, u, w, 7, 11, ev); }
  } else if (id === 'raise' || id === 'lower') { const t = tileAt(s, x, y); put(s, ev, x, y, { h: t.h + (id === 'raise' ? 1 : -1) }); if (v && id === 'lower') { hurt(s, v, 4, ev); knock(s, v, 1, ev); } }
  else if (id === 'boulder') { if (stormy(u)) for (const t of skillArea(s, u, id, x, y)) { const q = unitAt(s, t.x, t.y); if ((t.x !== x || t.y !== y) && q && q.kind !== 'vanguard' && s.r() < TUNE.storm) zap(s, u, q, 4, 7, ev); } ev.push({ t: 'lob', id: u.id, x, y, colour: 0xb9b2a8 }); const t = tileAt(s, x, y); if (v) { zap(s, u, v, 6, 10, ev); if (!t.o) put(s, ev, x, y, { o: 'rubble', g: false }); } else if (t.o && OBJ[t.o].hp) batter(s, x, y, 14, ev, u); else if (!t.o || t.o === 'rubble' || t.o === 'water' || t.o === 'pit') put(s, ev, x, y, { o: t.o === 'water' || t.o === 'pit' ? 'rubble' : 'rock', g: false }); }
  else if (id === 'massheal') { for (const q of alive(s, u.side)) if (q !== u && dist(q, u) <= 3) heal(s, q, 8, ev); }
  else if (id === 'revive') { const q = s.units.find((w) => w.hp <= 0 && w.side === u.side && !w.pet && w.x === x && w.y === y), p = [[0, 0], ...RING].map(([a, b]) => ({ x: x + a, y: y + b })).find((t) => inside(s, t.x, t.y) && walkable(tileAt(s, t.x, t.y)) && !bad(tileAt(s, t.x, t.y)) && !unitAt(s, t.x, t.y)); if (p) { u.spent = true; Object.assign(q, { hp: Math.round(q.max * 0.4), x: p.x, y: p.y, burn: 0, poison: 0, pinned: 0, held: 0, slow: 0, ap: 0 }); ev.push({ t: 'revive', id: q.id, hp: q.hp }); } }
  else if (id === 'bless') { v.extra += 2; ev.push({ t: 'say', id: v.id, text: '+2 AP' }); }
  else if (id === 'smite') { ev.push({ t: 'zap', from: u.id, to: v.id, colour: 0xfff0a0 }); const n = ['skeleton', 'bonebow', 'zombie', 'hag'].includes(v.kind) ? 2 : 1; zap(s, u, v, 6 * n, 10 * n, ev); if (v.hp > 0 && (v.block || v.regen || v.watch || v.defend != null || v.ward || v.retal || v.slip || v.quick || v.guardian || v.dug)) { Object.assign(v, { block: false, guard: false, regen: 0, watch: false, defend: null, ward: 0, retal: false, slip: false, quick: false, guardian: false, dug: false }); ev.push({ t: 'say', id: v.id, text: 'Stripped' }); } }
  else if (id === 'throw') {
    const own = u.weapon; u.weapon = 'thrown'; strike(s, u, v, ev); u.weapon = own; u.unarmed = true;
    // it lands beside them, or where they were
    const free = [[x, y], ...RING.map(([a, b]) => [x + a, y + b])].filter(([X, Y]) => inside(s, X, Y) && walkable(tileAt(s, X, Y)) && !bad(tileAt(s, X, Y)) && !unitAt(s, X, Y)).sort((a, b) => stand(tileAt(s, ...a)) - stand(tileAt(s, ...b)))[0] || [x, y];
    (s.drops ||= []).push({ id: u.id, x: free[0], y: free[1] }); ev.push({ t: 'drop', id: u.id, x: free[0], y: free[1] });
  } else if (id === 'hurl') { ev.push({ t: 'lob', id: u.id, x, y, colour: 0xb9b2a8 }); const own = u.weapon; u.weapon = 'hurled'; strike(s, u, v, ev, { quiet: true }); u.weapon = own; const q = tileAt(s, x, y); if (!q.o) put(s, ev, x, y, { o: 'rubble', g: false }); }
  else if (id === 'pin') { const hp = v.hp; if (strike(s, u, v, ev, { scale: 0.7, mod: 5 }) && v.hp > 0 && v.hp < hp) { v.pinned = 1; ev.push({ t: 'say', id: v.id, text: 'Pinned' }); } }
  else if (id === 'fan') { for (let i = 0; i < 3 && v.hp > 0; i++) strike(s, u, v, ev, { mod: -20, scale: 0.85 }); }
  else if (id === 'steady') strike(s, u, v, ev, { sure: true });
  else if (id === 'grenade') {
    let X = x, Y = y; if (u.fuse && tr(u, 'sapper') && s.r() < TUNE.fuseMiss) { const [a, b] = RING[Math.floor(s.r() * 8)]; if (inside(s, x + a, y + b)) { X = x + a; Y = y + b; ev.push({ t: 'say', id: u.id, text: 'Short fuse!' }); } }
    ev.push({ t: 'lob', id: u.id, x: X, y: Y, colour: 0x3a4a2a }); blast(s, X, Y, 7, 12, ev, 0xffa040, u); if (tr(u, 'sapper') && u.fuse && squadHas(s, u, 'mage')) lay(s, X, Y, 2, ev);
  }
  else if (id === 'fireball') { ev.push({ t: 'lob', id: u.id, x, y, colour: 0xff6a20 }); blast(s, x, y, 7, 11, ev, 0xff5a20, null, stormy(u) ? meteors(s, u, id, x, y) : null); }
  else if (id === 'dash') { u.x = x; u.y = y; ev.push({ t: 'leap', id: u.id, x, y }); arrive(s, u, ev); }
  else if (id === 'mend') {
    const gift = martyr(u, v); heal(s, v, 8 + Math.floor(s.r() * 6) + (gift ? TUNE.martyr : 0), ev);
    if (gift) { u.gave = true; u.hp -= TUNE.martyrCost; ev.push({ t: 'hurt', id: u.id, n: TUNE.martyrCost, hp: u.hp }, { t: 'say', id: u.id, text: 'Martyr' }); if (v.kind === 'reaver') { v.extra += 1; ev.push({ t: 'say', id: v.id, text: '+1 AP' }); } }
  }
  checkOver(s);
  return ev;
}

// ---------- the computer's turn (also used by "Auto" and by the simulator) ----------
// One action at a time: call until it returns [].
export function aiStep(s, u) {
  if (s.over || u.hp <= 0 || u.ap <= 0) return [];
  const dared = u.taunt && byId(s, u.taunt).hp > 0 ? byId(s, u.taunt) : null, foes = dared ? [dared] : alive(s).filter((v) => v.side !== u.side), w = WEAPONS[u.weapon], here = tileAt(s, u.x, u.y); if (!foes.length) return [];
  const mates = alive(s, u.side).filter((m) => m !== u), P = u.rooted ? new Map([[key(u.x, u.y), { x: u.x, y: u.y, cost: 0, from: null }]]) : paths(s, u);
  if (u.burn) {   // a dip if it's close, otherwise roll
    if (!u.rooted) { let wet = null; for (const n of P.values()) if (n.from && tileAt(s, n.x, n.y).o === 'water' && !unitAt(s, n.x, n.y) && moveCost(n) <= 2 && (!wet || n.cost < wet.cost)) wet = n; if (wet && u.ap < 5) return move(s, u, wet.x, wet.y); }
    if (u.ap >= 2 && !here.fire) return douse(s, u);
  }
  if (w.ammo && !u.ammo && !atGun(s, u)) { const e = reload(s, u); if (e.length) return e; }
  if (u.unarmed) {   // fetch the spear
    const d = s.drops.find((q) => q.id === u.id), n = d && P.get(key(d.x, d.y)); if (n && n.from && !unitAt(s, d.x, d.y)) return move(s, u, d.x, d.y);
    const goal = d && walkMap(s, u, [d]); let to = null, val = goal ? goal.get(key(u.x, u.y)) ?? 999 : 0; if (goal) for (const n of P.values()) { const q = goal.get(key(n.x, n.y)) ?? 999; if (n.from && !unitAt(s, n.x, n.y) && !bad(tileAt(s, n.x, n.y)) && q < val - 0.5) { val = q; to = n; } } if (to) return move(s, u, to.x, to.y);
  }
  const idea = think(s, u, dared), hold = w.none ? w.range : 0;
  if (w.none && !idea && !u.rooted) {   // no normal attack: get next to someone with enough left to do something
    let to = null, val = 1e9; for (const n of P.values()) { const t = tileAt(s, n.x, n.y); if ((n.from && (unitAt(s, n.x, n.y) || bad(t))) || t.o === 'water' || u.ap - moveCost(n) < Math.max(w.ap, 2)) continue; const v = foes.find((f) => dist(f, n) <= hold && level(s, f, n)); if (v && n.cost < val) { val = n.cost; to = n; } }
    if (to && to.from) return move(s, u, to.x, to.y);
  }
  // a barrel with their people round it and none of ours
  if (w.shot && u.ap >= w.ap) for (const v of foes) for (const [dx, dy] of DIR8) { const x = v.x + dx, y = v.y + dy; if (inside(s, x, y) && tileAt(s, x, y).o === 'barrel' && canBreak(s, u, x, y) && ![u, ...mates].some((m) => dist(m, { x, y }) <= 1)) return breakIt(s, u, x, y); }
  // where to stand, and whom to hit from there
  let best = null; const gun = gunner(u), loaded = w.ammo && !u.ammo ? null : u;
  for (const n of P.values()) {
    const who = unitAt(s, n.x, n.y), t = tileAt(s, n.x, n.y); if ((who && who !== u) || t.o === 'water' || (n.from && bad(t))) continue;
    const left = u.ap - moveCost(n), exposed = n.from || best === null ? foes.reduce((q, f) => q + (WEAPONS[f.weapon].shot ? 2 - cover(s, f, n) : 0), 0) : 0;
    for (const as of [loaded, t.o === 'ballista' ? gun : null]) {
      if (!as) continue; const W = WEAPONS[as.weapon]; if (left < W.ap) continue;
      for (const v of foes) {
        if (!canHit(s, as, v, n)) continue;
        const o = odds(s, as, v, {}, n), dmg = (o.lo + o.hi) / 2;
        let score = (o.hit / 100) * dmg * Math.min(3, Math.floor(left / W.ap)) + (dmg >= v.hp ? 8 : 0) + (o.hit / 100) * (20 / (v.hp + 4)) - moveCost(n) * 0.2 - exposed * 0.35;
        if (W.shot) { score += stand(t) * 0.8; if (foes.some((f) => dist(f, n) <= 1)) score -= 3; }
        if (t.g || t.o === 'oil') score -= 0.5;
        if (!best || score > best.score) best = { score, n, v, gun: as === gun };
      }
    }
  }
  if (idea && idea.rate > (best ? worthOf(s, best.gun ? gun : u, best.v, best.n) / (WEAPONS[best.gun ? 'ballista' : u.weapon].ap + moveCost(best.n) * 0.5) : 0) * 1.05) return useSkill(s, u, idea.id, idea.x, idea.y);
  if (!best && u.skills.includes('dash') && skillReady(u, 'dash')) { const t = skillTargets(s, u, 'dash').filter((t) => foes.some((v) => u.ap - 1 >= w.ap && canHit(s, u, v, t))).sort((a, b) => foes.some((v) => behind(b, v) && dist(b, v) <= 1) - foes.some((v) => behind(a, v) && dist(a, v) <= 1))[0]; if (t) return useSkill(s, u, 'dash', t.x, t.y); }
  // the last bit of AP: is a stance worth more than one more swing?
  const st = STANCES[u.stance], guard = { slip: 8, ward: 6.5, guardian: 6.5, quick: 6, retal: 5, dug: 3 }[u.stance] || 0;
  if (guard && stanceReady(s, u) && u.ap - w.ap < st.ap && foes.some((f) => reach(f, u) <= (WEAPONS[f.weapon].shot ? 7 : 5)) && guard > (best ? worthOf(s, best.gun ? gun : u, best.v, best.n) : 0) && !(idea && idea.gain > guard)) return overwatch(s, u);
  // someone up on something: often better to take it out from under them than to swing at them
  let prop = null; for (const v of foes) {
    const t = tileAt(s, v.x, v.y), L = t.o ? OBJ[t.o].top || 0 : 0; if (L < 1 || !canBreak(s, u, v.x, v.y)) continue;
    const gain = (L * 3 + (v.down ? 0 : TUNE.wind[L > 1 ? 1 : 0] * 1.3) + (WEAPONS[v.weapon].shot ? L * 1.2 : 0)) * Math.min(1, (w.dmg[0] + w.dmg[1]) / 2 * crush(w) / (t.hp ?? OBJ[t.o].hp)); if (!prop || gain > prop.gain) prop = { v, gain };
  }
  if (prop && prop.gain > (best ? worthOf(s, best.gun ? gun : u, best.v, best.n) : 0)) return breakIt(s, u, prop.v.x, prop.v.y);
  if (best) { if (best.n.x !== u.x || best.n.y !== u.y) return move(s, u, best.n.x, best.n.y); return best.gun ? fireGun(s, u, best.v) : attack(s, u, best.v); }
  // odd jobs: things whose use comes later
  const nearest = foes.slice().sort((a, b) => reach(a, u) - reach(b, u))[0], job = (id, score) => { if (!u.skills.includes(id)) return null; let q = null, top = 0; for (const t of skillTargets(s, u, id)) { const n = score(t); if (n > top) { top = n; q = t; } } return q && useSkill(s, u, id, q.x, q.y); };
  const danger = (t) => alive(s).reduce((n, v) => n + (dist(v, t) <= 1 ? (v.side === u.side ? -2 : 1) : 0), 0);
  for (const [id, f] of [['turret', (t) => (reach(nearest, u) < 9 && !s.units.some((q) => q.owner === u.id && q.hp > 0 && q.kind === 'turret') ? 20 - reach(t, nearest) : 0)], ['charge', danger], ['trap', (t) => (reach(nearest, u) < 9 && !(s.traps || []).some((q) => dist(q, t) < 1) ? 12 - reach(t, nearest) : 0)], ['snare', (t) => (reach(nearest, u) < 9 && !(s.traps || []).some((q) => dist(q, t) < 1) ? 12 - reach(t, nearest) : 0)]]) { const e = job(id, f); if (e && e.length) return e; }
  // nothing in reach: close the distance on foot, stopping behind something if it costs little
  if (!u.rooted) {
    const goal = walkMap(s, u, foes), now = goal.get(key(u.x, u.y)) ?? 999; let to = null, val = now - 0.5;
    for (const n of P.values()) {
      const t = tileAt(s, n.x, n.y); if (!n.from || unitAt(s, n.x, n.y) || bad(t)) continue;
      const d = (goal.get(key(n.x, n.y)) ?? 999) + n.cost * 0.01 + (t.o === 'water' ? 1.5 : 0) - (foes.some((f) => WEAPONS[f.weapon].shot && cover(s, f, n)) ? 1.2 : 0) - (w.shot ? stand(t) * 0.4 : 0);
      // the fragile ones don't run ahead of their friends into a crowd
      const lonely = !w.shot && (u.max < 36 || u.kind === 'rogue') && mates.length ? Math.min(5, Math.max(0, foes.filter((f) => dist(f, n) <= 5).length - mates.filter((m) => dist(m, n) <= 3).length) * 1.6) : 0;
      if (d + lonely < val) { val = d + lonely; to = n; }
    }
    if (to) return move(s, u, to.x, to.y);
  }
  if (u.skills.includes('bunker') && skillReady(u, 'bunker') && reach(nearest, u) < 7) return useSkill(s, u, 'bunker', u.x + (nearest.x >= u.x ? (u.x < s.W - 1 ? 1 : -1) : (u.x ? -1 : 1)), u.y + (nearest.y >= u.y ? (u.y < s.D - 1 ? 1 : -1) : (u.y ? -1 : 1)));
  if (u.skills.includes('lane') && skillReady(u, 'lane')) { const a = nearest.x - u.x, b = nearest.y - u.y, m = Math.max(Math.abs(a), Math.abs(b)), X = u.x + Math.round(a / m), Y = u.y + Math.round(b / m); return useSkill(s, u, 'lane', X, Y); }
  return overwatch(s, u);
}
// how good things look for one side: health, who's standing, and what's about to happen to them
function outlook(s, side) {
  let n = 0; for (const u of s.units) { if (u.hp <= 0) continue; const t = tileAt(s, u.x, u.y); let v = u.hp + (u.pet ? 5 : 14) - u.burn * 2.4 - u.poison * 3 - (u.pinned ? (WEAPONS[u.weapon].shot ? 1 : 3) : 0) - (u.held ? 9 : 0) - u.down * 1.3 - (u.slow ? 4 : 0) + u.extra * 1.6 - (u.taunt ? 2.5 : 0) - (u.spotted ? 3 : 0) - (u.unarmed ? 6 : 0) + (u.block && u.guard ? 2 : 0) - (t.fire && !u.burn ? 5 : 0) - (t.o === 'pit' ? 4 : 0) + (u.duel ? 2 : 0) + (WEAPONS[u.weapon].shot ? stand(t) * 1.2 : 0) + (u.mpMax ? u.mp * 0.9 : 0); n += u.side === side ? v : -v; } return n;
}
const steady = () => 0.5;
export const clone = (s) => ({ ...s, r: steady, ev: [], map: s.map.map((t) => ({ ...t })), units: s.units.map((u) => ({ ...u, cds: { ...u.cds } })), order: s.order.slice(), traps: (s.traps || []).slice(), charges: (s.charges || []).slice(), drops: (s.drops || []).slice() });
// expected use of a plain attack, on the same scale
function worthOf(s, u, v, n) { const o = odds(s, u, v, {}, n), d = Math.min(v.hp, (o.lo + o.hi) / 2 * (WEAPONS[u.weapon].twin ? 1.8 : 1) * (1 + o.crit * 0.006)); return o.hit / 100 * (d + ((o.lo + o.hi) / 2 >= v.hp ? 14 : 0)); }
const LATER = ['dash', 'trap', 'snare', 'charge', 'turret', 'build', 'keg', 'smoke', 'bunker', 'lane', 'icewall'];
// try every special move on a copy of the board and keep the best, by gain per AP
function think(s, u, dared) {
  let best = null; const base = outlook(s, u.side), others = alive(s);
  for (const id of u.skills) {
    if (LATER.includes(id) || !skillReady(u, id)) continue; const k = SKILLS[id]; let T = skillTargets(s, u, id);
    if (k.on === 'tile') { T = T.map((t) => ({ t, d: Math.min(...others.filter((v) => v.side !== u.side || id === 'raise').map((v) => dist(v, t))) })).filter((q) => q.d <= (id === 'raise' || id === 'lower' || id === 'boulder' || id === 'flare' ? 0 : 1)).map((q) => q.t); if (T.length > 26) T = T.filter((_, i) => i % Math.ceil(T.length / 26) === 0); }
    for (const t of T) {
      if (dared && !skillArea(s, u, id, t.x, t.y).some((q) => q.x === dared.x && q.y === dared.y)) continue;
      const c = clone(s); useSkill(c, byId(c, u.id), id, t.x, t.y); const gain = outlook(c, u.side) - base; if (gain < 1.5) continue; const rate = gain / apOf(u, id); if (!best || rate > best.rate) best = { id, x: t.x, y: t.y, rate, gain };
    }
  }
  return best;
}
// walking cost from every tile to the nearest target
function walkMap(s, u, foes) {
  const d = new Map(), q = []; foes.forEach((f) => { d.set(key(f.x, f.y), 0); q.push({ x: f.x, y: f.y, c: 0 }); });
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (q[i].c < q[bi].c) bi = i; const n = q.splice(bi, 1)[0]; if (d.get(key(n.x, n.y)) < n.c) continue;
    for (const [dx, dy] of DIR4) {
      const x = n.x + dx, y = n.y + dy; if (!inside(s, x, y) || !walkable(tileAt(s, x, y)) || bad(tileAt(s, x, y)) && !(x === u.x && y === u.y)) continue;
      const step = stepCost(s, null, x, y, n.x, n.y), c = n.c + (step === Infinity ? (n.c === 0 ? 3 : Infinity) : step); if (c === Infinity || (d.get(key(x, y)) ?? Infinity) <= c) continue;
      d.set(key(x, y), c); q.push({ x, y, c });
    }
  }
  return d;
}

// ---------- a match between two people ----------
// Each round has up to four turns: see sequence(). Everything a player does is a small plain object put through act(), so another phone can
// repeat it exactly; the dice live in s.rs so they travel with the board.
const SECOND_CUT = 3;   // AP the second player loses in round one. Without it they win 59% (test/versus.mjs)
function dice(s, n) { s.rs = n | 0; s.r = () => { s.rs = (s.rs + 0x6D2B79F5) | 0; let t = Math.imul(s.rs ^ (s.rs >>> 15), 1 | s.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// A and B: { squad: [kinds], form }. A starts at the bottom ('hero'), B at the top ('foe'), each seeing their own side nearest.
export function newMatch(seed, A, B) {
  const s = newFight(seed, A.squad, 1, A.form), x0 = Math.floor(s.r() * (s.W - FORM + 1)); s.units = s.units.filter((u) => u.side === 'hero' && !u.pet);
  for (let y = 0; y < FORM; y++) for (let x = 0; x < FORM; x++) Object.assign(tileAt(s, x0 + x, y), { h: 0, o: null, g: false });
  B.squad.forEach((k, i) => { const c = CLASSES[k], [fx, fy] = B.form[k], u = unit(100 + i, 'foe', k, c, { x: x0 + FORM - 1 - fx, y: FORM - 1 - fy }, c.hp); s.units.push(u); equip(s, u, loadoutsOf(k)[0].id); });
  s.units = s.units.filter((u) => !u.pet); Object.assign(s, { versus: true, order: [], turn: -1, round: 0, turns: 0, side: null, first: seed & 1 ? 'hero' : 'foe', band: '' }); dice(s, seed ^ 0x2f6e2b1); return s;
}
// Each player's five speed numbers for this match, 1 to 20. They come from the map's seed, so nobody can roll twice.
export function rolls(s, side) { const r = rng((s.seed ^ (side === 'hero' ? 0x51ed27 : 0x2c9f13)) >>> 0); for (let i = 0; i < 3; i++) r(); return Array.from({ length: 5 }, () => 1 + Math.floor(r() * 20)).sort((a, b) => a - b); }
// quickest classes on the lowest numbers, middle number binned: a fair start, and what you get if yours don't add up
export function dealt(s, side) { const l = rolls(s, side); l.splice(2, 1); return Object.fromEntries(s.units.filter((u) => u.side === side && !u.pet).sort((a, b) => b.init - a.init || a.id - b.id).map((u, i) => [u.kind, l[i]])); }
function checked(s, side, n) {
  const left = rolls(s, side), kinds = s.units.filter((u) => u.side === side && !u.pet).map((u) => u.kind);
  return n && kinds.every((k) => { const i = left.indexOf(n[k]); if (i < 0) return false; left.splice(i, 1); return true; }) ? n : dealt(s, side);
}
// The order for the whole match. The split is the average of all eight numbers; the higher total goes first (dice if level).
// Turns: first player's units under the split, second player's, then each one's units on or over it. The first player's lowest always opens.
// nums: { hero: [four speed numbers], foe: [...] }. coin() settles a level total.
export function timeline(nums, coin = () => 0) {
  const total = (l) => l.reduce((a, b) => a + b, 0), h = total(nums.hero), f = total(nums.foe), cut = (h + f) / 8, first = h === f ? (coin() < 0.5 ? 'hero' : 'foe') : h > f ? 'hero' : 'foe', low = Math.min(...nums[first]);
  return { cut, first, late: (side, n) => !(n < cut || (side === first && n === low)) };
}
export function sequence(s, nums) {
  const got = {}; for (const side of ['hero', 'foe']) { const n = checked(s, side, nums[side]); got[side] = s.units.filter((q) => q.side === side && !q.pet).map((u) => (u.num = n[u.kind])); }
  const T = timeline(got, () => s.r()); s.cut = T.cut; s.first = T.first;
  for (const u of s.units.filter((q) => !q.pet)) u.late = T.late(u.side, u.num); for (const u of s.units.filter((q) => q.pet)) u.late = !!byId(s, u.owner)?.late;
}
export const slotSide = (s, i) => (i % 2 ? (s.first === 'hero' ? 'foe' : 'hero') : s.first);
// everyone who acts in turn i (0 to 3) of a round
export const slotUnits = (s, i) => s.units.filter((u) => u.side === slotSide(s, i) && !!u.late === i > 1);
// can this one act now, as far as whose turn it is goes?
export const isUp = (s, u) => !s.versus || (u.side === s.side && !!u.late === s.slot > 1);
// both sides' kits are in: hand them out, work out the order and start the first turn.
// kits: { hero: { kind: kit id, n: { kind: speed number } }, foe: the same }
export function openMatch(s, kits) { for (const u of s.units.filter((q) => !q.pet)) equip(s, u, (kits[u.side] || {})[u.kind]); s.order = []; sequence(s, { hero: kits.hero?.n, foe: kits.foe?.n }); s.slot = 3; return nextSlot(s); }
// On to the next turn that has anyone left to take it. s.turns counts each time the board changes hands.
function nextSlot(s) {
  const ev = s.ev = [];
  for (let i = 0; i < 9 && !checkOver(s); i++) {
    if (s.side) for (const u of slotUnits(s, s.slot)) { u.taunt = null; settle(u); }
    s.slot = (s.slot + 1) % 4; const side = slotSide(s, s.slot); if (side !== s.side) s.turns++; s.side = side;
    if (s.slot === 0) { s.round++; if (s.round > 1) spreadFire(s, ev); }
    for (const u of slotUnits(s, s.slot)) { if (checkOver(s)) break; begin(s, u); }
    if (slotUnits(s, s.slot).some((u) => u.hp > 0)) break;
  }
  return ev;
}
export function act(s, op) {
  if (s.over) return []; if (op.k === 'end') return nextSlot(s); const ev = doOp(s, op);
  if (s.versus && !s.over && ev.length && !slotUnits(s, s.slot).some((u) => u.hp > 0)) { const more = nextSlot(s); return [...ev, ...more]; }   // the last of them fell mid-turn
  return ev;
}
function doOp(s, op) {
  const u = byId(s, op.u), v = op.v == null ? null : byId(s, op.v); if (!u || u.hp <= 0 || !isUp(s, u) || (op.v != null && !v)) return [];
  switch (op.k) {
    case 'move': return move(s, u, op.x, op.y);
    case 'engage': return engage(s, u, v, op.aim || undefined);
    case 'break': return breakIt(s, u, op.x, op.y);
    case 'gun': return fireGun(s, u, v);
    case 'douse': return douse(s, u);
    case 'reload': return reload(s, u);
    case 'stance': return overwatch(s, u);
    case 'skill': return u.skills.includes(op.id) ? useSkill(s, u, op.id, op.x, op.y) : [];
    default: return [];
  }
}
// the whole board as something small enough to send: only what differs from plain
const PLAIN = () => unit(0, 'hero', '', { name: '', init: 0, armour: 0, weapon: 'sword', move: 1 }, { x: 0, y: 0 }, 0);
const KEEP = ['W', 'D', 'seed', 'depth', 'biome', 'theme', 'bonus', 'rows', 'versus', 'round', 'turns', 'side', 'first', 'slot', 'cut', 'over', 'rs', 'start', 'charges', 'traps', 'drops'];
export function pack(s) {
  const o = {}, P = PLAIN(); for (const k of KEEP) if (s[k] != null && !(Array.isArray(s[k]) && !s[k].length)) o[k] = s[k];
  o.map = s.map.map((t) => { const a = [t.h, t.o || 0, t.g ? 1 : 0, t.fire || 0, t.smoke || 0, t.ash ? 1 : 0, t.hp ?? -1]; if (a[6] === -1) a.pop(); while (a.length && !a[a.length - 1]) a.pop(); return a.length ? a : 0; });
  o.units = s.units.map((u) => { const q = {}; for (const k of [...Object.keys(P), 'look', 'stance', 'loadout', 'pet', 'owner', 'fixed', 'rooted', 'num', 'late']) if (u[k] !== undefined && JSON.stringify(u[k]) !== JSON.stringify(P[k]) && !(P[k] === undefined && !u[k])) q[k] = u[k]; return q; });
  return JSON.stringify(o);
}
export function unpack(text) {
  const o = JSON.parse(text), s = { ...o, over: o.over || null, order: [], turn: -1, ev: [], charges: o.charges || [], traps: o.traps || [], drops: o.drops || [] };
  s.map = o.map.map((a) => { const [h = 0, k = 0, g = 0, fire = 0, smoke = 0, ash = 0, hp] = a || []; const t = { h, o: k || null, g: !!g, fire, smoke, ash: !!ash }; if (hp != null) t.hp = hp; return t; });
  s.units = o.units.map((q) => ({ ...PLAIN(), look: q.kind, ...q })); dice(s, o.rs || 0); return s;
}
export function sum(s) { const t = pack(s); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
