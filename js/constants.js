/* Costanti di gioco, modificabili in un punto solo. */
export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
export const VOWEL_COST = 500;            // punti per comprare una vocale
export const MIN_WIN_ROUND_SCORE = 1000;  // minimo garantito a chi vince la manche

export const TURN_TIME = 45;     // secondi per scegliere: gira / vocale / soluzione
export const GUESS_TIME = 30;    // secondi per chiamare la consonante dopo aver girato la ruota
// Soglie dei colori, riferite al timer da TURN_TIME: con il timer da GUESS_TIME si scalano in proporzione
export const TIMER_WARN = 15;    // sotto questa soglia la barra diventa arancione
export const TIMER_DANGER = 7.5;  // sotto questa soglia la barra diventa rossa e pulsa

export const GRID_COLS = 14;
export const GRID_ROWS = 4;

export const SPIN_DURATION = 4200;  // ms

export const SAVE_KEY = 'giraLaRuota.partita.v1';
export const AUDIO_KEY = 'giraLaRuota.audio.v1';
