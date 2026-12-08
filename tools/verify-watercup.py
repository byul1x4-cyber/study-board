"""물 컵 비유 글 검증 (390x844 / iPhone UA)
python3 work/thread-watercup/verify_watercup.py http://127.0.0.1:8814/ /workspace/work/thread-watercup/board-390.png
"""
import os
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8814/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/thread-watercup/board-390.png'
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
    hit = [i for i, t in enumerate(titles) if '물 컵' in t]
    check('교육자료 목록에 물 컵 글 1개', len(hit) == 1, str(hit) + ' / ' + str(len(titles)) + '건')
    if hit:
        i = hit[0]
        check('이부진 글 바로 아래', i > 0 and '이부진' in titles[i - 1], (titles[i - 1] if i else ''))
    rowtxt = pg.eval_on_selector('.rentry:has-text("물 컵")', 'e => e.textContent')
    check('아이콘 💧', '💧' in rowtxt, rowtxt.strip()[:60])
    check('부제 노출', '그냥 물' in rowtxt or '수학' in rowtxt, rowtxt.strip()[:100])

    # 2) 검색
    for q in ['물 컵', '250ml', '철학', '보건체육']:
        pg.fill('#resSearch', q)
        pg.wait_for_timeout(400)
        found = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
        check(f'검색 "{q}" → 물 컵 글', any('물 컵' in x for x in found), str(len(found)) + '건')
    pg.fill('#resSearch', '')
    pg.wait_for_timeout(400)

    # 3) 필터 칩 📝 공부법 정리
    pg.click('button[data-rescat="method"]')
    pg.wait_for_timeout(500)
    mlist = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    check('공부법 정리 칩에 포함', any('물 컵' in x for x in mlist), str(len(mlist)) + '건')
    pg.click('button[data-rescat="all"]')
    pg.wait_for_timeout(400)

    pg.screenshot(path=SHOT.replace('.png', '-list.png'), full_page=False)

    # 4) 상세 열기
    pg.click('.rentry:has-text("물 컵")')
    pg.wait_for_timeout(1200)
    body = pg.evaluate('document.body.innerText')
    check('상세 제목', '물 컵 비유' in body, '')
    check('질문 원문', '공부는 왜 해야 되나요?' in body and 'F vs T' in body)
    check('답글 원문 시작', '여기 책상 위에 컵이 있어.' in body)
    for subj in ['수학', '과학', '사회', '미술', '음악', '기술', '보건체육', '도덕', '국어', '영어', '철학']:
        check(f'과목 {subj}', f"'{subj}'" in body)
    check('250ml', '250ml' in body)
    check('마지막 문장', '이 세상을 그저 보고 있는 것만인 인생으로 끝나지 않게 하기 위해' in body)
    check('강조 문장', "이 컵 안에 있는 것은 '그냥 물'로 끝난다" in body)
    check('함께 달린 반응', '내가 볼 수 있는 세계가 넓어지는' not in body and '세계가 넓어지는 것이 공부의 매력' in body)
    check('반응 핸들', '@i_want_to_be_yolo' in body and '@haim_hoyeon' in body)
    check('우리 집에서', '우리 집에서 꺼내 쓸 때' in body)
    links = pg.eval_on_selector_all('.nlinks a', 'els => els.map(e => e.getAttribute("href"))')
    check('바로 열기 링크 3개', len(links) == 3, str(links))
    check('원문 링크', any('happyist78/post/DgrAhjxE6w2' in (l or '') for l in links))
    check('질문 링크', any('kimlala_mind/post/DgonQKko75-' in (l or '') for l in links))

    # 섹션 순서
    order = pg.eval_on_selector_all('.rmsection, .nsec', 'els => els.map(e => e.id)')
    check('섹션 4개 순서', order[:4] == ['wc-question', 'wc-answer', 'wc-reactions', 'wc-house'], str(order))

    # 5) 뒤로가기
    pg.click('text=← 목록으로')
    pg.wait_for_timeout(900)
    back = pg.eval_on_selector_all('.rentry b', 'els => els.map(e => e.textContent.trim())')
    check('목록으로 돌아옴', any('물 컵' in x for x in back), str(len(back)) + '건')

    # 6) 기존 글 유지(1개만 남았는지 샘플)
    check('기존 이부진·EBS·한능검 유지',
          any('이부진' in x for x in back) and any('EBS' in x for x in back) and any('한능검' in x for x in back))

    pg.screenshot(path=SHOT, full_page=False)
    b.close()

print()
print(f'콘솔 에러 {len(errors)} · 페이지 에러 {len(pageerrs)} · 실패 요청 {len(fails)}')
for e in errors[:5]:
    print('  console:', e)
for e in pageerrs[:5]:
    print('  pageerr:', e)
for e in fails[:5]:
    print('  failed:', e)
print(f'통과 {len(ok)} / 실패 {len(ng)}')
if ng:
    print('실패 항목:', ng)
sys.exit(0 if not ng and not pageerrs else 1)
