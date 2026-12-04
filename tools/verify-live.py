"""라이브 검증 — 390x844, 읽기 전용(상태 변경·추가·삭제 저장 없음)

python3 tools/verify-live.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-v2-minguk.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://byul1x4-cyber.github.io/study-board/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-v2-minguk.png'
os.makedirs(os.path.dirname(SHOT), exist_ok=True)

errors, pageerrs, fails = [], [], []
ok, ng = [], []


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: fails.append(f'{r.url} :: {r.failure}'))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(4000)  # Firestore 첫 스냅샷까지

    mode = pg.eval_on_selector('#syncbar', 'e => e.className + " | " + e.textContent')
    check('Firestore 연결(실시간 저장)', 'firebase' not in mode and '실시간' in mode, mode)

    order = pg.eval_on_selector('.stickyhead', 'e => Array.from(e.children).map(c => c.className)')
    check('1단 = 아이 탭', order and order[0].startswith('kidbar'), str(order))
    check('2단 = 화면 탭', len(order) > 1 and order[1].startswith('viewtabs'), str(order))

    kids = pg.eval_on_selector_all('#kidTabs button', 'els => els.map(e => e.textContent.trim())')
    check('아이 탭 2개(전체 없음)', kids == ['👦 민국 초1', '👶 이준 5세'], str(kids))
    views = pg.eval_on_selector_all('#viewTabs button', 'els => els.map(e => e.textContent.trim())')
    check('화면 탭 3개', views == ['📚 문제집', '📊 그래프', '🗓️ 타임라인'], str(views))
    check('기본 민국 선택', pg.eval_on_selector('#kidTabs button.on', 'e => e.dataset.kid') == 'minguk')

    n = pg.eval_on_selector_all('article.card', 'e => e.length')
    check('민국 카드', n > 0, f'{n}권')
    seg = pg.eval_on_selector_all('article.card', 'els => els.filter(e => e.querySelectorAll(".stseg button").length === 3).length')
    check('모든 카드에 3단 버튼', seg == n, f'{seg}/{n}')
    labels = pg.eval_on_selector_all('article.card:first-of-type .stseg button', 'els => els.map(e => e.textContent.trim())')
    check('3단 라벨', labels == ['🟢 하는 중', '🟡 책장 대기', '✅ 완료'], str(labels))
    on_now = pg.eval_on_selector_all('article.card', '''
      els => els.map(e => {
        const on = e.querySelector('.stseg button.on');
        return { cls: e.className.replace('card ', ''), set: on ? on.dataset.setstatus : null };
      }).filter(x => x.cls !== x.set).length''')
    check('현재 상태와 켜진 버튼 일치', on_now == 0, str(on_now))
    statistic = pg.eval_on_selector('.statrow', 'e => e.innerText.replace(/\\s+/g, " ").trim()')
    check('요약 라벨 통일', '하는 중' in statistic and '푸는 중' not in statistic, statistic)

    pg.wait_for_timeout(1200)  # 동기화 알약이 사라진 뒤
    pg.screenshot(path=SHOT)
    pg.screenshot(path=SHOT.replace('.png', '-full.png'), full_page=True)

    # 이준
    pg.click('#kidTabs button[data-kid="ijoon"]')
    pg.wait_for_timeout(600)
    ij = pg.eval_on_selector_all('article.card', 'e => e.length')
    check('이준 전환', pg.eval_on_selector('#kidTabs button.on', 'e => e.dataset.kid') == 'ijoon', f'{ij}권')
    pg.screenshot(path=SHOT.replace('.png', '-ijoon.png'))

    # 3탭
    pg.click('#viewTabs button[data-view="charts"]')
    pg.wait_for_timeout(700)
    chart = pg.inner_text('#main')
    check('그래프: 하는 중 라벨·아이별 없음', '하는 중' in chart and '푸는 중' not in chart and '아이별' not in chart,
          pg.inner_text('.ringtxt b'))
    pg.screenshot(path=SHOT.replace('.png', '-charts.png'))
    pg.click('#viewTabs button[data-view="timeline"]')
    pg.wait_for_timeout(700)
    tl = pg.eval_on_selector_all('.tl-item', 'e => e.length')
    check('타임라인', tl > 0, f'{tl}노드')
    pg.screenshot(path=SHOT.replace('.png', '-timeline.png'))
    pg.click('#viewTabs button[data-view="books"]')
    pg.wait_for_timeout(500)

    # 추가 시트(저장 안 함)
    pg.click('#fab')
    pg.wait_for_timeout(500)
    st = pg.eval_on_selector_all('#fStatus button', 'els => els.map(e => e.textContent.trim())')
    check('추가 시트 상태 라벨', st == ['🟢 하는 중', '🟡 책장 대기', '✅ 완료'], str(st))
    pg.click('#sheetWrap .x')
    pg.wait_for_timeout(300)
    check('추가 시트 닫힘(저장 안 함)', pg.is_hidden('#sheetWrap'))

    # 수정 시트(저장 안 함)
    fid = pg.eval_on_selector('article.card', 'e => e.dataset.id')
    pg.click(f'article.card[data-id="{fid}"] button[data-act="edit"]')
    pg.wait_for_timeout(500)
    t = pg.input_value('#fTitle')
    check('수정 시트 열림', bool(t), t)
    pg.click('#sheetWrap .x')
    pg.wait_for_timeout(300)

    # 삭제 확인 → 취소
    pg.click(f'article.card[data-id="{fid}"] button[data-act="del"]')
    pg.wait_for_timeout(400)
    check('삭제 확인 열림', not pg.is_hidden('#confirmWrap'))
    pg.click('#confirmWrap .btn.ghost')
    pg.wait_for_timeout(300)
    check('삭제 취소 — 카드 유지', pg.query_selector(f'article.card[data-id="{fid}"]') is not None)

    # 인쇄 문서 생성(화면만)
    pg.evaluate('window.print = function(){}')
    pg.click('#btnPrint')
    pg.wait_for_timeout(500)
    rows = pg.eval_on_selector_all('#printDoc tbody tr', 'e => e.length')
    check('PDF 표 생성', rows > 0, f'{rows}행')

    # 스크롤 고정
    pg.evaluate('window.scrollTo(0, 1200)')
    pg.wait_for_timeout(400)
    top = pg.eval_on_selector('.kidtabs', 'e => Math.round(e.getBoundingClientRect().top)')
    check('스크롤 시 1단 고정', -1 <= top <= 4, f'top={top}')
    pg.screenshot(path=SHOT.replace('.png', '-scrolled.png'))
    pg.evaluate('window.scrollTo(0, 0)')
    pg.wait_for_timeout(300)

    pg.close(); ctx.close(); b.close()

print('\n=== 라이브 통과', len(ok), '/ 실패', len(ng), '===')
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
