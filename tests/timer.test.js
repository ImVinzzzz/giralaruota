/* Test del timer di turno con un orologio finto: node --test */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTimer } from '../js/timer.js';

function fakeClock() {
  let t = 0, nextId = 1;
  const timers = new Map();
  return {
    now: () => t,
    setIntervalFn: fn => { const id = nextId++; timers.set(id, fn); return id; },
    clearIntervalFn: id => timers.delete(id),
    active: () => timers.size,
    advance(ms, step = 200) {
      for (let done = 0; done < ms; done += step) { t += step; [...timers.values()].forEach(f => f()); }
    },
  };
}

function setup(duration = 60) {
  const clock = fakeClock();
  const log = { ticks: [], states: [], expired: 0 };
  const timer = createTimer({
    duration, now: clock.now,
    setIntervalFn: clock.setIntervalFn, clearIntervalFn: clock.clearIntervalFn,
    onTick: (ms, total) => log.ticks.push([ms, total]),
    onState: s => log.states.push(s),
    onExpire: () => { log.expired++; },
  });
  return { clock, log, timer };
}

test('parte da 60 secondi e scade dopo 60 s', () => {
  const { clock, log, timer } = setup(60);
  timer.start();
  assert.equal(timer.getState(), 'running');
  assert.deepEqual(log.ticks[0], [60000, 60000]);
  clock.advance(59000);
  assert.equal(log.expired, 0);
  clock.advance(1200);
  assert.equal(log.expired, 1);
  assert.equal(timer.getState(), 'idle');
  assert.equal(clock.active(), 0);
});

test('start(30): giro da 30 secondi (consonante dopo la ruota)', () => {
  const { clock, log, timer } = setup(60);
  timer.start(30);
  assert.deepEqual(log.ticks[0], [30000, 30000]);
  clock.advance(29000);
  assert.equal(log.expired, 0);
  clock.advance(1200);
  assert.equal(log.expired, 1);
});

test('start() dopo start(30) torna alla durata base di 60 s', () => {
  const { clock, log, timer } = setup(60);
  timer.start(30);
  clock.advance(5000);
  timer.start();
  assert.deepEqual(log.ticks.at(-1), [60000, 60000]);
  clock.advance(30500);
  assert.equal(log.expired, 0);
});

test('pause conserva il tempo rimasto e resume riprende da lì (popup Soluzione + Annulla)', () => {
  const { clock, log, timer } = setup(60);
  timer.start();
  clock.advance(20000);
  assert.equal(timer.pause(), true);
  assert.equal(timer.getState(), 'paused');
  const left = timer.getLeftMs();
  assert.ok(left <= 40000 && left > 39000);
  clock.advance(120000);                      // il tempo passa ma il timer è sospeso
  assert.equal(log.expired, 0);
  assert.equal(timer.resume(), true);
  clock.advance(39000);
  assert.equal(log.expired, 0);
  clock.advance(1500);
  assert.equal(log.expired, 1);
});

test('resume mantiene la durata del giro (30 s) e pause/resume da fermo non fanno nulla', () => {
  const { clock, log, timer } = setup(60);
  assert.equal(timer.pause(), false);
  assert.equal(timer.resume(), false);
  timer.start(30);
  clock.advance(10000);
  timer.pause();
  timer.resume();
  assert.equal(log.ticks.at(-1)[1], 30000);
  clock.advance(20500);
  assert.equal(log.expired, 1);
});

test('stop azzera e non fa scadere', () => {
  const { clock, log, timer } = setup(60);
  timer.start();
  clock.advance(10000);
  timer.stop();
  assert.equal(timer.getState(), 'idle');
  clock.advance(120000);
  assert.equal(log.expired, 0);
  assert.equal(clock.active(), 0);
});

test('sequenza degli stati', () => {
  const { clock, log, timer } = setup(60);
  timer.start(); timer.pause(); timer.resume(); timer.stop();
  assert.deepEqual(log.states, ['running', 'paused', 'running', 'idle']);
});
