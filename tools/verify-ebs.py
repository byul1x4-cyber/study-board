"""EBS 초등 무료 강의 가이드 — 교육자료 글 검증 (390x844 / iPhone UA)
python3 tools/verify-ebs.py http://127.0.0.1:8813/ /workspace/work/study-board-ebs.png
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8813/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-ebs.png'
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

    # 1) 교육자료 탭 — 목록에 새 글이 한능검 바로 아래
    pg.click('button[data-view="resources"]')
    pg.wait_for_timeout(800)
    titles = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    hit = [i for i, t in enumerate(titles) if 'EBS 초등' in t]
    check('교육자료 목록에 EBS 글 1개', len(hit) == 1, str(hit) + ' / ' + str(len(titles)) + '건')
    if hit:
        i = hit[0]
        check('한능검 바로 아래', i > 0 and '한능검' in titles[i - 1], (titles[i - 1] if i else ''))
    rowtxt = pg.eval_on_selector('.rentry:has-text("EBS 초등")', 'e => e.textContent')
    check('아이콘 📺', '📺' in rowtxt, rowtxt.strip()[:60])
    check('부제 노출', '역사가 술술' in rowtxt and '겨울방학생활' in rowtxt, rowtxt.strip()[:80])

    # 2) 검색
    pg.fill('#resSearch', '역사가 술술')
    pg.wait_for_timeout(500)
    found = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    check('검색 "역사가 술술" → EBS 글', any('EBS 초등' in x for x in found), str(found))
    pg.fill('#resSearch', '만점왕 3-1')
    pg.wait_for_timeout(500)
    found2 = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    check('검색 "만점왕 3-1" → EBS 글', any('EBS 초등' in x for x in found2), str(found2))
    pg.fill('#resSearch', '')
    pg.wait_for_timeout(400)

    # 3) 필터 칩 📝 공부법 정리
    pg.click('button[data-rescat="method"]')
    pg.wait_for_timeout(500)
    t = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    check('칩 📝 공부법 정리에 노출', any('EBS 초등' in x for x in t), str(len(t)) + '건')
    pg.click('button[data-rescat="all"]')
    pg.wait_for_timeout(400)

    # 4) 상세 열기
    pg.click('.rentry:has-text("EBS 초등")')
    pg.wait_for_timeout(1000)
    h1 = pg.eval_on_selector('.rdhead h1', 'e => e.textContent.trim()')
    check('상세 제목', '민국이 EBS 초등 무료 강의 추천' in h1, h1)
    check('제목에 📺 한 번만', h1.count('📺') == 1, h1)
    tag = pg.eval_on_selector('.ntag', 'e => e.textContent.trim()') if pg.query_selector('.ntag') else ''
    check('태그 공부법 · EBS', tag == '공부법 · EBS', tag)
    head = pg.eval_on_selector('.nhead', 'e => e.innerText') if pg.query_selector('.nhead') else ''
    check('머리글 primary.ebs.co.kr', 'primary.ebs.co.kr' in head and '나의 학습방' in head, head.strip()[:80])

    secs = pg.eval_on_selector_all('.nsec h3', 'els => els.map(e => e.textContent.trim())')
    check('섹션 3개', len(secs) == 3, str(secs))
    if len(secs) == 3:
        check('① 핵심 2가지', '바로 붙이는 2가지' in secs[0], secs[0])
        check('② 곁들이기', '곁들이기' in secs[1], secs[1])
        check('③ 이용 팁', '이용 팁' in secs[2], secs[2])

    body = pg.eval_on_selector('.rarticle', 'e => e.innerText')
    for want in ['만점왕 수학 3-1 — 박용준 선생님 · 51강', '20분짜리 개념 강의를 먼저 보고',
                 'EBSMath 3-1', '역사가 술술 — 76강 · 교재 없음', '하루 1편씩',
                 '어휘랑! 교과서 한자어를 찾아라!', '스쿨랜드 - 한자왕국 · 사자성어',
                 '어휘가 문해력이다 초등 1~2학년', '겨울방학생활 — 1학년 · 2학년 각 10강',
                 '2022 개정 교육과정에 맞춰', '학습신청', 'EBS 초등은 전 강좌 무료', 'EBS 초등온']:
        check('본문 ' + want, want in body, '')

    links = pg.eval_on_selector_all('.nlinks a', 'els => els.map(e => e.getAttribute("href"))')
    check('링크 3개', len(links) == 3, str(links))
    for want in ['primary.ebs.co.kr/main/primary',
                 'primary.ebs.co.kr/course/view?courseId=100006149',
                 'primary.ebs.co.kr/pleasure/course/view?courseId=10202560']:
        check('링크 ' + want, any(want in (l or '') for l in links), '')

    # 5) 넘침 없음
    over = pg.evaluate('() => { const d=document.documentElement; return [d.scrollWidth, window.innerWidth]; }')
    check('가로 넘침 없음', over[0] <= over[1] + 1, str(over))

    pg.evaluate('() => window.scrollTo(0, 0)')
    pg.wait_for_timeout(300)
    pg.screenshot(path=SHOT, full_page=False)
    pg.evaluate('() => window.scrollTo(0, 430)')
    pg.wait_for_timeout(400)
    pg.screenshot(path=SHOT.replace('.png', '-body.png'), full_page=False)

    print('\n콘솔 에러:', len(errors), errors[:5])
    print('페이지 에러:', len(pageerrs), pageerrs[:5])
    print('실패 요청:', len([f for f in fails if 'firestore' not in f and 'googleapis' not in f]), fails[:5])
    print('요약:', len(ok), 'OK /', len(ng), 'FAIL')
    b.close()

sys.exit(1 if ng else 0)
