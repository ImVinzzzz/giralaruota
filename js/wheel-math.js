/* Calcoli della ruota (puri, testabili): spicchi tutti uguali, puntatore in alto. */

/** Pianifica un giro: sceglie lo spicchio d'arrivo e di quanti gradi ruotare. */
export function planSpin(n, startAngle, random = Math.random) {
  const tIdx = Math.floor(random() * n);
  const deg = 360 / n;
  // punto d'arrivo dentro lo spicchio, lontano dai bordi (tra il 20% e l'80%)
  const within = tIdx * deg + random() * deg * 0.6 + deg * 0.2;
  const curMod = startAngle % 360;
  const wantMod = (360 - within + 3600) % 360;
  let extra = (wantMod - curMod + 360) % 360;
  if (extra < 15) extra += 360;
  const spins = 6 + Math.floor(random() * 4);
  return { tIdx, totalRot: spins * 360 + extra };
}

/** Indice dello spicchio sotto il puntatore quando la ruota è ruotata di `angle` gradi (in senso orario). */
export function segmentAtPointer(n, angle) {
  const a = (((360 - (angle % 360)) % 360) + 360) % 360;
  return Math.floor(a / (360 / n)) % n;
}
