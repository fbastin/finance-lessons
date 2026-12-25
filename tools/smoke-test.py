"""Opens the list of lessons and every lesson in headless Chromium, in French and in English,
runs every code block, switches language, and reports JavaScript errors, KaTeX errors and
empty figures. Saves full-page screenshots to tools/screenshots/.

Needs: pip install playwright && playwright install chromium
Run:   python3 tools/smoke-test.py
"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'tools' / 'screenshots'
SHOTS.mkdir(exist_ok=True)
PAGES = ['index.html'] + sorted(str(p.parent.relative_to(ROOT)) + '/' for p in ROOT.glob('lessons/*/index.html'))
failures = []

def check(ok, what):
    print(('  ok   ' if ok else '  FAIL ') + what)
    if not ok:
        failures.append(what)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_address[1]}/'

with sync_playwright() as p:
    browser = p.chromium.launch()
    for scheme in ['light', 'dark']:
        for lang in ['fr', 'en']:
            for page_path in PAGES:
                if scheme == 'dark' and page_path == 'index.html':
                    continue
                print(f'{page_path} [{lang}, {scheme}]')
                page = browser.new_page(viewport={'width': 900, 'height': 900}, color_scheme=scheme)
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
                page.goto(base + page_path + f'?lang={lang}')
                page.wait_for_load_state('networkidle')
                check(page.evaluate('document.body.dataset.lang') == lang, f'language is {lang}')
                check(page.locator('.katex-error').count() == 0, 'no KaTeX error')
                hidden_other = page.evaluate(f"""[...document.querySelectorAll('main [lang="{'en' if lang == 'fr' else 'fr'}"]')]
                    .every(e => getComputedStyle(e).display === 'none')""")
                check(hidden_other, 'the other language is hidden')
                for fig in page.locator('figure.fig').all():
                    check(fig.locator('svg.chart').count() == 1, f'figure {fig.get_attribute("data-fig")} has its chart')
                blocks = page.locator('.runnable').all()
                for i, block in enumerate(blocks):
                    block.locator('button.run').click()
                    out = block.locator('.runnable-out')
                    page.wait_for_function('el => el.textContent.length > 0 && !el.closest(".runnable").querySelector("button.run").textContent.includes("■")', arg=out.element_handle(), timeout=30000)
                    text = out.inner_text()
                    check(block.locator('.runnable-out .err').count() == 0 and 'Error' not in text, f'code block {i + 1} runs: {text.splitlines()[0][:60]!r}')
                if blocks and scheme == 'light':
                    # Editing then switching language keeps the edit; an untouched block follows the language.
                    first = blocks[0].locator('.cm-content')
                    first.click()
                    page.keyboard.press('Control+End')
                    page.keyboard.type('\nconsole.log("edited");')
                    page.locator('.lang-toggle').click()
                    other = 'en' if lang == 'fr' else 'fr'
                    check('edited' in first.inner_text(), 'an edited block keeps its code across languages')
                    src = blocks[1].get_attribute('data-src')
                    want = (ROOT / page_path / f'{src}.{other}.mjs').read_text(encoding='utf-8').splitlines()[0]
                    check(want in blocks[1].locator('.cm-content').inner_text(), 'an untouched block follows the language')
                    page.locator('.lang-toggle').click()
                    page.reload()
                    page.wait_for_load_state('networkidle')
                check(not errors, 'no JavaScript error' + (': ' + '; '.join(errors) if errors else ''))
                name = (page_path.strip('/').replace('/', '_').replace('.html', '') or 'index') + f'_{lang}_{scheme}.png'
                page.screenshot(path=str(SHOTS / name), full_page=True)
                page.close()
    browser.close()
server.shutdown()

print('\n' + ('All good.' if not failures else f'{len(failures)} failure(s):\n  ' + '\n  '.join(failures)))
sys.exit(1 if failures else 0)
