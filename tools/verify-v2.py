"""v2 검증 — 상단 1단(아이)·2단(뷰) / 전체 탭 제거 / 카드 3단 상태 버튼

로컬(localStorage 모드, Firestore 요청 차단 → 실제 가계부 데이터 손대지 않음):
  python3 tools/verify-v2.py
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots')
os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8899/'

socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', 8899),
                             functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
time.sleep(0.4)

errors, pageerrs = [], []
ok, ng = [], []


def check(name, cond, detail=''):
    (ok if cond else ng).append(f'{name} {detail}'.strip())
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    # Firestore 연결을 막아 이 기기(localStorage) 모드로 돌린다 — 실제 가족 문서를 건드리지 않는다
    pg.route('**/firebasejs/**', lambda r: r.abort())
    pg.route('**/firestore.googleapis.com/**', lambda r: r.abort())
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type in ('error',) else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(1800)

    # 1) 상단 구조
    order = pg.eval_on_selector('.stickyhead', 'e => Array.from(e.children).map(c => c.className)')
    check('stickyhead 1단 = kidbar', order and order[0].startswith('kidbar'), str(order))
    check('stickyhead 2단 = viewtabs', len(order) > 1 and order[1].startswith('viewtabs'), str(order))

    kid_btns = pg.eval_on_selector_all('#kidTabs button', 'els => els.map(e => e.textContent.trim())')
    check('아이 탭 2개(전체 없음)', len(kid_btns) == 2, str(kid_btns))
    check('아이 탭 라벨', kid_btns == ['👦 민국 초1', '👶 이준 5세'], str(kid_btns))
    check('전체 탭 DOM 없음', pg.query_selector('#kidTabs [data-kid="all"]') is None)
    view_btns = pg.eval_on_selector_all('#viewTabs button', 'els => els.map(e => e.textContent.trim())')
    check('뷰 탭 3개', view_btns == ['📚 문제집', '📊 그래프', '🗓️ 타임라인'], str(view_btns))
    check('기본 선택 민국', pg.eval_on_selector('#kidTabs button.on', 'e => e.dataset.kid') == 'minguk')

    # 아이 탭 50:50 배치
    widths = pg.eval_on_selector_all('#kidTabs button', 'els => els.map(e => Math.round(e.getBoundingClientRect().width))')
    check('아이 탭 2분할(폭 차이 ≤2px)', len(widths) == 2 and abs(widths[0] - widths[1]) <= 2, str(widths))

    # 2) 카드 3단 상태 버튼
    n_cards = pg.eval_on_selector_all('article.card', 'els => els.length')
    check('민국 카드 있음', n_cards > 0, f'{n_cards}권')
    seg_labels = pg.eval_on_selector_all('article.card:first-of-type .stseg button',
                                         'els => els.map(e => e.textContent.trim())')
    check('카드 3단 버튼 라벨', seg_labels == ['🟢 하는 중', '🟡 책장 대기', '✅ 완료'], str(seg_labels))
    seg_count = pg.eval_on_selector_all('article.card', 'els => els.filter(e => e.querySelectorAll(".stseg button").length === 3).length')
    check('모든 카드에 3단 버튼', seg_count == n_cards, f'{seg_count}/{n_cards}')
    labels = pg.eval_on_selector('.statrow', 'e => e.innerText.replace(/\\s+/g, " ").trim()')
    check('상단 필터 라벨 통일', '하는 중' in labels and '푸는 중' not in labels, labels)

    # 3) 한 번 탭 → 즉시 변경 + 저장
    card = pg.query_selector('article.card:first-of-type')
    cid = card.get_attribute('data-id')
    before = pg.eval_on_selector(f'article.card[data-id="{cid}"] .stseg button.on', 'e => e.dataset.setstatus')
    pg.click(f'article.card[data-id="{cid}"] .stseg button[data-setstatus="waiting"]')
    pg.wait_for_timeout(500)
    after = pg.eval_on_selector(f'article.card[data-id="{cid}"] .stseg button.on', 'e => e.dataset.setstatus')
    cls = pg.eval_on_selector(f'article.card[data-id="{cid}"]', 'e => e.className')
    check('책장 대기 한 번 탭 → 변경', after == 'waiting' and 'waiting' in cls, f'{before} → {after}')
    pg.screenshot(path=f'{OUT}/v2-local-cardstatus.png', full_page=True)

    pg.reload(wait_until='load')
    pg.wait_for_timeout(1500)
    after_reload = pg.eval_on_selector(f'article.card[data-id="{cid}"] .stseg button.on', 'e => e.dataset.setstatus')
    check('새로고침 후에도 유지(저장)', after_reload == 'waiting', after_reload)
    pg.click(f'article.card[data-id="{cid}"] .stseg button[data-setstatus="{before}"]')
    pg.wait_for_timeout(400)
    restored = pg.eval_on_selector(f'article.card[data-id="{cid}"] .stseg button.on', 'e => e.dataset.setstatus')
    check('원래 상태 복구', restored == before, f'{restored}')

    # 4) 아이 전환 + 3탭
    pg.wait_for_timeout(2000)  # 토스트가 사라진 뒤 깔끔한 화면
    pg.screenshot(path=f'{OUT}/v2-local-minguk.png', full_page=False)
    pg.click('#kidTabs button[data-kid="ijoon"]')
    pg.wait_for_timeout(400)
    ij = pg.eval_on_selector_all('article.card', 'els => els.length')
    check('이준 전환', pg.eval_on_selector('#kidTabs button.on', 'e => e.dataset.kid') == 'ijoon', f'{ij}권')
    check('이준 카드도 3단 버튼', pg.eval_on_selector_all('article.card .stseg', 'e => e.length') == ij, f'{ij}권')
    pg.click('#viewTabs button[data-view="charts"]')
    pg.wait_for_timeout(500)
    ring = pg.inner_text('.ringtxt b')
    chart_txt = pg.inner_text('#main')
    check('그래프 라벨 통일', '하는 중' in chart_txt and '푸는 중' not in chart_txt, ring)
    check('그래프 아이별 섹션 제거', '아이별' not in chart_txt)
    pg.screenshot(path=f'{OUT}/v2-local-charts.png', full_page=True)
    pg.click('#viewTabs button[data-view="timeline"]')
    pg.wait_for_timeout(500)
    tl_kids = pg.eval_on_selector_all('.tl-kid', 'e => e.length')
    tl_items = pg.eval_on_selector_all('.tl-item', 'e => e.length')
    check('타임라인 한 아이만/노드 있음', tl_kids == 1 and tl_items > 0, f'{tl_kids}명 · {tl_items}노드')
    pg.click('#viewTabs button[data-view="books"]')
    pg.wait_for_timeout(300)

    # 5) 추가·수정·삭제·PDF 배선
    pg.click('#fab')
    pg.wait_for_timeout(400)
    sheet_kid = pg.eval_on_selector_all('#fKid button', 'els => els.map(e => e.textContent.trim())')
    sheet_st = pg.eval_on_selector_all('#fStatus button', 'els => els.map(e => e.textContent.trim())')
    check('추가 시트 아이 2개', sheet_kid == ['👦 민국', '👶 이준'], str(sheet_kid))
    check('추가 시트 상태 라벨', sheet_st == ['🟢 하는 중', '🟡 책장 대기', '✅ 완료'], str(sheet_st))
    pg.click('#sheetWrap .x')
    pg.wait_for_timeout(200)

    first = pg.query_selector('article.card:first-of-type')
    fid = first.get_attribute('data-id')
    pg.click(f'article.card[data-id="{fid}"] button[data-act="edit"]')
    pg.wait_for_timeout(400)
    title = pg.input_value('#fTitle')
    check('수정 시트 열림·값 채워짐', bool(title) and not pg.is_hidden('#sheetWrap'), title)
    pg.click('#sheetWrap .x')
    pg.wait_for_timeout(200)
    pg.click(f'article.card[data-id="{fid}"] button[data-act="del"]')
    pg.wait_for_timeout(300)
    check('삭제 확인 열림', not pg.is_hidden('#confirmWrap'), pg.inner_text('#confirmText'))
    pg.click('#confirmWrap .btn.ghost')
    pg.wait_for_timeout(200)
    check('삭제 취소 후 카드 유지', pg.query_selector(f'article.card[data-id="{fid}"]') is not None)

    pg.evaluate('window.print = function(){}')
    pg.click('#btnPrint')
    pg.wait_for_timeout(400)
    rows = pg.eval_on_selector_all('#printDoc tbody tr', 'e => e.length')
    psub = pg.inner_text('#printDoc .psub')
    check('PDF 인쇄 문서 생성', rows > 0 and '하는 중' in psub, f'{rows}행')

    # 6) 스크롤해도 1단 아이·2단 뷰가 붙어 있는지
    pg.evaluate('window.scrollTo(0, 900)')
    pg.wait_for_timeout(300)
    pos = pg.eval_on_selector('.kidtabs', 'e => Math.round(e.getBoundingClientRect().top)')
    check('스크롤 시 상단 고정', -1 <= pos <= 4, f'top={pos}')
    pg.evaluate('window.scrollTo(0, 0)')
    pg.wait_for_timeout(300)

    pg.screenshot(path=f'{OUT}/v2-local-top.png', full_page=False)
    pg.close(); ctx.close(); b.close()

print('\n=== 통과', len(ok), '/ 실패', len(ng), '===')
for x in ng:
    print('  ✗', x)
print('콘솔 에러:', len(errors))
for e in errors[:8]:
    print('   ', e)
print('페이지 에러:', len(pageerrs))
for e in pageerrs[:5]:
    print('   ', e)
