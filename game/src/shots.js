'use strict';
// Deterministic ?shot= staging for screenshots: each scene arranges real game
// state (real units, real ranges, real forecast) and lets the normal renderer
// draw it. Also exposes window.__game as a debug / play-test hook.

function stageUnit(kind, x, y, hp) {
  const u = G.units.find(v => v.kind === kind && !v.dead);
  if (u) { u.x = x; u.y = y; const [cx, cy] = tileCenter(x, y); u.px = cx; u.py = cy; if (hp != null) u.hp = hp; }
  return u;
}
function stageHover(x, y) {
  G.hover = { x, y };
  const occ = unitAt(G, x, y);
  G.hoverEnemy = occ && occ.side === 'enemy' ? occ : null;
  updateForecast();
}

function stageShot(name) {
  seedRandom(777);
  if (name === 'cover') {
    // Mid-battle at the ford: archer selected, blue move tiles + red attack
    // reach + live damage forecast on the Ash Brute, turn order below.
    startMission(0, false); G.banner = null; G.turn = 3;
    stageUnit('warden', 7, 4, 27);            // holding the bridge
    const archer = stageUnit('archer', 6, 3, 19);
    stageUnit('alchemist', 4, 5, 24);
    stageUnit('duelist', 5, 6, 21);
    stageUnit('brute', 8, 4, 23);
    stageUnit('imp', 8, 3, 11);
    stageUnit('sniper', 10, 2, 18);
    const imp2 = G.units.filter(u => u.kind === 'imp')[1];
    if (imp2) { imp2.x = 9; imp2.y = 6; const [cx, cy] = tileCenter(9, 6); imp2.px = cx; imp2.py = cy; imp2.hp = 16; }
    G.units.find(u => u.kind === 'warden').acted = true;
    G.stats = { kills: 1, dealt: 47, taken: 18 };
    G.log = ['Bram holds the bridge — Shield Slam ready next turn.',
      'Cinder Imp hits Bram for 3 (bridge, no cover).',
      'Rin dashes in: Gale Rush for 9!',
      '— Turn 3: your phase —',
      'Sella takes the high bank. Brute in bow range.'];
    selectUnit(archer);
    stageHover(8, 4); // forecast: Sella -> Ash Brute
    addFloater(...tileCenter(7, 4).map((v, i) => i ? v - 52 : v), '-3', '#ff8a70', 22);
  } else if (name === 'ability') {
    // Piercing Volley targeting in the shrine pines: cross AoE over a cluster.
    G.heroLevels = [2, 2, 2, 2]; G.heroHpCarry = [null, null, null, null];
    startMission(1, true); G.banner = null; G.turn = 4;
    stageUnit('warden', 5, 4, 30);
    const archer = stageUnit('archer', 5, 3, 20);
    stageUnit('alchemist', 4, 6, 18);
    stageUnit('duelist', 6, 6, 24);
    stageUnit('hexer', 8, 3, 14);
    stageUnit('brute', 8, 4, 26);
    stageUnit('imp', 8, 5, 12);
    stageUnit('sniper', 10, 1, 18);
    const hexer2 = G.units.filter(u => u.kind === 'hexer')[1];
    if (hexer2) { hexer2.x = 10; hexer2.y = 6; const [hx, hy] = tileCenter(10, 6); hexer2.px = hx; hexer2.py = hy; }
    G.log = ['Odile mends Bram for 14 HP.',
      'Smoke Hexer singes Rin for 6.',
      '— Turn 4: your phase —',
      'Three foes cluster by the shrine pines…',
      'Sella readies Piercing Volley!'];
    selectUnit(archer);
    G.abilityMode = true;
    stageHover(8, 4);
    addFloater(...tileCenter(8, 4).map((v, i) => i ? v - 58 : v), 'VOLLEY: 3 FOES IN CROSS!', '#ffd166', 21);
  } else if (name === 'boss') {
    // Enemy phase against the Pyre Tyrant: banner, wounded squad, fire incoming.
    G.heroLevels = [3, 3, 3, 3]; G.heroHpCarry = [null, null, null, null];
    startMission(2, true); G.turn = 5; G.phase = 'enemy'; G.enemyTimer = 9999; G.enemyQueue = [];
    stageUnit('warden', 5, 5, 22);
    stageUnit('archer', 4, 6, 15);
    stageUnit('alchemist', 6, 6, 19);
    stageUnit('duelist', 7, 5, 17);
    stageUnit('tyrant', 6, 3, 41);
    stageUnit('brute', 4, 4, 20);
    const brute2 = G.units.filter(u => u.kind === 'brute')[1];
    if (brute2) { brute2.x = 8; brute2.y = 4; const [cx, cy] = tileCenter(8, 4); brute2.px = cx; brute2.py = cy; brute2.hp = 28; }
    stageUnit('hexer', 6, 4, 9);
    G.units.filter(u => u.side === 'hero').forEach(u => { u.acted = true; u.moved = true; });
    G.log = ['Sella volleys the Tyrant for 8 — cross hits 3 foes!',
      'Bram Shield Slams the Smoke Hexer: STUNNED.',
      '— Enemy phase, turn 5 —',
      'Pyre Tyrant breathes fire at Bram!',
      'Ash Brute advances on the shrine.'];
    G.selected = G.units.find(u => u.kind === 'warden');
    G.moveTiles = new Map();
    showBanner('ENEMY PHASE', 'The Pyre Tyrant moves — 41 HP, range 2, hits for 16!', 60000);
    const [tx, ty] = tileCenter(5, 5);
    addFloater(tx, ty - 54, '-11', '#ff6a4d', 28);
    burst(tx, ty, '#ff8a3c', 18);
  } else if (name === 'victory') {
    // Settlement + campaign map after mission 2.
    startMission(1, false); G.banner = null; G.turn = 7;
    G.stats = { kills: 11, dealt: 168, taken: 54 };
    G.units.filter(u => u.side === 'hero').forEach((u, i) => {
      u.level = 2; u.hp = [26, 18, 21, 12][i];
    });
    G.units.filter(u => u.side === 'enemy').forEach(u => { u.dead = true; u.hp = 0; });
    G.screen = 'victory';
  }
}

window.__game = { state: G, startMission, endPlayerTurn, selectUnit, handleTileClick, toggleAbility, stageShot };

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) stageShot(shotParam);
