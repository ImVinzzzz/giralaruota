/* Ruota (canvas). La ruota viene disegnata UNA volta su un canvas fuori schermo ("sprite") per ogni
   tabellone; a ogni frame si ruota soltanto lo sprite. Supporta gli schermi HiDPI (devicePixelRatio). */
import { SPIN_DURATION } from './constants.js';
import { planSpin } from './wheel-math.js';

let canvas = null, ctx = null;
let size = 248, C = 124, R = 112;   // derivati dal canvas in initWheel()
let dpr = 1;
let sprite = null, spriteSegs = null;

// Icone degli spicchi speciali (Font Awesome Solid): le stesse dei popup degli eventi
const SEG_ICONS = {
  perdetutto: '\uf54c',   // fa-skull
  passamano:  '\ue068',   // fa-people-arrows
  raddoppia:  '\uf00d2',  // fa-xmark + fa-2 (×2)
};
const ICON_FONT = '"Font Awesome 7 Free"';

/** Carica il font delle icone: il canvas non può disegnarle finché non è pronto. */
export function loadWheelIcons() {
  return document.fonts.load(`900 14px ${ICON_FONT}`, Object.values(SEG_ICONS).join(''));
}

/** Icona scura sugli spicchi chiari, bianca su quelli scuri (colore in formato #RRGGBB). */
function iconColor(bg) {
  const [r, gr, b] = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * gr + 0.114 * b > 140 ? '#1C2833' : '#fff';
}

export function initWheel() {
  canvas = document.getElementById('wheel-canvas');
  if (!canvas) return;
  size = canvas.width || 248;            // dimensione dichiarata in index.html (attributo width)
  C = size / 2;
  R = C - 12;
  dpr = Math.max(1, window.devicePixelRatio || 1);
  canvas.style.setProperty('--wheel-size', size + 'px');   // dimensione visiva (CSS)
  canvas.width = Math.round(size * dpr);                   // risoluzione reale
  canvas.height = Math.round(size * dpr);
  ctx = canvas.getContext('2d');
}

function buildSprite(segs) {
  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const g = off.getContext('2d');
  g.scale(dpr, dpr);
  g.translate(C, C);

  const n = segs.length;
  const aps = (2 * Math.PI) / n;   // ampiezza di ogni spicchio

  // alone esterno
  const og = g.createRadialGradient(0, 0, R - 2, 0, 0, R + 8);
  og.addColorStop(0, 'rgba(255,215,0,0.35)');
  og.addColorStop(1, 'transparent');
  g.beginPath(); g.arc(0, 0, R + 6, 0, 2 * Math.PI);
  g.fillStyle = og; g.fill();

  // 1. spicchi
  segs.forEach((seg, i) => {
    const sa = -Math.PI / 2 + i * aps;
    g.beginPath(); g.moveTo(0, 0);
    g.arc(0, 0, R, sa, sa + aps); g.closePath();
    g.fillStyle = seg.color; g.fill();
    g.strokeStyle = seg.color; g.lineWidth = 1; g.stroke();
  });

  // 2. linee di separazione (solo tra colori diversi) e cerchio esterno
  segs.forEach((seg, i) => {
    const ea = -Math.PI / 2 + (i + 1) * aps;
    if (seg.color !== segs[(i + 1) % n].color) {
      g.beginPath(); g.moveTo(0, 0);
      g.lineTo(R * Math.cos(ea), R * Math.sin(ea));
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1.5; g.stroke();
    }
  });
  g.beginPath(); g.arc(0, 0, R, 0, 2 * Math.PI);
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1.5; g.stroke();

  // 3. etichette
  segs.forEach((seg, i) => {
    if (!seg.label) return;
    g.save();
    g.rotate(-Math.PI / 2 + i * aps + aps / 2);
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 4;
    const lines = seg.label.split('\n');
    const dist = R * (SEG_ICONS[seg.type] ? 0.56 : 0.64);   // se c'è l'icona, il testo sta più al centro
    if (lines.length === 1) {
      const fs = seg.type === 'score' ? (seg.value >= 1000 ? 11 : 13) : (seg.label.length > 8 ? 10 : 12);
      g.font = `bold ${fs}px Oswald,sans-serif`;
      g.fillText(seg.label, dist, 5);
    } else {
      g.font = 'bold 10px Oswald,sans-serif';
      g.fillText(lines[0], dist, -4);
      g.fillText(lines[1], dist, 9);
    }
    g.restore();
  });

  // 4. icone degli spicchi speciali, vicino al bordo esterno (la parte più larga)
  segs.forEach((seg, i) => {
    const icon = SEG_ICONS[seg.type];
    if (!icon) return;
    const dist = R * 0.86;
    const chord = 2 * dist * Math.sin(aps / 2);            // larghezza dello spicchio a quella distanza
    const fs = Math.min(15, Math.round(chord * 0.6));
    g.save();
    g.rotate(-Math.PI / 2 + i * aps + aps / 2);
    g.translate(dist, 0);
    g.rotate(Math.PI / 2);                                 // dritta quando lo spicchio è sotto il puntatore
    g.font = `900 ${fs}px ${ICON_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = iconColor(seg.color);
    g.fillText(icon, 0, 0, chord * 0.85);
    g.restore();
  });

  // perno centrale
  const cg = g.createRadialGradient(0, 0, 1, 0, 0, 20);
  cg.addColorStop(0, '#FFE55C'); cg.addColorStop(1, '#8B6000');
  g.beginPath(); g.arc(0, 0, 20, 0, 2 * Math.PI);
  g.fillStyle = cg; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.stroke();

  return off;
}

/** Disegna la ruota ruotata di `angleDeg` gradi. Se `segs` cambia, ricostruisce lo sprite. */
export function drawWheel(angleDeg, segs) {
  if (!ctx) return;
  if (segs && segs !== spriteSegs) { sprite = buildSprite(segs); spriteSegs = segs; }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  if (sprite) {
    ctx.save();
    ctx.translate(C, C);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.drawImage(sprite, -C, -C, size, size);
    ctx.restore();
  }

  // puntatore fisso in alto
  ctx.save();
  ctx.translate(C, C - R + 2);
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-9, -18); ctx.lineTo(9, -18); ctx.closePath();
  ctx.fillStyle = '#FFD700'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

/** Ridisegna ricostruendo lo sprite (es. dopo il caricamento dei font, usati nelle etichette). */
export function refreshWheel(angleDeg, segs) {
  spriteSegs = null;
  drawWheel(angleDeg, segs);
}

/** Anima un giro. onFrame(angolo) a ogni frame; onDone(angoloFinale, indiceSpicchio) alla fine. */
export function animateSpin(segs, startAngle, { onFrame, onDone }) {
  const { tIdx, totalRot } = planSpin(segs.length, startAngle);
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min((now - t0) / SPIN_DURATION, 1);
    const e = 1 - Math.pow(1 - p, 3.5);   // rallentamento finale
    onFrame(startAngle + totalRot * e);
    if (p < 1) requestAnimationFrame(tick);
    else onDone((startAngle + totalRot) % 360, tIdx);
  }
  requestAnimationFrame(tick);
}
