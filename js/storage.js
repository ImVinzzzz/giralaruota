/* localStorage con try/catch: in modalità privata o con l'archiviazione bloccata il gioco funziona lo stesso. */
import { SAVE_KEY, AUDIO_KEY } from './constants.js';

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

/* — Partita in corso — */
export function loadSave() {
  const s = read(SAVE_KEY);
  return s && s.v === 1 && Array.isArray(s.players) && s.players.length >= 2 ? s : null;
}
export const writeSave = state => write(SAVE_KEY, { v: 1, ...state, savedAt: Date.now() });
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* niente */ } }

/* — Preferenze audio — */
export function loadAudioPrefs() {
  const p = read(AUDIO_KEY) || {};
  return {
    muted: !!p.muted,
    volume: typeof p.volume === 'number' ? Math.min(1, Math.max(0, p.volume)) : 1,
  };
}
export const saveAudioPrefs = prefs => write(AUDIO_KEY, prefs);
