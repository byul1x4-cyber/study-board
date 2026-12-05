"""한능검 교육자료 글 — 로컬 검증 (390x844 / iPhone UA)
python3 tools/verify-hanneung.py http://127.0.0.1:8812/ /workspace/work/study-board-hanneung.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8812/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-hanneung.png'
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

    # 1) 교육자료 탭
    pg.click('button[data-view="resources"]')
    pg.wait_for_timeout(700)
    entries = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.textContent.trim())')
    hit = [t for t in entries if '한능검' in t]
    check('교육자료 목록에 한능검 글', len(hit) == 1, str(hit))
    check('목록 제목에 🏛️·초2', bool(hit) and '🏛️' in hit[0] and '초2' in hit[0], str(hit))

    # 2) 검색으로도 걸린다
    pg.fill('#resSearch', '한능검')
    pg.wait_for_timeout(500)
    n_q = pg.eval_on_selector_all('.rentry', 'els => els.length')
    check('검색 "한능검" → 1건', n_q == 1, str(n_q))
    pg.fill('#resSearch', '')
    pg.wait_for_timeout(400)

    # 3) 필터 칩 — 과목별·공부법 정리 양쪽에 보인다
    for chip, label in [('subject', '🏫 사공방 과목별'), ('method', '📝 공부법 정리')]:
        pg.click(f'button[data-rescat="{chip}"]')
        pg.wait_for_timeout(400)
        t = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
        check(f'칩 {label}에 한능검', any('한능검' in x for x in t), str(len(t)) + '건')
    pg.click('button[data-rescat="all"]')
    pg.wait_for_timeout(400)

    # 4) 상세 열기
    pg.click('.rentry:has-text("한능검")')
    pg.wait_for_timeout(900)
    h1 = pg.eval_on_selector('.rdhead h1', 'e => e.textContent.trim()')
    check('상세 제목', '2027 한능검 일정' in h1, h1)
    tag = pg.eval_on_selector('.ntag', 'e => e.textContent.trim()') if pg.query_selector('.ntag') else ''
    check('태그 한국사 · 한능검', tag == '한국사 · 한능검', tag)

    secs = pg.eval_on_selector_all('.nsec h3', 'els => els.map(e => e.textContent.trim())')
    check('섹션 3개', len(secs) == 3, str(secs))
    check('① 일정', secs and '2027년 한능검 공식 시험 일정' in secs[0], secs[0] if secs else '')
    check('② 무료 기출·개념', len(secs) > 1 and '무료 공식 기출' in secs[1], secs[1] if len(secs) > 1 else '')
    check('③ 초2 입문', len(secs) > 2 and '초2' in secs[2], secs[2] if len(secs) > 2 else '')

    rows = pg.eval_on_selector_all('.ntable tbody tr', 'els => els.map(e => Array.from(e.children).map(c=>c.textContent.trim()))')
    check('일정 표 5행', len(rows) == 5, str(len(rows)))
    flat = ' | '.join(' '.join(r) for r in rows)
    for want in ['제83회', '5.23(일)', '제84회', '8.7(토)', '4.20(화)~4.27(화)', '7.6(화)~7.13(화)']:
        check('표 값 ' + want, want in flat, '')
    check('표 값 제82회 심화만', '제82회 2.13(토) 심화만' in flat, '')

    body = pg.eval_on_selector('.rarticle', 'e => e.innerText')
    for want in ['50문항 · 4지선다 · 70분', '6급 60~69점', '4급 80점 이상', '최근 15개 회차',
                 '재미있는 초등역사', '최태성 유아TV', '최태성 초등TV', '설쌤TV',
                 '한국을 빛낸 100명의 위인들', '용선생 처음 한국사', '하루 한장 한국사',
                 '설민석의 한국사 대모험', '으랏차차 이야기 한국사']:
        check('본문 ' + want, want in body, '')

    links = pg.eval_on_selector_all('.nlinks a', 'els => els.map(e => e.getAttribute("href"))')
    check('링크 6개', len(links) == 6, str(links))
    for want in ['historyexam.go.kr/pageLink.do?link=examSchedule',
                 'historyexam.go.kr/pst/list.do?bbs=dat',
                 'contents.history.go.kr/']:
        check('링크 ' + want, any(want in (l or '') for l in links), '')

    # 5) 넘침 없음 (가로 스크롤은 표 래퍼 안에서만)
    over = pg.evaluate('() => { const d=document.documentElement; return [d.scrollWidth, window.innerWidth]; }')
    check('가로 넘침 없음', over[0] <= over[1] + 1, str(over))

    pg.screenshot(path=SHOT, full_page=False)
    # 본문 위쪽까지 스크롤해서 한 장 더
    pg.evaluate('() => window.scrollTo(0, 420)')
    pg.wait_for_timeout(400)
    pg.screenshot(path=SHOT.replace('.png', '-body.png'), full_page=False)

    print('\n콘솔 에러:', len(errors), errors[:5])
    print('페이지 에러:', len(pageerrs), pageerrs[:5])
    print('실패 요청:', len([f for f in fails if 'firestore' not in f and 'googleapis' not in f]), fails[:5])
    print('요약:', len(ok), 'OK /', len(ng), 'FAIL')
    b.close()

sys.exit(1 if ng else 0)
