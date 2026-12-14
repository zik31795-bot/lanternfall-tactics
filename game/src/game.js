'use strict';
// Game state and rules: selection, move-then-attack turns, abilities with
// cooldowns, counterattacks, enemy AI phase, three-mission campaign.

const G = {
  screen: 'title', mission: 0, turn: 1, phase: 'player',
  map: MISSIONS[0].map, units: [], selected: null, moveTiles: new Map(),
  hover: null, hoverEnemy: null, forecast: null, cursor: null,
  abilityMode: false, log: [], floaters: [], particles: [], projectiles: [],
  banner: null, shake: 0, stats: { kills: 0, dealt: 0, taken: 0 },
  heroLevels: [1, 1, 1, 1], heroHpCarry: [null, null, null, null],
  enemyQueue: [], enemyTimer: 0, busy: false,
};

function logLine(str) { G.log.push(str); if (G.log.length > 30) G.log.shift(); }
function addFloater(x, y, str, color, size) {
  G.floaters.push({ x, y, str, color: color || '#fff', size: size || 22, life: 1.4 });
}
function burst(x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = rand() * Math.PI * 2, sp = 40 + rand() * 130;
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      r: 2 + rand() * 3.5, color, life: 0.7 + rand() * 0.5 });
  }
}
function showBanner(title, sub, ms) {
  G.banner = { title, sub };
  setTimeout(() => { if (G.banner && G.banner.title === title) G.banner = null; }, ms || 1600);
}

function startMission(index, keepSquad) {
  G.mission = index;
  const m = MISSIONS[index];
  G.map = m.map; G.turn = 1; G.phase = 'player'; G.screen = 'play';
  G.selected = null; G.abilityMode = false; G.hoverEnemy = null; G.forecast = null;
  G.floaters = []; G.particles = []; G.projectiles = []; G.enemyQueue = []; G.busy = false;
  if (!keepSquad) { G.heroLevels = [1, 1, 1, 1]; G.heroHpCarry = [null, null, null, null]; G.stats = { kills: 0, dealt: 0, taken: 0 }; }
  G.units = [];
  m.heroes.forEach(([kind, x, y], i) => {
    const u = makeUnit('hero', kind, x, y, G.heroLevels[i]);
    if (G.heroHpCarry[i] != null) u.hp = clamp(G.heroHpCarry[i], 1, u.maxHp);
    G.units.push(u);
  });
  for (const [kind, x, y] of m.enemies) G.units.push(makeUnit('enemy', kind, x, y, 1));
  G.log = [m.intro, 'Your phase — click a hero to move and strike.'];
  selectUnit(livingUnits(G, 'hero')[0]);
  showBanner(m.name, m.objective, 1900);
}

function selectUnit(u) {
  G.selected = u; G.abilityMode = false;
  G.moveTiles = u && !u.moved && !u.acted ? movementRange(G, u).tiles : new Map();
  updateForecast();
}
function updateForecast() {
  G.forecast = null;
  const sel = G.selected, foe = G.hoverEnemy;
  if (sel && foe && !sel.acted && G.phase === 'player' && inRange(sel, foe, G.abilityMode && sel.ability ? sel.ability.range : sel.range)) {
    G.forecast = damageForecast(G, sel, foe, G.abilityMode ? abilityBonus(sel) : 0);
  }
}
function abilityBonus(u) {
  return u.kind === 'warden' ? 6 : u.kind === 'duelist' ? 4 : 0;
}

function moveUnitTo(u, tx, ty) {
  const range = movementRange(G, u);
  const path = pathTo(range, u, tx, ty);
  u.x = tx; u.y = ty; u.moved = true;
  u.path = path; Sound.step();
  logLine(u.name + ' moves to ' + terrainAt(G, tx, ty).name + '.');
  if (G.selected === u) G.moveTiles = new Map();
  updateForecast();
}

function resolveHit(attacker, defender, bonus, opts) {
  opts = opts || {};
  const f = damageForecast(G, attacker, defender, bonus || 0);
  const roll = rand() * 100;
  const [dx, dy] = tileCenter(defender.x, defender.y);
  if (roll > f.hit) {
    addFloater(dx, dy - 34, 'MISS — ' + terrainAt(G, defender.x, defender.y).name + ' cover!', '#cfe3ee', 18);
    logLine(attacker.name + ' misses ' + defender.name + ' (' + f.hit + '% — terrain cover).');
    Sound.miss(); return { hit: false, dmg: 0 };
  }
  const crit = rand() * 100 < f.crit;
  const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
  defender.hp -= dmg; defender.flash = 0.25;
  addFloater(dx, dy - 36, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ffd166' : '#ff8a70', crit ? 30 : 24);
  burst(dx, dy, defender.color, crit ? 22 : 13);
  if (attacker.side === 'hero') G.stats.dealt += dmg; else G.stats.taken += dmg;
  logLine(attacker.name + ' hits ' + defender.name + ' for ' + dmg + (crit ? ' (CRIT!)' : '') + '.');
  if (crit) { Sound.crit(); G.shake = 7; } else Sound.hit();
  if (defender.hp <= 0) killUnit(defender, attacker);
  return { hit: true, dmg, crit };
}

function killUnit(u, by) {
  u.hp = 0; u.dead = true;
  const [x, y] = tileCenter(u.x, u.y);
  burst(x, y, u.color, 30); burst(x, y, '#ffd166', 16);
  addFloater(x, y - 44, u.title + ' FALLS!', '#ffd166', 22);
  logLine(u.name + ' (' + u.title + ') is defeated' + (by ? ' by ' + by.name : '') + '!');
  if (u.side === 'enemy') G.stats.kills++;
  Sound.death(); G.shake = Math.max(G.shake, 5);
  if (G.selected === u) G.selected = null;
}

function attackTarget(attacker, target, isAbility) {
  attacker.acted = true; attacker.moved = true;
  const [ax, ay] = tileCenter(attacker.x, attacker.y);
  const [tx, ty] = tileCenter(target.x, target.y);
  if (attacker.range[1] > 1 || isAbility) {
    G.projectiles.push({ x: ax, y: ay - 8, tx, ty: ty - 8, vx: (tx - ax) * 3.2, vy: (ty - ay) * 3.2,
      color: attacker.color, t: 0 });
    Sound.bow();
  } else Sound.swing();
  const bonus = isAbility ? abilityBonus(attacker) : 0;
  const res = resolveHit(attacker, target, bonus);
  if (isAbility && attacker.kind === 'warden' && res.hit && !target.dead) {
    target.stunned = true;
    addFloater(tx, ty - 62, 'STUNNED!', '#ffe27a', 20);
    logLine(target.name + ' is stunned by the Shield Slam!');
  }
  // counterattack if defender survives, is in range, and ability forbids it not
  const noCounter = isAbility && attacker.kind === 'duelist';
  if (!target.dead && !attacker.dead && !noCounter && inRange(target, attacker) && !target.stunned) {
    setTimeout(() => { if (!target.dead && !attacker.dead && G.screen === 'play') { logLine(target.name + ' counterattacks!'); resolveHit(target, attacker, 0); checkEnd(); } }, 420);
  }
  afterAction(attacker);
}

function useAbility(u, targetTile) {
  const target = unitAt(G, targetTile.x, targetTile.y);
  u.acted = true; u.moved = true; u.cd = u.ability.cd + 1; G.abilityMode = false;
  if (u.kind === 'alchemist') { // Lantern Mend
    const ally = target && target.side === 'hero' ? target : u;
    const healed = Math.min(14, ally.maxHp - ally.hp);
    ally.hp += healed;
    const [x, y] = tileCenter(ally.x, ally.y);
    addFloater(x, y - 40, '+' + healed + ' HP', '#7fe0c3', 26);
    burst(x, y, '#7fe0c3', 18); Sound.heal();
    logLine(u.name + ' mends ' + ally.name + ' for ' + healed + ' HP.');
    afterAction(u); return;
  }
  if (u.kind === 'archer') { // Piercing Volley: cross AoE, flat 8
    Sound.bow(); Sound.boom(); G.shake = 6;
    const tiles = [targetTile, { x: targetTile.x + 1, y: targetTile.y }, { x: targetTile.x - 1, y: targetTile.y },
      { x: targetTile.x, y: targetTile.y + 1 }, { x: targetTile.x, y: targetTile.y - 1 }];
    for (const t of tiles) {
      const [x, y] = tileCenter(t.x, t.y);
      burst(x, y, '#ffd166', 12);
      const victim = unitAt(G, t.x, t.y);
      if (victim && victim.side === 'enemy') {
        victim.hp -= 8; victim.flash = 0.25; G.stats.dealt += 8;
        addFloater(x, y - 36, '-8', '#ffd166', 24);
        logLine('Volley hits ' + victim.name + ' for 8.');
        if (victim.hp <= 0) killUnit(victim, u);
      }
    }
    afterAction(u); return;
  }
  // warden Shield Slam / duelist Gale Rush: single-target strike
  if (target && target.side === 'enemy') attackTarget(u, target, true);
  else afterAction(u);
}

function afterAction(u) {
  G.moveTiles = new Map(); updateForecast();
  if (checkEnd()) return;
  const next = livingUnits(G, 'hero').find(h => !h.acted);
  if (G.phase === 'player' && next && u.side === 'hero') selectUnit(next);
  else if (G.phase === 'player' && !next) logLine('All heroes have acted — press E to end the turn.');
}

function checkEnd() {
  if (G.screen !== 'play') return true;
  if (livingUnits(G, 'enemy').length === 0) {
    G.screen = 'victory'; Sound.fanfare();
    G.units.filter(u => u.side === 'hero').forEach((u, i) => {
      G.heroLevels[i] = u.level + 1;
      G.heroHpCarry[i] = u.dead ? Math.ceil(u.maxHp / 2) : Math.min(u.maxHp + 4, u.hp + Math.ceil(u.maxHp * 0.5));
    });
    logLine('Victory on turn ' + G.turn + '!');
    return true;
  }
  if (livingUnits(G, 'hero').length === 0) {
    G.screen = 'defeat'; Sound.defeat();
    return true;
  }
  return false;
}

function endPlayerTurn() {
  if (G.screen !== 'play' || G.phase !== 'player') return;
  G.phase = 'enemy'; G.abilityMode = false; G.forecast = null; G.hoverEnemy = null;
  showBanner('ENEMY PHASE', 'The Ashen Host moves…', 1100);
  Sound.enemyTurn();
  logLine('— Enemy phase, turn ' + G.turn + ' —');
  G.enemyQueue = livingUnits(G, 'enemy').sort((a, b) => b.spd - a.spd);
  G.enemyTimer = 0.9;
}

function enemyAct(u) {
  if (u.dead || G.screen !== 'play') return;
  if (u.stunned) {
    u.stunned = false;
    const [x, y] = tileCenter(u.x, u.y);
    addFloater(x, y - 40, 'STUNNED — skips turn', '#ffe27a', 17);
    logLine(u.name + ' is stunned and skips its turn.');
    return;
  }
  const heroes = livingUnits(G, 'hero');
  if (!heroes.length) return;
  // target: weakest reachable hero, else nearest
  let target = heroes.slice().sort((a, b) => a.hp - b.hp)[0];
  const inReachNow = heroes.filter(h => inRange(u, h));
  if (!inReachNow.length) {
    const range = movementRange(G, u);
    let best = null;
    for (const tile of range.tiles.values()) {
      for (const h of heroes) {
        const d = manhattan(tile.x, tile.y, h.x, h.y);
        const canHit = d >= u.range[0] && d <= u.range[1];
        const score = (canHit ? -100 : 0) + d * 4 + h.hp * 0.15 + tile.cost * 0.1;
        if (!best || score < best.score) best = { tile, hero: h, score, canHit };
      }
    }
    if (best) {
      target = best.hero;
      if (best.tile.x !== u.x || best.tile.y !== u.y) moveUnitTo(u, best.tile.x, best.tile.y);
    }
  } else {
    target = inReachNow.sort((a, b) => a.hp - b.hp)[0];
  }
  if (target && !target.dead && inRange(u, target)) {
    setTimeout(() => { if (!u.dead && !target.dead && G.screen === 'play') attackTarget(u, target, false); }, 380);
  } else {
    logLine(u.name + ' advances toward ' + (target ? target.name : 'the lanterns') + '.');
  }
}

function startPlayerTurn() {
  G.turn++; G.phase = 'player';
  for (const u of G.units) {
    u.moved = false; u.acted = false;
    if (u.cd > 0) u.cd--;
    if (!u.dead && terrainChar(G, u.x, u.y) === 'S') {
      const healed = Math.min(4, u.maxHp - u.hp);
      if (healed > 0) { u.hp += healed; const [x, y] = tileCenter(u.x, u.y); addFloater(x, y - 40, '+4 shrine', '#ffe9b8', 17); }
    }
  }
  showBanner('TURN ' + G.turn + ' — YOUR PHASE', MISSIONS[G.mission].objective, 1200);
  Sound.turn();
  logLine('— Turn ' + G.turn + ': your phase —');
  const first = livingUnits(G, 'hero')[0];
  if (first) selectUnit(first);
  checkEnd();
}

// ---------- input ----------
function canvasPos(ev) {
  const r = cv.getBoundingClientRect();
  return [(ev.clientX - r.left) * (1280 / r.width), (ev.clientY - r.top) * (800 / r.height)];
}
function tileFromPos(px, py) {
  const x = Math.floor((px - BX) / TILE), y = Math.floor((py - BY) / TILE);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
}

function handleTileClick(tile) {
  if (G.screen !== 'play' || G.phase !== 'player' || !tile) return;
  const occ = unitAt(G, tile.x, tile.y);
  const sel = G.selected;
  if (G.abilityMode && sel && !sel.acted) {
    if (inRange(sel, tile, sel.ability.range)) { useAbility(sel, tile); return; }
    G.abilityMode = false; updateForecast(); return;
  }
  if (occ && occ.side === 'hero') { selectUnit(occ); Sound.select(); return; }
  if (sel && !sel.acted && occ && occ.side === 'enemy' && inRange(sel, occ)) {
    attackTarget(sel, occ, false); return;
  }
  if (sel && !sel.moved && !sel.acted && G.moveTiles.has(tileKey(tile.x, tile.y))) {
    moveUnitTo(sel, tile.x, tile.y);
    // after moving, keep selection so the player can attack from the new tile
    G.moveTiles = new Map(); updateForecast();
    const foesInReach = livingUnits(G, 'enemy').filter(e => inRange(sel, e));
    logLine(foesInReach.length ? sel.name + ' can strike ' + foesInReach.map(e => e.name).join(', ') + ' — click a foe, Q for ability, or click ' + sel.name + ' to wait.'
                               : sel.name + ' has no foe in reach — Q for ability or click ' + sel.name + ' to wait.');
    return;
  }
  if (sel && occ === sel && !sel.acted) { // wait
    sel.acted = true; sel.moved = true;
    logLine(sel.name + ' waits, lantern raised.');
    afterAction(sel);
  }
}

cv.addEventListener('mousemove', ev => {
  const [px, py] = canvasPos(ev);
  const tile = tileFromPos(px, py);
  G.hover = tile;
  const occ = tile ? unitAt(G, tile.x, tile.y) : null;
  G.hoverEnemy = occ && occ.side === 'enemy' ? occ : null;
  updateForecast();
});
cv.addEventListener('click', ev => {
  Sound.ensure();
  const [px, py] = canvasPos(ev);
  if (G.screen === 'title') { startMission(0, false); return; }
  if (G.screen === 'victory' || G.screen === 'defeat') {
    if (G.screen === 'defeat') { G.heroHpCarry = [null, null, null, null]; startMission(G.mission, true); }
    else if (G.mission >= MISSIONS.length - 1) startMission(0, false);
    else startMission(G.mission + 1, true);
    return;
  }
  // End Turn button / ability card / roster clicks in the panel
  if (px >= PANEL_X + 20 && px <= PANEL_X + PANEL_W - 20 && py >= 702 && py <= 764) { endPlayerTurn(); return; }
  if (px >= PANEL_X + 20 && px <= PANEL_X + PANEL_W - 20 && py >= 262 && py <= 324) { toggleAbility(); return; }
  if (py >= 638 && py <= 690 && px >= PANEL_X + 20) {
    const i = Math.floor((px - PANEL_X - 20) / 102);
    const heroes = G.units.filter(u => u.side === 'hero');
    if (heroes[i] && !heroes[i].dead) { selectUnit(heroes[i]); Sound.select(); }
    return;
  }
  handleTileClick(tileFromPos(px, py));
});

function toggleAbility() {
  const sel = G.selected;
  if (!sel || sel.acted || !sel.ability || G.phase !== 'player' || G.screen !== 'play') return;
  if (sel.cd > 0) { logLine(sel.ability.name + ' recharges in ' + sel.cd + ' turn(s).'); return; }
  G.abilityMode = !G.abilityMode;
  Sound.select(); updateForecast();
  if (G.abilityMode) logLine(sel.name + ' readies ' + sel.ability.name + ' — click a highlighted target.');
}

window.addEventListener('keydown', ev => {
  Sound.ensure();
  const k = ev.key.toLowerCase();
  if (k === 'm') { Sound.muted = !Sound.muted; return; }
  if (G.screen === 'title') { if (k === 'enter' || k === ' ') startMission(0, false); return; }
  if (G.screen === 'victory' || G.screen === 'defeat') {
    if (k === 'r' && G.screen === 'defeat') { G.heroHpCarry = [null, null, null, null]; startMission(G.mission, true); }
    else if (k === 'enter' || k === ' ') {
      if (G.screen === 'defeat') { G.heroHpCarry = [null, null, null, null]; startMission(G.mission, true); }
      else if (G.mission >= MISSIONS.length - 1) startMission(0, false);
      else startMission(G.mission + 1, true);
    }
    return;
  }
  if (k === 'e') endPlayerTurn();
  else if (k === 'q') toggleAbility();
  else if (k === 'escape') { G.abilityMode = false; updateForecast(); }
  else if (k === 'r') startMission(G.mission, true);
  else if (k === 'tab') {
    ev.preventDefault();
    const heroes = livingUnits(G, 'hero').filter(h => !h.acted);
    if (heroes.length) {
      const i = heroes.indexOf(G.selected);
      selectUnit(heroes[(i + 1) % heroes.length]); Sound.select();
    }
  } else if (['1', '2', '3', '4'].includes(k)) {
    const heroes = G.units.filter(u => u.side === 'hero');
    const u = heroes[Number(k) - 1];
    if (u && !u.dead) { selectUnit(u); Sound.select(); }
  } else if (k.startsWith('arrow')) {
    ev.preventDefault();
    if (!G.cursor) G.cursor = G.selected ? { x: G.selected.x, y: G.selected.y } : { x: 0, y: 0 };
    if (k === 'arrowleft') G.cursor.x = clamp(G.cursor.x - 1, 0, COLS - 1);
    if (k === 'arrowright') G.cursor.x = clamp(G.cursor.x + 1, 0, COLS - 1);
    if (k === 'arrowup') G.cursor.y = clamp(G.cursor.y - 1, 0, ROWS - 1);
    if (k === 'arrowdown') G.cursor.y = clamp(G.cursor.y + 1, 0, ROWS - 1);
    G.hover = { x: G.cursor.x, y: G.cursor.y };
    const occ = unitAt(G, G.cursor.x, G.cursor.y);
    G.hoverEnemy = occ && occ.side === 'enemy' ? occ : null;
    updateForecast();
  } else if (k === 'enter' && G.cursor) {
    handleTileClick({ x: G.cursor.x, y: G.cursor.y });
  } else if (k === ' ') {
    ev.preventDefault();
    const sel = G.selected;
    if (sel && !sel.acted && G.phase === 'player') { sel.acted = true; sel.moved = true; logLine(sel.name + ' waits.'); afterAction(sel); }
  }
});

// ---------- main loop ----------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  for (const u of G.units) {
    if (u.flash > 0) u.flash -= dt;
    const [tx, ty] = tileCenter(u.x, u.y);
    const dx = tx - u.px, dy = ty - u.py, d = Math.hypot(dx, dy);
    if (d > 2) { const sp = Math.min(d, 340 * dt); u.px += dx / d * sp; u.py += dy / d * sp; }
    else { u.px = tx; u.py = ty; }
  }
  G.floaters = G.floaters.filter(f => (f.life -= dt, f.y -= 34 * dt, f.life > 0));
  G.particles = G.particles.filter(p => (p.life -= dt, p.x += p.vx * dt, p.y += p.vy * dt, p.vy += 160 * dt, p.life > 0));
  G.projectiles = G.projectiles.filter(p => {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    return Math.hypot(p.tx - p.x, p.ty - p.y) > 14 && p.t < 1;
  });
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
  if (G.phase === 'enemy' && G.screen === 'play') {
    G.enemyTimer -= dt;
    if (G.enemyTimer <= 0) {
      const next = G.enemyQueue.shift();
      if (next) { enemyAct(next); G.enemyTimer = 0.85; }
      else if (!checkEnd()) startPlayerTurn();
    }
  }
  render(G, now);
  requestAnimationFrame(frame);
}

// Boot onto mission 1 behind the title so the first frame is the real board.
seedRandom(20261214);
startMission(0, false);
G.screen = 'title'; G.banner = null;
requestAnimationFrame(frame);
