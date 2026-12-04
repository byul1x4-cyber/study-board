"""검증 — 📌 고정·옛 루틴 삭제·편집 시트 본문 채움·iOS 입력창 16px / 390x844

python3 tools/verify-pinned-kid.py http://127.0.0.1:8813/ /workspace/work/study-board-pinned-list.png
python3 tools/verify-pinned-kid.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-pinned-list-live.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8813/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-pinned-list.png'
os.makedirs(os.path.dirname(SHOT), exist_ok=True)

errors, pageerrs, fails = [], [], []
ok, ng = [], []


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


def new_ctx(b, block_net=False):
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1')
    if block_net:
        # 저장 테스트는 서버에 쓰지 않는다 — Firestore 로 가는 요청을 막아 이 기기(localStorage)에만 저장
        ctx.route('**/*firestore*/**', lambda r: r.abort())
        ctx.route('**/firebaseio.com/**', lambda r: r.abort())
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: fails.append(f'{r.url} :: {r.failure}'))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(3500)
    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(800)
    return ctx, pg


def list_state(pg):
    return pg.evaluate("""() => {
        const rows = [...document.querySelectorAll('.rentry')];
        return {
            total: rows.length,
            ids: rows.map(r => r.getAttribute('data-resopen')),
            first2: rows.slice(0, 2).map(r => ({
                id: r.getAttribute('data-resopen'),
                title: r.querySelector('.retext b').textContent.trim(),
                sub: r.querySelector('.retext em').textContent.trim(),
                pin: (r.querySelector('.repin') || {}).textContent || '',
                pinned: r.classList.contains('pinned')
            }))
        };
    }""")


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'],
                          env={'LD_LIBRARY_PATH': '/workspace/work/libs/browser/lib', 'HOME': '/workspace',
                               'PATH': '/usr/bin:/bin'})

    # ================= 1) 읽기 전용 점검 =================
    ctx, pg = new_ctx(b)

    def tab_state(label, chip=None):
        if chip:
            pg.click(f'#resChips button[data-rescat="{chip}"]')
            pg.wait_for_timeout(500)
        st = list_state(pg)
        f2 = st['first2']
        check(f'[{label}] 카드 {st["total"]}장', st['total'] > 0, str(st['total']))
        check(f'[{label}] 1번째 = 민국 로드맵 (kid-minguk)',
              len(f2) > 0 and f2[0]['id'] == 'kid-minguk', str(f2[:1]))
        check(f'[{label}] 2번째 = 이준 로드맵 (kid-ijoon)',
              len(f2) > 1 and f2[1]['id'] == 'kid-ijoon', str(f2[1:2]))
        for i, row in enumerate(f2):
            check(f'[{label}] {i+1}번째 📌 고정 배지', '고정' in row['pin'], row['pin'] or '(없음)')
            check(f'[{label}] {i+1}번째 고정 스타일', row['pinned'], str(row['pinned']))
        check(f'[{label}] 민국 카드 부제 = 매일 루틴 + 이미지 표',
              len(f2) > 0 and f2[0]['sub'] == '매일 루틴 + 이미지 표', f2[0]['sub'] if f2 else '')
        check(f'[{label}] 카드 부제에 "주간 루틴 메모" 없음',
              not any('주간 루틴 메모' in (r['sub'] or '') for r in f2), '')
        return st

    tab_state('전체')
    pg.screenshot(path=SHOT.replace('.png', '-all.png'))
    tab_state('로드맵 표', 'roadmap')
    pg.screenshot(path=SHOT)

    # ---------- 2) 상세: 옛 루틴·요일 시간표 메모 완전 삭제 ----------
    pg.click('#resChips button[data-rescat="all"]')
    pg.wait_for_timeout(400)
    pg.click('.rentry[data-resopen="kid-minguk"]')
    pg.wait_for_timeout(900)
    check('상세 해시 #res/kid-minguk', '#res/kid-minguk' in pg.url, pg.url)
    memos = pg.eval_on_selector_all('.rblock.memo h3', 'els => els.map(e => e.textContent.trim())')
    print('   상세 메모 카드 =', memos)
    check('상세 메모 카드 1장(☀️ 매일 루틴)만', len(memos) == 1 and '매일 루틴' in memos[0], str(memos))
    check('옛 루틴(초1) 카드 없음', not any('민국이 루틴 (초1)' in m for m in memos), str(memos))
    check('옛 요일 시간표 카드 없음', not any('요일 시간표' in m for m in memos), str(memos))
    body_txt = pg.evaluate("() => document.body.innerText")
    check('본문 어디에도 "요일 시간표" 없음', '요일 시간표' not in body_txt)
    check('본문 어디에도 "하키" 없음(운동 밴드 삭제)', '하키' not in body_txt, '')

    img = pg.eval_on_selector('.rimg img', 'e => ({src: e.getAttribute("src"), w: e.naturalWidth, h: e.naturalHeight, complete: e.complete})')
    print('   표 이미지 =', img)
    check('로드맵 표 이미지 로드', img['w'] > 0 and img['h'] > 0, str(img))
    check('표 썸네일 새 비율(잘린 뒤 2000x1323)', abs(img['w'] / img['h'] - 2000 / 1323) < 0.01, str(img))

    rows = pg.eval_on_selector_all('.rblock.daily .rrow p', 'els => els.map(e => e.textContent.trim())')
    check('매일 루틴 4줄 그대로', len(rows) == 4, str(rows))
    pg.screenshot(path=SHOT.replace('.png', '-detail.png'))

    # ---------- 3) ✏️ 편집 시트 — 본문이 미리 채워져 있나 ----------
    pg.click('.redit')
    pg.wait_for_timeout(600)
    pbody = pg.input_value('#pBody')
    print('   편집 본문 =', repr(pbody[:120]))
    check('편집 시트 열림', pg.query_selector('#postSheetWrap') is not None
          and pg.eval_on_selector('#postSheetWrap', 'e => !e.hidden'), '')
    check('본문에 매일 루틴 제목', '민국이 매일 루틴' in pbody, pbody[:60])
    check('본문에 한자 1장', '한자: 1장' in pbody, pbody[:120])
    check('본문에 자이스토리', '자이스토리 + 국어책 소리내어 읽기' in pbody, '')
    check('본문에 수학', '기응 숙제' in pbody, '')
    check('본문에 영어 ORT', 'ORT 읽기' in pbody, '')
    pg.screenshot(path=SHOT.replace('.png', '-edit.png'))
    pg.click('#postSheetWrap .sheet-head .x')
    pg.wait_for_timeout(400)
    if pg.query_selector('.rback'):
        pg.click('.rback')
        pg.wait_for_timeout(700)

    # ---------- 4) iOS 입력창 16px 이상 ----------
    def font_check(label):
        sizes = pg.evaluate("""() => [...document.querySelectorAll('input, textarea, select')]
            .filter(e => e.offsetParent !== null)
            .map(e => ({id: e.id || e.type, px: parseFloat(getComputedStyle(e).fontSize)}))""")
        bad = [s for s in sizes if s['px'] < 16]
        print(f'   [{label}] 입력창', [(s['id'], s['px']) for s in sizes])
        check(f'[{label}] 보이는 입력창 전부 16px 이상', not bad, str(bad))
        check(f'[{label}] 입력창 있음', len(sizes) > 0, str(len(sizes)))

    pg.click('#resChips button[data-rescat="all"]')
    pg.wait_for_timeout(400)
    font_check('교육자료 검색')

    # 이준 카드도 같은지
    pg.click('.rentry[data-resopen="kid-ijoon"]')
    pg.wait_for_timeout(800)
    ij_memos = pg.eval_on_selector_all('.rblock.memo h3', 'els => els.map(e => e.textContent.trim())')
    check('이준 상세 메모 카드 1장', len(ij_memos) == 1, str(ij_memos))
    pg.click('.redit')
    pg.wait_for_timeout(600)
    ibody = pg.input_value('#pBody')
    check('이준 편집 본문 채워짐', '이준이 기본 방향' in ibody and '매파빌' in ibody, repr(ibody[:80]))
    font_check('교육자료 글 편집')
    pg.click('#postSheetWrap .sheet-head .x')
    pg.wait_for_timeout(300)
    pg.click('.rback')
    pg.wait_for_timeout(500)

    # 문제집 추가 시트
    pg.click('#viewTabs button[data-view="books"]')
    pg.wait_for_timeout(600)
    pg.click('#fab')
    pg.wait_for_timeout(600)
    font_check('책 추가 시트')
    pg.click('#sheetWrap .sheet-head .x') if pg.query_selector('#sheetWrap .sheet-head .x') else None
    pg.wait_for_timeout(400)
    ctx.close()

    # ================= 5) 저장 흐름 (서버 차단 · 이 기기에만) =================
    ctx2, pg2 = new_ctx(b, block_net=True)
    pg2.click('.rentry[data-resopen="kid-minguk"]')
    pg2.wait_for_timeout(900)
    pg2.click('.redit')
    pg2.wait_for_timeout(600)
    pg2.fill('#pBody', pg2.input_value('#pBody').replace('한자: 1장', '한자: 2장'))
    pg2.click('#postForm button[type="submit"]')
    pg2.wait_for_timeout(1200)
    txt2 = pg2.evaluate("() => document.querySelector('.rarticle').innerText")
    check('[저장] 고친 본문 보임(한자: 2장)', '한자: 2장' in txt2, txt2[:80].replace('\n', ' '))
    check('[저장] 옛 카드 대신 본문 블록', '내가 고친 본문' in txt2, '')
    check('[저장] 이미지 표 그대로', pg2.query_selector('.rimg img') is not None, '')
    pg2.screenshot(path=SHOT.replace('.png', '-edited.png'))

    # ↩ 원본으로 복구
    pg2.click('.redit')
    pg2.wait_for_timeout(600)
    reset_btn = pg2.query_selector('#btnResetPost')
    check('[저장] 원본 복구 버튼 있음', reset_btn is not None and not pg2.eval_on_selector('#btnResetPost', 'e => e.hidden'), '')
    pg2.click('#btnResetPost')
    pg2.wait_for_timeout(1200)
    txt3 = pg2.evaluate("() => document.querySelector('.rarticle').innerText")
    check('[복구] 원래 카드로 돌아옴(한자 1장)', '한자' in txt3 and '1장' in txt3, txt3[:80].replace('\n', ' '))
    check('[복구] 고친 본문 표시 사라짐', '내가 고친 본문' not in txt3, '')
    ctx2.close()
    b.close()

print('\n=== 통과', len(ok), '/ 실패', len(ng), '===')
for x in ng:
    print('  ✗', x)
print('콘솔 에러:', len(errors))
for e in errors[:10]:
    print('   ', e)
print('페이지 에러:', len(pageerrs))
for e in pageerrs[:5]:
    print('   ', e)
print('실패 요청:', len(fails))
for f in fails[:6]:
    print('   ', f)
sys.exit(1 if ng else 0)
