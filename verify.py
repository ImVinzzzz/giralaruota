"""Test end-to-end di Gira la Ruota (Playwright). Controlla davvero il comportamento e fallisce se qualcosa non va.

Uso:   python verify.py
Serve: pip install playwright   e   playwright install chromium
       (con CHROME_PATH=/percorso/del/browser si usa un browser già installato)

Il server locale viene avviato dallo script stesso. Gli screenshot finiscono in tests/out/.
"""
import functools
import http.server
import os
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "tests" / "out"
OUT.mkdir(parents=True, exist_ok=True)

failures = []


def check(cond, message):
    print(("PASS" if cond else "FAIL") + " - " + message)
    if not cond:
        failures.append(message)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def launch(p):
    path = os.environ.get("CHROME_PATH")
    return p.chromium.launch(headless=True, executable_path=path) if path else p.chromium.launch(headless=True)


def timer_value(page):
    txt = page.inner_text("#turn-timer-val").strip()
    return int(txt) if txt.isdigit() else None


def new_page(browser, errors, **ctx_args):
    ctx = browser.new_context(viewport={"width": 1600, "height": 900}, **ctx_args)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "favicon" not in m.text else None)
    return ctx, page


def start_game(page, base, names=("Anna", "Luca")):
    page.goto(base)
    page.wait_for_selector("#phrases-select option[value$='.json']", state="attached")
    page.click("#screen-logo")
    page.wait_for_selector("#screen-players.active")
    page.select_option("#player-count", str(len(names)))
    for i, n in enumerate(names, 1):
        page.fill(f"#p{i}", n)
    page.click("#btn-start")
    page.wait_for_selector("#screen-transition.active")
    page.click("#btn-go")
    page.wait_for_selector("#screen-game.active")


def make_all_score(page, value=300):
    """Rende la ruota tutta di spicchi punteggio, così il giro è prevedibile."""
    page.evaluate(
        """async (value) => {
            const { G } = await import('/js/state.js');
            const b = G.boards[G.curBoard];
            b.wheel = b.wheel.map(s => ({ ...s, type: 'score', value, label: String(value) }));
        }""",
        value,
    )


def first_consonant_in_phrase(page):
    return page.evaluate(
        """async () => {
            const { G } = await import('/js/state.js');
            const cells = G.grid.flat().filter(c => c.type === 'letter' && !c.revealed);
            const c = cells.find(c => /^[B-DF-HJ-NP-TV-Z]$/.test(c.char));
            return c ? c.char : null;
        }"""
    )


def game_state(page):
    return page.evaluate(
        """async () => {
            const { G } = await import('/js/state.js');
            return { phase: G.phase, cur: G.curPlayer, board: G.curBoard,
                     round: G.players.map(p => p.roundScore), used: [...G.usedLetters] };
        }"""
    )


def main():
    httpd, base = start_server()
    errors = []
    with sync_playwright() as p:
        browser = launch(p)

        # ───────────── 1. Flusso reale: timer, popup Soluzione, annulla, giro, tastiera ─────────────
        ctx, page = new_page(browser, errors)
        start_game(page, base, names=("<b>Anna</b>", "Luca"))

        v = timer_value(page)
        check(v is not None and 43 <= v <= 45, f"il timer parte da 45 secondi (letto: {v})")
        check(page.locator("#screen-game.active").count() == 1, "la schermata di gioco è attiva")
        check(page.locator("#screen-editor").count() == 0, "l'editor integrato è stato rimosso")

        names_html = page.inner_html("#score-cards .sc-name >> nth=0")
        check("<b>" not in names_html, "il nome con HTML viene mostrato come testo (escape)")
        check(page.inner_text("#score-cards .sc-name >> nth=0") == "<b>Anna</b>", "il nome è mostrato letteralmente")

        # popup Soluzione
        page.wait_for_timeout(2200)
        before = timer_value(page)
        page.click("#btn-solve")
        page.wait_for_selector("#modal-solve.on")
        page.wait_for_timeout(700)   # attende la fine dell'animazione di comparsa
        box = page.locator("#modal-solve .modal-solve").bounding_box()
        vh = page.viewport_size["height"]
        check(box["y"] > vh * 0.6, f"il popup Soluzione è in basso (y={box['y']:.0f} su {vh})")
        check(box["height"] < vh * 0.2, f"il popup Soluzione è compatto (h={box['height']:.0f})")
        check(box["y"] + box["height"] <= vh + 1, f"il popup è interamente nello schermo (bordo inferiore {box['y'] + box['height']:.0f} su {vh})")
        grid_box = page.locator("#board").bounding_box() if page.locator("#board").count() else page.locator(".cell").last.bounding_box()
        grid_bottom = max(page.locator(".cell").nth(i).bounding_box()["y"] + page.locator(".cell").nth(i).bounding_box()["height"] for i in range(page.locator(".cell").count()))
        check(grid_bottom <= box["y"], f"il tabellone resta interamente visibile sopra il popup (fine tabellone {grid_bottom:.0f}, inizio popup {box['y']:.0f})")
        bf = page.evaluate("getComputedStyle(document.querySelector('#modal-solve')).backdropFilter")
        bg = page.evaluate("getComputedStyle(document.querySelector('#modal-solve')).backgroundColor")
        check(bf in ("none", ""), f"nessuna sfocatura dello sfondo (backdrop-filter: {bf})")
        check(bg in ("rgba(0, 0, 0, 0)", "transparent"), f"nessun oscuramento dello sfondo ({bg})")
        check(page.locator("#timer, #turn-timer.paused").count() == 1, "il timer è in pausa con il popup aperto")
        focused = page.evaluate("document.activeElement.id")
        check(focused == "btn-solve-cancel", f"il focus parte su ANNULLA (attivo: {focused})")
        page.screenshot(path=str(OUT / "popup_soluzione.png"))
        page.wait_for_timeout(1500)
        page.keyboard.press("Escape")
        page.wait_for_selector("#modal-solve:not(.on)", state="attached")
        after = timer_value(page)
        check(after is not None and before is not None and after <= before, f"Annulla (Esc) riprende dai secondi rimasti ({before} → {after})")
        check(after < 45, "Annulla non riporta il timer a 45")

        # giro con ruota tutta a punteggio: poi 30 secondi per la consonante
        make_all_score(page, 300)
        page.click("#btn-spin")
        check(page.locator("#btn-solve").is_disabled(), "SOLUZIONE è bloccata mentre la ruota gira")
        page.wait_for_function("document.querySelector('#result-val').textContent.includes('300')", timeout=9000)
        v = timer_value(page)
        check(v is not None and 27 <= v <= 30, f"dopo il giro il timer riparte da 30 secondi (letto: {v})")
        check(page.locator("#btn-solve").is_disabled(), "SOLUZIONE è bloccata durante la scelta della consonante")

        # consonante dalla tastiera fisica
        letter = first_consonant_in_phrase(page)
        page.keyboard.press(letter.lower())
        page.wait_for_timeout(300)
        st = game_state(page)
        check(letter in st["used"], f"la consonante {letter} battuta sulla tastiera fisica viene giocata")
        check(page.locator(f"#kb-{letter}.found").count() == 1, f"la lettera {letter} risulta trovata")
        check(st["round"][0] >= 300, f"punti assegnati ({st['round'][0]})")
        v = timer_value(page)
        check(v is not None and v >= 43, f"dopo la consonante giusta si torna alla scelta con 45 secondi (letto: {v})")
        check(page.locator("#btn-solve").is_enabled(), "SOLUZIONE torna disponibile nella nuova fase di scelta")
        page.screenshot(path=str(OUT / "partita.png"))

        # le vocali NON si comprano dalla tastiera fisica
        page.keyboard.press("a")
        check("A" not in game_state(page)["used"], "il tasto A non compra la vocale")

        # salvataggio e ripresa
        used_before = set(game_state(page)["used"])
        revealed_before = page.locator(".cell.revealed").count()
        page.reload()
        page.wait_for_selector("#phrases-select option[value$='.json']", state="attached")
        page.click("#screen-logo")
        page.wait_for_selector("#resume-box:not([hidden])")
        check("Partita salvata" in page.inner_text("#resume-text"), "dopo il refresh compare «Riprendi partita»")
        page.screenshot(path=str(OUT / "riprendi.png"))
        page.click("#btn-resume")
        page.wait_for_selector("#screen-game.active")
        st = game_state(page)
        check(set(st["used"]) == used_before, "la ripresa ripristina le lettere già chiamate")
        check(page.locator(".cell.revealed").count() == revealed_before, "la ripresa ripristina il tabellone")
        check(st["round"][0] >= 300, "la ripresa ripristina i punteggi")
        v = timer_value(page)
        check(v is not None and v >= 43, "dopo la ripresa il timer riparte")

        # controlli audio
        page.click("#btn-mute")
        check(page.get_attribute("#btn-mute", "aria-pressed") == "true", "il pulsante muto funziona")
        page.click("#btn-mute")

        check(page.evaluate("'serviceWorker' in navigator"), "il browser supporta il service worker")
        ctx.close()

        # ───────────── 2. Scadenza del tempo (orologio simulato) ─────────────
        ctx, page = new_page(browser, errors)
        page.clock.install()
        start_game(page, base)
        page.clock.run_for(500)
        check(game_state(page)["cur"] == 0, "parte il primo giocatore")
        page.clock.run_for(46000)
        check(game_state(page)["cur"] == 1, "scaduti i 45 s di scelta la mano passa al giocatore successivo")
        check("Tempo scaduto" in page.inner_text("#toast"), "compare l'avviso «Tempo scaduto»")
        v = timer_value(page)
        check(v is not None and v >= 43, f"il timer riparte da 45 per il nuovo giocatore (letto: {v})")

        make_all_score(page, 300)
        page.click("#btn-spin")
        page.clock.run_for(6000)
        check(game_state(page)["phase"] == "guess", "dopo il giro si attende la consonante")
        page.clock.run_for(26000)
        check(game_state(page)["cur"] == 1, "a ~28 s dall'inizio della scelta consonante il giocatore è ancora lui")
        page.clock.run_for(4000)
        st = game_state(page)
        check(st["cur"] == 0 and st["phase"] == "spin", "scaduti i 30 s per la consonante la mano passa")
        check("consonante" in page.inner_text("#toast"), "avviso specifico per la consonante")
        ctx.close()

        # ───────────── 3. Schermo HiDPI ─────────────
        ctx, page = new_page(browser, errors, device_scale_factor=2)
        start_game(page, base)
        w = page.evaluate("document.getElementById('wheel-canvas').width")
        css_w = page.evaluate("document.getElementById('wheel-canvas').getBoundingClientRect().width")
        check(w == 496 and round(css_w) == 248, f"ruota nitida su schermi HiDPI (canvas {w}px, visivo {css_w:.0f}px)")
        page.screenshot(path=str(OUT / "hidpi.png"))
        ctx.close()

        browser.close()

    httpd.shutdown()
    check(not errors, "nessun errore JavaScript in console" + ("" if not errors else f": {errors[:3]}"))
    print()
    if failures:
        print(f"{len(failures)} controlli falliti")
        sys.exit(1)
    print("Tutti i controlli superati. Screenshot in tests/out/")


if __name__ == "__main__":
    main()
