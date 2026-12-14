'use strict';
// Lanternfall Tactics data: terrain, four hero classes, enemy kinds, three missions.
// Original names and art direction: a lantern-lit river valley at dusk, held by
// four wardens against the Ashen Host.

const COLS = 12, ROWS = 9, TILE = 66, BX = 18, BY = 86;
const PANEL_X = 826, PANEL_W = 436;

// Terrain keyed by map character. cost = movement points to enter (99 = impassable),
// def = damage soaked, evade = hit-chance penalty for attackers shooting into it.
const TERRAIN = {
  '.': { name: 'Ember Grass', cost: 1, def: 0, evade: 0 },
  'F': { name: 'Lantern Pines', cost: 2, def: 2, evade: 20 },
  'H': { name: 'High Ground', cost: 2, def: 1, evade: 10 },
  '~': { name: 'River', cost: 99, def: 0, evade: 0 },
  '=': { name: 'Stone Bridge', cost: 1, def: 0, evade: 0 },
  'S': { name: 'Shrine Lantern', cost: 1, def: 1, evade: 0, heal: 4 },
  '#': { name: 'Cinder Rock', cost: 99, def: 0, evade: 0 },
};

const HERO_CLASSES = {
  warden: { title: 'Ember Warden', name: 'Bram', hp: 34, atk: 11, def: 5, move: 4, range: [1, 1], spd: 5,
    color: '#e8873a', dark: '#8a4a16', weapon: 'shield-maul',
    ability: { name: 'Shield Slam', cd: 3, range: [1, 1], desc: 'Heavy blow: +6 dmg, stuns the target for a turn.' },
    blurb: 'Front line. Soaks hits, holds the bridge.' },
  archer: { title: 'Lantern Archer', name: 'Sella', hp: 22, atk: 10, def: 2, move: 5, range: [2, 3], spd: 8,
    color: '#ffd166', dark: '#9a7414', weapon: 'lantern bow',
    ability: { name: 'Piercing Volley', cd: 3, range: [2, 4], desc: 'Arrows rain in a cross: 8 dmg to the tile and neighbours.' },
    blurb: 'Range 2-3. Deadly from high ground.' },
  alchemist: { title: 'Mist Alchemist', name: 'Odile', hp: 24, atk: 9, def: 3, move: 5, range: [1, 2], spd: 6,
    color: '#7fe0c3', dark: '#1f7a5e', weapon: 'mist flask',
    ability: { name: 'Lantern Mend', cd: 2, range: [0, 3], desc: 'Restore 14 HP to an ally within 3 tiles.' },
    blurb: 'Healer with a flask that bites back.' },
  duelist: { title: 'Gale Duelist', name: 'Rin', hp: 26, atk: 12, def: 3, move: 6, range: [1, 1], spd: 10,
    color: '#8ecbff', dark: '#2b5f8a', weapon: 'twin gale blades',
    ability: { name: 'Gale Rush', cd: 3, range: [1, 2], desc: 'Dash strike at range 2: +4 dmg, no counterattack.' },
    blurb: 'Fastest feet in the valley. Finishes runners.' },
};

const ENEMY_KINDS = {
  imp:    { title: 'Cinder Imp', hp: 16, atk: 8, def: 1, move: 5, range: [1, 1], spd: 9, color: '#ff7a5c', dark: '#8a2c16' },
  brute:  { title: 'Ash Brute', hp: 34, atk: 13, def: 4, move: 3, range: [1, 1], spd: 3, color: '#c65b4e', dark: '#5e211a' },
  sniper: { title: 'Gloom Sniper', hp: 18, atk: 10, def: 1, move: 4, range: [2, 3], spd: 7, color: '#b48ce8', dark: '#4a2b7a' },
  hexer:  { title: 'Smoke Hexer', hp: 20, atk: 11, def: 2, move: 4, range: [1, 2], spd: 6, color: '#e86aa8', dark: '#7a2450' },
  tyrant: { title: 'Pyre Tyrant', hp: 58, atk: 16, def: 6, move: 4, range: [1, 2], spd: 6, color: '#ff4d4d', dark: '#6e0f0f', boss: true },
};

const MISSIONS = [
  {
    name: 'Mission 1 · The Ember Ford',
    objective: 'Defeat the Ashen raiders — hold the bridge!',
    intro: 'Raiders cross the ford at dusk. The bridge is a chokepoint: Bram holds it, Sella shoots over it.',
    map: [
      '....FF~~.FF.',
      '.FF....~....',
      '....F..~.H..',
      '..H....~..F.',
      '....S..=....',
      '.F.....~..H.',
      '....H..~....',
      '..FF...~.FF.',
      '....F..~....',
    ],
    heroes: [['warden', 5, 4], ['archer', 3, 3], ['alchemist', 3, 5], ['duelist', 4, 6]],
    enemies: [['imp', 9, 3], ['imp', 10, 5], ['brute', 9, 4], ['sniper', 10, 2], ['imp', 8, 6]],
  },
  {
    name: 'Mission 2 · Pines of the Shrine',
    objective: 'Defeat all foes — shrine lanterns heal 4 HP/turn.',
    intro: 'The shrine pines give cover (+2 DEF, 20 evade). Hexers strike at range 2 — do not cluster.',
    map: [
      '.FF...##..F.',
      'F..F..##.FF.',
      '...FF.S...F.',
      '.H..F....H..',
      '..F...FF....',
      '....F..F..F.',
      '.FF...S..FF.',
      'F...H....F..',
      '..FF....FF..',
    ],
    heroes: [['warden', 2, 4], ['archer', 1, 3], ['alchemist', 1, 5], ['duelist', 3, 6]],
    enemies: [['imp', 9, 2], ['hexer', 10, 4], ['brute', 8, 5], ['sniper', 10, 1], ['imp', 9, 7], ['hexer', 8, 3]],
  },
  {
    name: 'Mission 3 · The Pyre Tyrant',
    objective: 'Slay the Pyre Tyrant and his guard!',
    intro: 'The Tyrant breathes fire at range 2 and hits like a falling roof. Stun him, volley him, finish him.',
    map: [
      '..H..~~..H..',
      '.F...~~...F.',
      '....F~~F....',
      '.FF..==..FF.',
      '..H..SS..H..',
      '....F..F....',
      '.F..####..F.',
      '..H......H..',
      '....F..F....',
    ],
    heroes: [['warden', 4, 7], ['archer', 3, 8], ['alchemist', 5, 8], ['duelist', 6, 7]],
    enemies: [['tyrant', 6, 2], ['brute', 4, 3], ['brute', 8, 3], ['sniper', 2, 1], ['sniper', 9, 1], ['hexer', 6, 4], ['imp', 3, 5]],
  },
];

function makeUnit(side, kind, x, y, level) {
  const base = side === 'hero' ? HERO_CLASSES[kind] : ENEMY_KINDS[kind];
  const lv = level || 1, bonus = (lv - 1) * 2;
  return {
    id: side + '-' + kind + '-' + x + '-' + y, side, kind, x, y,
    px: BX + x * TILE + TILE / 2, py: BY + y * TILE + TILE / 2,
    name: base.name || base.title, title: base.title,
    maxHp: base.hp + bonus * 2, hp: base.hp + bonus * 2,
    atk: base.atk + bonus, def: base.def + Math.floor(bonus / 2),
    move: base.move, range: base.range.slice(), spd: base.spd,
    color: base.color, dark: base.dark, boss: !!base.boss,
    ability: base.ability || null, cd: 0, moved: false, acted: false, stunned: false,
    flash: 0, dead: false, level: lv,
  };
}
