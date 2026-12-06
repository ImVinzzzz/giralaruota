/* Punto d'ingresso: collega i pulsanti, la tastiera fisica, l'audio e il service worker. */
import { G } from './state.js';
import { VOWELS } from './constants.js';
import { loadSave } from './storage.js';
import { initAudio, getAudioPrefs, setMuted, setVolume } from './audio.js';
import { initWheel, refreshWheel, loadWheelIcons } from './wheel.js';
import * as ui from './ui.js';
import * as game from './game.js';

const $ = id => document.getElementById(id);

/* ────────────────────────────  PULSANTI  ──────────────────────────── */
function bindButtons() {
  // logo → schermata giocatori (anche da tastiera)
  const logo = $('screen-logo');
  const goPlayers = () => ui.showScreen('screen-players');
  logo.addEventListener('click', goPlayers);
  logo.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goPlayers(); }
  });

  $('phrases-select').addEventListener('change', game.loadBoards);
  $('player-count').addEventListener('change', ui.updatePlayerInputs);
  $('btn-start').addEventListener('click', game.startGame);
  $('btn-resume').addEventListener('click', game.resumeGame);
  $('btn-discard-save').addEventListener('click', game.discardSave);

  $('btn-go').addEventListener('click', () => game.launchBoard());
  $('btn-spin').addEventListener('click', game.spin);
  $('btn-solve').addEventListener('click', game.promptSolve);

  $('btn-solve-yes').addEventListener('click', () => game.resolveSolve(true));
  $('btn-solve-no').addEventListener('click', () => game.resolveSolve(false));
  $('btn-solve-cancel').addEventListener('click', game.cancelSolve);

  $('btn-event-ok').addEventListener('click', ui.closeEventModal);
  $('btn-win-ok').addEventListener('click', ui.closeWinModal);
}

/* ────────────────────────────  TASTIERA FISICA  ────────────────────────────
   Durante la partita le consonanti si possono battere sulla tastiera del dispositivo.
   Le vocali no, di proposito: costano 500 punti e un tasto premuto per errore non deve addebitarli. */
const CONSONANT = /^[A-Z]$/;

function onKeyDown(e) {
  if (e.key === 'Tab') { ui.trapTab(e); return; }
  if (e.key === 'Escape') {
    if (ui.isSolveOpen()) { e.preventDefault(); game.cancelSolve(); }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (!ui.isScreenActive('screen-game') || ui.isModalOpen()) return;
  const t = e.target;
  if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  if (e.key.length !== 1) return;
  const letter = e.key.toUpperCase();
  if (CONSONANT.test(letter) && !VOWELS.has(letter)) game.handleLetter(letter);
}

/* ────────────────────────────  AUDIO  ──────────────────────────── */
function bindAudioControls() {
  ui.renderAudioControls(getAudioPrefs());
  $('btn-mute').addEventListener('click', () => {
    setMuted(!getAudioPrefs().muted);
    ui.renderAudioControls(getAudioPrefs());
  });
  $('vol-range').addEventListener('input', e => {
    setVolume(Number(e.target.value) / 100);
    if (getAudioPrefs().muted && Number(e.target.value) > 0) setMuted(false);
    ui.renderAudioControls(getAudioPrefs());
  });
}

/* ────────────────────────────  SERVICE WORKER (uso offline)  ──────────────────────────── */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!secure) return;
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker non attivo:', err));
}

/* ────────────────────────────  AVVIO  ──────────────────────────── */
async function init() {
  initAudio();
  initWheel();
  bindButtons();
  bindAudioControls();
  document.addEventListener('keydown', onKeyDown);

  await game.populatePhrasesSelect();
  await game.loadBoards();
  ui.resetPlayerCount();
  ui.updatePlayerInputs();
  game.drawInitialWheel();

  // etichette e icone della ruota usano i font: appena sono pronti si ridisegna
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('700 13px Oswald'), document.fonts.load('400 13px "Bebas Neue"'), loadWheelIcons()])
      .then(() => {
        const b = G.boards[G.curBoard];
        if (b) refreshWheel(G.wheelAngle, b.wheel);
      })
      .catch(() => {});
  }

  const save = loadSave();
  if (save) ui.showResumeBox(game.describeSave(save));

  registerServiceWorker();
}

init();
