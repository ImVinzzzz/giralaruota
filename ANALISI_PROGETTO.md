# Gira la Ruota 4.0 — Analisi del progetto

Documento di analisi: funzionalità principali, architettura, stato dei consigli di ottimizzazione.
Aggiornato al 06/12/2026 (timer a due fasi, popup "Soluzione" con ANNULLA, refactoring in moduli ES, PWA).

---

## 1. Panoramica

Applicazione web **statica** (HTML5 + CSS3 + JavaScript vanilla a moduli ES, nessuna dipendenza di runtime né build) ispirata a *La Ruota della Fortuna*.
Da 2 a 6 giocatori si sfidano su più manche (tabelloni) per indovinare una frase nascosta.
Va servita da un **server locale** (`python -m http.server 8000` o Live Server): i moduli ES e il `fetch` dei JSON non funzionano da `file://` (la pagina mostra un avviso).

| File / cartella | Ruolo |
|---|---|
| `index.html` | Schermate (logo, giocatori, transizione, gioco, podio) e finestre modali |
| `style.css`, `fonts.css`, `fonts/` | Stile, animazioni, responsive (breakpoint 900 px); font locali Bebas Neue e Oswald |
| `js/` | Logica di gioco a moduli (vedi §3) |
| `gira-editor.html` | Editor autonomo dei file JSON delle frasi (l'editor integrato è stato rimosso) |
| `datas/*.json`, `datas/index.json` | Set di partite (`topic`, `phrase`, `wheel`) e relativo elenco per il menù |
| `tests/`, `verify.py`, `package.json` | Test automatici: logica pura (`npm test`) ed end-to-end nel browser (`python verify.py`) |
| `manifest.json`, `sw.js` | PWA: installazione e funzionamento offline |
| `fontawesome/` | Icone Font Awesome Free (Solid) in locale |
| `*.mp3`, `*.png` | Effetti sonori, loghi e icona |

---

## 2. Funzionalità principali

### Flusso di gioco
1. **Logo** → clic (o Invio/Spazio) → **Partita e concorrenti** (set di frasi, 2–6 giocatori, nomi). Se esiste una partita salvata compare **«Riprendi partita»**.
2. **Transizione** (numero tabellone, argomento, chi inizia) → **Gioco** → al termine di tutte le manche **Podio**.

### Azioni del turno
- **Gira la ruota** (canvas, 4,2 s con easing): esiti `score`, `passamano`, `perdetutto`, `raddoppia`.
  Con un punteggio si chiama una **consonante** (anche dalla tastiera fisica): se presente, punti = valore × occorrenze e si continua; se assente passa la mano.
- **Compra una vocale** (500 pt dalla manche corrente, solo con mouse/touch): se assente passa comunque la mano.
- **Soluzione**: popup in basso con **SÌ / NO / ANNULLA**. SÌ → manche vinta; NO → passa la mano; ANNULLA (o Esc) → si torna al gioco e il timer riprende.

### Punteggi
- Ogni giocatore ha un punteggio di **manche** e un **totale**.
- Chi vince la manche incassa `max(punteggio manche, 1.000)` (`MIN_WIN_ROUND_SCORE`): minimo garantito.
- *Perde tutto* azzera il punteggio di manche; *Raddoppia* lo moltiplica per 2 se la consonante chiamata è presente.

### ⏱ Timer di turno a due fasi
| Fase | Durata | Costante |
|---|---|---|
| Scelta: gira / vocale / soluzione | **45 s** | `TURN_TIME` |
| Chiamata della consonante dopo la ruota (e dopo *Raddoppia*) | **30 s** | `GUESS_TIME` |

- Barra + contatore sotto "Turno di:"; **arancione** a 1/3 del tempo, **rosso pulsante** a 1/6 (soglie `TIMER_WARN`/`TIMER_DANGER` riferite a 45 s, scalate per i 30 s).
- Allo scadere: suono `passa.mp3`, avviso (specifico per la consonante) e **la mano passa**; il nuovo giocatore parte da 45 s.
- Si ferma durante il giro, gli eventi (Passamano, Perde tutto) e il popup Soluzione; con ANNULLA **riprende dai secondi rimasti**. Dopo una consonante giusta torna a 45 s.
- Basato su una **scadenza assoluta** (`Date.now()`): preciso anche se la scheda viene rallentata dal browser. Stati `idle / running / paused` e orologio iniettabile (testabile con un orologio finto).

### Popup Soluzione
- Compatto, **ancorato in basso**, **senza sfocatura né oscuramento**: tabellone e lettere scoperte restano leggibili.
- L'overlay trasparente a schermo intero blocca i clic sul gioco; focus iniziale su ANNULLA (l'opzione più sicura), Tab intrappolato nel popup.
- Il pulsante SOLUZIONE è disabilitato mentre la ruota gira e durante la scelta della consonante.

### Altro
- **Salvataggio/ripresa** in `localStorage` a ogni cambio mano; **audio** con muto e volume ricordati.
- **Lettere accentate** gestite (`È` si scopre chiamando `E`); **griglia 14 × 4** con impaginazione automatica e centratura.
- **Responsive** sotto i 900 px; **accessibilità** (ARIA, `role="timer"`, `aria-live`, focus visibile).

---

## 3. Architettura a moduli (`js/`)

I moduli **puri** (senza DOM) sono testabili con `node --test`; gli altri toccano la pagina.

| Modulo | Tipo | Contenuto |
|---|---|---|
| `constants.js` | puro | tempi, costo vocale, griglia, chiavi di salvataggio |
| `utils.js` | puro | `baseChar`, `escapeHtml`, `fmt`, validazione dei file di tabelloni |
| `board-logic.js` | puro | `packWords`, `buildGrid`, `revealLetter`, `revealFromUsed`… |
| `rules.js` | puro | acquisto vocale, punti consonante, raddoppia, premio manche, giocatore successivo |
| `timer.js` | puro | `createTimer` con orologio iniettabile (`start`, `stop`, `pause`, `resume`) |
| `wheel-math.js` | puro | `planSpin` (angolo d'arrivo) e `segmentAtPointer` |
| `state.js` | stato | oggetto `G` condiviso (giocatori, tabellone, lettere usate, fase) |
| `storage.js` | browser | salvataggio partita e preferenze audio (con try/catch) |
| `audio.js` | browser | effetti, muto, volume |
| `wheel.js` | canvas | sprite offscreen della ruota, HiDPI, animazione |
| `ui.js` | DOM | schermate, modali, tastiera a schermo, punteggi, timer, podio |
| `game.js` | flusso | turni, giro, vocali, soluzione, manche, salvataggio/ripresa |
| `main.js` | avvio | collegamento dei pulsanti, tastiera fisica, service worker |
| `fallback.js` | dati | tabelloni di riserva (**modulo JS**, non JSON: vedi nota al consiglio 8) |

---

## 4. Stato dei 17 consigli di ottimizzazione

Legenda: ✅ implementato · ➖ ignorato su indicazione · 🔄 implementato in forma diversa dalla proposta iniziale.

### Priorità alta (correttezza e robustezza)
1. ✅ **Escape dei nomi giocatore** — punteggi e podio usano `escapeHtml()`; verificato con un nome contenente `<b>` (compare come testo).
2. ➖ **`index.json` incompleto** — `datas/` e `datas/index.json` vengono ripuliti a mano dall'utente (restano `Fenomeno`, `Nuovo1`, `phrases2` e `tProva2` fuori dal menù finché non lo fa).
3. ➖ **Validazione delle frasi** — già coperta da `gira-editor.html`.
4. ✅ **Annulla nel popup Soluzione** — pulsante ANNULLA ed Esc; il timer riprende dai secondi rimasti.
5. ✅ **Soluzione durante il giro** — pulsante disabilitato mentre la ruota gira (e durante le attese).

### Priorità media (manutenibilità)
6. ✅ **Codice duplicato** — `baseChar()` e helper comuni per tastiera/vocali.
7. ✅ **Codice morto** — rimossi `segWeights` e l'editor integrato (JS, HTML, CSS): resta solo `gira-editor.html`.
8. 🔄 **Script monolitico** — diviso in moduli ES nella cartella `js/` (§3). **Correzione** all'analisi iniziale: i tabelloni di riserva non sono un JSON, perché un JSON letto con `fetch` fallirebbe proprio nel caso in cui serve il fallback (rete o file mancanti); sono un modulo JS importato (`js/fallback.js`), sempre disponibile e senza richieste di rete.
9. ✅ **Costanti sparse** — dimensioni della ruota derivate dal canvas e dalla variabile CSS `--wheel-size`; costanti di gioco in `js/constants.js`.
10. ✅ **Test** — `tests/` (23 test su regole, tabellone, ruota e timer) + `verify.py` riscritto con asserzioni reali e server proprio.

### Priorità bassa (prestazioni ed esperienza)
11. ✅ **Ruota** — sprite pre-renderizzato su canvas offscreen, ruotato per frame; nitida su HiDPI (`devicePixelRatio`).
12. ✅ **Font locali e PWA** — Bebas Neue e Oswald (woff2, licenza OFL) in `fonts/`; `manifest.json` + `sw.js` (rete prima per codice e dati, cache prima per audio/immagini/font).
13. ✅ **Tastiera fisica** — le **consonanti** si chiamano con la tastiera del dispositivo; le vocali no (costano punti, restano un'azione volontaria).
14. ✅ **Salvataggio partita** — `localStorage` con «Riprendi partita».
15. ✅ **Audio** — muto e volume, preferenze ricordate.
16. ✅ **Accessibilità** — ARIA sulle finestre, `aria-live` sull'avviso, `role="timer"`, focus visibile, contrasti più alti.
17. ✅ **`loadBoards()` non più silenzioso** — avviso visibile e toast quando si ripiega sul fallback.

### Note e limiti noti
- **Server obbligatorio**: con i moduli ES non si può più avviare con doppio clic su `index.html`.
- `icona.png` è 256×256: per l'installazione come app alcuni browser chiedono anche 512×512.
- Se si sostituisce un audio, un'immagine o un font mantenendo lo stesso nome, incrementare `CACHE_VERSION` in `sw.js`.

### Evoluzioni possibili del timer
- Durate configurabili dalla schermata giocatori (30 / 60 / 90 s / disattivato).
- Ticchettio o beep negli ultimi 10 secondi.
- Pulsante **pausa** per il conduttore (interruzioni, dubbi sul regolamento).

---

## 5. Cronologia modifiche

| Data | Modifica | File |
|---|---|---|
| 03/12/2026 | Timer di turno da 60 s con passaggio automatico della mano | `index.html`, `style.css`, `js/` |
| 03/12/2026 | Popup Soluzione compatto in basso, senza sfocatura | `index.html`, `style.css` |
| 03/12/2026 | Timer di 30 s per la consonante dopo il giro della ruota | `js/game.js`, `js/timer.js`, `js/ui.js` |
| 03/12/2026 | ANNULLA nel popup Soluzione (timer ripreso), SOLUZIONE disabilitata durante il giro | `index.html`, `js/game.js`, `js/ui.js` |
| 03/12/2026 | Refactoring in moduli ES; rimosso l'editor integrato | `js/*`, `index.html`, `style.css` |
| 03/12/2026 | Ruota offscreen/HiDPI, font locali, PWA, salvataggio partita, audio, tastiera fisica, accessibilità | `js/*`, `fonts/*`, `manifest.json`, `sw.js` |
| 03/12/2026 | Test automatici e `verify.py` con asserzioni | `tests/*`, `verify.py`, `package.json` |
| 03/12/2026 | Pulsante «Editor delle frasi» (icona `fa-pen-to-square`) nella schermata partita e concorrenti; editor nella cache offline | `index.html`, `style.css`, `sw.js`, `README.md` |
| 03/12/2026 | Podio con ex aequo in qualsiasi posizione (`rankPlayers()`, etichetta EX AEQUO, posizione successiva saltata) e 6 test nuovi | `js/rules.js`, `js/game.js`, `js/ui.js`, `style.css`, `tests/logic.test.js`, `README.md` |
| 03/12/2026 | Podio: pari merito affiancati sulla stessa riga; corona del vincitore nera (era gialla su sfondo oro) | `js/ui.js`, `style.css`, `README.md` |
| 04/12/2026 | Timer di scelta ridotto da 60 a 45 s; SOLUZIONE disabilitata anche durante la scelta della consonante | `js/constants.js`, `js/ui.js`, `js/game.js`, `tests/logic.test.js`, `verify.py` |
