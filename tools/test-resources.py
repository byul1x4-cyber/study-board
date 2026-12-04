"""교육자료 추가·수정(2026-12-04) 검증 — 로컬/라이브 공통 390x844

로컬: python3 tools/test-resources.py
라이브: python3 tools/test-resources.py https://byul1x4-cyber.github.io/study-board/

· 전집 + 추가 → 수정 → 삭제 (원상복구 확인)
· 기본 항목 이름 수정 → 원래 이름으로 복귀
· ＋ 글 추가 → 편집 → 원복 → 삭제
· 헤더(우리집 교육 보드) 누르면 초기 화면 복귀
· 콘솔/페이지 에러 0
"""
import functools, http.server, json, os, socketserver, sys, threading, time, urllib.request
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8899/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-resource-add.png'
os.makedirs(os.path.dirname(SHOT), exist_ok=True)

PROJ = 'family-dashboard-44804'
KEY = 'AIzaSyC4xtA0T7FcMzd0SRYykxnpolxCFRZ-bdY'
DOC = 'families/fam_f3beeff6afe2190f5450cad9'
REST = f'https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/{DOC}'

_server = None
if '127.0.0.1' in URL or 'localhost' in URL:
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    _server = socketserver.TCPServer(('127.0.0.1', 8899), handler)
    threading.Thread(target=_server.serve_forever, daemon=True).start()
    time.sleep(0.4)


def dec(v):
    if 'stringValue' in v: return v['stringValue']
    if 'integerValue' in v: return int(v['integerValue'])
    if 'doubleValue' in v: return v['doubleValue']
    if 'booleanValue' in v: return v['booleanValue']
    if 'nullValue' in v: return None
    if 'arrayValue' in v: return [dec(x) for x in v['arrayValue'].get('values', [])]
    if 'mapValue' in v: return {k: dec(x) for k, x in v['mapValue'].get('fields', {}).items()}
    return v


def doc():
    req = urllib.request.Request(REST + f'?key={KEY}', headers={'cache-control': 'no-store'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return {k: dec(v) for k, v in json.loads(r.read())['fields'].items()}


errors, pageerrs, fails = [], [], []
ok, ng = [], []


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + str(detail)) if detail else ''))


base = doc()
base_books = len(base.get('state', {}).get('books', []))
base_checks = len(base.get('resources', {}) or {})
print('기준선 — 문제집', base_books, '권 / 체크', base_checks, '개 /',
      '추가항목', len(base.get('customResources', []) or []), '/ 글', len(base.get('customPosts', []) or []))

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: fails.append(f'{r.url} :: {r.failure}'))

    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(4000)

    # ---------- 헤더 → 처음 화면 ----------
    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(700)
    pg.screenshot(path=SHOT.replace('.png', '-list.png'))
    stat_on_list = pg.query_selector('#resList ~ #resStat, .res-top .res-stat')
    check('목록 화면에 진행 바 없음', stat_on_list is None)
    check('목록 화면에 ＋ 글 추가', pg.query_selector('[data-postadd]') is not None)
    pg.click('#kidTabs button[data-kid="ijoon"]')
    pg.click('[data-resopen="lib-korean"]')
    pg.wait_for_timeout(600)
    check('상세 진입(국어 라인업)', pg.query_selector('.rdetail') is not None, pg.url)
    pg.click('#brandHome')
    pg.wait_for_timeout(700)
    home_ok = (pg.eval_on_selector('#kidTabs button.on', 'e => e.dataset.kid') == 'minguk'
               and pg.eval_on_selector('#viewTabs button.on', 'e => e.dataset.view') == 'books'
               and pg.query_selector('.rdetail') is None
               and '#' not in pg.url)
    check('헤더 클릭 → 초기 화면(민국·문제집·해시 없음)', home_ok, pg.url)

    # ---------- 전집 상세 ----------
    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(500)
    pg.click('[data-resopen="books"]')
    pg.wait_for_timeout(800)
    check('상세 안에 진행 바 있음', pg.query_selector('#resStat') is not None,
          (pg.inner_text('#resStat') if pg.query_selector('#resStat') else '없음').replace('\n', ' '))
    check('＋ 전집 추가 버튼', pg.query_selector('.raddbtn') is not None)
    n_cat = pg.eval_on_selector_all('.rcat', 'e => e.length')
    n_addbtns = pg.eval_on_selector_all('.rcathead .rcadd', 'e => e.length')
    check('영역 카드마다 ＋ 추가', n_cat == 12 and n_addbtns == 12, f'{n_addbtns}/{n_cat}')
    total0 = pg.inner_text('#resStat')
    print('      진행 바:', total0.replace('\n', ' '))

    # ---------- 전집 추가: 수학 영역 ----------
    pg.click('.rcat[data-catx="math"] .rcadd')
    pg.wait_for_timeout(500)
    check('추가 시트 열림', pg.is_visible('#resSheetWrap'))
    check('영역 자동 선택(math)', pg.input_value('#rCat') == 'math', pg.input_value('#rCat'))
    pg.screenshot(path=SHOT.replace('.png', '-sheet.png'))
    pg.fill('#rName', '테스트 전집 (검증용)')
    pg.fill('#rNote', '6세- · 전 40권')
    pg.click('#rState button[data-v="own"]')
    pg.click('#resForm button[type="submit"]')
    pg.wait_for_timeout(2500)

    added = pg.query_selector('.rgrp.cust .ritem:has-text("테스트 전집 (검증용)")')
    check('추가한 항목 표시', added is not None)
    check('메모(권수·연령) 표시', added is not None and '전 40권' in added.inner_text())
    check('초기 상태 = 보유', added is not None and '보유' in added.inner_text())
    cnt = pg.inner_text('.rcat[data-catx="math"] [data-catcount]')
    check('영역 카운트 증가(0/5 → 1/6)', cnt.strip() == '1/6', cnt)
    tot = pg.inner_text('#resStat')
    check('전체 68 → 69', '69' in tot, tot.replace('\n', ' '))
    pg.screenshot(path=SHOT.replace('.png', '-added.png'))

    # 새로고침 후 유지
    pg.reload(wait_until='load')
    pg.wait_for_timeout(4000)
    kept = pg.query_selector('.rgrp.cust .ritem:has-text("테스트 전집 (검증용)")')
    check('새로고침 후 유지(Firestore)', kept is not None)

    # ---------- 수정 ----------
    pg.click('.rgrp.cust .rrow-cust:has-text("테스트 전집 (검증용)") [data-resedit]')
    pg.wait_for_timeout(500)
    check('수정 시트 제목', '수정' in pg.inner_text('#resSheetTitle'))
    check('이름 미리 채움', pg.input_value('#rName') == '테스트 전집 (검증용)', pg.input_value('#rName'))
    pg.fill('#rNote', '7세- · 전 50권')
    pg.click('#resForm button[type="submit"]')
    pg.wait_for_timeout(2000)
    ed = pg.query_selector('.rgrp.cust .ritem:has-text("테스트 전집 (검증용)")')
    check('수정 반영', ed is not None and '전 50권' in ed.inner_text(),
          ed.inner_text().replace('\n', ' ') if ed else '없음')

    # ---------- 기본 항목 이름 수정 ----------
    pg.click('[data-resmode]')
    pg.wait_for_timeout(600)
    check('이름 수정 모드 — ✏️ 표시', pg.eval_on_selector_all('.rrow-cust .iact', 'e => e.length') > 0)
    pg.click('.rrow-cust:has-text("돌잡이") [data-resedit]')
    pg.wait_for_timeout(500)
    check('이름 수정 시트', '이름 수정' in pg.inner_text('#resSheetTitle'))
    check('영역·상태 숨김', not pg.is_visible('#rCatFld') and not pg.is_visible('#rStateFld'))
    pg.fill('#rName', '돌잡이(수정검증)')
    pg.click('#resForm button[type="submit"]')
    pg.wait_for_timeout(1800)
    check('기본 항목 이름 바뀜', pg.query_selector('.ritem:has-text("돌잡이(수정검증)")') is not None)
    # 원래 이름으로 복귀
    pg.click('.rrow-cust:has-text("돌잡이(수정검증)") [data-resedit]')
    pg.wait_for_timeout(500)
    pg.fill('#rName', '돌잡이')
    pg.click('#resForm button[type="submit"]')
    pg.wait_for_timeout(1800)
    check('원래 이름 복귀', pg.query_selector('.ritem:has-text("돌잡이(수정검증)")') is None
          and pg.query_selector('.ritem:has-text("돌잡이")') is not None)
    pg.click('[data-resmode]')
    pg.wait_for_timeout(400)

    # ---------- PDF 표에 추가 항목 포함 ----------
    pg.evaluate('window.print = function(){}')
    pg.click('#btnPrint')
    pg.wait_for_timeout(500)
    ptxt = pg.inner_text('#printDoc')
    check('PDF에 추가 항목 포함', '테스트 전집 (검증용)' in ptxt)

    # ---------- 전집 삭제 ----------
    pg.click('.rgrp.cust .rrow-cust:has-text("테스트 전집 (검증용)") [data-resdel]')
    pg.wait_for_timeout(500)
    check('삭제 확인 열림', pg.is_visible('#confirmWrap'))
    pg.click('#confirmYes')
    pg.wait_for_timeout(2500)
    check('삭제 후 사라짐', pg.query_selector('.ritem:has-text("테스트 전집 (검증용)")') is None)
    cnt2 = pg.inner_text('.rcat[data-catx="math"] [data-catcount]')
    check('카운트 원복(0/5)', cnt2.strip() == '0/5', cnt2)

    # ---------- ＋ 글 추가 ----------
    pg.click('[data-resback]')
    pg.wait_for_timeout(600)
    pg.click('[data-postadd]')
    pg.wait_for_timeout(500)
    check('글 추가 시트', '글 추가' in pg.inner_text('#postSheetTitle'))
    pg.click('#pCat button[data-v="memo"]')
    pg.fill('#pTitle', '테스트 글 (검증용)')
    pg.fill('#pSub', '한 줄 요약 자리')
    pg.fill('#pBody', '본문 첫 줄\n둘째 줄\n\n두 번째 문단')
    pg.click('#postForm button[type="submit"]')
    pg.wait_for_timeout(2500)
    check('새 글 상세 열림', pg.query_selector('.rdetail h1') is not None and
          '테스트 글 (검증용)' in pg.inner_text('.rdetail h1'), pg.inner_text('.rdetail h1') if pg.query_selector('.rdetail h1') else '없음')
    check('본문 줄바꿈 표시', '두 번째 문단' in pg.inner_text('.rbodytext'))
    pg.screenshot(path=SHOT.replace('.png', '-post.png'))

    # 편집
    pg.click('.rbar [data-postedit]')
    pg.wait_for_timeout(500)
    check('글 편집 시트', '글 수정' in pg.inner_text('#postSheetTitle'))
    check('본문 미리 채움', '본문 첫 줄' in pg.input_value('#pBody'))
    pg.fill('#pTitle', '테스트 글 (고침)')
    pg.click('#postForm button[type="submit"]')
    pg.wait_for_timeout(2000)
    check('글 제목 수정 반영', pg.query_selector('.rdetail h1:has-text("테스트 글 (고침)")') is not None)

    # 목록에 보이는지
    pg.click('.rbar [data-resback]')
    pg.wait_for_timeout(600)
    check('목록에 내 글', pg.query_selector('.rentry:has-text("테스트 글 (고침)")') is not None)
    pg.click('[data-rescat="memo"]')
    pg.wait_for_timeout(500)
    check('우리집 메모 칩 필터', pg.query_selector('.rentry:has-text("테스트 글 (고침)")') is not None and
          len(pg.query_selector_all('.rentry')) >= 1)
    pg.click('[data-rescat="all"]')
    pg.wait_for_timeout(400)

    # 글 삭제
    pg.click('.rentry:has-text("테스트 글 (고침)")')
    pg.wait_for_timeout(600)
    pg.click('.rbar [data-postedit]')
    pg.wait_for_timeout(500)
    pg.click('#btnDeletePost')
    pg.wait_for_timeout(500)
    pg.click('#confirmYes')
    pg.wait_for_timeout(2000)
    check('글 삭제 후 목록', pg.query_selector('.rentry:has-text("테스트 글")') is None)

    # ---------- 기본 글 편집 → 원본 복구 ----------
    pg.click('[data-resopen="lib-korean"]')
    pg.wait_for_timeout(600)
    pg.click('.rbar [data-postedit]')
    pg.wait_for_timeout(500)
    check('기본 글 분류 숨김', not pg.is_visible('#pCatFld'))
    pg.fill('#pBody', '국어는 매일 20분씩.')
    pg.click('#postForm button[type="submit"]')
    pg.wait_for_timeout(2000)
    check('기본 글에 메모 덧붙음', '국어는 매일 20분씩.' in pg.inner_text('.rdetail'))
    check('내가 고친 글 표시', pg.query_selector('.redited') is not None)
    pg.click('.rbar [data-postedit]')
    pg.wait_for_timeout(500)
    check('원본 복구 버튼 노출', pg.is_visible('#btnResetPost'))
    pg.click('#btnResetPost')
    pg.wait_for_timeout(2000)
    check('원본 복구됨', pg.query_selector('.redited') is None and '국어는 매일 20분씩.' not in pg.inner_text('.rdetail'))

    # ---------- 영역 접기 ----------
    pg.click('.rbar [data-resback]')
    pg.wait_for_timeout(600)
    pg.click('[data-resopen="books"]')
    pg.wait_for_timeout(700)
    pg.click('.rcat[data-catx="math"] .rctog')
    pg.wait_for_timeout(300)
    check('영역 접기', pg.query_selector('.rcat[data-catx="math"].closed') is not None)
    pg.click('.rcat[data-catx="math"] .rctog')
    pg.wait_for_timeout(300)
    check('영역 펴기', pg.query_selector('.rcat[data-catx="math"].closed') is None)

    # 최종 스크린샷 (상세 + ＋버튼 보이는 화면)
    pg.wait_for_timeout(500)
    pg.screenshot(path=SHOT)
    pg.screenshot(path=SHOT.replace('.png', '-full.png'), full_page=True)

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

after = doc()
print('검증 후 — 문제집', len(after.get('state', {}).get('books', [])), '권 (기준', base_books, ') / 체크',
      len(after.get('resources', {}) or {}), '개 (기준', base_checks, ') / 추가항목',
      len(after.get('customResources', []) or []), '/ 영역', len(after.get('customCategories', []) or []),
      '/ 글', len(after.get('customPosts', []) or []), '/ 고친 글', len(after.get('resourceEdits', {}) or {}))
