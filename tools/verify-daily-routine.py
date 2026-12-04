"""검증 — 민국 매일 루틴(교육자료) + 자이스토리 국어(문제집) 반영 / 390x844

python3 tools/verify-daily-routine.py http://127.0.0.1:8813/ /workspace/work/study-board-daily-routine.png
python3 tools/verify-daily-routine.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-daily-routine-live.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8813/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-daily-routine.png'
os.makedirs(os.path.dirname(SHOT), exist_ok=True)

errors, pageerrs, fails = [], [], []
ok, ng = [], []

EXPECT_ROWS = [
    ('한자', '1장'),
    ('국어', '자이스토리 + 국어책 소리내어 읽기'),
    ('수학', '기응 숙제 (이제 연산 좀 하다가 3-1 개념 늘리기)'),
    ('영어', 'ORT 읽기'),
]


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'],
                          env={'LD_LIBRARY_PATH': '/workspace/work/libs/browser/lib', 'HOME': '/workspace',
                               'PATH': '/usr/bin:/bin'})
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: fails.append(f'{r.url} :: {r.failure}'))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(4000)

    # ---------- 1) 문제집 탭: 민국 · 국어 · 자이스토리 국어 ----------
    pg.click('#viewTabs button[data-view="books"]')
    pg.wait_for_timeout(500)
    # 민국 탭(기본) → 국어 과목 칩
    pg.click('#subjectChips button[data-subject="korean"]')
    pg.wait_for_timeout(600)
    titles = pg.eval_on_selector_all('article.card h3', 'els => els.map(e => e.textContent.trim())')
    check('문제집 · 국어 칩에 자이스토리 국어', '자이스토리 국어' in titles, str(titles))
    card = pg.query_selector('article.card[data-id="0"], article.card')
    js = pg.eval_on_selector_all('article.card', """els => els.map(e => ({
        id: e.getAttribute('data-id'),
        t: e.querySelector('h3').textContent.trim(),
        badge: e.querySelector('.badge').textContent.trim(),
        meta: e.querySelector('.meta').textContent.replace(/\\s+/g,' ').trim(),
        memo: (e.querySelector('.memo')||{}).textContent || ''
    }))""")
    hit = [c for c in js if c['t'] == '자이스토리 국어']
    check('자이스토리 카드 1장', len(hit) == 1, str(hit))
    if hit:
        c = hit[0]
        check('상태 = 🟢 하는 중', '하는 중' in c['badge'], c['badge'])
        check('과목 = 📖 국어 · 사공방 기본', '국어' in c['meta'] and '사공방 기본' in c['meta'], c['meta'])
        check('id = mg-11', c['id'] == 'mg-11', c['id'])
    pg.screenshot(path=SHOT.replace('.png', '-books.png'))
    # 상태 칩 전체로 복구
    pg.click('#subjectChips button[data-subject="all"]')
    pg.wait_for_timeout(400)

    # ---------- 2) 교육자료 → 민국 사공방 로드맵 표 · 루틴 상세 ----------
    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(700)
    entry = pg.query_selector('.rentry[data-resopen="kid-minguk"]')
    check('교육자료에 민국 로드맵 카드', entry is not None)
    if entry:
        sub = entry.inner_text().replace('\n', ' ')
        check('카드 부제에 매일 루틴', '매일 루틴' in sub, sub)
    pg.click('.rentry[data-resopen="kid-minguk"]')
    pg.wait_for_timeout(900)
    check('상세 해시', '#res/kid-minguk' in pg.url, pg.url)

    order = pg.evaluate("""() => {
        const art = document.querySelector('.rarticle');
        const kids = [...art.children].map(el => el.className + '|' + (el.querySelector('h3')?el.querySelector('h3').textContent.trim():''));
        return kids;
    }""")
    daily_idx = next((i for i, x in enumerate(order) if 'daily' in x), -1)
    grid_idx = next((i for i, x in enumerate(order) if 'rgrid' in x), -1)
    check('매일 루틴 카드 있음', daily_idx >= 0, str(order))
    check('표 이미지보다 위(=최상단)', daily_idx >= 0 and grid_idx > daily_idx, f'daily={daily_idx} grid={grid_idx}')
    check('본문 첫 카드가 매일 루틴', daily_idx == 1, f'idx={daily_idx} / {order[:4]}')

    title = pg.eval_on_selector('.rblock.daily h3', 'e => e.textContent.trim()')
    check('카드 제목 민국이 매일 루틴', title == '☀️ 민국이 매일 루틴', title)
    rows = pg.eval_on_selector_all('.rblock.daily .rrow', """els => els.map(e => [
        e.querySelector('.rk').textContent.trim(),
        e.querySelector('p').textContent.trim()
    ])""")
    print('   rows =', rows)
    check('루틴 4과목', len(rows) == 4, str(len(rows)))
    for i, (k, v) in enumerate(EXPECT_ROWS):
        if i >= len(rows):
            check(f'루틴 {k}', False, '행 없음')
            continue
        check(f'루틴 {k} = {v}', k in rows[i][0] and rows[i][1] == v, f'{rows[i]}')
    pg.screenshot(path=SHOT)
    pg.screenshot(path=SHOT.replace('.png', '-full.png'), full_page=True)

    # 2026-12-04 사용자 지적 후 — 임의로 적어 둔 옛 루틴·요일 시간표 메모는 없어야 한다
    memos = pg.eval_on_selector_all('.rblock.memo h3', 'els => els.map(e => e.textContent.trim())')
    check('옛 루틴 메모(민국이 루틴 (초1)) 없음', not any('민국이 루틴 (초1)' in m for m in memos), str(memos))
    check('옛 요일 시간표 메모 없음', not any('요일 시간표' in m for m in memos), str(memos))
    imgs = pg.eval_on_selector_all('.rimg', 'e => e.length')
    check('로드맵 표 이미지 1장', imgs == 1, str(imgs))

    # 뒤로가기 정상
    pg.click('.rback')
    pg.wait_for_timeout(700)
    check('목록으로 돌아감', pg.query_selector('.rentry') is not None)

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
print('실패 요청:', len(fails))
for f in fails[:5]:
    print('   ', f)
