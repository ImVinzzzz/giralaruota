/* Interfaccia: tutto ciò che legge/scrive il DOM. Non contiene regole di gioco. */
import { G } from './state.js';
import { TURN_TIME, TIMER_WARN, TIMER_DANGER } from './constants.js';
import { escapeHtml, fmt } from './utils.js';
import { isLetterFound } from './board-logic.js';

const $ = id => document.getElementById(id);

/* ────────────────────────────  SCHERMATE  ──────────────────────────── */
export function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}
export const isScreenActive = id => !!$(id) && $(id).classList.contains('active');

/* ────────────────────────────  TOAST  ──────────────────────────── */
let toastTm;

/** Icona Font Awesome (Solid) come markup HTML. Usare SOLO con nomi di classe costanti. */
export const faIcon = name => `<i class="fa-solid ${name}"></i>`;

/** Toast con icona opzionale (il messaggio resta testo puro: sicuro con i nomi dei giocatori). */
export function toast(msg, icon) {
  const el = $('toast');
  el.textContent = '';
  if (icon) {
    const i = document.createElement('i');
    i.className = 'fa-solid ' + icon;
    el.appendChild(i);
  }
  el.appendChild(document.createTextNode(msg));
  el.classList.add('on');
  clearTimeout(toastTm);
  toastTm = setTimeout(() => el.classList.remove('on'), 2800);
}

/* ────────────────────────────  MODALI (con gestione del focus)  ──────────────────────────── */
let lastFocus = null;

export function openModal(id, focusId) {
  lastFocus = document.activeElement;
  const el = $(id);
  el.classList.add('on');
  const target = focusId ? $(focusId) : el.querySelector('button');
  if (target) target.focus();
}
export function closeModal(id) {
  $(id).classList.remove('on');
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  lastFocus = null;
}
export const isModalOpen = () => !!document.querySelector('.overlay.on, .overlay-bottom.on');

/** Con un modale aperto, Tab resta dentro il modale. */
export function trapTab(e) {
  const open = document.querySelector('.overlay.on, .overlay-bottom.on');
  if (!open) return;
  const items = [...open.querySelectorAll('button:not([disabled])')];
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (!open.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function runEvCallback() {
  if (G.evCallback) { const cb = G.evCallback; G.evCallback = null; cb(); }
}

/* Soluzione: popup compatto in basso */
export function openSolve(playerName) {
  $('solve-sub').textContent = `${playerName} ha dato la soluzione. È corretta?`;
  // il focus parte su ANNULLA: un tasto premuto per caso non conferma né boccia la soluzione
  openModal('modal-solve', 'btn-solve-cancel');
}
export const closeSolve = () => closeModal('modal-solve');
export const isSolveOpen = () => $('modal-solve').classList.contains('on');

/* Eventi (Passamano, Perde tutto, Raddoppia) */
export function showEvent(icon, title, sub, cb) {
  $('ev-icon').innerHTML = icon;   // solo markup icona FA generato da faIcon()
  $('ev-title').textContent = title;
  $('ev-sub').textContent = sub;
  G.evCallback = cb;
  openModal('modal-event', 'btn-event-ok');
}
export function closeEventModal() { closeModal('modal-event'); runEvCallback(); }

/* Annuncio vittoria (piccolo, in basso) */
export function showWin(icon, title, sub, cb) {
  $('win-icon').innerHTML = icon;  // solo markup icona FA generato da faIcon()
  $('win-title').textContent = title;
  $('win-sub').textContent = sub;
  G.evCallback = cb;
  openModal('modal-win', 'btn-win-ok');
}
export function closeWinModal() { closeModal('modal-win'); runEvCallback(); }

/* ────────────────────────────  TIMER DI TURNO  ──────────────────────────── */
export function renderTurnTimer(msLeft, totalMs = TURN_TIME * 1000) {
  const box = $('turn-timer');
  if (!box) return;
  const left = Math.max(0, Math.ceil(msLeft / 1000));
  const pct = Math.max(0, Math.min(100, (msLeft / totalMs) * 100));
  const k = totalMs / (TURN_TIME * 1000);   // soglie scalate sulla durata del giro (45 s o 30 s)
  box.classList.toggle('warn', left <= TIMER_WARN * k && left > TIMER_DANGER * k);
  box.classList.toggle('danger', left <= TIMER_DANGER * k);
  $('turn-timer-val').textContent = left;
  $('turn-timer-bar').style.width = pct + '%';
}
export function setTimerState(state) {
  const box = $('turn-timer');
  if (!box) return;
  box.classList.toggle('idle', state === 'idle');
  box.classList.toggle('paused', state === 'paused');
  if (state === 'idle') {
    box.classList.remove('warn', 'danger');
    $('turn-timer-val').textContent = '—';
    $('turn-timer-bar').style.width = '100%';
  }
}

/* ────────────────────────────  SCHERMATA GIOCATORI  ──────────────────────────── */
export function getPlayerCount() {
  const v = $('player-count').value;
  return v ? Number(v) : 0;
}
export function resetPlayerCount() { $('player-count').value = ''; }
export function updatePlayerInputs() {
  const count = getPlayerCount();
  $('players-details').style.display = count > 0 ? 'grid' : 'none';
  for (let i = 1; i <= 6; i++) {
    const visible = i <= count;
    $(`player-row-${i}`).style.display = visible ? 'flex' : 'none';
    if (!visible) $(`p${i}`).value = '';
  }
}
export function readPlayerNames(count) {
  return Array.from({ length: count }, (_, i) => $(`p${i + 1}`).value.trim() || `Giocatore ${i + 1}`);
}
export function setPhrasesWarning(msg) {
  const el = $('phrases-warning');
  if (!el) return;
  el.textContent = '';
  if (msg) {
    const i = document.createElement('i');
    i.className = 'fa-solid fa-triangle-exclamation';
    el.appendChild(i);
    el.appendChild(document.createTextNode(' ' + msg));
  }
  el.hidden = !msg;
}
export function showResumeBox(text) {
  $('resume-text').textContent = text;
  $('resume-box').hidden = false;
}
export function hideResumeBox() { $('resume-box').hidden = true; }

/* ────────────────────────────  TRANSIZIONE  ──────────────────────────── */
export function renderTransition(index, total, topic, playerName) {
  $('tr-manche').textContent = `TABELLONE ${index + 1} DI ${total}`;
  $('tr-topic').textContent = topic.toUpperCase();
  $('tr-player').textContent = playerName;
}

/* ────────────────────────────  TABELLONE  ──────────────────────────── */
export function renderGrid() {
  const el = $('board-grid');
  el.innerHTML = '';
  G.grid.forEach(row => row.forEach(cell => {
    const d = document.createElement('div');
    d.className = `cell cell-${cell.type}`;
    if (cell.type === 'letter' && cell.revealed) {
      d.classList.add('revealed');
      d.textContent = cell.char;
    }
    el.appendChild(d);
  }));
}

function markUsed(btn, letter) {
  btn.disabled = true;
  btn.classList.add(isLetterFound(G.grid, letter) ? 'found' : 'miss');
}

/** Tastiera delle consonanti (le vocali sono nel pannello a sinistra). */
export function renderKeyboard(onLetter) {
  const el = $('keyboard');
  el.innerHTML = '';
  ['BCDFGHJ', 'KLMNPQR', 'STVWXYZ'].forEach(row => {
    const rd = document.createElement('div');
    rd.className = 'kb-row';
    row.split('').forEach(l => {
      const b = document.createElement('button');
      b.className = 'kb-key'; b.id = 'kb-' + l; b.textContent = l; b.type = 'button';
      b.setAttribute('aria-label', `Consonante ${l}`);
      b.onclick = () => onLetter(l);
      if (G.usedLetters.has(l)) markUsed(b, l);
      rd.appendChild(b);
    });
    el.appendChild(rd);
  });
  syncKeyboard();
}

export function renderVowels(onVowel) {
  const el = $('vowel-row');
  el.innerHTML = '';
  ['A', 'E', 'I', 'O', 'U'].forEach(v => {
    const b = document.createElement('button');
    b.className = 'vow-key'; b.id = 'vow-' + v; b.textContent = v; b.type = 'button';
    b.setAttribute('aria-label', `Compra la vocale ${v}`);
    b.onclick = () => onVowel(v);
    if (G.usedLetters.has(v)) markUsed(b, v);
    el.appendChild(b);
  });
  syncVowels();
}

/** Segna una lettera appena chiamata (tastiera o vocali) come trovata/assente. */
export function markKey(letter, found) {
  const btn = $('kb-' + letter) || $('vow-' + letter);
  if (!btn) return;
  btn.disabled = true;
  btn.classList.add(found ? 'found' : 'miss');
}

export function syncKeyboard() {
  const canType = G.phase === 'guess' || G.phase === 'raddoppia';
  document.querySelectorAll('.kb-key').forEach(b => {
    if (!G.usedLetters.has(b.textContent)) b.disabled = !canType;
  });
  const spinBtn = $('btn-spin');
  if (spinBtn) spinBtn.disabled = G.phase !== 'spin' || G.spinning;
  const solveBtn = $('btn-solve');
  // SOLUZIONE solo nella fase di scelta: bloccata durante il giro, la scelta della consonante e le attese
  if (solveBtn) solveBtn.disabled = G.spinning || G.phase !== 'spin';
  syncVowels();
}

export function syncVowels() {
  const canBuy = G.phase === 'spin' && !G.spinning;
  document.querySelectorAll('.vow-key').forEach(b => {
    if (!G.usedLetters.has(b.textContent)) b.disabled = !canBuy;
  });
  const sec = document.querySelector('.vowel-section');
  if (sec) sec.classList.toggle('disabled', !canBuy);
}

export function setResult(text) { $('result-val').textContent = text; }
export function setTopic(topic) { $('g-topic').textContent = topic.toUpperCase(); }

export function renderScores() {
  const el = $('score-cards');
  el.innerHTML = '';
  $('turn-name').textContent = G.players[G.curPlayer].name;
  G.players.forEach((p, i) => {
    const d = document.createElement('div');
    d.className = 'sc-card' + (i === G.curPlayer ? ' active' : '');
    d.innerHTML = `
      <div class="sc-name">${escapeHtml(p.name)}</div>
      <div class="sc-round-lbl">MANCHE</div>
      <div class="sc-round-val">${fmt(p.roundScore)}</div>
      <hr class="sc-divider">
      <div class="sc-total-row">
        <span class="sc-total-lbl">TOTALE</span>
        <span class="sc-total-val">${fmt(p.totalScore)}</span>
      </div>`;
    el.appendChild(d);
  });
}

export function updateDots() {
  const container = $('g-dots');
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < G.boards.length; i++) {
    const dot = document.createElement('div');
    dot.className = 'g-dot';
    if (i < G.curBoard) dot.classList.add('done');
    if (i === G.curBoard) dot.classList.add('now');
    container.appendChild(dot);
  }
}

/* ────────────────────────────  PODIO  ──────────────────────────── */
/** ranked: [{ player, place, tied }] da rankPlayers().
 *  Stessa posizione = stessa riga e stesso stile (1° = oro). */
export function renderPodium(ranked) {
  const stage = $('podium-stage');
  stage.innerHTML = '';
  // una riga per posizione: i pari merito stanno affiancati
  const rows = [];
  ranked.forEach(r => {
    const last = rows[rows.length - 1];
    if (last && last[0].place === r.place) last.push(r); else rows.push([r]);
  });
  let di = 0;
  rows.forEach(group => {
    const row = document.createElement('div');
    row.className = `p-row${group.length > 1 ? ' p-row-tied' : ''}`;
    row.style.setProperty('--n', group.length);
    group.forEach(({ player: p, place: pc, tied }) => {
      const name = escapeHtml(String(p.name).toUpperCase());
      const div = document.createElement('div');
      div.className = `p-place p-place-${pc}${tied ? ' p-tied' : ''} anim-up`;
      div.style.animationDelay = `${di++ * 0.18}s`;
      const badge = tied
        ? `<div class="podium-tie-badge">EX AEQUO</div>`
        : '';
      const blockContent = pc === 1
        ? `<div class="winner-card">
            <div class="winner-crown">${faIcon('fa-crown')}</div>
            <div class="winner-name">${name}</div>
            <div class="winner-score">${fmt(p.totalScore)}</div>
            ${badge}
          </div>`
        : `<div class="podium-mini-card">
            <div class="podium-mini-accent"></div>
            <div class="podium-mini-body">
              <div class="podium-mini-name">${name}</div>
              <div class="podium-mini-score">${fmt(p.totalScore)}</div>
            </div>
            ${badge}
          </div>`;
      div.innerHTML = `
        <div class="p-name">${name}</div>
        <div class="p-score">${fmt(p.totalScore)}</div>
        <div class="p-block">${blockContent}</div>`;
      row.appendChild(div);
    });
    stage.appendChild(row);
  });
}

/* ────────────────────────────  CORIANDOLI  ──────────────────────────── */
export function spawnConfetti() {
  const c = $('confetti');
  c.innerHTML = '';
  const cols = ['#FFD700', '#FF4D4D', '#4FC3F7', '#81C784', '#CE93D8', '#FFB74D', '#fff'];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('div');
    p.className = 'cpiece';
    const size = 6 + Math.random() * 10;
    p.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;
      background:${cols[Math.floor(Math.random() * cols.length)]};
      border-radius:${Math.random() > .5 ? '50%' : '3px'};
      animation-duration:${2 + Math.random() * 3}s;
      animation-delay:${Math.random() * 0.6}s;
      transform:rotate(${Math.random() * 360}deg);`;
    c.appendChild(p);
  }
  setTimeout(() => { c.innerHTML = ''; }, 6000);
}

/* ────────────────────────────  AUDIO (controlli)  ──────────────────────────── */
export function renderAudioControls({ muted, volume }) {
  const btn = $('btn-mute');
  btn.innerHTML = faIcon(muted ? 'fa-volume-xmark' : 'fa-volume-high');
  btn.setAttribute('aria-pressed', String(muted));
  btn.setAttribute('aria-label', muted ? 'Audio disattivato: riattiva' : 'Audio attivo: disattiva');
  $('vol-range').value = Math.round(volume * 100);
}
