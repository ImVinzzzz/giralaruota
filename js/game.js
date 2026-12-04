/* Flusso di gioco: turni, ruota, lettere, vocali, soluzione, timer, salvataggio. */
import { G } from './state.js';
import { FALLBACK_BOARDS } from './fallback.js';
import { TURN_TIME, GUESS_TIME, VOWEL_COST } from './constants.js';
import { normalizeBoardEntry, isValidBoardsFile, fmt } from './utils.js';
import { buildGrid, revealLetter, revealAll, allRevealed, revealFromUsed } from './board-logic.js';
import {
  canBuyVowel, chargeVowel, pointsForLetter, doubleRoundScore, awardRound, nextPlayerIndex, rankPlayers,
} from './rules.js';
import { createTimer } from './timer.js';
import { playSound } from './audio.js';
import { loadSave, writeSave, clearSave } from './storage.js';
import { drawWheel, animateSpin } from './wheel.js';
import * as ui from './ui.js';

/* ────────────────────────────  TIMER DI TURNO  ────────────────────────────
   - 45 s (TURN_TIME) per SCEGLIERE l'azione: gira, compra una vocale o dai la soluzione (phase 'spin').
   - 30 s (GUESS_TIME) per CHIAMARE LA CONSONANTE dopo il giro (phase 'guess' o 'raddoppia').
   Si ferma durante il giro della ruota, gli eventi, l'acquisto di una vocale e dopo la lettera chiamata;
   con il popup Soluzione è in pausa e, se si annulla, riprende dai secondi rimasti.
   Riparte da capo a ogni nuova scelta o cambio giocatore. Allo scadere la mano passa. */
const timer = createTimer({
  duration: TURN_TIME,
  onTick: (ms, total) => ui.renderTurnTimer(ms, total),
  onState: state => ui.setTimerState(state),
  onExpire: onTurnTimeout,
});

function onTurnTimeout() {
  if (!['spin', 'guess', 'raddoppia'].includes(G.phase) || G.spinning) return;
  const missedLetter = G.phase !== 'spin';
  playSound('passa');
  nextPlayer();   // riavvia il timer per il giocatore successivo
  const next = G.players[G.curPlayer].name;
  ui.toast(missedLetter
    ? `Tempo scaduto per la consonante! Tocca a ${next}`
    : `Tempo scaduto! Tocca a ${next}`, 'fa-stopwatch');
}

/* ────────────────────────────  CARICAMENTO PARTITE  ──────────────────────────── */
async function fetchBoardsFile(filename) {
  const r = await fetch(`datas/${encodeURIComponent(filename)}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  if (!isValidBoardsFile(data)) throw new Error('struttura del file non valida');
  return data.boards.map(normalizeBoardEntry);
}

/** Carica i tabelloni del file scelto nel menù; se non riesce usa le frasi di esempio e lo segnala. */
export async function loadBoards() {
  const select = document.getElementById('phrases-select');
  const filename = select ? select.value : '';
  ui.setPhrasesWarning('');
  try {
    if (!filename) throw new Error('nessuna partita selezionata');
    G.boards = await fetchBoardsFile(filename);
    G.phrasesFile = filename;
  } catch (err) {
    console.warn('Caricamento partita non riuscito:', err);
    G.boards = FALLBACK_BOARDS.map(normalizeBoardEntry);
    G.phrasesFile = null;
    const msg = `Impossibile caricare «${filename || '—'}» (${err.message}): uso le frasi di esempio.`;
    ui.setPhrasesWarning(msg);
    ui.toast(msg, 'fa-triangle-exclamation');
  }
}

export async function populatePhrasesSelect() {
  const select = document.getElementById('phrases-select');
  if (!select) return;
  try {
    const response = await fetch('datas/index.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const files = await response.json();
    if (!Array.isArray(files) || files.length === 0) throw new Error('elenco vuoto');
    files.sort();
    select.innerHTML = '';
    files.forEach((filename, idx) => {
      const option = document.createElement('option');
      option.value = filename;
      option.textContent = filename.replace(/\.json$/i, '');
      option.selected = idx === 0;
      select.appendChild(option);
    });
  } catch (err) {
    console.error('Elenco partite non disponibile (datas/index.json):', err);
    select.innerHTML = '<option value="Cinque.json" selected>Cinque</option>';
    ui.setPhrasesWarning('Elenco delle partite non disponibile (datas/index.json).');
  }
}

/* ────────────────────────────  SALVATAGGIO / RIPRESA  ──────────────────────────── */
function saveGame(stage = 'game', over = {}) {
  const curBoard = over.curBoard ?? G.curBoard;
  writeSave({
    stage,                                   // 'game' (manche in corso) | 'transition' (tra due manche)
    phrasesFile: G.phrasesFile,
    boardCount: G.boards.length,
    phrase: G.boards[curBoard] ? G.boards[curBoard].phrase : null,
    curBoard,
    curPlayer: over.curPlayer ?? G.curPlayer,
    players: G.players,
    usedLetters: [...G.usedLetters],
  });
}

/** Descrizione breve della partita salvata, per il pulsante «Riprendi». */
export function describeSave(s) {
  const names = s.players.map(p => p.name).join(', ');
  const total = s.boardCount;
  const where = s.curBoard >= total
    ? 'partita conclusa'
    : `tabellone ${s.curBoard + 1} di ${total}`;
  return `Partita salvata: ${where} · ${s.players.length} giocatori (${names})`;
}

export async function resumeGame() {
  const s = loadSave();
  if (!s) { ui.hideResumeBox(); return; }
  try {
    G.boards = s.phrasesFile ? await fetchBoardsFile(s.phrasesFile) : FALLBACK_BOARDS.map(normalizeBoardEntry);
    G.phrasesFile = s.phrasesFile || null;
  } catch (err) {
    discardSave();
    ui.toast(`Impossibile riprendere la partita: ${err.message}`);
    return;
  }
  // se i tabelloni sono stati modificati nel frattempo, la partita salvata non è più valida
  const board = G.boards[s.curBoard];
  const sameBoards = G.boards.length === s.boardCount &&
    (board ? board.phrase === s.phrase : s.stage === 'transition');
  if (!sameBoards) {
    discardSave();
    ui.toast('I tabelloni sono cambiati: la partita salvata non può essere ripresa.');
    return;
  }
  G.players = s.players.map(p => ({
    name: String(p.name).slice(0, 18),
    roundScore: Number(p.roundScore) || 0,
    totalScore: Number(p.totalScore) || 0,
  }));
  G.curBoard = s.curBoard;
  G.curPlayer = Math.min(Math.max(0, s.curPlayer | 0), G.players.length - 1);
  ui.hideResumeBox();
  if (s.stage === 'transition') {
    if (G.curBoard >= G.boards.length) showPodium(); else showTransition();
  } else {
    launchBoard({ resume: true, usedLetters: s.usedLetters });
  }
}

export function discardSave() { clearSave(); ui.hideResumeBox(); }

/* ────────────────────────────  AVVIO PARTITA  ──────────────────────────── */
export function startGame() {
  const count = ui.getPlayerCount();
  if (count < 2) return;
  G.players = ui.readPlayerNames(count).map(name => ({ name, roundScore: 0, totalScore: 0 }));
  G.curBoard = 0;
  G.curPlayer = 0;
  discardSave();
  showTransition();
}

export function showTransition() {
  const b = G.boards[G.curBoard];
  ui.renderTransition(G.curBoard, G.boards.length, b.topic, G.players[G.curPlayer].name);
  ui.showScreen('screen-transition');
}

export function launchBoard(opts = {}) {
  const b = G.boards[G.curBoard];
  if (opts.resume) {
    G.usedLetters = new Set(opts.usedLetters || []);
  } else {
    G.players.forEach(p => { p.roundScore = 0; });
    G.usedLetters = new Set();
  }
  G.spinResult = null;
  G.spinning = false;
  G.phase = 'spin';
  G.grid = buildGrid(b.phrase);
  if (opts.resume) revealFromUsed(G.grid, G.usedLetters);

  ui.setTopic(b.topic);
  ui.updateDots();
  ui.renderGrid();
  ui.renderKeyboard(handleLetter);
  ui.renderVowels(handleVowel);
  ui.renderScores();
  ui.setResult('—');
  drawWheel(G.wheelAngle, b.wheel);
  ui.syncKeyboard();

  ui.showScreen('screen-game');
  timer.start();
  saveGame('game');
}

/** Disegna la ruota del primo tabellone (anteprima mentre si scelgono i giocatori). */
export function drawInitialWheel() {
  const segs = (G.boards[G.curBoard] || FALLBACK_BOARDS[0]).wheel;
  drawWheel(G.wheelAngle, segs);
}

/* ────────────────────────────  TURNI  ──────────────────────────── */
function nextPlayer() {
  G.curPlayer = nextPlayerIndex(G.curPlayer, G.players.length);
  G.phase = 'spin';
  G.spinResult = null;
  ui.setResult('—');
  ui.renderScores();
  ui.syncKeyboard();
  timer.start();
  saveGame();
}

/** Torna alla scelta dell'azione dello stesso giocatore (dopo una lettera o una vocale trovata). */
function backToChoice() {
  G.phase = 'spin';
  G.spinResult = null;
  ui.setResult('—');
  ui.syncKeyboard();
  timer.start();
  saveGame();
}

/** Blocca i comandi durante la breve pausa prima di un cambio turno o di una vittoria. */
function lockInput() {
  G.phase = 'wait';
  ui.syncKeyboard();
}

/* ────────────────────────────  VOCALI E CONSONANTI  ──────────────────────────── */
export function handleVowel(letter) {
  if (G.usedLetters.has(letter)) return;
  if (G.phase !== 'spin' || G.spinning) return;

  const p = G.players[G.curPlayer];
  if (!canBuyVowel(p)) {
    ui.toast(`Punti insufficienti! Servono ${VOWEL_COST} pt per acquistare una vocale.`);
    return;
  }

  timer.stop();
  chargeVowel(p);
  G.usedLetters.add(letter);
  const count = revealLetter(G.grid, letter);
  ui.markKey(letter, count > 0);
  ui.renderGrid();
  ui.renderScores();

  if (count > 0) {
    playSound('ok');
    ui.toast(`Vocale "${letter}": ${count} trovata/e  (−${VOWEL_COST} pt)`, 'fa-champagne-glasses');
    if (allRevealed(G.grid)) { lockInput(); setTimeout(() => boardSolved(G.curPlayer), 700); return; }
    backToChoice();
  } else {
    playSound('ko');
    ui.toast(`"${letter}" non presente  (−${VOWEL_COST} pt). Turno al prossimo...`);
    lockInput();
    setTimeout(nextPlayer, 1400);
  }
}

export function handleLetter(letter) {
  if (G.usedLetters.has(letter)) return;
  if (G.phase !== 'guess' && G.phase !== 'raddoppia') return;

  timer.stop();
  G.usedLetters.add(letter);
  const count = revealLetter(G.grid, letter);
  ui.markKey(letter, count > 0);
  ui.renderGrid();

  if (count > 0) {
    playSound('ok');
    const p = G.players[G.curPlayer];
    if (G.phase === 'raddoppia') {
      doubleRoundScore(p);
      ui.toast(`${count} lettera/e trovata/e — PUNTEGGIO RADDOPPIATO!`, 'fa-champagne-glasses');
    } else {
      const pts = pointsForLetter(count, G.spinResult.value);
      p.roundScore += pts;
      ui.toast(`${count} × ${G.spinResult.value} = +${pts} punti!`);
    }
    ui.renderScores();
    if (allRevealed(G.grid)) { lockInput(); setTimeout(() => boardSolved(G.curPlayer), 700); return; }
    backToChoice();
  } else {
    playSound('ko');
    ui.toast('Lettera non presente! Turno al prossimo...');
    lockInput();
    setTimeout(nextPlayer, 1300);
  }
}

/* ────────────────────────────  RUOTA  ──────────────────────────── */
export function spin() {
  if (G.spinning || G.phase !== 'spin') return;
  timer.stop();
  G.spinning = true;
  ui.syncKeyboard();
  ui.setResult('...');

  animateSpin(G.boards[G.curBoard].wheel, G.wheelAngle, {
    onFrame: angle => { G.wheelAngle = angle; drawWheel(angle); },
    onDone: (angle, idx) => {
      G.wheelAngle = angle;
      drawWheel(angle);
      G.spinning = false;
      onSpinDone(idx);
    },
  });
}

function onSpinDone(idx) {
  const seg = G.boards[G.curBoard].wheel[idx];
  G.spinResult = seg;
  ui.setResult(seg.type === 'score' ? `${seg.value} PT` : seg.label.replace('\n', ' '));

  if (seg.type === 'score') {
    G.phase = 'guess';
    ui.syncKeyboard();
    timer.start(GUESS_TIME);   // 30 secondi per chiamare la consonante
    ui.toast(`${seg.value} punti! Chiama una lettera (${GUESS_TIME} secondi).`);
  } else if (seg.type === 'passamano') {
    playSound('passa');
    ui.showEvent(ui.faIcon('fa-people-arrows'), 'PASSAMANO!', 'Il turno passa al prossimo concorrente.', () => nextPlayer());
  } else if (seg.type === 'perdetutto') {
    playSound('perde');
    const name = G.players[G.curPlayer].name;
    ui.showEvent(ui.faIcon('fa-skull'), 'PERDE TUTTO!', `${name} perde i punti della manche in corso!`, () => {
      G.players[G.curPlayer].roundScore = 0;
      ui.renderScores();
      nextPlayer();
    });
  } else if (seg.type === 'raddoppia') {
    G.phase = 'raddoppia';
    ui.showEvent(ui.faIcon('fa-xmark fa-width-auto') + ui.faIcon('fa-2 fa-width-auto'), 'RADDOPPIA!',
      'Chiama una lettera: se è presente, il tuo punteggio di manche si raddoppia!',
      () => { ui.syncKeyboard(); timer.start(GUESS_TIME); });
  }
}

/* ────────────────────────────  SOLUZIONE  ──────────────────────────── */
export function promptSolve() {
  if (G.spinning || G.phase !== 'spin') return;   // niente soluzione durante il giro o la scelta della consonante
  timer.pause();   // durante la soluzione il tempo è sospeso (riprende se si annulla)
  ui.openSolve(G.players[G.curPlayer].name);
}

export function cancelSolve() {
  if (!ui.isSolveOpen()) return;
  ui.closeSolve();
  timer.resume();  // riparte dai secondi rimasti
}

export function resolveSolve(ok) {
  ui.closeSolve();
  timer.stop();
  lockInput();
  if (ok) {
    playSound('manche');
    revealAll(G.grid);
    ui.renderGrid();
    ui.spawnConfetti();
    setTimeout(() => boardSolved(G.curPlayer), 600);
  } else {
    ui.toast('Soluzione errata! Turno al prossimo...');
    setTimeout(nextPlayer, 1300);
  }
}

/* ────────────────────────────  FINE MANCHE E PODIO  ──────────────────────────── */
function boardSolved(winIdx) {
  timer.stop();
  revealAll(G.grid);
  ui.renderGrid();
  ui.spawnConfetti();

  const w = G.players[winIdx];
  const award = awardRound(w);
  ui.renderScores();

  const nextBoard = G.curBoard + 1;
  const nextIdx = nextPlayerIndex(winIdx, G.players.length);
  // salvo subito lo stato successivo: un refresh durante l'annuncio non fa perdere i punti
  saveGame('transition', { curBoard: nextBoard, curPlayer: nextIdx });

  ui.showWin(ui.faIcon('fa-trophy'), `${w.name} VINCE LA MANCHE!`,
    `Manche: ${fmt(award)} pt  ·  Totale: ${fmt(w.totalScore)} pt`,
    () => {
      G.curBoard = nextBoard;
      if (G.curBoard >= G.boards.length) setTimeout(showPodium, 300);
      else { G.curPlayer = nextIdx; showTransition(); }
    });
}

function showPodium() {
  clearSave();   // partita conclusa
  ui.renderPodium(rankPlayers(G.players));   // gestisce gli ex aequo in qualsiasi posizione
  ui.spawnConfetti();
  playSound('winner');
  ui.showScreen('screen-podium');
}

export function restartGame() {
  timer.stop();
  ui.showScreen('screen-players');
  ui.resetPlayerCount();
  ui.updatePlayerInputs();
}
