"""이부진 사장의 아들 교육법(엄부자모) — 교육자료 글 검증 (390x844 / iPhone UA)
python3 tools/verify-bujin.py http://127.0.0.1:8813/ /workspace/work/study-board-bujin.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8813/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-bujin.png'
os.makedirs(os.path.dirname(SHOT), exist_ok=True)

errors, pageerrs, fails = [], [], []
ok, ng = [], []


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'], env={
        'LD_LIBRARY_PATH': '/workspace/work/libs/browser/lib', 'HOME': '/workspace',
        'PATH': '/usr/bin:/bin'})
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: fails.append(f'{r.url} :: {r.failure}'))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(3500)

    # 1) 교육자료 목록
    pg.click('button[data-view="resources"]')
    pg.wait_for_timeout(900)
    titles = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    hit = [i for i, t in enumerate(titles) if '이부진' in t]
    check('교육자료 목록에 이부진 글 1개', len(hit) == 1, str(hit) + ' / ' + str(len(titles)) + '건')
    if hit:
        i = hit[0]
        check('EBS 글 바로 아래', i > 0 and 'EBS' in titles[i - 1], (titles[i - 1] if i else ''))
    rowtxt = pg.eval_on_selector('.rentry:has-text("이부진")', 'e => e.textContent')
    check('아이콘 💬', '💬' in rowtxt, rowtxt.strip()[:60])
    check('부제 노출', '대치동' in rowtxt and '100점' in rowtxt, rowtxt.strip()[:90])

    # 2) 검색
    for q in ['엄부자모', '습(習)', '엄마한테는 100점']:
        pg.fill('#resSearch', q)
        pg.wait_for_timeout(450)
        found = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
        check(f'검색 "{q}" → 이부진 글', any('이부진' in x for x in found), str(found))
    pg.fill('#resSearch', '')
    pg.wait_for_timeout(400)

    # 3) 필터 칩 📝 공부법 정리
    pg.click('button[data-rescat="method"]')
    pg.wait_for_timeout(500)
    mlist = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    check('공부법 정리 칩에 포함', any('이부진' in x for x in mlist), str(len(mlist)) + '건')
    pg.click('button[data-rescat="all"]')
    pg.wait_for_timeout(400)

    # 4) 상세 페이지
    pg.click('.rentry:has-text("이부진")')
    pg.wait_for_timeout(900)
    body = pg.inner_text('.rarticle')
    check('제목', '이부진 사장의 아들 교육법 (엄부자모)' in body)
    for needle in ['엄부', '자모', '한남동', '대치동', '입시설명회',
                   '공부는 ‘습(習)’이다. 결과가 중요한 것이 아니다',
                   '엄마가 네 노력을 제일 잘 알아. 엄마한테는 100점이야',
                   '감사하는 마음과 예의',
                   '정말 단단한 사람은 버티기만 하는 사람이 아니더라구',
                   '세상이 혹시 너를 흔들든', '도덕경']:
        check('본문 · ' + needle, needle in body, '' if needle in body else body[:120])
    links = pg.eval_on_selector_all('.rlinks a', 'els => els.map(e => e.getAttribute("href"))')
    check('링크 4개', len(links) == 4, str(links))
    check('스레드 원문 링크', any('threads.com/share/BAXeI0jPAA' in (x or '') for x in links))
    check('확인일 표기', '2026-12-07' in body)
    secs = pg.eval_on_selector_all('.nsec h3', 'els => els.map(e => e.textContent.trim())')
    check('소제목 5개', len(secs) == 5, str(secs))
    pg.screenshot(path=SHOT, full_page=True)
    print('  shot ' + SHOT)

    # 5) 목록으로
    pg.click('[data-resback]')
    pg.wait_for_timeout(600)
    check('← 목록으로 복귀', pg.query_selector('.rentry:has-text("이부진")') is not None)

    print('\n== errors ==')
    print('console:', errors[:5])
    print('pageerror:', pageerrs[:5])
    print('requestfailed:', [f for f in fails if 'firestore' not in f][:5])
    b.close()

print(f'\n통과 {len(ok)} / 실패 {len(ng)}')
if ng:
    print('실패:', ng)
    sys.exit(1)
