"""📚 공부법 정리 카드·상세 검증 — 390x844
python3 tools/verify-edu-method.py http://127.0.0.1:8811/ /workspace/work/study-board-edu-method-local.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8811/'
SHOT_METHOD = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-edu-method-local.png'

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
    pg.wait_for_timeout(3000)

    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(700)
    cards = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.querySelector(".retext b").textContent.trim())')
    check('목록 카드 11장', len(cards) == 11, str(len(cards)))
    check('공부법 카드 1장', sum(1 for c in cards if '공부법 총정리' in c) == 1,
          str([c for c in cards if '공부법' in c]))
    check('카드 위치 2번째', len(cards) > 1 and '공부법 총정리' in cards[1], cards[1] if len(cards) > 1 else '')

    chips = pg.eval_on_selector_all('#resChips button', 'els => els.map(e => e.textContent.trim())')
    check('공부법 정리 칩', '📝 공부법 정리' in chips, str(chips))
    ov = pg.eval_on_selector('#resChips', 'e => e.scrollWidth - e.clientWidth')
    check('칩 가로 넘침 없음', ov <= 0, f'overflow={ov}')

    pg.click('#resChips button[data-rescat="method"]')
    pg.wait_for_timeout(500)
    mcards = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.querySelector(".retext b").textContent.trim())')
    check('공부법 칩 → 1장', len(mcards) == 1 and '공부법 총정리' in mcards[0], str(mcards))

    # 상세
    pg.click('.rentry[data-resopen="method-gibang"]')
    pg.wait_for_timeout(900)
    check('상세 해시', '#res/method-gibang' in pg.url, pg.url)
    check('← 목록으로', pg.query_selector('.rbar .rback') is not None)
    check('✏️ 편집', pg.query_selector('.rbar .redit') is not None)

    pdf = pg.query_selector('.rpdf a.rpdfbtn')
    check('PDF 버튼 있음', pdf is not None)
    if pdf:
        href = pdf.get_attribute('href')
        tgt = pdf.get_attribute('target')
        check('PDF 드라이브 링크', href and '1q7hvHtyWB6uHQCm5kqvkzCJ1iNL-zqVf' in href, href or '')
        check('PDF 새 창(target=_blank)', tgt == '_blank', str(tgt))
        check('PDF 버튼 라벨', '20쪽 PDF' in pdf.inner_text(), pdf.inner_text())

    secs = pg.eval_on_selector_all('.rmsection', 'els => els.map(e => e.id)')
    check('원문 섹션 6개', secs == ['gm1', 'gm2', 'gm3', 'gm4', 'gm5', 'gm6'], str(secs))
    toc = pg.eval_on_selector_all('.rtocgrid button', 'els => els.map(e => e.textContent.trim())')
    check('목차 점프 6개', len(toc) == 6, str(toc))

    body = pg.inner_text('.rarticle')
    must = ['별거없는 지방아줌마 공부법', '세 줄 요약', '시기별 로드맵', '방학 vs 학기 중',
            '수학 (가장 비중 큰 과목)', '국어·독서·한자', '영어 — 가장 후회하는 과목',
            '과학·사회·암기', '시험 대비 (중등 기준)', '고등·입시·재수', '습관·도구',
            'acejuntae.iroom', '두 사람 방법 겹쳐 보기', '우리 집 적용', '하지 말 것',
            '원문 바로가기', 'threads.com/@gibang_azumma/post/DgcN80JEiz9',
            '초·중등 수학', '겨울방학 연산', '정확한 풀이 + 속도']
    miss = [m for m in must if m not in body]
    check('원문 핵심 문구 전부', not miss, 'missing=' + str(miss))
    check('상세 본문 길이', len(body) > 9000, f'{len(body)}자')
    check('요약 아닌 원문(** 굵게 처리)', pg.eval_on_selector_all('.rmtext b', 'e => e.length') > 10)
    check('굵게 마크(** 노출 없음)', '**' not in pg.inner_text('.rmtext'))

    pg.evaluate('window.scrollTo(0,0)')
    pg.wait_for_timeout(300)
    pg.screenshot(path=SHOT_METHOD)
    pg.screenshot(path=SHOT_METHOD.replace('.png', '-full.png'), full_page=True)

    # 목차 점프
    pg.click('.rtocgrid button[data-jump="gm6"]')
    pg.wait_for_timeout(900)
    top = pg.eval_on_selector('#gm6', 'e => Math.round(e.getBoundingClientRect().top)')
    check('⑥ 점프 스크롤', 0 <= top <= 200, f'top={top}')

    # 검색으로도 잡히는지
    pg.go_back()
    pg.wait_for_timeout(800)
    pg.fill('#resSearch', '히든')
    pg.wait_for_timeout(300)
    pg.fill('#resSearch', '주관식 연습')
    pg.wait_for_timeout(600)
    s = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.querySelector(".retext b").textContent.trim())')
    check('본문 검색 → 공부법 카드', any('공부법 총정리' in x for x in s), str(s))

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
