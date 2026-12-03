/* ────────────────────────────────────────────────────────────
   CONSTANTS
   ──────────────────────────────────────────────────────────── */
const VOWELS      = new Set(['A','E','I','O','U']);
const VOWEL_COST  = 500;
const MIN_WIN_ROUND_SCORE = 1000;
const TURN_TIME   = 60;   // secondi a disposizione per scegliere: gira / vocale / soluzione
const TIMER_WARN  = 20;   // sotto questa soglia la barra diventa arancione
const TIMER_DANGER = 10;  // sotto questa soglia la barra diventa rossa e pulsa

const AUDIO = {
  ok: new Audio('ok.mp3'),
  ko: new Audio('ko.mp3'),
  winner: new Audio('winner.mp3'),
  manche: new Audio('manche.mp3'),
  passa: new Audio('passa.mp3'),
  perde: new Audio('perde.mp3')
};

function playSound(soundKey) {
  const sound = AUDIO[soundKey];
  if (!sound) return;
  sound.currentTime = 0;
  sound.play().catch(() => {
    // In alcuni browser la riproduzione può essere bloccata senza interazione utente.
  });
}

/* ────────────────────────────────────────────────────────────
   FALLBACK DATA (usato se phrases.json non è trovato)
   ──────────────────────────────────────────────────────────── */
const FALLBACK_BOARDS = [
  { id:1, topic:"CINEMA ITALIANO",  phrase:"NUOVO CINEMA PARADISO",
    wheel:[
      {label:"200",value:200,type:"score",color:"#C0392B"},{label:"300",value:300,type:"score",color:"#D35400"},
      {label:"500",value:500,type:"score",color:"#B7950B"},{label:"PASSA\nMANO",value:0,type:"passamano",color:"#2471A3"},
      {label:"400",value:400,type:"score",color:"#1E8449"},{label:"600",value:600,type:"score",color:"#117A65"},
      {label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},{label:"250",value:250,type:"score",color:"#7D3C98"},
      {label:"350",value:350,type:"score",color:"#5D6D7E"},{label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},
      {label:"450",value:450,type:"score",color:"#922B21"},{label:"700",value:700,type:"score",color:"#1A5276"}
    ]
  },
  { id:2, topic:"GASTRONOMIA", phrase:"PIZZA E SPAGHETTI",
    wheel:[
      {label:"150",value:150,type:"score",color:"#A93226"},{label:"400",value:400,type:"score",color:"#BA4A00"},
      {label:"PASSA\nMANO",value:0,type:"passamano",color:"#1F618D"},{label:"300",value:300,type:"score",color:"#1E8449"},
      {label:"600",value:600,type:"score",color:"#0E6655"},{label:"200",value:200,type:"score",color:"#6C3483"},
      {label:"800",value:800,type:"score",color:"#154360"},{label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},
      {label:"350",value:350,type:"score",color:"#9A7D0A"},{label:"500",value:500,type:"score",color:"#616A6B"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"250",value:250,type:"score",color:"#1A6DA3"}
    ]
  },
  { id:3, topic:"ARTE E CULTURA", phrase:"LA GIOCONDA DI LEONARDO",
    wheel:[
      {label:"300",value:300,type:"score",color:"#C0392B"},{label:"PASSA\nMANO",value:0,type:"passamano",color:"#2471A3"},
      {label:"450",value:450,type:"score",color:"#CA6F1E"},{label:"200",value:200,type:"score",color:"#B7950B"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"600",value:600,type:"score",color:"#1E8449"},
      {label:"350",value:350,type:"score",color:"#117A65"},{label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},
      {label:"500",value:500,type:"score",color:"#2471A3"},{label:"250",value:250,type:"score",color:"#7D3C98"},
      {label:"700",value:700,type:"score",color:"#424949"},{label:"400",value:400,type:"score",color:"#922B21"}
    ]
  },
  { id:4, topic:"MUSICA ITALIANA", phrase:"LUCIO BATTISTI E MOGOL",
    wheel:[
      {label:"400",value:400,type:"score",color:"#922B21"},{label:"250",value:250,type:"score",color:"#CA6F1E"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"550",value:550,type:"score",color:"#1E8449"},
      {label:"PASSA\nMANO",value:0,type:"passamano",color:"#1F618D"},{label:"300",value:300,type:"score",color:"#6C3483"},
      {label:"700",value:700,type:"score",color:"#2C3E50"},{label:"450",value:450,type:"score",color:"#0E6655"},
      {label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},{label:"200",value:200,type:"score",color:"#A04000"},
      {label:"600",value:600,type:"score",color:"#1A5276"},{label:"350",value:350,type:"score",color:"#7D6608"}
    ]
  },
  { id:5, topic:"SPORT ITALIANO", phrase:"CAMPIONI DEL MONDO",
    wheel:[
      {label:"500",value:500,type:"score",color:"#C0392B"},{label:"300",value:300,type:"score",color:"#A04000"},
      {label:"PASSA\nMANO",value:0,type:"passamano",color:"#1F618D"},{label:"800",value:800,type:"score",color:"#1E8449"},
      {label:"250",value:250,type:"score",color:"#B7950B"},{label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},
      {label:"600",value:600,type:"score",color:"#0E6655"},{label:"400",value:400,type:"score",color:"#6C3483"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"350",value:350,type:"score",color:"#1A5276"},
      {label:"700",value:700,type:"score",color:"#922B21"},{label:"1000",value:1000,type:"score",color:"#7D6608"}
    ]
  }
];

/* ────────────────────────────────────────────────────────────
   GAME STATE
   ──────────────────────────────────────────────────────────── */
const G = {
  boards:         [],
  players:        [],   // [{name, roundScore, totalScore}]
  curPlayer:      0,
  curBoard:       0,
  grid:           [],   // 4×14 [{type, char, revealed}]
  usedLetters:    new Set(),
  spinResult:     null,
  wheelAngle:     0,
  spinning:       false,
  phase:          'spin',  // 'spin' | 'guess' | 'raddoppia'
  evCallback:     null,
  boardsMeta:     null,
  editorBoards:   [],
};

/* ────────────────────────────────────────────────────────────
   TURN TIMER  (60 s per scegliere l'azione del turno)
   Il timer corre solo mentre il giocatore deve scegliere cosa fare
   (phase === 'spin'). Si ferma quando gira la ruota, compra una
   vocale, apre la soluzione o deve chiamare una consonante; riparte
   da 60 s ogni volta che si torna alla scelta o cambia il giocatore.
   Allo scadere la mano passa al concorrente successivo.
   ──────────────────────────────────────────────────────────── */
let turnTimerId = null;
let turnDeadline = 0;

function startTurnTimer() {
  stopTurnTimer();
  turnDeadline = Date.now() + TURN_TIME * 1000;
  renderTurnTimer();
  turnTimerId = setInterval(tickTurnTimer, 200);
}

function stopTurnTimer() {
  if (turnTimerId !== null) { clearInterval(turnTimerId); turnTimerId = null; }
  const box = document.getElementById('turn-timer');
  if (box) {
    box.classList.remove('warn', 'danger');
    box.classList.add('idle');
    document.getElementById('turn-timer-val').textContent = '—';
    document.getElementById('turn-timer-bar').style.width = '100%';
  }
}

function renderTurnTimer() {
  const box = document.getElementById('turn-timer');
  if (!box) return;
  const left = Math.max(0, Math.ceil((turnDeadline - Date.now()) / 1000));
  const pct  = Math.max(0, Math.min(100, ((turnDeadline - Date.now()) / (TURN_TIME * 1000)) * 100));
  box.classList.remove('idle');
  box.classList.toggle('warn',   left <= TIMER_WARN && left > TIMER_DANGER);
  box.classList.toggle('danger', left <= TIMER_DANGER);
  document.getElementById('turn-timer-val').textContent = left;
  document.getElementById('turn-timer-bar').style.width = pct + '%';
}

function tickTurnTimer() {
  renderTurnTimer();
  if (Date.now() >= turnDeadline) onTurnTimeout();
}

function onTurnTimeout() {
  stopTurnTimer();
  if (G.phase !== 'spin' || G.spinning) return;
  playSound('passa');
  nextPlayer();   // riavvia il timer per il giocatore successivo
  toast(`Tempo scaduto! Tocca a ${G.players[G.curPlayer].name}`, 'fa-stopwatch');
}

/* ────────────────────────────────────────────────────────────
   SCREEN SWITCH
   ──────────────────────────────────────────────────────────── */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}


function normalizeBoardEntry(board) {
  return {
    ...board,
    topic: (board.topic || '').toUpperCase(),
    phrase: (board.phrase || '').toUpperCase()
  };
}

/* ────────────────────────────────────────────────────────────
   LOAD BOARDS
   ──────────────────────────────────────────────────────────── */
async function loadBoards() {
  const selectElem = document.getElementById('phrases-select');
  const filename = selectElem ? selectElem.value : 'phrases.json';

  try {
    const r = await fetch(`datas/${filename}`);
    if (!r.ok) throw new Error('no json');
    const d = await r.json();
    G.boardsMeta = d;
    G.boards = d.boards.map(normalizeBoardEntry);
  } catch {
    G.boardsMeta = { boards: structuredClone(FALLBACK_BOARDS) };
    G.boards = G.boardsMeta.boards.map(normalizeBoardEntry);
  }
}


function openEditor() {
  G.editorBoards = G.boards.map(board => ({
    id: board.id,
    topic: board.topic.toUpperCase(),
    phrase: board.phrase.toUpperCase()
  }));
  renderEditorCards();
  showScreen('screen-editor');
}

function closeEditor() {
  showScreen('screen-players');
}

function renderEditorCards() {
  const cardsEl = document.getElementById('editor-cards');
  cardsEl.innerHTML = '';

  G.editorBoards.forEach((board, idx) => {
    const card = document.createElement('article');
    card.className = 'editor-card';

    const topRow = document.createElement('div');
    topRow.className = 'editor-card-top';

    const idBox = document.createElement('div');
    idBox.className = 'editor-id-box';
    idBox.textContent = `${board.id}`;

    const topicInput = document.createElement('input');
    topicInput.className = 'editor-topic-input';
    topicInput.type = 'text';
    topicInput.maxLength = 80;
    topicInput.value = board.topic;
    topicInput.placeholder = 'Argomento';
    topicInput.dataset.idx = String(idx);
    topicInput.dataset.field = 'topic';
    topicInput.addEventListener('input', () => {
      topicInput.value = topicInput.value.toUpperCase();
    });

    const phraseInput = document.createElement('textarea');
    phraseInput.className = 'editor-phrase-input';
    phraseInput.maxLength = 200;
    phraseInput.value = board.phrase;
    phraseInput.placeholder = 'Frase da indovinare';
    phraseInput.dataset.idx = String(idx);
    phraseInput.dataset.field = 'phrase';
    phraseInput.addEventListener('input', () => {
      phraseInput.value = phraseInput.value.toUpperCase();
    });

    topRow.appendChild(idBox);
    topRow.appendChild(topicInput);
    card.appendChild(topRow);
    card.appendChild(phraseInput);
    cardsEl.appendChild(card);
  });
}

function collectEditorValues() {
  const topicInputs = document.querySelectorAll('.editor-topic-input');
  topicInputs.forEach(input => {
    const idx = Number(input.dataset.idx);
    G.editorBoards[idx].topic = input.value.trim().toUpperCase();
    input.value = G.editorBoards[idx].topic;
  });

  const phraseInputs = document.querySelectorAll('.editor-phrase-input');
  phraseInputs.forEach(input => {
    const idx = Number(input.dataset.idx);
    G.editorBoards[idx].phrase = input.value.trim().toUpperCase();
    input.value = G.editorBoards[idx].phrase;
  });
}

async function saveBoardsJson() {
  collectEditorValues();

  const updatedBoards = G.boards.map((board, idx) => {
    const edited = G.editorBoards[idx];
    return normalizeBoardEntry({
      ...board,
      topic: edited.topic,
      phrase: edited.phrase
    });
  });

  G.boards = updatedBoards;

  const payload = {
    ...(G.boardsMeta || {}),
    boards: updatedBoards
  };

  const jsonText = JSON.stringify(payload, null, 2);

  const selectElem = document.getElementById('phrases-select');
  const filename = selectElem ? selectElem.value : 'phrases.json';

  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [{
          description: 'File JSON',
          accept: { 'application/json': ['.json'] }
        }]
      });
      const writable = await handle.createWritable();
      await writable.write(jsonText);
      await writable.close();
      toast(`${filename} aggiornato correttamente`);
      return;
    } catch {
      // Se l'utente annulla il salvataggio, si usa il fallback download.
    }
  }

  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  toast(`Download pronto: sostituisci il file ${filename} nel progetto (cartella datas)`);
}

/* ────────────────────────────────────────────────────────────
   NAVIGATION
   ──────────────────────────────────────────────────────────── */
function goPlayers() { showScreen('screen-players'); }

function getPlayerCount() {
  const selectedValue = document.getElementById('player-count').value;
  return selectedValue ? Number(selectedValue) : 0;
}

function updatePlayerInputs() {
  const count = getPlayerCount();
  const details = document.getElementById('players-details');

  details.style.display = count > 0 ? 'grid' : 'none';

  for (let i = 1; i <= 6; i++) {
    const row = document.getElementById(`player-row-${i}`);
    const input = document.getElementById(`p${i}`);
    const visible = i <= count;
    row.style.display = visible ? 'flex' : 'none';
    if (!visible) input.value = '';
  }
}

function startGame() {
  const count = getPlayerCount();
  if (count < 2) return;
  const rawNames = Array.from({length:count}, (_,i) =>
    document.getElementById(`p${i+1}`).value.trim() || `Giocatore ${i+1}`
  );
  G.players = rawNames.map(name => ({name, roundScore:0, totalScore:0}));
  G.curBoard = 0; G.curPlayer = 0;
  showTransition();
}

function showTransition() {
  const b = G.boards[G.curBoard];
  document.getElementById('tr-manche').textContent = `TABELLONE ${G.curBoard+1} DI ${G.boards.length}`;
  document.getElementById('tr-topic').textContent  = b.topic.toUpperCase();
  document.getElementById('tr-player').textContent = G.players[G.curPlayer].name;
  showScreen('screen-transition');
}

/* ────────────────────────────────────────────────────────────
   LAUNCH BOARD
   ──────────────────────────────────────────────────────────── */
function launchBoard() {
  G.players.forEach(p => p.roundScore = 0);
  G.usedLetters = new Set();
  G.spinResult  = null;
  G.phase       = 'spin';

  const b = G.boards[G.curBoard];
  G.grid = buildGrid(b.phrase);

  document.getElementById('g-topic').textContent = b.topic.toUpperCase();
  updateDots();
  renderGrid();
  renderKeyboard();
  renderVowels();
  renderScores();
  resetResultUI();
  drawWheel(G.wheelAngle);

  showScreen('screen-game');
  startTurnTimer();
}

/* ────────────────────────────────────────────────────────────
   GRID BUILDER  (14 cols × 4 rows)
   ──────────────────────────────────────────────────────────── */
function buildGrid(phrase) {
  const words = phrase.toUpperCase().split(' ');
  const COLS = 14, ROWS = 4;
  // Pack words into rows
  const rows = [];
  let cur = [], curLen = 0;
  for (const w of words) {
    const need = curLen === 0 ? w.length : w.length + 1;
    if (curLen + need <= COLS) { cur.push(w); curLen += need; }
    else { if (cur.length) rows.push(cur); cur=[w]; curLen=w.length; }
  }
  if (cur.length) rows.push(cur);

  // Build cell matrix (center each row)
  const grid = [];
  for (let r = 0; r < ROWS; r++) {
    const rowWords = rows[r] || [];
    const rowStr   = rowWords.join(' ');
    const startCol = Math.floor((COLS - rowStr.length) / 2);
    const cells    = [];
    for (let c = 0; c < COLS; c++) {
      const idx = c - startCol;
      if (!rowStr.length || idx < 0 || idx >= rowStr.length) {
        cells.push({type:'empty',  char:null, revealed:false});
      } else if (rowStr[idx] === ' ') {
        cells.push({type:'space',  char:null, revealed:false});
      } else {
        const char = rowStr[idx];
        const baseChar = char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const isLetter = /^[A-Z]$/i.test(baseChar);
        cells.push({type:'letter', char:char, revealed: !isLetter});
      }
    }
    grid.push(cells);
  }
  return grid;
}

/* ────────────────────────────────────────────────────────────
   RENDER GRID
   ──────────────────────────────────────────────────────────── */
function renderGrid() {
  const el = document.getElementById('board-grid');
  el.innerHTML = '';
  G.grid.forEach(row => row.forEach(cell => {
    const d = document.createElement('div');
    d.className = `cell cell-${cell.type}`;
    if (cell.type === 'letter' && cell.revealed) {
      d.classList.add('revealed');
      d.textContent = cell.char;
    }
    el.appendChild(d);
  }));
}

/* ────────────────────────────────────────────────────────────
   REVEAL HELPERS
   ──────────────────────────────────────────────────────────── */
function revealLetter(letter) {
  let count = 0;
  const baseLetter = letter.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  G.grid.forEach(row => row.forEach(cell => {
    if (cell.type === 'letter' && !cell.revealed) {
      const baseCellChar = cell.char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (baseCellChar === baseLetter) {
        cell.revealed = true; count++;
      }
    }
  }));
  return count;
}
function revealAll() {
  G.grid.forEach(row => row.forEach(cell => { if (cell.type==='letter') cell.revealed=true; }));
}
function allRevealed() {
  return G.grid.every(row => row.every(cell => cell.type!=='letter' || cell.revealed));
}

/* ────────────────────────────────────────────────────────────
   KEYBOARD  (consonants only — vowels are in the left panel)
   ──────────────────────────────────────────────────────────── */
function renderKeyboard() {
  const el = document.getElementById('keyboard');
  el.innerHTML = '';
  // Tre righe di consonanti (senza A E I O U)
  ['BCDFGHJ', 'KLMNPQR', 'STVWXYZ'].forEach(row => {
    const rd = document.createElement('div'); rd.className='kb-row';
    row.split('').forEach(l => {
      const b = document.createElement('button');
      b.className='kb-key'; b.id='kb-'+l; b.textContent=l;
      b.onclick = () => handleLetter(l);
      if (G.usedLetters.has(l)) {
        b.disabled=true;
        const baseL = l.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const wasFound = G.grid.some(r=>r.some(c=>{
          if (c.type!=='letter' || !c.revealed) return false;
          const baseC = c.char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          return baseC === baseL;
        }));
        b.classList.add(wasFound?'found':'miss');
      }
      rd.appendChild(b);
    });
    el.appendChild(rd);
  });
  syncKeyboard();
}

function syncKeyboard() {
  const canType = G.phase==='guess' || G.phase==='raddoppia';
  document.querySelectorAll('.kb-key').forEach(b => {
    if (!G.usedLetters.has(b.textContent)) b.disabled = !canType;
  });
  const spinBtn = document.getElementById('btn-spin');
  if (spinBtn) spinBtn.disabled = G.phase!=='spin' || G.spinning;
  syncVowels();
}

/* ────────────────────────────────────────────────────────────
   VOWELS PANEL  (left panel, cost 500 pt)
   ──────────────────────────────────────────────────────────── */
function renderVowels() {
  const el = document.getElementById('vowel-row');
  el.innerHTML='';
  ['A','E','I','O','U'].forEach(v => {
    const b = document.createElement('button');
    b.className='vow-key'; b.id='vow-'+v; b.textContent=v;
    b.onclick = () => handleVowel(v);
    if (G.usedLetters.has(v)) {
      b.disabled=true;
      const baseV = v.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const wasFound = G.grid.some(r=>r.some(c=>{
        if (c.type!=='letter' || !c.revealed) return false;
        const baseC = c.char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return baseC === baseV;
      }));
      b.classList.add(wasFound?'found':'miss');
    }
    el.appendChild(b);
  });
  syncVowels();
}

function syncVowels() {
  const canBuy = (G.phase==='spin' && !G.spinning);
  document.querySelectorAll('.vow-key').forEach(b => {
    if (!G.usedLetters.has(b.textContent)) b.disabled = !canBuy;
  });
  const vowSec = document.querySelector('.vowel-section');
  if (vowSec) {
    if (canBuy) vowSec.classList.remove('disabled');
    else vowSec.classList.add('disabled');
  }
}

function handleVowel(letter) {
  if (G.usedLetters.has(letter)) return;
  if (G.phase!=='spin' || G.spinning) return;

  const p = G.players[G.curPlayer];
  if (p.roundScore < VOWEL_COST) {
    toast(`Punti insufficienti! Servono 500 pt per acquistare una vocale.`);
    return;
  }

  stopTurnTimer();
  p.roundScore -= VOWEL_COST;
  G.usedLetters.add(letter);

  const btn = document.getElementById('vow-'+letter);
  if (btn) btn.disabled=true;

  const count = revealLetter(letter);
  renderGrid(); renderScores();

  if (count > 0) {
    playSound('ok');
    if (btn) btn.classList.add('found');
    toast(`Vocale "${letter}": ${count} trovata/e  (−500 pt)`, 'fa-champagne-glasses');
    if (allRevealed()) { setTimeout(()=>boardSolved(G.curPlayer), 700); return; }
    // Buying a vowel ends the action; back to spin
    G.phase='spin'; G.spinResult=null;
    document.getElementById('result-val').textContent='—';
    startTurnTimer();
  } else {
    playSound('ko');
    if (btn) btn.classList.add('miss');
    toast(`"${letter}" non presente  (−500 pt). Turno al prossimo...`);
    setTimeout(nextPlayer, 1400);
    return;
  }
  syncKeyboard();
}

/* ────────────────────────────────────────────────────────────
   HANDLE LETTER CLICK
   ──────────────────────────────────────────────────────────── */
function handleLetter(letter) {
  if (G.usedLetters.has(letter)) return;
  if (G.phase!=='guess' && G.phase!=='raddoppia') return;

  G.usedLetters.add(letter);
  const btn = document.getElementById('kb-'+letter);
  btn.disabled = true;

  const count = revealLetter(letter);
  renderGrid();

  if (count > 0) {
    playSound('ok');
    btn.classList.add('found');
    if (G.phase === 'raddoppia') {
      G.players[G.curPlayer].roundScore *= 2;
      toast(`${count} lettera/e trovata/e — PUNTEGGIO RADDOPPIATO!`, 'fa-champagne-glasses');
    } else {
      const pts = count * G.spinResult.value;
      G.players[G.curPlayer].roundScore += pts;
      toast(`${count} × ${G.spinResult.value} = +${pts} punti!`);
    }
    renderScores();
    if (allRevealed()) { setTimeout(()=>boardSolved(G.curPlayer), 700); return; }
    // Player can spin again
    G.phase='spin'; G.spinResult=null;
    document.getElementById('result-val').textContent='—';
    startTurnTimer();
  } else {
    playSound('ko');
    btn.classList.add('miss');
    toast('Lettera non presente! Turno al prossimo...');
    setTimeout(nextPlayer, 1300);
    return;
  }
  syncKeyboard();
}

/* ────────────────────────────────────────────────────────────
   WHEEL — DRAW
   ──────────────────────────────────────────────────────────── */
function drawWheel(angleDeg) {
  const canvas = document.getElementById('wheel-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W=248, H=248, cx=124, cy=124, R=112;
  const segs = G.boards[G.curBoard] ? G.boards[G.curBoard].wheel : FALLBACK_BOARDS[0].wheel;
  const n = segs.length;
  let totalWeight = 0;
  const segWeights = segs.map(seg => {
    const w = 1;
    totalWeight += w;
    return w;
  });

  ctx.clearRect(0,0,W,H);

  // Outer glow ring
  const og = ctx.createRadialGradient(cx,cy,R-2,cx,cy,R+8);
  og.addColorStop(0,'rgba(255,215,0,0.35)');
  og.addColorStop(1,'transparent');
  ctx.beginPath(); ctx.arc(cx,cy,R+6,0,2*Math.PI);
  ctx.fillStyle=og; ctx.fill();

  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(angleDeg*Math.PI/180);

  let currentAngle = -Math.PI / 2;

  // 1. Sector fill
  segs.forEach((seg,i) => {
    const w = segWeights[i];
    const aps = (w / totalWeight) * (2 * Math.PI);
    const sa = currentAngle;
    const ea = sa + aps;
    currentAngle = ea;

    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.arc(0,0,R,sa,ea); ctx.closePath();
    ctx.fillStyle = seg.color; ctx.fill();
    ctx.strokeStyle = seg.color; ctx.lineWidth = 1; ctx.stroke();
  });

  // 2. Sector borders (radial lines) and outer circle
  currentAngle = -Math.PI / 2;
  segs.forEach((seg,i) => {
    const w = segWeights[i];
    const aps = (w / totalWeight) * (2 * Math.PI);
    const ea = currentAngle + aps;

    const nextSeg = segs[(i + 1) % n];
    if (seg.color !== nextSeg.color) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(R * Math.cos(ea), R * Math.sin(ea));
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    currentAngle = ea;
  });

  ctx.beginPath();
  ctx.arc(0, 0, R, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 3. Labels
  currentAngle = -Math.PI / 2;
  segs.forEach((seg,i) => {
    const w = segWeights[i];
    const aps = (w / totalWeight) * (2 * Math.PI);
    const sa = currentAngle;
    const ea = sa + aps;
    currentAngle = ea;

    if (seg.label) {
      ctx.save();
      ctx.rotate(sa + aps/2);
      ctx.textAlign='center';
      ctx.fillStyle='#fff';
      ctx.shadowColor='rgba(0,0,0,0.6)'; ctx.shadowBlur=4;

      const lines = seg.label.split('\n');
      const dist  = R*0.64;
      if (lines.length===1) {
        let fs = seg.type==='score' ? (seg.value>=1000?11:13) : (seg.label.length>8?10:12);
        ctx.font = `bold ${fs}px Oswald,sans-serif`;
        ctx.fillText(seg.label, dist, 5);
      } else {
        let fs = 10;
        ctx.font = `bold ${fs}px Oswald,sans-serif`;
        ctx.fillText(lines[0], dist, -4);
        ctx.fillText(lines[1], dist,  9);
      }
      ctx.restore();
    }
  });

  // Center cap
  const cg = ctx.createRadialGradient(0,0,1,0,0,20);
  cg.addColorStop(0,'#FFE55C'); cg.addColorStop(1,'#8B6000');
  ctx.beginPath(); ctx.arc(0,0,20,0,2*Math.PI);
  ctx.fillStyle=cg; ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.6)'; ctx.lineWidth=2; ctx.stroke();
  ctx.restore();

  // Pointer triangle at top
  ctx.save();
  ctx.translate(cx, cy-R+2);
  ctx.beginPath(); ctx.moveTo(0,-4); ctx.lineTo(-9,-18); ctx.lineTo(9,-18); ctx.closePath();
  ctx.fillStyle='#FFD700'; ctx.fill();
  ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.stroke();
  ctx.restore();
}

/* ────────────────────────────────────────────────────────────
   WHEEL — SPIN
   ──────────────────────────────────────────────────────────── */
function spinWheel() {
  if (G.spinning || G.phase!=='spin') return;
  stopTurnTimer();
  G.spinning=true;
  syncKeyboard();
  document.getElementById('btn-spin').disabled=true;
  document.getElementById('result-val').textContent='...';

  const segs = G.boards[G.curBoard].wheel;
  const n = segs.length;

  let totalWeight = 0;
  const segWeights = segs.map(seg => {
    const w = 1;
    totalWeight += w;
    return w;
  });

  // Pick random target segment based on weights
  let rand = Math.random() * totalWeight;
  let tIdx = 0;
  for (let i = 0; i < n; i++) {
    rand -= segWeights[i];
    if (rand <= 0) {
      tIdx = i;
      break;
    }
  }

  // Calculate start and end angle for the segment
  let currentDeg = 0;
  let tStartDeg = 0;
  let tEndDeg = 0;
  for (let i = 0; i < n; i++) {
    const w = segWeights[i];
    const deg = (w / totalWeight) * 360;
    if (i === tIdx) {
      tStartDeg = currentDeg;
      tEndDeg = currentDeg + deg;
      break;
    }
    currentDeg += deg;
  }

  const degSpan = tEndDeg - tStartDeg;
  const within = tStartDeg + Math.random() * degSpan * 0.6 + degSpan * 0.2;

  const curMod    = G.wheelAngle % 360;
  const wantMod   = (360 - within + 3600) % 360;
  let   extraDeg  = (wantMod - curMod + 360) % 360;
  if   (extraDeg < 15) extraDeg += 360;

  const spins    = 6 + Math.floor(Math.random()*4);
  const totalRot = spins*360 + extraDeg;
  const absStart = G.wheelAngle;
  const absEnd   = absStart + totalRot;
  const dur      = 4200;
  const t0       = performance.now();

  function tick(now) {
    const p = Math.min((now-t0)/dur, 1);
    const e = 1 - Math.pow(1-p, 3.5);
    G.wheelAngle = absStart + totalRot*e;
    drawWheel(G.wheelAngle);
    if (p<1) { requestAnimationFrame(tick); }
    else {
      G.wheelAngle = absEnd % 360;
      drawWheel(G.wheelAngle);
      G.spinning = false;
      onSpinDone(tIdx);
    }
  }
  requestAnimationFrame(tick);
}

function onSpinDone(idx) {
  const seg = G.boards[G.curBoard].wheel[idx];
  G.spinResult = seg;
  const lbl = seg.label.replace('\n',' ');
  document.getElementById('result-val').textContent =
    seg.type==='score' ? `${seg.value} PT` : lbl;

  if (seg.type==='score') {
    G.phase='guess'; syncKeyboard();
    toast(`${seg.value} punti! Chiama una lettera.`);
  } else if (seg.type==='passamano') {
    playSound('passa');
    showEvent(faIcon('fa-people-arrows'),'PASSAMANO!','Il turno passa al prossimo concorrente.', ()=>nextPlayer());
  } else if (seg.type==='perdetutto') {
    playSound('perde');
    const name = G.players[G.curPlayer].name;
    showEvent(faIcon('fa-skull'),'PERDE TUTTO!',`${name} perde i punti della manche in corso!`, ()=>{
      G.players[G.curPlayer].roundScore = 0;
      renderScores(); nextPlayer();
    });
  } else if (seg.type==='raddoppia') {
    G.phase='raddoppia';
    showEvent(faIcon('fa-xmark fa-width-auto') + faIcon('fa-2 fa-width-auto'),'RADDOPPIA!',
      'Chiama una lettera: se è presente, il tuo punteggio di manche si raddoppia!',
      ()=>{ syncKeyboard(); }
    );
  }
}

/* ────────────────────────────────────────────────────────────
   NEXT PLAYER
   ──────────────────────────────────────────────────────────── */
function nextPlayer() {
  G.curPlayer = (G.curPlayer+1) % G.players.length;
  G.phase='spin'; G.spinResult=null;
  document.getElementById('result-val').textContent='—';
  renderScores(); syncKeyboard();
  startTurnTimer();
}

/* ────────────────────────────────────────────────────────────
   SOLVE
   ──────────────────────────────────────────────────────────── */
function promptSolve() {
  stopTurnTimer();   // durante la soluzione il tempo è sospeso
  const name = G.players[G.curPlayer].name;
  document.getElementById('solve-sub').textContent = `${name} ha dato la soluzione. È corretta?`;
  document.getElementById('modal-solve').classList.add('on');
}
function resolveSolve(ok) {
  document.getElementById('modal-solve').classList.remove('on');
  if (ok) {
    playSound('manche');
    revealAll(); renderGrid(); spawnConfetti();
    setTimeout(()=>boardSolved(G.curPlayer), 600);
  } else {
    toast('Soluzione errata! Turno al prossimo...');
    setTimeout(nextPlayer, 1300);
  }
}

/* ────────────────────────────────────────────────────────────
   BOARD SOLVED
   ──────────────────────────────────────────────────────────── */
function boardSolved(winIdx) {
  stopTurnTimer();
  revealAll(); renderGrid(); spawnConfetti();
  const w = G.players[winIdx];
  const awardedRoundScore = Math.max(w.roundScore, MIN_WIN_ROUND_SCORE);
  w.totalScore += awardedRoundScore;
  renderScores();
  showWin(faIcon('fa-trophy'),
    `${w.name} VINCE LA MANCHE!`,
    `Manche: ${fmt(awardedRoundScore)} pt  ·  Totale: ${fmt(w.totalScore)} pt`,
    ()=>{
      G.curBoard++;
      if (G.curBoard >= G.boards.length) { setTimeout(showPodium,300); }
      else {
        G.curPlayer = (winIdx+1) % G.players.length;
        showTransition();
      }
    }
  );
}

/* ────────────────────────────────────────────────────────────
   SCORES RENDER
   ──────────────────────────────────────────────────────────── */
function renderScores() {
  const el = document.getElementById('score-cards');
  el.innerHTML='';
  document.getElementById('turn-name').textContent = G.players[G.curPlayer].name;
  G.players.forEach((p,i) => {
    const d = document.createElement('div');
    d.className='sc-card'+(i===G.curPlayer?' active':'');
    d.innerHTML=`
      <div class="sc-name">${p.name}</div>
      <div class="sc-round-lbl">MANCHE</div>
      <div class="sc-round-val">${fmt(p.roundScore)}</div>
      <hr class="sc-divider">
      <div class="sc-total-row">
        <span class="sc-total-lbl">TOTALE</span>
        <span class="sc-total-val">${fmt(p.totalScore)}</span>
      </div>`;
    el.appendChild(d);
  });
}

/* ────────────────────────────────────────────────────────────
   DOTS
   ──────────────────────────────────────────────────────────── */
function updateDots() {
  const container = document.getElementById("g-dots");
  if (!container) {
    return;
  }
  container.innerHTML = "";
  for (let i = 0; i < G.boards.length; i++) {
    const dot = document.createElement("div");
    dot.className = "g-dot";
    if (i < G.curBoard) {
      dot.classList.add("done");
    }
    if (i === G.curBoard) {
      dot.classList.add("now");
    }
    container.appendChild(dot);
  }
}

/* ────────────────────────────────────────────────────────────
   PODIUM
   ──────────────────────────────────────────────────────────── */
function showPodium() {
  const sorted = [...G.players].sort((a,b)=>b.totalScore-a.totalScore);
  const stage  = document.getElementById('podium-stage');
  stage.innerHTML='';
  const order  = sorted.map((_, i) => i);

  order.forEach((si,di)=>{
    const p   = sorted[si];
    const pc  = di + 1;
    const div = document.createElement('div');
    div.className=`p-place p-place-${pc} anim-up`;
    div.style.animationDelay=`${di*0.18}s`;
    const blockContent = pc===1
      ? `<div class="winner-card">
          <div class="winner-crown"><i class="fa-solid fa-crown"></i></div>
          <div class="winner-name">${String(p.name).toUpperCase()}</div>
          <div class="winner-score">${fmt(p.totalScore)}</div>
        </div>`
      : `<div class="podium-mini-card">
          <div class="podium-mini-accent"></div>
          <div class="podium-mini-body">
            <div class="podium-mini-name">${String(p.name).toUpperCase()}</div>
            <div class="podium-mini-score">${fmt(p.totalScore)}</div>
          </div>
        </div>`;
    div.innerHTML=`
      <div class="p-name">${String(p.name).toUpperCase()}</div>
      <div class="p-score">${fmt(p.totalScore)}</div>
      <div class="p-block">${blockContent}</div>`;
    stage.appendChild(div);
  });

  spawnConfetti();
  playSound('winner');
  showScreen('screen-podium');
}

/* ────────────────────────────────────────────────────────────
   EVENT MODAL
   ──────────────────────────────────────────────────────────── */
function showEvent(icon, title, sub, cb) {
  document.getElementById('ev-icon').innerHTML = icon; // solo markup icona FA generato da faIcon()
  document.getElementById('ev-title').textContent= title;
  document.getElementById('ev-sub').textContent  = sub;
  G.evCallback = cb;
  document.getElementById('modal-event').classList.add('on');
}
function closeEventModal() {
  document.getElementById('modal-event').classList.remove('on');
  if (G.evCallback) { const cb=G.evCallback; G.evCallback=null; cb(); }
}

/* Win announcement — small modal at bottom */
function showWin(icon, title, sub, cb) {
  document.getElementById('win-icon').innerHTML  = icon; // solo markup icona FA generato da faIcon()
  document.getElementById('win-title').textContent = title;
  document.getElementById('win-sub').textContent   = sub;
  G.evCallback = cb;
  document.getElementById('modal-win').classList.add('on');
}
function closeWinModal() {
  document.getElementById('modal-win').classList.remove('on');
  if (G.evCallback) { const cb=G.evCallback; G.evCallback=null; cb(); }
}

/* ────────────────────────────────────────────────────────────
   TOAST
   ──────────────────────────────────────────────────────────── */
let toastTm;
/* Icona Font Awesome (Solid) come markup HTML. Usare SOLO con nomi di classe costanti. */
function faIcon(name) { return `<i class="fa-solid ${name}"></i>`; }

/* Toast con icona opzionale (il messaggio resta testo puro: sicuro con i nomi dei giocatori) */
function toast(msg, icon) {
  const el = document.getElementById('toast');
  el.textContent = '';
  if (icon) {
    const i = document.createElement('i');
    i.className = 'fa-solid ' + icon;
    el.appendChild(i);
  }
  el.appendChild(document.createTextNode(msg));
  el.classList.add('on');
  clearTimeout(toastTm);
  toastTm=setTimeout(()=>el.classList.remove('on'), 2800);
}

/* ────────────────────────────────────────────────────────────
   CONFETTI
   ──────────────────────────────────────────────────────────── */
function spawnConfetti() {
  const c = document.getElementById('confetti');
  c.innerHTML='';
  const cols=['#FFD700','#FF4D4D','#4FC3F7','#81C784','#CE93D8','#FFB74D','#fff'];
  for (let i=0;i<90;i++) {
    const p=document.createElement('div'); p.className='cpiece';
    const size=6+Math.random()*10;
    p.style.cssText=`left:${Math.random()*100}%;width:${size}px;height:${size}px;
      background:${cols[Math.floor(Math.random()*cols.length)]};
      border-radius:${Math.random()>.5?'50%':'3px'};
      animation-duration:${2+Math.random()*3}s;
      animation-delay:${Math.random()*0.6}s;
      transform:rotate(${Math.random()*360}deg);`;
    c.appendChild(p);
  }
  setTimeout(()=>c.innerHTML='',6000);
}

/* ────────────────────────────────────────────────────────────
   UTILS
   ──────────────────────────────────────────────────────────── */
function fmt(n) { return n.toLocaleString('it-IT'); }
function resetResultUI() {
  document.getElementById('result-val').textContent='—';
  document.getElementById('btn-spin').disabled=false;
}
function restartGame() {
  stopTurnTimer();
  showScreen('screen-players');
  document.getElementById('player-count').value = '';
  updatePlayerInputs();
}

/* ────────────────────────────────────────────────────────────
   POPULATE SELECT
   ──────────────────────────────────────────────────────────── */
async function populatePhrasesSelect() {
  const selectElem = document.getElementById("phrases-select");
  if (!selectElem) {
    return;
  }
  try {
    const response = await fetch("datas/index.json");
    if (!response.ok) {
      throw new Error("Errore nel caricamento del file datas/index.json");
    }
    const jsonFiles = await response.json();
    if (!Array.isArray(jsonFiles) || jsonFiles.length === 0) {
      return;
    }
    jsonFiles.sort();
    selectElem.innerHTML = "";
    jsonFiles.forEach((filename, idx) => {
      const option = document.createElement("option");
      option.value = filename;
      const label = filename.replace(/\.json$/i, "");
      option.textContent = label;
      if (idx === 0) {
        option.selected = true;
      }
      selectElem.appendChild(option);
    });
  } catch (error) {
    console.error("Errore nel popolamento dinamico del select:", error);
    selectElem.innerHTML = "";
    const option = document.createElement("option");
    option.value = "Cinque.json";
    option.textContent = "Cinque";
    option.selected = true;
    selectElem.appendChild(option);
  }
}

/* ────────────────────────────────────────────────────────────
   INIT
   ──────────────────────────────────────────────────────────── */
async function init() {
  await populatePhrasesSelect();
  await loadBoards();
  document.getElementById('player-count').value = '';
  updatePlayerInputs();
  // Draw wheel with first board segments (just to show something on logo screen)
  drawWheel(G.wheelAngle);
}
init();
