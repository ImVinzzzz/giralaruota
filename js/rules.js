/* Regole di punteggio. Funzioni pure sui dati dei giocatori ({name, roundScore, totalScore}). */
import { VOWEL_COST, MIN_WIN_ROUND_SCORE } from './constants.js';

/** Il giocatore ha abbastanza punti di manche per comprare una vocale? */
export const canBuyVowel = player => player.roundScore >= VOWEL_COST;

/** Addebita il costo della vocale (da chiamare solo se canBuyVowel). */
export function chargeVowel(player) { player.roundScore -= VOWEL_COST; }

/** Punti guadagnati chiamando una consonante: occorrenze × valore dello spicchio. */
export const pointsForLetter = (count, spinValue) => count * spinValue;

/** Spicchio RADDOPPIA: il punteggio di manche raddoppia. */
export function doubleRoundScore(player) { player.roundScore *= 2; }

/** Punti incassati da chi vince la manche (con minimo garantito). */
export const roundAward = roundScore => Math.max(roundScore, MIN_WIN_ROUND_SCORE);

/** Assegna la manche al vincitore e ritorna i punti assegnati. */
export function awardRound(player) {
  const award = roundAward(player.roundScore);
  player.totalScore += award;
  return award;
}

/** Indice del giocatore successivo. */
export const nextPlayerIndex = (current, total) => (current + 1) % total;

/** Classifica finale con ex aequo (ranking "alla olimpica"): a pari punti, stessa posizione;
 *  la posizione successiva salta tanti posti quanti sono i pari merito (es. 1, 1, 3, 4 · 1, 2, 2, 4 · 1, 1, 1).
 *  Restituisce [{ player, place, tied }], ordinato per punteggio decrescente (a pari punti, ordine di inserimento). */
export function rankPlayers(players) {
  const sorted = [...players].sort((a, b) => b.totalScore - a.totalScore);
  const ranked = sorted.map((player, i) => {
    const firstSame = sorted.findIndex(p => p.totalScore === player.totalScore);
    return { player, place: firstSame + 1, tied: false };
  });
  ranked.forEach(r => { r.tied = ranked.filter(o => o.place === r.place).length > 1; });
  return ranked;
}
