"""아이패드 반응형 확인 캡처 — 로컬(http.server) 또는 라이브 URL

python3 tools/shot-tablet-1206.py local  shots-live/local
python3 tools/shot-tablet-1206.py https://byul1x4-cyber.github.io/study-board/?v=15 shots-live
"""
import os
import sys
import time
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = sys.argv[1]
OUTDIR = sys.argv[2] if len(sys.argv) > 2 else 'shots-live'
os.makedirs(os.path.join(ROOT, OUTDIR), exist_ok=True)

VIEWS = [
    # name, viewport, out file
    ('iphone-390x844', {'width': 390, 'height': 844}),
    ('ipad-portrait-820x1180', {'width': 820, 'height': 1180}),
    ('ipad-land-1180x820', {'width': 1180, 'height': 820}),
    ('ipad-land-1024x768', {'width': 1024, 'height': 768}),
    ('ipad-portrait-768x1024', {'width': 768, 'height': 1024}),
]

server = None
url = TARGET
if TARGET == 'local':
    handler = lambda *a, **kw: SimpleHTTPRequestHandler(*a, directory=ROOT, **kw)  # noqa: E731
    server = ThreadingHTTPServer(('127.0.0.1', 8765), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:8765/index.html'
    time.sleep(0.4)

report = []

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'], env={
        'LD_LIBRARY_PATH': '/workspace/work/libs/browser/lib',
        'HOME': '/workspace',
        'PATH': '/usr/bin:/bin',
    })
    for name, vp in VIEWS:
        ctx = b.new_context(viewport=vp, device_scale_factor=2,
                            is_mobile=vp['width'] < 700, has_touch=True)
        pg = ctx.new_page()
        errs, warns = [], []
        pg.on('console', lambda m, e=errs, w=warns: (
            e.append(m.text) if m.type == 'error' else (w.append(m.text) if m.type == 'warning' else None)))
        pg.on('pageerror', lambda ex, e=errs: e.append('pageerror: ' + str(ex)))
        pg.goto(url, wait_until='load')
        pg.wait_for_timeout(5000)

        # 문제집 화면
        pg.screenshot(path=os.path.join(ROOT, OUTDIR, name + '-books.png'), full_page=False)
        measure = pg.evaluate("""() => {
          const app = document.querySelector('.app');
          const main = document.getElementById('main');
          const list = document.querySelector('.list');
          const card = document.querySelector('.card');
          const cs = list ? getComputedStyle(list) : null;
          return {
            appWidth: Math.round(app.getBoundingClientRect().width),
            mainWidth: Math.round(main.getBoundingClientRect().width),
            listDisplay: cs ? cs.display : null,
            listCols: cs ? cs.gridTemplateColumns : null,
            cardCount: document.querySelectorAll('.card').length,
            cardWidth: card ? Math.round(card.getBoundingClientRect().width) : null,
            fabRect: (() => { const f = document.getElementById('fab'); const r = f.getBoundingClientRect(); return {right: Math.round(window.innerWidth - r.right), bottom: Math.round(window.innerHeight - r.bottom), hidden: f.hidden}; })(),
            docScrollW: document.documentElement.scrollWidth,
            overflowsX: (() => {
              const appR = app.getBoundingClientRect();
              const out = [];
              document.querySelectorAll('.card,.panel,.rentry,.sheet,.fab').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.right > appR.right + 1 || r.left < appR.left - 1) out.push(el.className + ':' + Math.round(r.left) + '~' + Math.round(r.right));
              });
              return out.slice(0, 6);
            })(),
          };
        }""")

        # 그래프
        pg.click('#viewTabs button[data-view="charts"]')
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(ROOT, OUTDIR, name + '-charts.png'))
        charts = pg.evaluate("""() => {
          const s = document.querySelectorAll('main > .section');
          return {sections: s.length, widths: [...s].map(x => Math.round(x.getBoundingClientRect().width)),
                  tops: [...s].map(x => Math.round(x.getBoundingClientRect().top))};
        }""")

        # 타임라인
        pg.click('#viewTabs button[data-view="timeline"]')
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(ROOT, OUTDIR, name + '-timeline.png'))

        # 교육자료 목록
        pg.click('#viewTabs button[data-view="resources"]')
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(ROOT, OUTDIR, name + '-resources.png'))
        res = pg.evaluate("""() => {
          const l = document.querySelector('.rlist');
          const cs = l ? getComputedStyle(l) : null;
          return {display: cs ? cs.display : null, cols: cs ? cs.gridTemplateColumns : null,
                  entries: document.querySelectorAll('.rentry').length};
        }""")

        # 교육자료 상세 (첫 글)
        first = pg.query_selector('.rentry')
        detail = None
        if first:
            first.click()
            pg.wait_for_timeout(600)
            pg.screenshot(path=os.path.join(ROOT, OUTDIR, name + '-resdetail.png'))
            detail = pg.evaluate("""() => {
              const a = document.querySelector('.rarticle'), bar = document.querySelector('.rbar');
              return {article: a ? Math.round(a.getBoundingClientRect().width) : null,
                      barLeft: bar ? Math.round(bar.getBoundingClientRect().left) : null,
                      barRight: bar ? Math.round(bar.getBoundingClientRect().right) : null,
                      scrollW: document.documentElement.scrollWidth};
            }""")
            pg.click('[data-resback]')
            pg.wait_for_timeout(400)

        # 책 추가 시트
        pg.click('#viewTabs button[data-view="books"]')
        pg.wait_for_timeout(400)
        pg.click('#fab')
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(ROOT, OUTDIR, name + '-sheet.png'))
        sheet = pg.evaluate("""() => { const s = document.querySelector('#bookForm'); const r = s.getBoundingClientRect();
          return {w: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right)}; }""")
        pg.click('#sheetWrap .x')
        pg.wait_for_timeout(300)

        report.append({'screen': name, 'measure': measure, 'charts': charts, 'res': res,
                       'detail': detail, 'sheet': sheet, 'consoleErrors': errs, 'consoleWarns': warns[:5]})
        ctx.close()
    b.close()

if server:
    server.shutdown()

for r in report:
    print('=' * 70)
    print(r['screen'])
    print('  app/main width:', r['measure']['appWidth'], '/', r['measure']['mainWidth'])
    print('  list:', r['measure']['listDisplay'], '| cols:', r['measure']['listCols'])
    print('  cards:', r['measure']['cardCount'], 'card width:', r['measure']['cardWidth'])
    print('  fab:', r['measure']['fabRect'])
    print('  docScrollW:', r['measure']['docScrollW'], 'overflow items:', r['measure']['overflowsX'])
    print('  charts:', r['charts'])
    print('  res list:', r['res'])
    print('  detail:', r['detail'])
    print('  sheet:', r['sheet'])
    print('  console errors:', len(r['consoleErrors']), r['consoleErrors'][:4])
    print('  console warns:', r['consoleWarns'])
