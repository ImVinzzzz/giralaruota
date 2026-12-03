/* Stato di gioco condiviso tra i moduli. */
export const G = {
  boards:       [],    // tabelloni della partita scelta
  phrasesFile:  null,  // nome del file JSON caricato (null = frasi di esempio)
  players:      [],    // [{name, roundScore, totalScore}]
  curPlayer:    0,
  curBoard:     0,
  grid:         [],    // 4 × 14 [{type, char, revealed}]
  usedLetters:  new Set(),
  spinResult:   null,
  wheelAngle:   0,
  spinning:     false,
  phase:        'spin',   // 'spin' | 'guess' | 'raddoppia' | 'wait' (pausa tra un'azione e il cambio turno)
  evCallback:   null,
};
