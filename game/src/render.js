'use strict';
// All canvas drawing: dusk battlefield, terrain, range overlays that never hide
// the board, distinct unit silhouettes, side panel, turn-order strip, overlays.

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color, align, bold) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px Georgia, serif';
  ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function tileCenter(x, y) { return [BX + x * TILE + TILE / 2, BY + y * TILE + TILE / 2]; }

function drawTerrainTile(state, x, y, t) {
  const px = BX + x * TILE, py = BY + y * TILE, ch = terrainChar(state, x, y);
  const checker = (x + y) % 2 === 0;
  let base = checker ? '#2e5d4b' : '#28523f';
  if (ch === '~') base = '#1d5f7a';
  if (ch === 'H') base = checker ? '#6b7a4a' : '#5f6d40';
  if (ch === '#') base = '#4a4038';
  if (ch === 'S') base = '#7a6238';
  ctx.fillStyle = base; ctx.fillRect(px, py, TILE, TILE);
  // dusk light pooling toward the shrines / centre
  const g = ctx.createRadialGradient(px + 33, py + 33, 4, px + 33, py + 33, 52);
  g.addColorStop(0, 'rgba(255,190,90,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g; ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(10,25,20,0.55)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);

  if (ch === 'F') { // lantern pines: layered triangles + a hanging lantern dot
    for (const [ox, oy, s] of [[20, 44, 1], [44, 40, 1.15], [32, 24, 0.8]]) {
      ctx.fillStyle = '#173d2c';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 26 * s);
      ctx.lineTo(px + ox - 13 * s, py + oy); ctx.lineTo(px + ox + 13 * s, py + oy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1f5240';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 26 * s);
      ctx.lineTo(px + ox - 8 * s, py + oy - 6 * s); ctx.lineTo(px + ox + 8 * s, py + oy - 6 * s); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffcf7a';
    ctx.beginPath(); ctx.arc(px + 46, py + 30 + Math.sin(t / 600 + x) * 1.5, 3, 0, 7); ctx.fill();
  } else if (ch === 'H') {
    ctx.strokeStyle = 'rgba(240,225,170,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 12, py + 48); ctx.lineTo(px + 33, py + 20); ctx.lineTo(px + 54, py + 48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 22, py + 54); ctx.lineTo(px + 33, py + 38); ctx.lineTo(px + 44, py + 54); ctx.stroke();
    text('+2 ATK', px + 33, py + 60, 10, 'rgba(255,240,200,0.85)', 'center', true);
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(170,225,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 17, off = Math.sin(t / 500 + x * 2 + i) * 4;
      ctx.beginPath(); ctx.moveTo(px + 8 + off, wy);
      ctx.quadraticCurveTo(px + 22 + off, wy - 5, px + 36 + off, wy);
      ctx.quadraticCurveTo(px + 48 + off, wy + 5, px + 58 + off, wy); ctx.stroke();
    }
  } else if (ch === '=') {
    ctx.fillStyle = '#8a7a63'; ctx.fillRect(px, py + 8, TILE, TILE - 16);
    ctx.fillStyle = '#6e5f4c';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 4 + i * 16, py + 10, 3, TILE - 20);
    ctx.fillStyle = '#a08a6a'; ctx.fillRect(px, py + 6, TILE, 5); ctx.fillRect(px, py + TILE - 11, TILE, 5);
  } else if (ch === 'S') {
    ctx.fillStyle = '#5e4a26'; ctx.fillRect(px + 29, py + 22, 8, 34);
    const glow = ctx.createRadialGradient(px + 33, py + 20, 2, px + 33, py + 20, 34);
    glow.addColorStop(0, 'rgba(255,210,110,0.95)'); glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px + 33, py + 20, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffdf9e'; rr(px + 24, py + 8, 18, 24, 5); ctx.fill();
    ctx.strokeStyle = '#8a5a16'; ctx.lineWidth = 2; rr(px + 24, py + 8, 18, 24, 5); ctx.stroke();
    text('HEAL 4', px + 33, py + 61, 10, '#ffe9b8', 'center', true);
  } else if (ch === '#') {
    ctx.fillStyle = '#6a5c50';
    ctx.beginPath(); ctx.moveTo(px + 10, py + 56); ctx.lineTo(px + 24, py + 18); ctx.lineTo(px + 42, py + 12);
    ctx.lineTo(px + 56, py + 40); ctx.lineTo(px + 54, py + 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,60,0.5)';
    ctx.beginPath(); ctx.arc(px + 40, py + 30, 4, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,220,150,0.16)';
    ctx.fillRect(px + 10 + ((x * 37 + y * 17) % 40), py + 12 + ((x * 13 + y * 29) % 42), 3, 3);
  }
}

function drawOverlays(state, t) {
  const sel = state.selected;
  if (state.screen === 'play' && sel && !sel.dead && state.phase === 'player') {
    if (!sel.moved && !state.abilityMode) {
      for (const tile of state.moveTiles.values()) {
        if (tile.x === sel.x && tile.y === sel.y) continue;
        ctx.fillStyle = 'rgba(90,180,255,0.34)';
        ctx.fillRect(BX + tile.x * TILE + 2, BY + tile.y * TILE + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = 'rgba(160,220,255,0.8)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(BX + tile.x * TILE + 2.5, BY + tile.y * TILE + 2.5, TILE - 5, TILE - 5);
      }
    }
    // attack / ability reach: red outline tiles, board stays readable
    const range = state.abilityMode && sel.ability ? sel.ability.range : sel.range;
    if (!sel.acted) {
      for (const tile of rangeTiles(sel.x, sel.y, range)) {
        const occ = unitAt(state, tile.x, tile.y);
        const isTarget = occ && ((state.abilityMode && sel.kind === 'alchemist') ? occ.side === 'hero' : occ.side === 'enemy');
        ctx.fillStyle = isTarget ? 'rgba(255,70,50,0.42)' : 'rgba(255,90,70,0.16)';
        ctx.fillRect(BX + tile.x * TILE + 3, BY + tile.y * TILE + 3, TILE - 6, TILE - 6);
        ctx.strokeStyle = isTarget ? '#ff5a3c' : 'rgba(255,120,90,0.65)';
        ctx.lineWidth = isTarget ? 3 : 1.5;
        ctx.strokeRect(BX + tile.x * TILE + 3.5, BY + tile.y * TILE + 3.5, TILE - 7, TILE - 7);
        if (isTarget) { // crosshair
          const [cx, cy] = tileCenter(tile.x, tile.y);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.stroke();
        }
      }
    }
    const [sx, sy] = tileCenter(sel.x, sel.y);
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3;
    const pulse = 3 + Math.sin(t / 220) * 2;
    ctx.strokeRect(BX + sel.x * TILE + pulse, BY + sel.y * TILE + pulse, TILE - pulse * 2, TILE - pulse * 2);
    if (state.hover && state.hoverEnemy) { // aim line to hovered foe
      const [hx, hy] = tileCenter(state.hover.x, state.hover.y);
      ctx.strokeStyle = 'rgba(255,90,60,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  if (state.hover && state.screen === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.strokeRect(BX + state.hover.x * TILE + 1.5, BY + state.hover.y * TILE + 1.5, TILE - 3, TILE - 3);
  }
  if (state.cursor) {
    ctx.strokeStyle = '#7fe0c3'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.strokeRect(BX + state.cursor.x * TILE + 5.5, BY + state.cursor.y * TILE + 5.5, TILE - 11, TILE - 11);
    ctx.setLineDash([]);
  }
}

function drawUnit(state, u, t) {
  if (u.dead) return;
  const bob = Math.sin(t / 480 + u.x * 1.7 + u.y) * 1.6;
  const x = u.px, y = u.py + bob, R = u.boss ? 27 : 21;
  const done = u.side === 'hero' && state.phase === 'player' && u.acted;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y + R + 4, R * 0.95, 7, 0, 0, 7); ctx.fill();
  // side ring: gold heroes, red foes — readable at a glance when shrunk
  ctx.strokeStyle = u.side === 'hero' ? '#ffd166' : '#ff5a3c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y + R + 3, R + 4, 9, 0, 0, 7); ctx.stroke();
  const body = ctx.createRadialGradient(x - 7, y - 10, 4, x, y, R + 6);
  body.addColorStop(0, u.flash > 0 ? '#ffffff' : u.color);
  body.addColorStop(1, u.dark);
  ctx.fillStyle = done ? '#5a6a72' : body;
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  // face
  ctx.fillStyle = '#1c2430';
  ctx.beginPath(); ctx.arc(x - 6, y - 3, 2.6, 0, 7); ctx.arc(x + 6, y - 3, 2.6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1c2430'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (u.side === 'hero') ctx.arc(x, y + 3, 6, 0.25, Math.PI - 0.25);
  else { ctx.moveTo(x - 6, y + 8); ctx.lineTo(x + 6, y + 8); }
  ctx.stroke();
  // class silhouette gear
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff3d6'; ctx.fillStyle = '#fff3d6';
  if (u.kind === 'warden') { // tower shield
    ctx.fillStyle = '#f4e3c2'; rr(x - 26, y - 8, 15, 26, 4); ctx.fill();
    ctx.strokeStyle = u.dark; ctx.lineWidth = 2; rr(x - 26, y - 8, 15, 26, 4); ctx.stroke();
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(x - 18, y + 5, 4.5, 0, 7); ctx.fill();
  } else if (u.kind === 'archer') { // bow arc + arrow
    ctx.strokeStyle = '#7a4a16'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x + 20, y, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 26, y - 16); ctx.lineTo(x + 26, y + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 8, y); ctx.lineTo(x + 34, y); ctx.stroke();
  } else if (u.kind === 'alchemist') { // flask
    ctx.fillStyle = '#b8ffe9'; ctx.beginPath(); ctx.arc(x + 20, y + 10, 8, 0, 7); ctx.fill();
    ctx.fillRect(x + 17, y - 4, 6, 8);
    ctx.fillStyle = '#1f7a5e'; ctx.beginPath(); ctx.arc(x + 18, y + 12, 2.4, 0, 7); ctx.arc(x + 23, y + 8, 1.8, 0, 7); ctx.fill();
  } else if (u.kind === 'duelist') { // twin blades
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(x - 24, y + 14); ctx.lineTo(x - 10, y - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 24, y + 14); ctx.lineTo(x + 10, y - 14); ctx.stroke();
  } else if (u.kind === 'imp') { // horns
    ctx.fillStyle = '#ffe0b8';
    ctx.beginPath(); ctx.moveTo(x - 14, y - 14); ctx.lineTo(x - 22, y - 30); ctx.lineTo(x - 4, y - 19); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 14, y - 14); ctx.lineTo(x + 22, y - 30); ctx.lineTo(x + 4, y - 19); ctx.closePath(); ctx.fill();
  } else if (u.kind === 'brute') { // spiked pauldrons
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath(); ctx.arc(x - 20, y - 8, 9, 0, 7); ctx.arc(x + 20, y - 8, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#d8dde2';
    ctx.beginPath(); ctx.moveTo(x - 20, y - 26); ctx.lineTo(x - 15, y - 12); ctx.lineTo(x - 25, y - 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 20, y - 26); ctx.lineTo(x + 25, y - 12); ctx.lineTo(x + 15, y - 12); ctx.closePath(); ctx.fill();
  } else if (u.kind === 'sniper') { // hood + long bow
    ctx.fillStyle = u.dark; ctx.beginPath(); ctx.arc(x, y - 6, R - 3, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#3a2456'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x + 21, y, 19, -1.3, 1.3); ctx.stroke();
  } else if (u.kind === 'hexer') { // smoke orb
    const g2 = ctx.createRadialGradient(x + 20, y - 12, 1, x + 20, y - 12, 13);
    g2.addColorStop(0, '#ffd6ec'); g2.addColorStop(1, 'rgba(232,106,168,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x + 20, y - 12, 13, 0, 7); ctx.fill();
  } else if (u.kind === 'tyrant') { // crown of flame
    ctx.fillStyle = '#ffb03a';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 11 - 6, y - R + 4);
      ctx.lineTo(x + i * 11, y - R - 16 - (2 - Math.abs(i)) * 5);
      ctx.lineTo(x + i * 11 + 6, y - R + 4); ctx.closePath(); ctx.fill();
    }
    text('BOSS', x, y - R - 26, 12, '#ffb03a', 'center', true);
  }
  if (u.stunned) text('STUNNED', x, y - R - 12, 11, '#ffe27a', 'center', true);
  // HP bar + numbers
  const bw = 52, bx = x - bw / 2, by = y + R + 12;
  ctx.fillStyle = 'rgba(8,14,20,0.85)'; rr(bx - 1, by - 1, bw + 2, 13, 3); ctx.fill();
  ctx.fillStyle = u.side === 'hero' ? '#57d977' : '#ff6a4d';
  rr(bx, by, bw * clamp(u.hp / u.maxHp, 0, 1), 11, 3); ctx.fill();
  text(u.hp + '/' + u.maxHp, x, by + 5.5, 10.5, '#fff', 'center', true);
  if (done) text('DONE', x, y - R - 10, 11, '#cfe3ee', 'center', true);
}

function drawTopBar(state) {
  ctx.fillStyle = '#12242f'; ctx.fillRect(0, 0, 1280, 74);
  ctx.fillStyle = '#f0a03c'; ctx.fillRect(0, 74, 1280, 3);
  text('LANTERNFALL TACTICS', 20, 26, 27, '#ffd166', 'left', true);
  text(MISSIONS[state.mission].name, 20, 56, 16, '#bfe3d8', 'left', false);
  // objective banner
  ctx.fillStyle = 'rgba(240,160,60,0.16)'; rr(392, 10, 470, 54, 8); ctx.fill();
  ctx.strokeStyle = '#f0a03c'; ctx.lineWidth = 1.5; rr(392, 10, 470, 54, 8); ctx.stroke();
  text('OBJECTIVE', 627, 25, 12, '#f0a03c', 'center', true);
  text(MISSIONS[state.mission].objective, 627, 47, 15.5, '#fff3d6', 'center', true);
  const heroes = livingUnits(state, 'hero').length, foes = livingUnits(state, 'enemy').length;
  text('TURN ' + state.turn, 900, 26, 24, '#fff', 'left', true);
  text(state.phase === 'player' ? 'YOUR PHASE' : 'ENEMY PHASE', 900, 56, 16,
    state.phase === 'player' ? '#7fe0c3' : '#ff8a70', 'left', true);
  text('Heroes ' + heroes + '  vs  Foes ' + foes, 1075, 26, 17, '#ffe9b8', 'left', true);
  text(Sound.muted ? 'M: sound off' : 'M: sound on', 1075, 56, 14, '#9fc4d8', 'left', false);
}

function drawTurnStrip(state, t) {
  const y = 692;
  ctx.fillStyle = '#12242f'; rr(14, y, 800, 94, 10); ctx.fill();
  ctx.strokeStyle = '#2c4a5e'; ctx.lineWidth = 1.5; rr(14, y, 800, 94, 10); ctx.stroke();
  text('TURN ORDER', 28, y + 18, 13, '#f0a03c', 'left', true);
  text('heroes act in any order, then the Ashen Host moves', 150, y + 18, 13, '#9fc4d8', 'left', false);
  const order = turnOrder(state);
  order.forEach((u, i) => {
    const step = Math.min(70, 736 / Math.max(1, order.length - 1)), x = 46 + i * step, cy = y + 58;
    const isSel = state.selected === u;
    const isDone = (u.side === 'hero' && u.acted && state.phase === 'player') ||
                   (u.side === 'enemy' && state.phase === 'player');
    ctx.fillStyle = isSel ? 'rgba(255,209,102,0.25)' : 'rgba(255,255,255,0.05)';
    rr(x - 30, cy - 27, 62, 54, 8); ctx.fill();
    if (isSel) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; rr(x - 30, cy - 27, 62, 54, 8); ctx.stroke(); }
    ctx.globalAlpha = isDone && !isSel ? 0.45 : 1;
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(x, cy - 8, 14, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? '#ffd166' : '#ff5a3c'; ctx.lineWidth = 2.5; ctx.stroke();
    text(u.name.split(' ')[0].slice(0, 7), x, cy + 15, 11.5, '#fff', 'center', true);
    text(u.hp + ' HP', x, cy + 25, 10, '#bfe3d8', 'center', false);
    ctx.globalAlpha = 1;
    if (i < order.length - 1) text('›', x + step / 2, cy, 18, '#5e7f92', 'center', true);
  });
}

function statChip(x, y, label, value, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; rr(x, y, 94, 44, 7); ctx.fill();
  text(label, x + 47, y + 12, 11, '#9fc4d8', 'center', true);
  text(value, x + 47, y + 31, 17, color || '#fff', 'center', true);
}

function drawPanel(state, t) {
  const x = PANEL_X;
  ctx.fillStyle = '#12242f'; rr(x, 86, PANEL_W, 700, 12); ctx.fill();
  ctx.strokeStyle = '#2c4a5e'; ctx.lineWidth = 1.5; rr(x, 86, PANEL_W, 700, 12); ctx.stroke();
  const sel = state.selected;
  const focus = state.hoverEnemy || sel;
  if (focus) {
    text(focus.name + (focus.side === 'hero' ? ' · Lv' + focus.level : ''), x + 20, 112, 25, focus.color, 'left', true);
    text(focus.title + (focus.side === 'enemy' ? '  —  ENEMY' : ''), x + 20, 138, 15, '#bfe3d8', 'left', false);
    // HP bar big
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(x + 20, 152, PANEL_W - 40, 20, 6); ctx.fill();
    ctx.fillStyle = focus.side === 'hero' ? '#57d977' : '#ff6a4d';
    rr(x + 20, 152, (PANEL_W - 40) * clamp(focus.hp / focus.maxHp, 0, 1), 20, 6); ctx.fill();
    text('HP ' + focus.hp + ' / ' + focus.maxHp, x + PANEL_W / 2, 162, 14, '#fff', 'center', true);
    statChip(x + 20, 184, 'ATK', String(focus.atk), '#ffb03a');
    statChip(x + 122, 184, 'DEF', String(focus.def), '#8ecbff');
    statChip(x + 224, 184, 'MOVE', String(focus.move), '#7fe0c3');
    statChip(x + 326, 184, 'RANGE', focus.range[0] + '–' + focus.range[1], '#ff9db0');
    const terr = terrainAt(state, focus.x, focus.y);
    text('Standing on: ' + terr.name + (terr.def ? '  (+' + terr.def + ' DEF' + (terr.evade ? ', ' + terr.evade + ' evade' : '') + ')' : ''),
      x + 20, 246, 14.5, '#ffe9b8', 'left', false);
    if (focus.side === 'hero' && focus.ability) {
      const ready = focus.cd <= 0 && !focus.acted;
      ctx.fillStyle = state.abilityMode ? 'rgba(127,224,195,0.25)' : 'rgba(255,255,255,0.05)';
      rr(x + 20, 262, PANEL_W - 40, 62, 9); ctx.fill();
      ctx.strokeStyle = ready ? '#7fe0c3' : '#45606f'; ctx.lineWidth = 2; rr(x + 20, 262, PANEL_W - 40, 62, 9); ctx.stroke();
      text('[Q] ' + focus.ability.name + (focus.cd > 0 ? '  —  cooldown ' + focus.cd : ready ? '  —  READY' : ''),
        x + 36, 282, 17, ready ? '#7fe0c3' : '#8aa5b5', 'left', true);
      text(focus.ability.desc, x + 36, 306, 13.5, '#d8ecf2', 'left', false);
    }
  }
  // forecast / hint box
  ctx.fillStyle = 'rgba(240,160,60,0.10)'; rr(x + 20, 338, PANEL_W - 40, 118, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(240,160,60,0.6)'; ctx.lineWidth = 1.5; rr(x + 20, 338, PANEL_W - 40, 118, 9); ctx.stroke();
  if (state.forecast && sel && state.hoverEnemy) {
    const f = state.forecast, foe = state.hoverEnemy;
    text('⚔ DAMAGE FORECAST', x + 36, 358, 15, '#f0a03c', 'left', true);
    text(sel.name + ' → ' + foe.name + ':  ' + f.dmg + ' dmg · ' + f.hit + '% hit · ' + f.crit + '% crit',
      x + 36, 384, 16.5, '#fff', 'left', true);
    text(f.counter ? 'Counter: ' + f.counter.dmg + ' dmg · ' + f.counter.hit + '% hit — ' + foe.title + ' strikes back!'
                   : (foe.hp <= f.dmg ? 'Lethal if it lands — no counterattack.' : 'No counterattack from this range.'),
      x + 36, 410, 14.5, f.counter ? '#ff9d8a' : '#7fe0c3', 'left', false);
    text(foe.hp <= f.dmg ? 'Click the foe to strike for the kill!' : 'Click the foe to attack · Esc cancels',
      x + 36, 436, 14, '#ffe9b8', 'left', false);
  } else {
    text(state.abilityMode ? '✦ ABILITY TARGETING' : 'HOW THIS TURN WORKS', x + 36, 358, 15, '#f0a03c', 'left', true);
    const lines = state.abilityMode
      ? ['Click a highlighted target to unleash it.', 'Red tiles = ability reach. Esc cancels.']
      : ['1. Click a hero (or press 1–4 / Tab).',
         '2. Blue tiles = move · red tiles = attack reach.',
         '3. Hover a foe for the damage forecast, click to strike.',
         'Forest: +2 DEF & evade · Hill: +2 ATK · Shrine heals.'];
    lines.forEach((ln, i) => text(ln, x + 36, 384 + i * 22, 14.5, '#d8ecf2', 'left', false));
  }
  // battle log
  text('BATTLE LOG', x + 20, 480, 13, '#f0a03c', 'left', true);
  state.log.slice(-6).forEach((ln, i) => text(ln, x + 20, 504 + i * 21, 14, i === 5 ? '#fff' : '#a9c6d4', 'left', false));
  // hero roster mini-cards
  livingUnits(state, 'hero').concat(state.units.filter(u => u.side === 'hero' && u.dead)).forEach((u, i) => {
    const cx = x + 20 + i * 102;
    ctx.fillStyle = state.selected === u ? 'rgba(255,209,102,0.2)' : 'rgba(255,255,255,0.05)';
    rr(cx, 638, 94, 52, 8); ctx.fill();
    ctx.globalAlpha = u.dead ? 0.35 : 1;
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(cx + 16, 656, 10, 0, 7); ctx.fill();
    text(u.name, cx + 32, 656, 14, '#fff', 'left', true);
    text(u.dead ? 'FALLEN' : u.hp + '/' + u.maxHp + ' HP' + (u.acted ? ' ✓' : ''), cx + 12, 678, 12.5, '#bfe3d8', 'left', false);
    ctx.globalAlpha = 1;
  });
  // End Turn button
  const canEnd = state.screen === 'play' && state.phase === 'player';
  ctx.fillStyle = canEnd ? '#f0a03c' : '#3a4a55'; rr(x + 20, 702, PANEL_W - 40, 62, 10); ctx.fill();
  text(canEnd ? 'END TURN  [E]  —  foes move next' : state.screen === 'play' ? 'ENEMY PHASE…' : 'MISSION COMPLETE', x + PANEL_W / 2, 733, 20,
    canEnd ? '#2a1a05' : '#9fc4d8', 'center', true);
}

function drawEffects(state, t) {
  for (const p of state.projectiles) {
    ctx.strokeStyle = p.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 7); ctx.fill();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.font = 'bold ' + f.size + 'px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(10,16,22,0.9)'; ctx.lineWidth = 4;
    ctx.strokeText(f.str, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.str, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(state) {
  if (!state.banner) return;
  ctx.fillStyle = 'rgba(10,20,28,0.85)'; rr(190, 566, 620, 88, 14); ctx.fill();
  ctx.strokeStyle = '#f0a03c'; ctx.lineWidth = 2.5; rr(190, 566, 620, 88, 14); ctx.stroke();
  text(state.banner.title, 500, 600, 32, '#ffd166', 'center', true);
  text(state.banner.sub, 500, 634, 16.5, '#e8f4f8', 'center', false);
}

function drawTitle(state, t) {
  ctx.fillStyle = 'rgba(8,16,26,0.72)'; ctx.fillRect(0, 0, 1280, 800);
  text('🏮', 640, 150, 54, '#ffd166', 'center', false);
  text('LANTERNFALL TACTICS', 640, 222, 58, '#ffd166', 'center', true);
  text('Four wardens. One river valley. The Ashen Host comes at dusk.', 640, 272, 21, '#d8ecf2', 'center', false);
  const cards = Object.values(HERO_CLASSES);
  cards.forEach((c, i) => {
    const x = 190 + i * 232;
    ctx.fillStyle = 'rgba(18,36,47,0.95)'; rr(x, 316, 212, 196, 12); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 2.5; rr(x, 316, 212, 196, 12); ctx.stroke();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 106, 362, 26, 0, 7); ctx.fill();
    text(c.name, x + 106, 408, 22, '#fff', 'center', true);
    text(c.title, x + 106, 432, 15, c.color, 'center', true);
    text('HP ' + c.hp + ' · ATK ' + c.atk + ' · MOV ' + c.move + ' · RNG ' + c.range[0] + '–' + c.range[1], x + 106, 458, 13.5, '#bfe3d8', 'center', false);
    text('✦ ' + c.ability.name, x + 106, 484, 15, '#7fe0c3', 'center', true);
  });
  ctx.fillStyle = '#f0a03c'; rr(490, 548, 300, 66, 12); ctx.fill();
  text('▶  BEGIN MISSION 1', 640, 581, 24, '#2a1a05', 'center', true);
  text('Click heroes · blue = move · red = attack reach · hover foes for forecasts · Q ability · E end turn',
    640, 652, 16, '#9fc4d8', 'center', false);
  text('3 missions: Ember Ford → Shrine Pines → the Pyre Tyrant. Heroes level up and carry wounds between maps.',
    640, 682, 16, '#9fc4d8', 'center', false);
}

function drawSettlement(state) {
  ctx.fillStyle = 'rgba(8,16,26,0.78)'; ctx.fillRect(0, 0, 1280, 800);
  const won = state.screen === 'victory';
  text(won ? '🏮 VICTORY — THE LANTERNS HOLD' : '🌑 DEFEAT — THE VALLEY GOES DARK', 640, 108, 42,
    won ? '#ffd166' : '#ff8a70', 'center', true);
  text(MISSIONS[state.mission].name + '  ·  cleared in ' + state.turn + ' turns  ·  foes felled ' +
    state.stats.kills + '  ·  damage dealt ' + state.stats.dealt + '  ·  taken ' + state.stats.taken,
    640, 152, 18, '#d8ecf2', 'center', false);
  // campaign map: three nodes along the river
  text('CAMPAIGN MAP', 640, 196, 15, '#f0a03c', 'center', true);
  ctx.strokeStyle = '#3a6a86'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(300, 300); ctx.quadraticCurveTo(640, 220, 980, 300); ctx.stroke();
  MISSIONS.forEach((m, i) => {
    const x = 300 + i * 340, y = i === 1 ? 252 : 300;
    const doneNode = i < state.mission || (won && i === state.mission);
    ctx.fillStyle = doneNode ? '#f0a03c' : '#2c4a5e';
    ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    text(doneNode ? '✓' : String(i + 1), x, y, 28, doneNode ? '#2a1a05' : '#bfe3d8', 'center', true);
    text(m.name.split('·')[1].trim(), x, y + 58, 17, '#fff', 'center', true);
  });
  // squad settlement cards
  state.units.filter(u => u.side === 'hero').forEach((u, i) => {
    const x = 190 + i * 232;
    ctx.fillStyle = 'rgba(18,36,47,0.95)'; rr(x, 404, 212, 150, 12); ctx.fill();
    ctx.strokeStyle = u.dead ? '#5a6a72' : u.color; ctx.lineWidth = 2.5; rr(x, 404, 212, 150, 12); ctx.stroke();
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(x + 106, 442, 22, 0, 7); ctx.fill();
    text(u.name + ' · Lv' + u.level, x + 106, 482, 19, '#fff', 'center', true);
    text(u.dead ? 'FALLEN — revives at half HP' : 'HP ' + u.hp + '/' + u.maxHp + (won ? '  ·  LEVEL UP! +2 ATK' : ''),
      x + 106, 510, 14, u.dead ? '#ff9d8a' : '#7fe0c3', 'center', false);
    text(u.title, x + 106, 534, 13.5, '#9fc4d8', 'center', false);
  });
  ctx.fillStyle = '#f0a03c'; rr(470, 592, 340, 66, 12); ctx.fill();
  const last = state.mission >= MISSIONS.length - 1;
  text(!won ? '↻  RETRY MISSION  [R]' : last ? '🏆 CAMPAIGN COMPLETE — PLAY AGAIN' : '▶  NEXT MISSION  [Enter]',
    640, 625, 22, '#2a1a05', 'center', true);
}

function render(state, t) {
  ctx.save();
  if (state.shake > 0) ctx.translate((rand() - 0.5) * state.shake, (rand() - 0.5) * state.shake);
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, '#16283a'); bg.addColorStop(1, '#0d1c26');
  ctx.fillStyle = bg; ctx.fillRect(-10, -10, 1300, 820);
  drawTopBar(state);
  // board frame
  ctx.fillStyle = '#0e1e28'; rr(BX - 6, BY - 6, COLS * TILE + 12, ROWS * TILE + 12, 10); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(state, x, y, t);
  drawOverlays(state, t);
  const sorted = state.units.slice().sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(state, u, t);
  drawEffects(state, t);
  drawTurnStrip(state, t);
  drawPanel(state, t);
  drawBanner(state);
  if (state.screen === 'title') drawTitle(state, t);
  if (state.screen === 'victory' || state.screen === 'defeat') drawSettlement(state);
  ctx.restore();
}
