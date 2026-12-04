"""로컬 검증 — 390x844
python3 tools/verify-res-local.py http://127.0.0.1:8811/ /workspace/work/study-board-resources.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8811/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-resources.png'
os.makedirs(os.path.dirname(SHOT), exist_ok=True)

errors, pageerrs, fails = [], [], []
ok, ng = [], []


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'], env={'LD_LIBRARY_PATH': '/workspace/work/libs/browser/lib', 'HOME': '/workspace', 'PATH': '/usr/bin:/bin'})
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: fails.append(f'{r.url} :: {r.failure}'))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(3500)

    views = pg.eval_on_selector_all('#viewTabs button', 'els => els.map(e => e.textContent.trim())')
    check('화면 탭 4개', views == ['📚 문제집', '📊 그래프', '🗓️ 타임라인', '📖 교육자료'], str(views))
    rects = pg.eval_on_selector_all('#viewTabs button', 'els => els.map(e => Math.round(e.getBoundingClientRect().top))')
    check('탭 한 줄(같은 top)', len(set(rects)) == 1, str(rects))
    ov = pg.eval_on_selector('#viewTabs', 'e => e.scrollWidth - e.clientWidth')
    check('가로 넘침 없음', ov <= 0, f'overflow={ov}')

    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(700)
    cards = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.querySelector(".retext b").textContent.trim())')
    check('목록 카드 10장', len(cards) == 10, str(len(cards)))
    check('첫 카드 = 엄마표 전집', cards and '엄마표' in cards[0], cards[0] if cards else '')
    pg.screenshot(path=SHOT)
    pg.screenshot(path=SHOT.replace('.png', '-full.png'), full_page=True)

    # 필터
    pg.click('#resChips button[data-rescat="roadmap"]')
    pg.wait_for_timeout(500)
    n_rm = pg.eval_on_selector_all('.rentry', 'e => e.length')
    check('로드맵 표 필터', 5 <= n_rm < 10, f'{n_rm}장')
    pg.click('#resChips button[data-rescat="all"]')
    pg.wait_for_timeout(400)

    # 검색
    pg.fill('#resSearch', '사각사각')
    pg.wait_for_timeout(600)
    s1 = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.querySelector(".retext b").textContent.trim())')
    check('검색 사각사각 → 엄마표 전집', len(s1) == 1 and '엄마표' in s1[0], str(s1))
    pg.fill('#resSearch', '독해가 먼저다')
    pg.wait_for_timeout(600)
    s2 = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.querySelector(".retext b").textContent.trim())')
    check('검색 독해가 먼저다 → 사회', any('사회' in x for x in s2), str(s2))
    pg.fill('#resSearch', '')
    pg.wait_for_timeout(500)

    # 상세 진입
    pg.click('.rentry[data-resopen="books"]')
    pg.wait_for_timeout(800)
    check('상세: 해시', '#res/books' in pg.url, pg.url)
    check('상세: 고정바', pg.query_selector('.rbar .rback') is not None)
    check('상세: 아이·화면 탭 숨김', pg.is_hidden('.stickyhead') != False and pg.eval_on_selector('.stickyhead', 'e => getComputedStyle(e).display') == 'none')
    cats = pg.eval_on_selector_all('.rcat', 'e => e.length')
    items = pg.eval_on_selector_all('.ritem', 'e => e.length')
    check('상세: 12개 영역', cats == 12, str(cats))
    check('상세: 전집 항목 수(68)', items == 68, f'{items}개')
    pg.screenshot(path='/workspace/work/study-board-resource-detail.png')
    pg.screenshot(path='/workspace/work/study-board-resource-detail-full.png', full_page=True)

    # 체크 토글 (미체크 -> 보유 -> 완료 -> 미체크)
    btn = pg.query_selector('.ritem[data-resitem="m-suddok"]')
    labels = []
    for i in range(3):
        btn = pg.query_selector('.ritem[data-resitem="m-suddok"]')
        btn.click()
        pg.wait_for_timeout(700)
        bb = pg.query_selector('.ritem[data-resitem="m-suddok"]')
        labels.append((bb.get_attribute('data-state'), bb.inner_text().replace('\n', ' ')))
    check('체크 3단 순환', [l[0] for l in labels] == ['own', 'done', ''], str(labels))
    check('체크 라벨', '보유' in labels[0][1] and '완료' in labels[1][1] and '미체크' in labels[2][1], str(labels))

    # 뒤로가기 → 목록
    pg.go_back()
    pg.wait_for_timeout(800)
    check('뒤로가기 → 목록', pg.query_selector('.rentry') is not None and pg.query_selector('.rbar') is None, pg.url)

    # 이미지 상세 + 라이트박스
    pg.click('.rentry[data-resopen="ynkkang"]')
    pg.wait_for_timeout(900)
    imgs = pg.eval_on_selector_all('.rimg', 'e => e.length')
    check('@ynkkang 상세 표 3장', imgs == 3, str(imgs))
    pg.screenshot(path='/workspace/work/study-board-resource-detail2.png')
    pg.click('.rimg')
    pg.wait_for_timeout(700)
    check('라이트박스 열림', not pg.is_hidden('#lightbox'))
    pg.screenshot(path='/workspace/work/study-board-resource-lightbox.png')
    pg.click('.lbox-x')
    pg.wait_for_timeout(700)
    check('라이트박스 닫힘', pg.is_hidden('#lightbox'))
    pg.go_back()
    pg.wait_for_timeout(700)
    check('뒤로가기 → 목록(2)', pg.query_selector('.rentry') is not None)

    # 다른 탭 정상 + PDF
    pg.evaluate('window.print = function(){}')
    pg.click('#btnPrint')
    pg.wait_for_timeout(600)
    rows = pg.eval_on_selector_all('#printDoc tbody tr', 'e => e.length')
    check('PDF 표 생성', rows > 0, f'{rows}행')
    check('PDF에 교육자료 포함', '교육자료' in pg.inner_text('#printDoc'))
    pg.click('#viewTabs button[data-view="books"]')
    pg.wait_for_timeout(600)
    check('문제집 탭 정상', pg.eval_on_selector_all('article.card', 'e => e.length') > 0)
    pg.click('#viewTabs button[data-view="charts"]')
    pg.wait_for_timeout(500)
    check('그래프 탭 정상', '완료율' in pg.inner_text('#main'))
    pg.click('#viewTabs button[data-view="timeline"]')
    pg.wait_for_timeout(500)
    check('타임라인 정상', pg.eval_on_selector_all('.tl-item', 'e => e.length') > 0)
    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(600)

    pg.close(); ctx.close(); b.close()

print('\n=== 로컬 통과', len(ok), '/ 실패', len(ng), '===')
for x in ng:
    print('  ✗', x)
print('콘솔 에러:', len(errors))
for e in errors[:8]:
    print('   ', e)
print('페이지 에러:', len(pageerrs))
for e in pageerrs[:5]:
    print('   ', e)
print('실패 요청:', len(fails))
for f in fails[:5]:
    print('   ', f)
