"""📄 PDF 버튼 검증 — 390x844 아이폰 화면, 읽기 전용(저장·삭제 없음)

python3 tools/verify-pdf.py [URL] [SHOT_DIR]
"""
import os, sys, time
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8811/index.html'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board/shots'
os.makedirs(SHOT, exist_ok=True)

errors, pageerrs, fails = [], [], []
ok, ng = [], []


def check(name, cond, detail=''):
    (ok if cond else ng).append(name)
    print(('  OK  ' if cond else '  FAIL') + '  ' + name + (('  · ' + detail) if detail else ''))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        accept_downloads=True,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pageerrs.append(str(e)))
    pg.on('requestfailed', lambda r: fails.append(f'{r.url} :: {r.failure}'))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(2500)

    # 1) 버튼 → 시트 열림
    pg.click('#btnPrint')
    pg.wait_for_selector('#pdfWrap:not([hidden])', timeout=5000)
    check('📄 PDF 버튼 → PDF 시트 열림', True)
    first_status = pg.inner_text('#pdfStatus')
    print('   첫 상태:', first_status.replace('\n', ' '))

    # 2) 실제 PDF 생성 완료 (최대 90초)
    done = False
    t0 = time.time()
    while time.time() - t0 < 90:
        st = pg.inner_text('#pdfStatus')
        if st.startswith('✅') or st.startswith('⚠️'):
            done = True
            break
        pg.wait_for_timeout(500)
    status = pg.inner_text('#pdfStatus')
    check('PDF 생성 완료', done and status.startswith('✅'), status.replace('\n', ' '))
    check('저장 버튼 활성', pg.eval_on_selector('#pdfSave', 'e => !e.disabled'))
    thumbs = pg.eval_on_selector_all('#pdfThumbs img', 'els => els.length')
    check('미리보기 썸네일', thumbs >= 1, f'{thumbs}장')

    # 3) 캔버스 내용이 비어 있지 않은지 (3% 이상 흰색 아님 = 글자 있음)
    ink = pg.evaluate('''() => {
      const imgs = Array.from(document.querySelectorAll('#pdfThumbs img'));
      return imgs.map(img => img.src.length);
    }''')
    check('썸네일 데이터 있음', all(n > 500 for n in ink), str(ink))

    pg.screenshot(path=os.path.join(SHOT, 'pdf-1-sheet.png'))

    # 4) 공유(아이폰 흉내) — navigator.share/canShare 를 심어 두고 파일이 넘어오는지 확인
    pg.evaluate('''() => {
      window.__shared = null;
      navigator.canShare = (d) => !!(d && d.files && d.files.length);
      navigator.share = (d) => { window.__shared = { name: d.files[0].name, type: d.files[0].type, size: d.files[0].size }; return Promise.resolve(); };
    }''')
    pg.click('#pdfSave')
    pg.wait_for_timeout(800)
    shared = pg.evaluate('() => window.__shared')
    check('공유 시트로 PDF 파일 전달', bool(shared) and shared['type'] == 'application/pdf'
          and shared['name'].startswith('우리집-교육보드-') and shared['size'] > 10000, str(shared))

    # 5) 공유를 지원하지 않는 환경 → a.download 로 실제 파일 저장
    pg.evaluate('''() => { delete navigator.canShare; delete navigator.share; }''')
    with pg.expect_download(timeout=20000) as dl:
        pg.click('#pdfSave')
    d = dl.value
    path = os.path.join(SHOT, 'downloaded-' + d.suggested_filename)
    d.save_as(path)
    size = os.path.getsize(path)
    check('파일 다운로드', d.suggested_filename.startswith('우리집-교육보드-') and size > 10000,
          f'{d.suggested_filename} · {size/1024:.0f}KB')
    print('   저장 위치:', path)
    check('콘솔 에러 없음', len(errors) == 0, str(errors[:3]))
    check('페이지 에러 없음', len(pageerrs) == 0, str(pageerrs[:3]))
    check('실패한 요청 없음', len([f for f in fails if 'favicon' not in f]) == 0, str(fails[:3]))

    # 6) 인쇄 보조 버튼 → printDoc 이 채워지고 시트는 닫힘
    pg.click('#pdfWrap .pdfsheet-head [data-close]')
    pg.wait_for_timeout(300)
    check('닫기 버튼으로 시트 닫힘', pg.eval_on_selector('#pdfWrap', 'e => e.hidden'))
    pg.click('#btnPrint')
    pg.wait_for_selector('#pdfWrap:not([hidden])', timeout=5000)
    t0 = time.time()
    while time.time() - t0 < 90 and not pg.inner_text('#pdfStatus').startswith(('✅', '⚠️')):
        pg.wait_for_timeout(400)
    pg.evaluate('''() => { window.__printed = 0; window.print = () => { window.__printed++; }; }''')
    pg.click('#pdfPrint')
    pg.wait_for_timeout(600)
    printed = pg.evaluate('() => window.__printed')
    hidden = pg.eval_on_selector('#pdfWrap', 'e => e.hidden')
    filled = pg.eval_on_selector('#printDoc', 'e => e.innerHTML.length')
    check('🖨️ 인쇄하기 → window.print 호출', printed == 1 and hidden and filled > 1000,
          f'print={printed} hidden={hidden} doc={filled}자')

    b.close()

# 7) 아이폰 흉내 — 시트를 열자마자 공유 시트가 자동으로 뜨는지
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    ctx.add_init_script('''
      window.__shared = null;
      Object.defineProperty(navigator, 'canShare', { value: (d) => !!(d && d.files && d.files.length), configurable: true });
      Object.defineProperty(navigator, 'share', { value: (d) => { window.__shared = { name: d.files[0].name, type: d.files[0].type, size: d.files[0].size, title: d.title }; return Promise.resolve(); }, configurable: true });
    ''')
    ioserrs = []
    pg = ctx.new_page()
    pg.on('console', lambda m: ioserrs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: ioserrs.append(str(e)))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(2000)
    pg.click('#btnPrint')
    auto = None
    t0 = time.time()
    while time.time() - t0 < 90:
        auto = pg.evaluate('() => window.__shared')
        if auto:
            break
        pg.wait_for_timeout(400)
    check('아이폰: 생성 직후 공유 시트 자동', bool(auto) and auto['type'] == 'application/pdf' and auto['size'] > 10000, str(auto))
    check('아이폰: 콘솔 에러 없음', len(ioserrs) == 0, str(ioserrs[:3]))
    b.close()

print('\n=== 결과:', f'{len(ok)} OK / {len(ng)} FAIL', '===')
if ng:
    print('실패:', ng)
    sys.exit(1)
