/* Effetti sonori, con muto e volume (preferenze salvate). */
import { loadAudioPrefs, saveAudioPrefs } from './storage.js';

const FILES = {
  ok: 'ok.mp3', ko: 'ko.mp3', winner: 'winner.mp3',
  manche: 'manche.mp3', passa: 'passa.mp3', perde: 'perde.mp3',
};
const AUDIO = {};
let prefs = { muted: false, volume: 1 };

function applyPrefs() {
  Object.values(AUDIO).forEach(a => { a.muted = prefs.muted; a.volume = prefs.volume; });
}

export function initAudio() {
  prefs = loadAudioPrefs();
  for (const [key, file] of Object.entries(FILES)) {
    const a = new Audio(file);
    a.preload = 'auto';
    AUDIO[key] = a;
  }
  applyPrefs();
}

export function playSound(key) {
  const sound = AUDIO[key];
  if (!sound || prefs.muted) return;
  sound.currentTime = 0;
  // alcuni browser bloccano la riproduzione senza un'interazione dell'utente
  sound.play().catch(() => {});
}

export const getAudioPrefs = () => ({ ...prefs });

export function setMuted(muted) {
  prefs.muted = !!muted;
  applyPrefs();
  if (prefs.muted) Object.values(AUDIO).forEach(a => a.pause());
  saveAudioPrefs(prefs);
}

export function setVolume(volume) {
  prefs.volume = Math.min(1, Math.max(0, Number(volume) || 0));
  applyPrefs();
  saveAudioPrefs(prefs);
}
