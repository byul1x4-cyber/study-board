"""검증 — 민국·이준 학습표 제목 + 🗓️ 주간 시간표 슬롯 (Firestore 쓰기 차단 테스트) / 390x844

python3 tools/verify-schedule-slot.py http://127.0.0.1:8821/ /workspace/work/study-board-schedule-slot.png
python3 tools/verify-schedule-slot.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-schedule-slot-live.png
"""
import os, sys, json, re, urllib.request
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8821/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-schedule-slot.png'
SAVE = '--nosave' not in sys.argv   # 라이브(실제 가족 문서)에서는 저장을 누르지 않는다
NOBLOCK = '--noblock' in sys.argv   # 읽기만 하는 라이브 캡처용 — 저장을 누르지 않을 때만 쓴다
os.makedirs(os.path.dirname(SHOT), exist_ok=True)

errors, pageerrs, blocked = [], [], []
ok, ng = [], []
DOC = ('https://firestore.googleapis.com/v1/projects/family-dashboard-44804/databases/(default)/'
       'documents/families/fam_f3beeff6afe2190f5450cad9?key=AIzaSyC4xtA0T7FcMzd0SRYykxnpolxCFRZ-bdY')


def doc_fields():
    try:
        with urllib.request.urlopen(DOC, timeout=20) as r:
            return list(json.load(r).get('fields', {}).keys())
    except Exception as e:
        return ['(조회 실패: %s)' % e]


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


def block_all(route, request):
    """Firestore·Firebase 요청은 전부 차단 — 실제 가족 문서에 시험 데이터가 쓰이지 않게 (2026-12-04)"""
    blocked.append(f'{request.method} {request.url.split("?")[0][-60:]}')
    route.abort()


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'],
                          env={'LD_LIBRARY_PATH': '/workspace/playlibs/root/usr/lib/x86_64-linux-gnu',
                               'HOME': '/workspace', 'PATH': '/usr/bin:/bin'})
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    if not NOBLOCK:
        ctx.route(re.compile(r'firestore\.googleapis\.com|firebaseio\.com|firebaseinstallations|identitytoolkit'), block_all)
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(5000)

    # ---------- 1) 목록: 제목에서 '사공방' 빠지고 민국/이준 학습표 ----------
    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(800)
    cards = pg.eval_on_selector_all('.rentry', """els => els.map(e => ({
        id: e.getAttribute('data-resopen'),
        icon: (e.querySelector('.reicon') || {}).textContent || '',
        t: e.querySelector('.retext b').textContent.trim(),
        s: e.querySelector('.retext em').textContent.trim(),
        pin: !!e.querySelector('.repin')
    }))""")
    print('   cards =', json.dumps(cards[:2], ensure_ascii=False))
    first, second = (cards[0] if cards else {}), (cards[1] if len(cards) > 1 else {})
    check('1번째 카드 = 👦 민국 학습표', first.get('icon', '').strip() == '👦' and first.get('t') == '민국 학습표',
          f"{first.get('icon')} {first.get('t')}")
    check('2번째 카드 = 👶 이준 학습표', second.get('icon', '').strip() == '👶' and second.get('t') == '이준 학습표',
          f"{second.get('icon')} {second.get('t')}")
    check('민국 부제 = 시간표 · 매일 루틴 · 로드맵', first.get('s') == '시간표 · 매일 루틴 · 로드맵', first.get('s', ''))
    check('이준 부제 = 시간표 · 기본 방향 · 로드맵', second.get('s') == '시간표 · 기본 방향 · 로드맵', second.get('s', ''))
    check('민국·이준 카드 제목에 사공방 없음',
          all('사공방' not in (c.get('t') or '') for c in [first, second]),
          str([first.get('t'), second.get('t')]))
    check('두 카드 📌 고정', first.get('pin') and second.get('pin'))
    pg.screenshot(path=SHOT.replace('.png', '-list.png'))

    # ---------- 2) 민국 상세: 🗓️ 시간표(맨 위) → ☀️ 매일 루틴 → 로드맵 표 ----------
    pg.click('.rentry[data-resopen="kid-minguk"]')
    pg.wait_for_timeout(900)
    check('상세 해시', '#res/kid-minguk' in pg.url, pg.url)
    btitle = pg.eval_on_selector('.rbar b', 'e => e.textContent.trim()')
    check('상세 상단 바 제목 = 👦 민국 학습표', btitle == '👦 민국 학습표', btitle)

    order = pg.evaluate("""() => [...document.querySelector('.rarticle').children].map(el => {
        const h = el.querySelector('h3, h1');
        return (el.className || el.tagName) + '|' + (h ? h.textContent.trim() : '');
    })""")
    print('   order =', json.dumps(order, ensure_ascii=False))
    sched_i = next((i for i, x in enumerate(order) if x.startswith('rsched')), -1)
    daily_i = next((i for i, x in enumerate(order) if 'daily' in x), -1)
    grid_i = next((i for i, x in enumerate(order) if x.startswith('rgrid')), -1)
    check('🗓️ 시간표 카드 있음', sched_i >= 0, str(order))
    check('순서: 시간표 < 매일 루틴 < 로드맵 표',
          sched_i >= 0 and daily_i > sched_i and grid_i > daily_i,
          f'sched={sched_i} daily={daily_i} grid={grid_i}')
    check('시간표 카드가 본문 첫 카드', sched_i == 1, f'idx={sched_i}')

    sched_head = pg.eval_on_selector('.rsched .rschedhead h3', 'e => e.textContent.trim()')
    check('카드 제목 = 🗓️ 주간 시간표', sched_head == '🗓️ 주간 시간표', sched_head)
    empty = pg.eval_on_selector('.rsched .rschedempty', 'e => e.textContent.replace(/\\s+/g, " ").trim()')
    check('빈 상태 안내 문구', '아직 등록된 시간표가 없어요' in empty and '피클' in empty, empty)
    btn = pg.eval_on_selector('.rsched .rschedbtn', 'e => e.textContent.trim()')
    check('빈 상태 버튼 = ✏️ 시간표 적기', btn == '✏️ 시간표 적기', btn)
    topbtn = pg.eval_on_selector('.rsched .rschedtop', 'e => e.textContent.trim()')
    check('시간표 헤더 버튼 = ✏️ 적기', topbtn == '✏️ 적기', topbtn)
    check('빈 상태에 요일 표 없음', pg.eval_on_selector_all('.rsched .wkrow', 'e => e.length') == 0)
    check('표 이미지는 그대로 1장', pg.eval_on_selector_all('.rimg', 'e => e.length') == 1)
    pg.screenshot(path=SHOT)

    # ---------- 3) ✏️ 시간표 적기 → 시트 열림 + input 16px ----------
    pg.click('.rsched .rschedbtn')
    pg.wait_for_timeout(600)
    check('편집 시트 열림', pg.eval_on_selector('#schedSheetWrap', 'e => !e.hidden'))
    check('시트 제목', pg.eval_on_selector('#schedSheetTitle', 'e => e.textContent.trim()') == '🗓️ 민국 주간 시간표',
          pg.eval_on_selector('#schedSheetTitle', 'e => e.textContent.trim()'))
    ids = ['sMon', 'sTue', 'sWed', 'sThu', 'sFri', 'sSat', 'sSun', 'sMemo']
    present = pg.eval_on_selector_all('#schedForm textarea', 'els => els.map(e => e.id)')
    check('월~일 7칸 + 자유 메모', all(i in present for i in ids), str(present))
    sizes = pg.eval_on_selector_all('#schedForm textarea',
                                    'els => els.map(e => parseFloat(getComputedStyle(e).fontSize))')
    check('입력칸 폰트 16px 이상', all(s >= 16 for s in sizes), str(sizes))
    labels = pg.eval_on_selector_all('.schedfld > span', 'els => els.map(e => e.textContent.trim())')
    check('요일 라벨 월~일', labels == ['월', '화', '수', '목', '금', '토', '일'], str(labels))
    pg.screenshot(path=SHOT.replace('.png', '-sheet.png'))

    # ---------- 4) 저장(로컬 반영) — Firestore 쓰기는 차단됨 ----------
    if not SAVE:
        # 라이브 검증 — 실제 가족 문서를 건드리지 않도록 적기만 하고 저장은 누르지 않는다
        pg.fill('#sMon', '검증용 (저장 안 함)')
        check('입력칸에 글자가 들어감', pg.eval_on_selector('#sMon', 'e => e.value') != '')
        pg.click('#schedSheetWrap .sheet-head .x')
        pg.wait_for_timeout(300)
        check('✕ 닫기', pg.eval_on_selector('#schedSheetWrap', 'e => e.hidden'))
        pg.wait_for_timeout(4200)   # 동기화 바가 스스로 숨는 시간
        pg.screenshot(path=SHOT)
    if SAVE:
        pg.fill('#sMon', '학교 · 수학 30분')
        pg.fill('#sWed', '한자 1장\nORT 읽기')
        pg.fill('#sSat', '태권도')
        pg.fill('#sMemo', '테스트 입력 (저장 확인용)')
        pg.click('#schedForm button[type="submit"]')
        pg.wait_for_timeout(900)
        check('저장 후 시트 닫힘', pg.eval_on_selector('#schedSheetWrap', 'e => e.hidden'))
        rows = pg.eval_on_selector_all('.rsched .wkrow', """els => els.map(e => [
            e.querySelector('.wd').textContent.trim(), e.querySelector('p').innerText.trim()])""")
        print('   rows =', json.dumps(rows, ensure_ascii=False))
        check('요일별 표 3줄(월·수·토)', [r[0] for r in rows] == ['월', '수', '토'], str(rows))
        check('월 내용 반영', rows and rows[0][1] == '학교 · 수학 30분', str(rows[:1]))
        check('수 줄바꿈 유지', len(rows) > 1 and '\\n' in rows[1][1].replace('\n', '\\n'), str(rows[1:2]))
        check('메모 반영', '테스트 입력' in pg.eval_on_selector('.rsched .wkmemo', 'e => e.textContent'))
        check('채운 뒤 헤더 버튼 = ✏️ 수정', pg.eval_on_selector('.rsched .rschedtop', 'e => e.textContent.trim()') == '✏️ 수정',
              pg.eval_on_selector('.rsched .rschedtop', 'e => e.textContent.trim()'))
        check('빈 상태 안내 사라짐', pg.eval_on_selector_all('.rsched .rschedempty', 'e => e.length') == 0)
        ls = pg.evaluate("() => localStorage.getItem('study-board-schedules-v1')")
        check('이 기기 저장(localStorage)에 schedules', ls and 'minguk' in ls and '학교 · 수학 30분' in ls, (ls or '')[:120])
        mode_txt = pg.eval_on_selector('#syncbar', 'e => e.textContent.trim()')
        print('   syncbar =', mode_txt)
        pg.screenshot(path=SHOT)

        # 시트 다시 열기(헤더 ✏️ 수정) → 적은 값 미리 채워져 있는지
        pg.click('.rsched .rschedtop')
        pg.wait_for_timeout(500)
        check('헤더 ✏️ 수정으로도 시트 열림', pg.eval_on_selector('#schedSheetWrap', 'e => !e.hidden'))
        check('고치기 → 적은 값 미리 채움', pg.eval_on_selector('#sMon', 'e => e.value') == '학교 · 수학 30분',
              pg.eval_on_selector('#sMon', 'e => e.value'))
        check('메모도 미리 채움', '테스트 입력' in pg.eval_on_selector('#sMemo', 'e => e.value'))
        pg.click('#btnClearSched')
        pg.wait_for_timeout(300)
        check('🗑️ 적은 것 지우기 → 칸 비움', pg.eval_on_selector('#sMon', 'e => e.value') == '')
        pg.click('#schedSheetWrap .sheet-head .x')
        pg.wait_for_timeout(300)
        check('✕ 닫기', pg.eval_on_selector('#schedSheetWrap', 'e => e.hidden'))

    # ---------- 5) ☀️ 매일 루틴만 따로 고치기 (시간표·로드맵 표는 그대로) ----------
    pg.wait_for_timeout(300)
    rout_btn = pg.query_selector('.rblock.daily .rbedit')
    check('매일 루틴 카드에 ✏️ 수정 버튼', rout_btn is not None)
    check('루틴 수정 버튼 문구', rout_btn and rout_btn.inner_text().strip() == '✏️ 수정',
          rout_btn.inner_text().strip() if rout_btn else '')
    before_grid = pg.eval_on_selector_all('.rimg', 'e => e.length')
    before_sched = pg.eval_on_selector_all('.rsched .wkrow', 'e => e.length')
    if rout_btn:
        rout_btn.click()
        pg.wait_for_timeout(500)
        check('루틴 시트 열림', pg.eval_on_selector('#routineSheetWrap', 'e => !e.hidden'))
        seed = pg.eval_on_selector('#routBody', 'e => e.value')
        check('루틴 시트에 지금 루틴이 미리 채워짐', '한자: 1장' in seed and 'ORT 읽기' in seed, seed[:80])
        rsize = pg.eval_on_selector('#routBody', 'e => parseFloat(getComputedStyle(e).fontSize)')
        check('루틴 입력창 16px', rsize >= 16, str(rsize))
        if not SAVE:
            pg.click('#routineSheetWrap .sheet-head .x')
            pg.wait_for_timeout(300)
            check('루틴 시트 ✕ 닫기', pg.eval_on_selector('#routineSheetWrap', 'e => e.hidden'))
        if SAVE:
            pg.fill('#routBody', '한자: 2장\n국어: 자이스토리 + 소리내어 읽기\n수학: 기응 숙제\n영어: ORT 읽기\n태권도 가는 날')
            pg.click('#routineForm button[type="submit"]')
            pg.wait_for_timeout(800)
            check('루틴 시트 닫힘', pg.eval_on_selector('#routineSheetWrap', 'e => e.hidden'))
            rows2 = pg.eval_on_selector_all('.rblock.daily .rrow', """els => els.map(e => [
                (e.querySelector('.rk')?e.querySelector('.rk').textContent.trim():''),
                e.querySelector('p').textContent.trim()])""")
            print('   routine rows =', json.dumps(rows2, ensure_ascii=False))
            check('루틴 5줄로 바뀜', len(rows2) == 5, str(len(rows2)))
            check('한자 1장 → 2장', rows2 and rows2[0][0] == '한자' and rows2[0][1] == '2장', str(rows2[:1]))
            check('이름표 없는 줄도 보임', rows2 and rows2[-1][1] == '태권도 가는 날', str(rows2[-1:]))
            check('로드맵 표 이미지 그대로', pg.eval_on_selector_all('.rimg', 'e => e.length') == before_grid)
            check('시간표 그대로', pg.eval_on_selector_all('.rsched .wkrow', 'e => e.length') == before_sched)
            rout_btn2 = pg.query_selector('.rblock.daily .rbedit')
            rout_btn2.click()
            pg.wait_for_timeout(400)
            check('↩ 원본으로 복구 버튼 생김', pg.eval_on_selector('#btnResetRoutine', 'e => !e.hidden'))
            pg.click('#btnResetRoutine')
            pg.wait_for_timeout(700)
            rows3 = pg.eval_on_selector_all('.rblock.daily .rrow', """els => els.map(e => e.querySelector('p').textContent.trim())""")
            check('원본으로 복구됨', '1장' in rows3[0], str(rows3[:1]))
    pg.screenshot(path=SHOT)

    # ---------- 6) 이준 상세: 시간표 → 기본 방향 → 로드맵 표 ----------
    pg.click('[data-resback]')
    pg.wait_for_timeout(700)
    pg.click('.rentry[data-resopen="kid-ijoon"]')
    pg.wait_for_timeout(900)
    order2 = pg.evaluate("""() => [...document.querySelector('.rarticle').children].map(el => {
        const h = el.querySelector('h3, h1');
        return (el.className || el.tagName) + '|' + (h ? h.textContent.trim() : '');
    })""")
    print('   ijoon order =', json.dumps(order2, ensure_ascii=False))
    s2 = next((i for i, x in enumerate(order2) if x.startswith('rsched')), -1)
    d2 = next((i for i, x in enumerate(order2) if 'daily' in x or 'memo' in x), -1)
    g2 = next((i for i, x in enumerate(order2) if x.startswith('rgrid')), -1)
    check('이준 순서: 시간표 < 기본 방향 < 로드맵 표', s2 >= 0 and d2 > s2 and g2 > d2,
          f'sched={s2} memo={d2} grid={g2}')
    check('이준 시간표 빈 상태', pg.eval_on_selector_all('.rsched .rschedempty', 'e => e.length') == 1)
    check('이준 시간표 버튼', pg.eval_on_selector('.rsched .rschedbtn', 'e => e.textContent.trim()') == '✏️ 시간표 적기')
    dir_title = pg.eval_on_selector('.rblock.memo h3', 'e => e.textContent.trim()')
    check('이준 기본 방향 카드', '기본 방향' in dir_title, dir_title)
    pg.screenshot(path=SHOT.replace('.png', '-ijoon.png'))

    pg.close(); ctx.close(); b.close()

print('차단된 Firestore·Firebase 요청:', len(blocked))
for x in blocked[:2]:
    print('   ', x)
print('시험 후 가족 문서 필드:', doc_fields())
check('시험 데이터가 실제 문서에 안 들어감',
      'schedules' not in doc_fields() and 'routineOverrides' not in doc_fields(), str(doc_fields()))
print('\n=== 통과', len(ok), '/ 실패', len(ng), '===')
for x in ng:
    print('  ✗', x)
print('콘솔 에러:', len(errors))
for e in errors[:8]:
    print('   ', e)
print('페이지 에러:', len(pageerrs))
for e in pageerrs[:5]:
    print('   ', e)
