'use strict';
// Seeded random helpers so staged screenshots and play-tests are repeatable.
let rngState = 123456789;
function seedRandom(seed) { rngState = (seed >>> 0) || 1; }
function rand() {
  rngState ^= rngState << 13; rngState ^= rngState >>> 17; rngState ^= rngState << 5;
  return ((rngState >>> 0) % 100000) / 100000;
}
function randInt(lo, hi) { return lo + Math.floor(rand() * (hi - lo + 1)); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
function tileKey(x, y) { return x + ',' + y; }
