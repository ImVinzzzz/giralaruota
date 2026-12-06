# Gira la Ruota — Versione 4.0

Un'applicazione web interattiva ispirata al celebre gioco televisivo **"La Ruota della Fortuna"**. Il progetto è sviluppato con tecnologie web standard (HTML5, CSS3, JavaScript Vanilla a moduli ES) e offre un'interfaccia moderna per sfidare gli amici indovinando frasi misteriose.

---

## 🎮 Descrizione del Gioco

**Gira la Ruota** è un gioco a turni in cui da 2 a 6 giocatori si sfidano per indovinare una frase nascosta sul tabellone, accumulando punti e scalando la classifica della manche.

### Regole e Meccanica di Gioco

1. **Configurazione Iniziale**:
   * All'avvio, viene selezionata la partita (un set di frasi caricato da un file JSON) e inserito il numero di giocatori (da 2 a 6) con i relativi nomi.
   * La partita si sviluppa su più manche (solitamente 5), ognuna con un argomento specifico.

2. **Svolgimento del Turno**:
   A ogni turno, il giocatore attivo ha **45 secondi** per scegliere tra tre azioni (vedi [Timer di turno](#-timer-di-turno)):
   * **Gira la Ruota**: Facendo girare la ruota sul canvas, si ottiene un valore in punti (o esiti speciali come *Passa*, *Perde*, *Raddoppia*). Se esce un punteggio, il giocatore ha **30 secondi** per chiamare una **consonante**:
     * Se la consonante è presente nella frase misteriosa, le caselle corrispondenti si rivelano, il giocatore guadagna i punti (moltiplicati per il numero di volte in cui compare la lettera) e mantiene il turno.
     * Se la consonante non è presente, il turno passa al giocatore successivo.
   * **Acquista Vocale**: Se il giocatore possiede almeno **500 punti** accumulati nella manche corrente, può spenderli per acquistare una vocale (A, E, I, O, U) per rivelarne la presenza sul tabellone.
   * **Risoluzione (Soluzione)**: Se un giocatore pensa di conoscere la frase intera, può tentare di dare la soluzione. Il conduttore conferma con **SÌ / NO** (popup in basso, che lascia visibile il tabellone) oppure **ANNULLA** se il pulsante è stato premuto per errore. Se la soluzione è corretta, il giocatore si aggiudica la manche e i punti accumulati vengono consolidati (con un **minimo garantito di 1.000 punti**); se è errata, la mano passa al concorrente successivo.

3. **Vittoria**:
   * Al termine di tutte le manche, il giocatore con il punteggio totale più alto viene proclamato vincitore della partita.
   * **Ex aequo (pari merito)**: se due o più giocatori chiudono con lo stesso punteggio totale, ottengono la **stessa posizione** in classifica, **in qualsiasi posto** (non solo al primo). La posizione successiva salta tanti posti quanti sono i pari merito: ad esempio `1°, 1°, 3°` oppure `1°, 2°, 2°, 4°`. Chi è 1° a pari merito riceve comunque la scheda oro con la corona; ogni scheda in ex aequo mostra l'etichetta **EX AEQUO**. I giocatori a pari merito sono **affiancati sulla stessa riga** (schede più strette, con testi che si adattano alla larghezza), così si vede subito chi condivide la posizione. La corona del vincitore è **nera**, per risaltare sullo sfondo oro.

### ⏱ Timer di turno

Per mantenere il gioco dinamico, il turno è a tempo in **due fasi**:

| Fase | Durata | Quando |
|---|---|---|
| **Scelta dell'azione** | **45 secondi** | Girare la ruota, comprare una vocale o dare la soluzione |
| **Chiamata della consonante** | **30 secondi** | Dopo che la ruota si è fermata su un punteggio (e dopo l'evento *Raddoppia*) |

* Il conto alla rovescia è mostrato nel pannello centrale, sotto "Turno di:", con barra di avanzamento e contatore numerico.
* La barra diventa **arancione** a un terzo del tempo e **rossa pulsante** a un sesto (con 45 s: sotto i 15 e i 7,5 secondi; con 30 s: sotto i 10 e i 5 secondi).
* **Allo scadere** il giocatore perde la mano: suona l'effetto *passa*, compare un avviso (specifico se mancava la consonante) e il turno passa al concorrente successivo, per cui il timer riparte da 45.
* Il timer **si ferma** durante il giro della ruota, gli eventi speciali (*Passamano*, *Perde tutto*) e mentre è aperto il popup della soluzione; **con ANNULLA riprende dai secondi rimasti** (non riparte da capo). Dopo una consonante indovinata torna a 45 secondi per la nuova scelta.
* Le durate si modificano in `js/constants.js`: `TURN_TIME` (45), `GUESS_TIME` (30), `TIMER_WARN` e `TIMER_DANGER` (soglie dei colori, riferite al timer da 45 s e scalate in proporzione per quello da 30 s).

### ⌨️ Tastiera fisica

Le **consonanti** si possono chiamare anche con la tastiera del dispositivo, dopo aver girato la ruota. Le vocali **non** si comprano da tastiera (costano punti: restano un'azione volontaria con il mouse o il touch). **Esc** chiude il popup della soluzione (come ANNULLA). Le scorciatoie sono ignorate mentre è aperta una finestra o si sta scrivendo in un campo di testo.

---

## 🛠️ Funzionalità Principali

* **Interfaccia Grafica Premium**: Design moderno con font dedicati (*Bebas Neue*, *Oswald*, ospitati in locale), layout responsive a 3 colonne durante la partita e transizioni animate fluide.
* **Ruota Interattiva**: HTML5 Canvas con fisica di rallentamento realistica, disegnata una volta su un canvas nascosto e ruotata a ogni frame (fluida e **nitida anche su schermi HiDPI/4K**).
* **Icone sugli spicchi speciali**: vicino al bordo esterno compaiono il teschio (*Perde tutto*), le due persone con le frecce (*Passamano*) e **×2** (*Raddoppia*), le stesse icone dei popup. Sono scure sugli spicchi chiari e bianche su quelli scuri; si cambiano in `SEG_ICONS` in `js/wheel.js`.
* **Timer di turno a due fasi**: 45 s per scegliere, 30 s per la consonante, con passaggio automatico della mano.
* **Popup Soluzione non invasivo**: finestra compatta ancorata in basso, senza sfocatura dello sfondo, con **ANNULLA**; il tabellone resta sempre visibile.
* **Salvataggio e ripresa della partita**: lo stato (giocatori, manche, punteggi, lettere chiamate) viene salvato nel browser (`localStorage`) a ogni mano; dopo un refresh o una chiusura accidentale, dalla schermata iniziale compare **«Riprendi partita»**.
* **Audio**: effetti per ogni esito, con **pulsante muto e volume** (la scelta viene ricordata).
* **Accessibilità**: finestre con ruoli ARIA, focus gestito (Tab bloccato nel popup, Esc per chiudere), timer annunciato come `timer`, avvisi letti dagli screen reader, contrasti dei testi attenuati migliorati.
* **Installabile e offline (PWA)**: `manifest.json` + service worker; dopo la prima visita il gioco funziona anche senza rete e si può installare dal browser.
* **Avviso se il caricamento delle frasi fallisce**: se i file in `datas/` non si leggono, il gioco usa un set integrato (`js/fallback.js`) e lo segnala con un avviso visibile.
* **Podio con ex aequo**: la classifica finale gestisce i pari punti in qualsiasi posizione (stessa posizione, stesso stile e **stessa riga** per i pari merito, etichetta *EX AEQUO*, posizione successiva saltata). La logica è nella funzione pura `rankPlayers()` di `js/rules.js`, coperta da test.
* **Gestione Dinamica dei Giocatori**: da 2 a 6 partecipanti con tabellone dei punteggi aggiornato in tempo reale (i nomi sono sempre mostrati come testo, nessun HTML).
* **Editor di Frasi**: il file autonomo `gira-editor.html` permette di creare e modificare le frasi delle partite, salvandole in formato JSON (l'editor integrato nell'applicazione è stato rimosso: resta solo questo). Dalla schermata «Partita e concorrenti» il pulsante **EDITOR DELLE FRASI** (icona `fa-pen-to-square`) lo apre in una nuova scheda, così la partita in corso o da avviare resta aperta; l'editor è incluso anche nella cache offline. Con **Partita già pronta → Carica** riapre una qualsiasi delle partite elencate in `datas/index.json` (vedi [Modificare una partita già pronta](#modificare-una-partita-già-pronta)).
* **Icone Font Awesome**: pulsanti, popup, avvisi e podio usano le icone di [Font Awesome Free](https://fontawesome.com/icons) (stile Solid), incluse in `fontawesome/` e quindi funzionanti anche offline. Per aggiungerne o cambiarne una: `<i class="fa-solid fa-nome-icona"></i>` in HTML, oppure `faIcon('fa-nome-icona')` / `toast(msg, 'fa-nome-icona')` nei moduli `js/ui.js` e `js/game.js`.

---

## 📁 Struttura del Progetto

```text
├── index.html            # Schermate, tabellone e finestre (punto di ingresso)
├── style.css             # Stili grafici, animazioni e layout responsive
├── fonts.css             # @font-face dei font locali
├── fonts/                # Bebas Neue e Oswald (woff2) + licenza OFL
├── js/                   # Logica di gioco a moduli ES
│   ├── main.js           # Avvio, eventi dei pulsanti, tastiera, service worker
│   ├── game.js           # Flusso di gioco: turni, giro, vocali, soluzione, manche, salvataggio
│   ├── ui.js             # Schermate, finestre, tastiera a schermo, punteggi, timer, podio
│   ├── state.js          # Stato condiviso della partita (G)
│   ├── constants.js      # Costanti di gioco (tempi, costo vocale, griglia...)
│   ├── timer.js          # Timer di turno (puro, testabile)
│   ├── rules.js          # Regole dei punteggi e classifica con ex aequo (pure, testabili)
│   ├── board-logic.js    # Costruzione e scoperta del tabellone (pura)
│   ├── wheel.js          # Disegno e animazione della ruota (canvas)
│   ├── wheel-math.js     # Calcolo dello spicchio d'arrivo (puro)
│   ├── audio.js          # Effetti sonori, muto e volume
│   ├── storage.js        # localStorage (partita salvata, preferenze audio)
│   ├── utils.js          # Funzioni di supporto (escape, accenti, formati)
│   └── fallback.js       # Tabelloni di riserva se i JSON non si caricano
├── datas/                # File JSON contenenti i set di frasi/partite
│   ├── index.json        # Indice dei file delle partite disponibili
│   └── ...
├── gira-editor.html      # Editor autonomo per creare i file di frasi JSON
├── tests/                # Test automatici (node --test)
├── verify.py             # Test end-to-end nel browser (Playwright)
├── package.json          # Comandi: npm start / npm test
├── manifest.json         # Dati per l'installazione come app (PWA)
├── sw.js                 # Service worker (funzionamento offline)
├── ANALISI_PROGETTO.md   # Analisi del progetto, funzionalità e consigli di ottimizzazione
├── fontawesome/          # Font Awesome Free 7.3.1 (solo stile Solid), ospitato in locale
│   ├── css/              # fontawesome.min.css + solid.min.css
│   ├── webfonts/         # fa-solid-900.woff2
│   └── LICENSE.txt       # Licenze (icone CC BY 4.0, font SIL OFL 1.1, codice MIT)
├── icona.png             # Icona dell'applicazione
├── logo_*.png            # Asset grafici e loghi in varie dimensioni
└── *.mp3                 # Effetti sonori di gioco (ok, ko, passa, perde, manche, winner)
```

---

## 🚀 Come Iniziare

> ⚠️ **Serve un server locale.** Il gioco usa moduli JavaScript (`<script type="module">`) e carica i file JSON da `datas/`: i browser li bloccano se si apre `index.html` con un doppio clic (indirizzo `file://`). In quel caso la pagina mostra un avviso che ricorda di avviare il server.

1. Scarica o clona la cartella del progetto.
2. Dalla cartella del progetto avvia un server locale, ad esempio:
   * `python -m http.server 8000` (oppure `npm start`), poi apri **http://localhost:8000**;
   * oppure l'estensione **Live Server** di VS Code (tasto destro su `index.html` → *Open with Live Server*).
3. Per installare il gioco come app e usarlo offline, visita il sito una volta e usa «Installa» del browser (funziona su `localhost` o in HTTPS).

### Aggiungere una partita

1. Crea il file delle frasi con l'editor: dal pulsante **EDITOR DELLE FRASI** nella schermata «Partita e concorrenti», oppure aprendo direttamente `gira-editor.html` nel browser. Poi salvalo in `datas/`.
2. Aggiungi il nome del file a `datas/index.json`, così compare nel menù «Seleziona la partita».

### Modificare una partita già pronta

1. Apri l'editor **dal server locale** (con un doppio clic su `gira-editor.html` l'elenco non si può leggere e compare un avviso).
2. Scegli la partita in **Partita già pronta** e premi **Carica**: tabelloni, argomenti, frasi e ruote vengono riportati come sono nel file, e il «Nome partita» diventa quello del file.
3. Modifica ciò che serve. La ruota di un tabellone resta quella originale finché non cambi le quantità degli spicchi o lo spicchio massimo: in quel caso ne viene generata una nuova da 24 spicchi.
4. Premi **Scarica** e sostituisci il file in `datas/` (il browser lo salva nella cartella dei download: l'editor non scrive direttamente in `datas/`).

Se ci sono modifiche non ancora copiate o scaricate, prima di caricare un'altra partita viene chiesta conferma.

### Partite a tema incluse

Ogni file ha **5 tabelloni** e una ruota da 24 spicchi, con un solo spicchio massimo che cresce a ogni manche.

| Materia | File | Spicchio massimo (tabelloni 1 → 5) |
|---|---|---|
| Musica | `Musica1.json` | 1.000 → 3.000 (passi da 500) |
| Musica | `Musica2.json` | 1.000 → 5.000 (passi da 1.000) |
| Geografia | `Geografia1.json` | 1.000 → 3.000 (passi da 500) |
| Geografia | `Geografia2.json` | 1.000 → 5.000 (passi da 1.000) |
| Cinema | `Cinema1.json` | 1.000 → 3.000 (passi da 500) |
| Cinema | `Cinema2.json` | 1.000 → 5.000 (passi da 1.000) |
| Natale | `Natale1.json` | 1.000 → 3.000 (passi da 500) |
| Natale | `Natale2.json` | 1.000 → 5.000 (passi da 1.000) |
| Natale | `Natale3.json` | 1.000 → 4.000 (1.000, 1.500, 2.000, 3.000, 4.000) |
| True crime | `TrueCrime1.json` | 1.000 → 3.000 (passi da 500) |
| True crime | `TrueCrime2.json` | 1.000 → 5.000 (passi da 1.000) |
| True crime | `TrueCrime3.json` | 1.000 → 4.000 (1.000, 1.500, 2.000, 3.000, 4.000) |

Le soluzioni non sono riportate qui, per non rovinare il gioco: si leggono nei file JSON in `datas/`.

### Service worker e cache

Il service worker usa **prima la rete** per codice e dati (html, js, css, json), quindi le modifiche si vedono subito. Audio, immagini e font vengono invece serviti dalla cache: se sostituisci uno di questi file mantenendo lo stesso nome, incrementa `CACHE_VERSION` in `sw.js`.

---

## ✅ Test

* **Logica** (nessun browser): `npm test` — esegue con `node --test` i test di `tests/` su regole di punteggio (inclusa la classifica con ex aequo), tabellone, calcolo della ruota e timer (con orologio simulato).
* **End-to-end**: `pip install playwright` e `playwright install chromium`, poi `python verify.py`. Avvia da solo il server, gioca una partita simulata e controlla: timer da 45 e da 30 secondi, scadenza e passaggio di mano, popup in basso senza sfocatura con tabellone visibile, ANNULLA, consonanti da tastiera, ripresa della partita, ruota nitida su HiDPI. Gli screenshot finiscono in `tests/out/`.

> **Nota**: l'icona `icona.png` è 256×256. Alcuni browser richiedono anche una versione 512×512 per proporre l'installazione come app: se serve, aggiungila a `manifest.json`.
