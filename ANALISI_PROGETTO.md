# Gira la Ruota 4.0 — Analisi del progetto

Documento di analisi: funzionalità principali, architettura e consigli di ottimizzazione.
Aggiornato al 03/12/2026 (include il timer di turno da 60 secondi e il nuovo popup "Soluzione").

---

## 1. Panoramica

Applicazione web **statica** (HTML5 + CSS3 + JavaScript vanilla, nessuna dipendenza né build) ispirata a *La Ruota della Fortuna*.
Da 2 a 6 giocatori si sfidano su più manche (tabelloni) per indovinare una frase nascosta.
Si apre `index.html` (meglio tramite un server locale, per via del `fetch` dei file JSON in `datas/`).

| File | Ruolo | Dimensione indicativa |
|---|---|---|
| `index.html` | Tutte le schermate (logo, giocatori, transizione, gioco, podio) e i modali | ~10 KB |
| `script.js` | Stato di gioco, regole, ruota (canvas), audio, editor frasi | ~1.100 righe |
| `style.css` | Stile, animazioni, responsive (breakpoint 900 px) | ~1.000 righe |
| `gira-editor.html` | Editor autonomo dei file JSON delle frasi | ~30 KB |
| `datas/*.json` | Set di partite: ogni tabellone ha `topic`, `phrase`, `wheel` | 10 file |
| `datas/index.json` | Elenco dei file mostrati nel menù "Seleziona la partita" | 5 voci |
| `verify.py` | Smoke test Playwright (screenshot + controllo vocali disabilitate) | — |
| `*.mp3` | Effetti sonori: ok, ko, passa, perde, manche, winner | — |

---

## 2. Funzionalità principali

### Flusso di gioco
1. **Logo** → clic → **Partita e concorrenti** (scelta set di frasi, 2–6 giocatori, nomi).
2. **Transizione** (numero tabellone, argomento, chi inizia) → **Gioco** → al termine di tutte le manche **Podio**.

### Azioni del turno (3 possibilità)
- **Gira la ruota** (canvas, 4,2 s di animazione con easing): esiti `score`, `passamano`, `perdetutto`, `raddoppia`.
  Con un punteggio si chiama una **consonante**: se presente, punti = valore × occorrenze e si continua; se assente passa la mano.
- **Compra una vocale** (500 pt dalla manche corrente): se assente passa comunque la mano.
- **Soluzione**: un popup chiede al conduttore se la risposta è corretta (SÌ/NO). SÌ → manche vinta; NO → passa la mano.

### Punteggi
- Ogni giocatore ha un punteggio di **manche** e un **totale**.
- Chi vince la manche incassa `max(punteggio manche, 1.000)` (costante `MIN_WIN_ROUND_SCORE`): un minimo garantito.
- *Perde tutto* azzera il punteggio di manche; *Raddoppia* lo moltiplica per 2 se la consonante chiamata è presente.

### ⏱ Timer di turno (novità)
- **60 secondi** (`TURN_TIME`) per scegliere se girare la ruota, comprare una vocale o dare la soluzione.
- Barra + contatore nel pannello centrale, sotto "Turno di:". Diventa **arancione ≤ 20 s** e **rossa pulsante ≤ 10 s**.
- Allo scadere: suono `passa.mp3`, avviso e **la mano passa al concorrente successivo**.
- Il timer **corre solo nella fase di scelta**: si ferma durante il giro della ruota, la chiamata della consonante, gli eventi (Passamano, ecc.) e il popup Soluzione; **riparte da 60 s** a ogni nuova scelta o cambio giocatore.
- Basato su `Date.now()` (scadenza assoluta), quindi preciso anche se la scheda viene rallentata dal browser.

### Popup Soluzione (rivisto)
- Compatto, **ancorato in basso** e **senza sfocatura/oscuramento**: tabellone e lettere scoperte restano ben leggibili mentre il conduttore decide.
- L'overlay trasparente a schermo intero continua a bloccare i clic sul gioco finché non si risponde.

### Altro
- **Editor frasi** (`gira-editor.html`) per creare/modificare i JSON.
- **Audio** per ogni esito, gestione dell'autoplay bloccato dal browser.
- **Lettere accentate** gestite (normalizzazione NFD): `È` si scopre chiamando `E`.
- **Griglia 14 × 4** con impaginazione automatica delle parole e centratura riga per riga.
- **Responsive**: layout a colonna sotto i 900 px.

---

## 3. Stato di salute del codice (cosa funziona bene)

- Nessuna dipendenza, avvio immediato, facile da distribuire.
- Separazione chiara tra HTML (schermate), CSS (stile) e JS (regole).
- Dati delle partite esternalizzati in JSON, con **fallback** integrato se il file non si carica.
- Ho verificato che **tutte le frasi dei 10 file JSON entrano nella griglia 14×4** (parola più lunga: 12 lettere).

---

## 4. Consigli di ottimizzazione

Ordinati per rapporto beneficio/sforzo.

### 🔴 Priorità alta (correttezza e robustezza)
1. **Escape dei nomi giocatore** — `renderScores()` e `showPodium()` inseriscono `p.name` via `innerHTML` senza escape: un nome con `<` o `&` rompe il layout (o inietta HTML). Usare `textContent` o una funzione `escapeHtml()`.
2. **`index.json` incompleto** — elenca 5 file su 10: `Cinque`, `Fenomeno`, `Nuovo1`, `phrases2` non compaiono nel menù, e `tProva2` non ha estensione `.json`. Allinearlo (o generarlo con uno script) e rimuovere/rinominare i file di prova.
3. **Validazione delle frasi** (nell'editor e in `buildGrid`) — oggi una frase oltre 4 righe viene troncata in silenzio, e una parola > 14 lettere esce dalla griglia. Segnalare l'errore in fase di editing.
4. **Popup Soluzione senza "Annulla"** — un clic involontario su 💡 SOLUZIONE obbliga a rispondere (e NO fa passare la mano). Valutare un pulsante ANNULLA (con ripresa del timer).
5. **Soluzione durante il giro della ruota** — il pulsante non è disabilitato mentre la ruota gira: aggiungere `if (G.spinning) return;` in `promptSolve()`.

### 🟡 Priorità media (manutenibilità)
6. **Codice duplicato** — la normalizzazione degli accenti `.normalize("NFD").replace(/[̀-ͯ]/g,"")` compare 6+ volte: estrarre `baseChar(c)`. Lo stesso vale per i blocchi "lettera usata → classe found/miss" di tastiera e vocali.
7. **Codice morto** — i pesi `segWeights` valgono sempre 1 (ripetuti in `drawWheel` e `spinWheel`); l'editor integrato (~150 righe in `script.js` + `#screen-editor`) non è raggiungibile perché il pulsante è commentato e duplica `gira-editor.html`. Rimuoverlo o riattivarlo.
8. **`script.js` monolitico** — dividerlo in moduli ES (`state`, `wheel`, `board`, `ui`, `audio`) renderebbe più semplice testare e modificare. Le `FALLBACK_BOARDS` (~100 righe) possono diventare un JSON.
9. **Costanti sparse** — dimensioni della ruota (`248`, `R=112`) hardcodate: derivarle dal canvas.
10. **Test** — `verify.py` stampa uno screenshot ma non fa asserzioni, e richiede Playwright + server attivo. Aggiungere test sulle regole pure (punteggi, raddoppia, vocali, timer): la logica è già isolata in funzioni.

### 🟢 Priorità bassa (prestazioni ed esperienza)
11. **Ruota** — ridisegnata a ogni frame con ombre e gradienti. Pre-renderizzarla su un canvas offscreen (una volta per tabellone) e ruotarla con `drawImage` o con una `transform` CSS. Gestire anche i display **HiDPI** (`devicePixelRatio`), oggi sfocata su schermi Retina/4K.
12. **Font da CDN** (Google Fonts) — senza rete il gioco usa font di ripiego. Scaricarli in locale; con `manifest.json` + service worker diventa una **PWA installabile e utilizzabile offline** (utile per serate senza connessione).
13. **Tastiera fisica** — oggi le consonanti si chiamano solo col mouse/touch: un listener `keydown` velocizzerebbe molto il gioco.
14. **Salvataggio partita** — con `localStorage` (giocatori, manche, punteggi) un refresh accidentale non cancellerebbe la partita.
15. **Audio** — pulsante muto/volume; precaricare con `preload="auto"`.
16. **Accessibilità** — `aria-label` sui pulsanti, `aria-live` per i toast, contrasto dei testi attenuati.
17. **`loadBoards()` silenzioso in caso di errore** — mostrare un messaggio quando si ripiega sul fallback.

### ⏱ Evoluzioni possibili del timer
- Durata configurabile dalla schermata giocatori (30 / 60 / 90 s / disattivato).
- Ticchettio o beep negli ultimi 10 secondi.
- Pulsante **pausa** per il conduttore (interruzioni, dubbi sul regolamento).
- Applicare un limite (es. 15–20 s) anche alla chiamata della consonante dopo il giro.

---

## 5. Cronologia modifiche recenti

| Data | Modifica | File |
|---|---|---|
| 03/12/2026 | Timer di turno da 60 s con passaggio automatico della mano | `index.html`, `script.js`, `style.css` |
| 03/12/2026 | Popup Soluzione compatto in basso, senza sfocatura | `index.html`, `style.css` |
