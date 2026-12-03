/* Test della logica pura: node --test  (nessun browser necessario) */
import test from 'node:test';
import assert from 'node:assert/strict';

import { baseChar, escapeHtml, fmt, normalizeBoardEntry, isValidBoardsFile } from '../js/utils.js';
import {
  packWords, buildGrid, revealLetter, revealAll, allRevealed, isLetterFound, revealFromUsed,
} from '../js/board-logic.js';
import {
  canBuyVowel, chargeVowel, pointsForLetter, doubleRoundScore, roundAward, awardRound, nextPlayerIndex, rankPlayers,
} from '../js/rules.js';
import { planSpin, segmentAtPointer } from '../js/wheel-math.js';
import { VOWEL_COST, MIN_WIN_ROUND_SCORE, TURN_TIME, GUESS_TIME } from '../js/constants.js';

/* ───────── utils ───────── */
test('baseChar toglie gli accenti', () => {
  assert.equal(baseChar('È'), 'E');
  assert.equal(baseChar('à'), 'a');
  assert.equal(baseChar('B'), 'B');
});

test('escapeHtml neutralizza i caratteri pericolosi (nomi dei giocatori)', () => {
  assert.equal(escapeHtml('<b>"A&B"</b>'), '&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;');
  assert.equal(escapeHtml("l'asso"), 'l&#39;asso');
});

test('fmt usa il formato italiano (il punto separa le migliaia da 5 cifre in su, come da standard CLDR)', () => {
  assert.equal(fmt(10000), '10.000');
  assert.equal(fmt(1250000), '1.250.000');
  assert.equal(fmt(0), '0');
});

test('normalizeBoardEntry mette tutto in maiuscolo', () => {
  const b = normalizeBoardEntry({ id: 1, topic: 'cinema', phrase: 'nuovo cinema', wheel: [] });
  assert.equal(b.topic, 'CINEMA');
  assert.equal(b.phrase, 'NUOVO CINEMA');
});

test('isValidBoardsFile accetta solo file con boards e wheel', () => {
  const ok = { boards: [{ phrase: 'A', wheel: [{}] }] };
  assert.equal(isValidBoardsFile(ok), true);
  assert.equal(isValidBoardsFile(null), false);
  assert.equal(isValidBoardsFile({}), false);
  assert.equal(isValidBoardsFile({ boards: [] }), false);
  assert.equal(isValidBoardsFile({ boards: [{ phrase: 'A' }] }), false);
});

/* ───────── tabellone ───────── */
test('packWords: righe da al massimo 14 caratteri', () => {
  assert.deepEqual(packWords('DEVE IL SUO NOME A UN ORNITOLOGO DI PHILADELPHIA'),
    [['DEVE', 'IL', 'SUO'], ['NOME', 'A', 'UN'], ['ORNITOLOGO', 'DI'], ['PHILADELPHIA']]);
});

test('buildGrid: 4 righe × 14 colonne, frase centrata, punteggiatura già visibile', () => {
  const grid = buildGrid("L'OLOTURIA");
  assert.equal(grid.length, 4);
  assert.ok(grid.every(r => r.length === 14));
  const letters = grid.flat().filter(c => c.type === 'letter');
  assert.equal(letters.length, 10);
  const apostrophe = letters.find(c => c.char === "'");
  assert.equal(apostrophe.revealed, true);
  assert.equal(letters.filter(c => c.revealed).length, 1);   // solo l'apostrofo
});

test('revealLetter scopre tutte le occorrenze e ignora gli accenti', () => {
  const grid = buildGrid('È LA FINE');
  assert.equal(revealLetter(grid, 'E'), 2);   // È e E di FINE
  assert.equal(revealLetter(grid, 'E'), 0);   // già scoperta
  assert.equal(isLetterFound(grid, 'E'), true);
  assert.equal(isLetterFound(grid, 'Z'), false);
});

test('revealAll / allRevealed', () => {
  const grid = buildGrid('CIAO');
  assert.equal(allRevealed(grid), false);
  revealAll(grid);
  assert.equal(allRevealed(grid), true);
});

test('revealFromUsed ricostruisce le lettere scoperte (ripresa partita)', () => {
  const grid = buildGrid('CIAO MONDO');
  revealFromUsed(grid, new Set(['O', 'C', 'Z']));
  const shown = grid.flat().filter(c => c.type === 'letter' && c.revealed).map(c => c.char).sort().join('');
  assert.equal(shown, 'COOO');   // C di CIAO e le tre O (CIAO, MONDO)
});

/* ───────── regole ───────── */
test('vocale: servono 500 punti e costa 500', () => {
  const p = { name: 'A', roundScore: 499, totalScore: 0 };
  assert.equal(canBuyVowel(p), false);
  p.roundScore = 500;
  assert.equal(canBuyVowel(p), true);
  chargeVowel(p);
  assert.equal(p.roundScore, 500 - VOWEL_COST);
});

test('consonante: occorrenze × valore; RADDOPPIA raddoppia il punteggio di manche', () => {
  assert.equal(pointsForLetter(3, 300), 900);
  const p = { name: 'A', roundScore: 700, totalScore: 0 };
  doubleRoundScore(p);
  assert.equal(p.roundScore, 1400);
});

test('vittoria della manche: minimo garantito 1.000 punti', () => {
  assert.equal(roundAward(200), MIN_WIN_ROUND_SCORE);
  assert.equal(roundAward(2500), 2500);
  const p = { name: 'A', roundScore: 300, totalScore: 100 };
  assert.equal(awardRound(p), 1000);
  assert.equal(p.totalScore, 1100);
});

test('nextPlayerIndex gira in tondo', () => {
  assert.equal(nextPlayerIndex(0, 3), 1);
  assert.equal(nextPlayerIndex(2, 3), 0);
});

test('tempi: 60 s per scegliere, 30 s per la consonante', () => {
  assert.equal(TURN_TIME, 60);
  assert.equal(GUESS_TIME, 30);
});

/* ───────── ruota ───────── */
test('planSpin: la ruota si ferma sullo spicchio previsto, da qualsiasi angolo di partenza', () => {
  for (const n of [6, 12, 24]) {
    for (let i = 0; i < 300; i++) {
      const start = Math.random() * 360;
      const { tIdx, totalRot } = planSpin(n, start);
      assert.ok(totalRot >= 6 * 360);
      assert.equal(segmentAtPointer(n, start + totalRot), tIdx, `n=${n} start=${start}`);
    }
  }
});

/* ───────── classifica finale con ex aequo ───────── */
const mk = (...scores) => scores.map((totalScore, i) => ({ name: `G${i + 1}`, roundScore: 0, totalScore }));
const places = ranked => ranked.map(r => r.place);

test('rankPlayers: nessun pari merito, posizioni 1, 2, 3', () => {
  const r = rankPlayers(mk(1000, 3000, 2000));
  assert.deepEqual(places(r), [1, 2, 3]);
  assert.deepEqual(r.map(x => x.player.name), ['G2', 'G3', 'G1']);
  assert.ok(r.every(x => !x.tied));
});

test('rankPlayers: ex aequo al primo posto, il successivo salta al 3°', () => {
  const r = rankPlayers(mk(3000, 3000, 1000));
  assert.deepEqual(places(r), [1, 1, 3]);
  assert.deepEqual(r.map(x => x.tied), [true, true, false]);
});

test('rankPlayers: ex aequo al secondo posto (non solo per il vincitore)', () => {
  const r = rankPlayers(mk(1500, 4000, 1500, 500));
  assert.deepEqual(places(r), [1, 2, 2, 4]);
  assert.deepEqual(r.map(x => x.tied), [false, true, true, false]);
});

test('rankPlayers: ex aequo in coda (ultimo posto)', () => {
  const r = rankPlayers(mk(5000, 2000, 2000, 2000));
  assert.deepEqual(places(r), [1, 2, 2, 2]);
});

test('rankPlayers: tutti a pari punti, e doppia coppia di pari merito', () => {
  assert.deepEqual(places(rankPlayers(mk(2000, 2000, 2000))), [1, 1, 1]);
  assert.deepEqual(places(rankPlayers(mk(3000, 3000, 1000, 1000, 0))), [1, 1, 3, 3, 5]);
});

test('rankPlayers: non modifica l\'array originale e gestisce i casi limite', () => {
  const players = mk(100, 300, 200);
  rankPlayers(players);
  assert.deepEqual(players.map(p => p.name), ['G1', 'G2', 'G3']);
  assert.deepEqual(rankPlayers([]), []);
  assert.deepEqual(places(rankPlayers(mk(0))), [1]);
});
