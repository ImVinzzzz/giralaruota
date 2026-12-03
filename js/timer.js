/* Timer di turno, indipendente dal DOM (si può testare con un orologio finto).

   Stati:  'idle' (fermo)  →  start([secondi])  →  'running'  →  pause()  →  'paused'  →  resume()  →  'running'
   start() senza argomento usa la durata base; start(30) avvia un conto alla rovescia da 30 secondi.
   Allo scadere chiama onExpire() e torna 'idle'.
   Usa una scadenza assoluta (now() + durata), quindi resta preciso anche se il browser rallenta la scheda. */
export function createTimer({
  duration,                 // secondi
  now = Date.now,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
  tickMs = 200,
  onTick = () => {},        // (msRimasti, msTotaliDelGiro)
  onState = () => {},       // ('idle' | 'running' | 'paused')
  onExpire = () => {},
} = {}) {
  let total = duration * 1000;   // durata del giro in corso
  let id = null;
  let deadline = 0;
  let pausedLeft = 0;
  let state = 'idle';

  const left = () => Math.max(0, deadline - now());
  const setState = s => { state = s; onState(s); };
  const clear = () => { if (id !== null) { clearIntervalFn(id); id = null; } };

  function loop() {
    const l = left();
    onTick(l, total);
    if (l <= 0) { stop(); onExpire(); }
  }

  function begin(ms) {
    clear();
    deadline = now() + ms;
    id = setIntervalFn(loop, tickMs);
    setState('running');
    onTick(ms, total);
  }

  /** Riparte sempre da capo, con la durata indicata (in secondi) o quella base. */
  function start(seconds = duration) { total = seconds * 1000; begin(total); }

  /** Ferma e azzera. */
  function stop() { clear(); pausedLeft = 0; setState('idle'); }

  /** Sospende conservando il tempo rimasto. Ritorna true se era in corso. */
  function pause() {
    if (state !== 'running') return false;
    pausedLeft = left();
    clear();
    setState('paused');
    onTick(pausedLeft, total);
    return true;
  }

  /** Riprende dal tempo rimasto. Ritorna true se era sospeso. */
  function resume() {
    if (state !== 'paused') return false;
    begin(pausedLeft || total);
    return true;
  }

  return { start, stop, pause, resume, getState: () => state, getLeftMs: () => (state === 'paused' ? pausedLeft : state === 'running' ? left() : total) };
}
