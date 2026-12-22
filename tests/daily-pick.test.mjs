// Unit checks for the Game of the Day and Surprise me pick rules in js/app/views/daily-pick.js.
// Run: node tests/daily-pick.test.mjs
import assert from 'node:assert/strict';
import { GAMES } from '../js/app/data/games.js';

const store = { getItem() { return null; }, setItem() {}, removeItem() {} };
globalThis.window = { localStorage: store };
globalThis.localStorage = store;
const { dayNumber, gameOfDay, surprisePick } = await import('../js/app/views/daily-pick.js');

let n = 0;
const check = (name, fn) => { fn(); n += 1; console.log('ok', name); };

check('day number counts whole UTC days', () => {
  assert.equal(dayNumber(new Date(Date.UTC(1970, 0, 1))), 0);
  assert.equal(dayNumber(new Date(Date.UTC(1970, 0, 2))), 1);
  assert.equal(dayNumber(new Date(Date.UTC(2026, 11, 23))) - dayNumber(new Date(Date.UTC(2026, 11, 22))), 1);
});

check('the same day gives the same game for everyone', () => {
  const a = gameOfDay(new Date(Date.UTC(2026, 11, 22, 0, 1)));
  const b = gameOfDay(new Date(Date.UTC(2026, 11, 22, 23, 59)));
  assert.equal(a.id, b.id);
});

check('the game changes on the next day', () => {
  for (let d = 0; d < 40; d += 1) {
    const today = gameOfDay(new Date(Date.UTC(2026, 0, 1 + d)));
    const next = gameOfDay(new Date(Date.UTC(2026, 0, 2 + d)));
    assert.notEqual(today.id, next.id);
  }
});

check('index = day number modulo the games list length', () => {
  const date = new Date(Date.UTC(2026, 11, 22));
  assert.equal(gameOfDay(date).id, GAMES[dayNumber(date) % GAMES.length].id);
  assert.equal(gameOfDay(date).id, 'byte-brawl');
});

check('every game gets a turn within one full cycle', () => {
  const seen = new Set();
  for (let d = 0; d < GAMES.length; d += 1) seen.add(gameOfDay(new Date(Date.UTC(2026, 0, 1 + d))).id);
  assert.equal(seen.size, GAMES.length);
});

check('Surprise me never picks the open game (every game, every random value)', () => {
  const seq = [0, 0.0001, 0.25, 0.5, 0.75, 0.9999];
  for (const id of GAMES.map((g) => g.id)) {
    for (let i = 0; i < 200; i += 1) {
      const pick = surprisePick(id);
      assert.ok(pick && pick.id !== id, `picked ${pick && pick.id} while open ${id}`);
    }
    for (const r of seq) {
      const pick = surprisePick(id, () => r);
      assert.ok(pick && pick.id !== id, `picked ${pick && pick.id} while open ${id} (r=${r})`);
    }
  }
});

check('Surprise me picks a catalog game when nothing is open', () => {
  for (const r of [0, 0.5, 0.9999]) {
    const pick = surprisePick('', () => r);
    assert.ok(pick && GAMES.some((g) => g.id === pick.id));
  }
  const pick = surprisePick('');
  assert.ok(pick && GAMES.some((g) => g.id === pick.id));
});

check('Surprise me picks a different game for every kind of random value', () => {
  for (const r of [0, 0.0001, 0.05, 0.2, 0.35, 0.4999, 0.5, 0.65, 0.8, 0.95, 0.9999]) {
    assert.notEqual(surprisePick('tower-rush', () => r).id, 'tower-rush');
  }
});

check('Surprise me stays random over all games except the open one', () => {
  const seen = new Set();
  for (let i = 0; i < 400; i += 1) seen.add(surprisePick('tower-rush').id);
  assert.ok(seen.size > GAMES.length / 2);
  assert.ok(!seen.has('tower-rush'));
});

console.log(`${n} checks passed`);
