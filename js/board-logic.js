/* Logica del tabellone (griglia 14 × 4). Funzioni pure: nessun accesso al DOM. */
import { GRID_COLS, GRID_ROWS } from './constants.js';
import { baseChar } from './utils.js';

/** Dispone le parole in righe da al massimo `cols` caratteri. */
export function packWords(phrase, cols = GRID_COLS) {
  const words = phrase.toUpperCase().split(' ').filter(Boolean);
  const rows = [];
  let cur = [], curLen = 0;
  for (const w of words) {
    const need = curLen === 0 ? w.length : w.length + 1;
    if (curLen + need <= cols) { cur.push(w); curLen += need; }
    else { if (cur.length) rows.push(cur); cur = [w]; curLen = w.length; }
  }
  if (cur.length) rows.push(cur);
  return rows;
}

/** Costruisce la griglia: ogni cella è {type:'empty'|'space'|'letter', char, revealed}. */
export function buildGrid(phrase) {
  const rows = packWords(phrase);
  const grid = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    const rowStr = (rows[r] || []).join(' ');
    const startCol = Math.floor((GRID_COLS - rowStr.length) / 2);
    const cells = [];
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = c - startCol;
      if (!rowStr.length || idx < 0 || idx >= rowStr.length) {
        cells.push({ type: 'empty', char: null, revealed: false });
      } else if (rowStr[idx] === ' ') {
        cells.push({ type: 'space', char: null, revealed: false });
      } else {
        const char = rowStr[idx];
        const isLetter = /^[A-Z]$/i.test(baseChar(char));
        // punteggiatura e simboli sono già visibili
        cells.push({ type: 'letter', char, revealed: !isLetter });
      }
    }
    grid.push(cells);
  }
  return grid;
}

/** Scopre tutte le occorrenze di una lettera (accenti ignorati). Ritorna quante ne ha scoperte. */
export function revealLetter(grid, letter) {
  const target = baseChar(letter);
  let count = 0;
  grid.forEach(row => row.forEach(cell => {
    if (cell.type === 'letter' && !cell.revealed && baseChar(cell.char) === target) {
      cell.revealed = true;
      count++;
    }
  }));
  return count;
}

export function revealAll(grid) {
  grid.forEach(row => row.forEach(cell => { if (cell.type === 'letter') cell.revealed = true; }));
}

export function allRevealed(grid) {
  return grid.every(row => row.every(cell => cell.type !== 'letter' || cell.revealed));
}

/** La lettera è stata scoperta almeno una volta sul tabellone? */
export function isLetterFound(grid, letter) {
  const target = baseChar(letter);
  return grid.some(row => row.some(cell =>
    cell.type === 'letter' && cell.revealed && baseChar(cell.char) === target));
}

/** Ricostruisce le lettere scoperte a partire dall'elenco delle lettere già chiamate (ripresa partita). */
export function revealFromUsed(grid, usedLetters) {
  usedLetters.forEach(l => revealLetter(grid, l));
}
