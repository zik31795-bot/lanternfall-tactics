'use strict';
// Board rules: terrain lookup, Dijkstra movement range with terrain costs,
// attack-range tiles, and the damage forecast shown before you commit.

function terrainAt(state, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TERRAIN['#'];
  return TERRAIN[state.map[y][x]] || TERRAIN['.'];
}
function terrainChar(state, x, y) { return state.map[y][x]; }
function unitAt(state, x, y) {
  return state.units.find(u => !u.dead && u.x === x && u.y === y) || null;
}
function livingUnits(state, side) {
  return state.units.filter(u => !u.dead && (!side || u.side === side));
}

// Tiles a unit can move to this turn. Enemies block passage; allies can be
// passed through but not stopped on. Forest and hills cost 2, river/rock block.
function movementRange(state, unit) {
  const dist = new Map(), prev = new Map(), start = tileKey(unit.x, unit.y);
  dist.set(start, 0);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, x, y] = queue.shift();
    if (d > dist.get(tileKey(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const cost = terrainAt(state, nx, ny).cost;
      if (cost >= 99) continue;
      const nd = d + cost;
      if (nd <= unit.move && nd < (dist.get(tileKey(nx, ny)) ?? 999)) {
        dist.set(tileKey(nx, ny), nd);
        prev.set(tileKey(nx, ny), tileKey(x, y));
        queue.push([nd, nx, ny]);
      }
    }
  }
  const tiles = new Map();
  for (const [k, d] of dist) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(state, x, y);
    if (occ && occ !== unit) continue;
    tiles.set(k, { x, y, cost: d });
  }
  return { tiles, prev };
}

function pathTo(range, unit, tx, ty) {
  const path = [];
  let k = tileKey(tx, ty);
  while (k && k !== tileKey(unit.x, unit.y)) {
    const [x, y] = k.split(',').map(Number);
    path.unshift({ x, y });
    k = range.prev.get(k);
  }
  return path;
}

// Every tile within [min,max] Manhattan distance of a point (weapon reach).
function rangeTiles(cx, cy, range) {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = manhattan(cx, cy, x, y);
    if (d >= range[0] && d <= range[1]) out.push({ x, y });
  }
  return out;
}
function inRange(unit, target, range) {
  const d = manhattan(unit.x, unit.y, target.x, target.y);
  const r = range || unit.range;
  return d >= r[0] && d <= r[1];
}

// The forecast panel numbers: damage, hit chance, crit, and the counterattack.
// High ground grants +2 ATK; forest soaks 2 and adds 20 evade.
function damageForecast(state, attacker, defender, bonus) {
  const aTerr = terrainChar(state, attacker.x, attacker.y);
  const dTerr = terrainAt(state, defender.x, defender.y);
  const highBonus = aTerr === 'H' ? 2 : 0;
  const dmg = Math.max(1, attacker.atk + (bonus || 0) + highBonus - defender.def - dTerr.def);
  const hit = clamp(92 - dTerr.evade, 35, 99);
  let counter = null;
  if (defender.hp > dmg && inRange(defender, attacker)) {
    const cTerr = terrainAt(state, attacker.x, attacker.y);
    counter = {
      dmg: Math.max(1, defender.atk + (terrainChar(state, defender.x, defender.y) === 'H' ? 2 : 0) - attacker.def - cTerr.def),
      hit: clamp(92 - cTerr.evade, 35, 99),
    };
  }
  return { dmg, hit, crit: 12, counter, highBonus, terrainDef: dTerr.def, evade: dTerr.evade };
}

function turnOrder(state) {
  const heroes = livingUnits(state, 'hero').slice().sort((a, b) => b.spd - a.spd);
  const foes = livingUnits(state, 'enemy').slice().sort((a, b) => b.spd - a.spd);
  return heroes.concat(foes);
}
