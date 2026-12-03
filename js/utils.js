/* Funzioni di utilità pure (nessun accesso al DOM: testabili con node --test). */

/** Toglie gli accenti: È → E, à → a. */
export const baseChar = c => String(c).normalize('NFD').replace(/[̀-ͯ]/g, '');

const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Rende sicuro un testo da inserire in innerHTML (es. i nomi dei giocatori). */
export const escapeHtml = s => String(s).replace(/[&<>"']/g, ch => HTML_ESC[ch]);

/** Numero con separatore italiano delle migliaia: 1000 → "1.000". */
export const fmt = n => n.toLocaleString('it-IT');

/** Argomento e frase sempre in maiuscolo. */
export const normalizeBoardEntry = board => ({
  ...board,
  topic: (board.topic || '').toUpperCase(),
  phrase: (board.phrase || '').toUpperCase(),
});

/** Controlla che il contenuto di un file di partita abbia la struttura attesa. */
export function isValidBoardsFile(data) {
  return !!data && Array.isArray(data.boards) && data.boards.length > 0 &&
    data.boards.every(b => b && typeof b.phrase === 'string' && Array.isArray(b.wheel) && b.wheel.length > 0);
}
