"""로컬/라이브 공통 검증 — 390x844

로컬: python3 tools/test-board.py
라이브: python3 tools/test-board.py https://byul1x4-cyber.github.io/study-board/
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board/shots'
os.makedirs(OUT, exist_ok=True)
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8899/'

_server = None
if '127.0.0.1' in URL or 'localhost' in URL:
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    PORT = 8899
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    _server = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=_server.serve_forever, daemon=True).start()
    time.sleep(0.4)

errors, pageerrs, failures = [], [], []

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: failures.append(f'{r.url} :: {r.failure}'))

    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(2500)

    def count():
        return pg.eval_on_selector_all('article.card', 'els => els.length')

    # 1) 민국 탭
    mg = count()
    pg.screenshot(path=f'{OUT}/t1-books-minguk.png', full_page=True)
    # 2) 이준 탭
    pg.click('#kidTabs button[data-kid="ijoon"]'); pg.wait_for_timeout(400)
    ij = count()
    # 3) 전체 탭
    pg.click('#kidTabs button[data-kid="all"]'); pg.wait_for_timeout(400)
    allc = count()
    print('권수 — 민국:', mg, '이준:', ij, '전체:', allc)

    # 4) 과목 필터(전체 탭, 수학)
    pg.click('#subjectChips button[data-subject="math"]'); pg.wait_for_timeout(300)
    math_n = count()
    print('수학 필터:', math_n)
    pg.click('#subjectChips button[data-subject="all"]'); pg.wait_for_timeout(300)

    # 5) 상태 순환 → 새로고침 유지
    first = pg.query_selector('article.card')
    fid = first.get_attribute('data-id')
    before = first.query_selector('.badge').inner_text()
    pg.click(f'article.card[data-id="{fid}"] .badge'); pg.wait_for_timeout(1800)
    mid = pg.query_selector(f'article.card[data-id="{fid}"] .badge').inner_text()
    pg.reload(wait_until='load'); pg.wait_for_timeout(2500)
    pg.reload(wait_until='load'); pg.wait_for_timeout(2500)
    after = pg.query_selector(f'article.card[data-id="{fid}"] .badge').inner_text()
    print('상태 순환:', before.strip(), '→', mid.strip(), '| 새로고침 후:', after.strip())
    # 원래 상태로 되돌리기 (누를 때마다 푸는 중→대기→완료 순환, 기대값이 될 때까지)
    for _ in range(4):
        now = pg.query_selector(f'article.card[data-id="{fid}"] .badge').inner_text().strip()
        if now == before.strip():
            break
        pg.click(f'article.card[data-id="{fid}"] .badge'); pg.wait_for_timeout(1400)
    restored = pg.query_selector(f'article.card[data-id="{fid}"] .badge').inner_text()
    print('원상복구:', restored.strip())

    # 6) 책 추가 → 확인 → 삭제
    pg.click('#fab'); pg.wait_for_timeout(400)
    pg.fill('#fTitle', '테스트 문제집 (검증용)')
    pg.click('#fStatus button[data-v="doing"]')
    pg.fill('#fStage', '검증')
    pg.fill('#fMemo', '자동 테스트 — 곧 삭제')
    pg.click('#bookForm button[type="submit"]'); pg.wait_for_timeout(2200)
    added = pg.query_selector('article.card:has-text("테스트 문제집 (검증용)")') is not None
    total_after_add = count()
    pg.reload(wait_until='load'); pg.wait_for_timeout(2200)
    persisted = pg.query_selector('article.card:has-text("테스트 문제집 (검증용)")') is not None
    print('추가:', added, '/ 새로고침 후 유지:', persisted, '/ 총', total_after_add)
    pg.screenshot(path=f'{OUT}/t2-added.png', full_page=True)

    # 삭제
    card = pg.query_selector('article.card:has-text("테스트 문제집 (검증용)")')
    card.query_selector('button[data-act="del"]').click(); pg.wait_for_timeout(400)
    pg.click('#confirmYes'); pg.wait_for_timeout(2200)
    removed = pg.query_selector('article.card:has-text("테스트 문제집 (검증용)")') is None
    pg.reload(wait_until='load'); pg.wait_for_timeout(2200)
    removed2 = pg.query_selector('article.card:has-text("테스트 문제집 (검증용)")') is None
    final_n = count()
    print('삭제:', removed, '/ 새로고침 후:', removed2, '/ 총', final_n)

    # 7) 그래프 탭
    pg.click('#viewTabs button[data-view="charts"]'); pg.wait_for_timeout(600)
    pg.screenshot(path=f'{OUT}/t3-charts.png', full_page=True)
    ring = pg.inner_text('.ringtxt b')
    print('완료율 링:', ring)

    # 8) 타임라인 탭
    pg.click('#viewTabs button[data-view="timeline"]'); pg.wait_for_timeout(600)
    tl = pg.eval_on_selector_all('.tl-item', 'e => e.length')
    pg.screenshot(path=f'{OUT}/t4-timeline.png', full_page=True)
    print('타임라인 노드:', tl)

    # 9) 인쇄 문서 생성 확인
    pg.click('#viewTabs button[data-view="books"]'); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('btnPrint').click()")
    pg.wait_for_timeout(600)
    rows = pg.eval_on_selector_all('#printDoc tbody tr', 'e => e.length')
    print('인쇄 표 행수:', rows)

    pg.close(); ctx.close(); b.close()

print('\n콘솔 경고/에러:', len(errors))
for e in errors[:10]: print('  ', e)
print('페이지 에러:', len(pageerrs))
for e in pageerrs[:5]: print('  ', e)
print('실패 요청:', len(failures))
for f in failures[:5]: print('  ', f)
