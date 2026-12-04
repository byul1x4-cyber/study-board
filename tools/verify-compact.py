"""라이브 검증 — 문제집 카드 슬림화 (390x844, 상태 변경은 3번 눌러 원상복구)

LD_LIBRARY_PATH=/workspace/playlibs/root/usr/lib/x86_64-linux-gnu \
  python3 tools/verify-compact.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-compact.png
"""
import os, sys, json
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://byul1x4-cyber.github.io/study-board/'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/study-board-compact.png'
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
    pg.wait_for_timeout(4500)

    # 에셋 버전
    assets = pg.evaluate('''() => [...document.querySelectorAll('link[rel=stylesheet],script[src]')]
        .map(e => e.getAttribute('href') || e.getAttribute('src')).join(' ')''')
    check('에셋 ?v=5', assets.count('v=5') == 5 and 'v=4' not in assets, assets)

    sub = pg.inner_text('.brandtext .sub')
    check('헤더 부제 = 사공방 기본 + 기타', sub.strip() == '사공방 기본 + 기타', sub)
    gone = pg.evaluate('''() => (document.body.innerText.match(/곁다리/g) || []).length''')
    check('화면에 "곁다리" 0회', gone == 0, str(gone))

    # 구조
    struct = pg.evaluate('''() => {
      const cards = [...document.querySelectorAll('article.card')];
      const c = cards[0];
      return {
        n: cards.length,
        stseg: document.querySelectorAll('.stseg').length,
        foot: document.querySelectorAll('.card-foot').length,
        topHasBadge: !!c?.querySelector(':scope > .card-top > .badge'),
        subHasActs: c?.querySelectorAll(':scope > .card-sub > .card-acts > button').length,
        badgeCount: c?.querySelectorAll('.badge').length,
        topKids: c ? [...c.querySelector(':scope > .card-top').children].map(e => e.tagName + '.' + e.className) : [],
        subKids: c ? [...c.querySelector(':scope > .card-sub').children].map(e => e.tagName + '.' + e.className) : [],
      };
    }''')
    check('카드 있음', struct['n'] > 0, f"{struct['n']}권")
    check('3단 버튼(.stseg) 0개', struct['stseg'] == 0, str(struct['stseg']))
    check('하단 액션 줄(.card-foot) 0개', struct['foot'] == 0, str(struct['foot']))
    check('제목 줄에 상태 배지', struct['topHasBadge'], str(struct['topKids']))
    check('둘째 줄에 ✏️·🗑️ 2개', struct['subHasActs'] == 2, str(struct['subKids']))
    check('카드당 배지 1개', struct['badgeCount'] == 1, str(struct['badgeCount']))

    # 배지 내용·색이 상태와 일치
    badges = pg.evaluate('''() => [...document.querySelectorAll('article.card')].map(c => {
        const b = c.querySelector('.badge');
        const on = c.className.replace('card ', '').trim();
        return { cls: b.className, on, txt: b.textContent.trim(), aria: b.getAttribute('aria-pressed') };
      })''')
    labelOf = {'doing': '🟢 하는 중', 'waiting': '🟡 책장 대기', 'done': '✅ 완료'}
    bad = [x for x in badges if x['on'] not in labelOf or x['txt'] != labelOf[x['on']] or x['on'] not in x['cls']]
    check('배지 라벨·색 = 카드 상태', not bad, json.dumps(bad[:2], ensure_ascii=False))

    # 글자 안 눌림·안 잘림
    squeeze = pg.evaluate('''() => [...document.querySelectorAll('article.card')].map(c => {
        const h = c.querySelector('h3'), b = c.querySelector('.badge'), a = c.querySelectorAll('.card-acts button');
        return {
          title: h.textContent.slice(0, 14),
          hw: Math.round(h.getBoundingClientRect().width),
          hClip: h.scrollWidth > h.clientWidth + 1,
          bw: Math.round(b.getBoundingClientRect().width),
          bClip: b.scrollWidth > b.clientWidth + 1,
          bh: Math.round(b.getBoundingClientRect().height),
          ah: Math.round(a[0].getBoundingClientRect().height),
        };
      })''')
    clip = [x for x in squeeze if x['hClip'] or x['bClip']]
    check('제목·배지 잘림 없음', not clip, json.dumps(clip[:2], ensure_ascii=False))
    check('제목 폭 최소 150px', all(x['hw'] >= 150 for x in squeeze), f"min={min(x['hw'] for x in squeeze)}")
    check('배지 터치 높이 32px', all(x['bh'] >= 32 for x in squeeze), f"min={min(x['bh'] for x in squeeze)}")

    # 카드 높이·첫 화면 노출 권수
    geo = pg.evaluate('''() => {
      const cards = [...document.querySelectorAll('article.card')];
      const rects = cards.map(c => { const r = c.getBoundingClientRect(); return { h: Math.round(r.height), bottom: Math.round(r.bottom) }; });
      return {
        heights: rects.map(r => r.h),
        avg: Math.round(rects.reduce((s, r) => s + r.h, 0) / rects.length),
        fully: rects.filter(r => r.bottom <= innerHeight - 0).length,
        vh: innerHeight,
        scrollH: document.documentElement.scrollHeight,
      };
    }''')
    print('  · 카드 높이', geo['heights'][:8], '평균', geo['avg'])
    check('카드 평균 높이 ≤ 130px', geo['avg'] <= 130, f"{geo['avg']}px")
    check('첫 화면(스크롤 없이) 3권 이상', geo['fully'] >= 3, f"{geo['fully']}권 / 화면 {geo['vh']}px")

    pg.wait_for_timeout(1200)
    pg.screenshot(path=SHOT)
    print('  · 스크린샷', SHOT)

    # 배지 누르기 → 순환 + 토스트 + 저장(3번 눌러 원래 상태로)
    cid = pg.eval_on_selector('article.card', 'e => e.dataset.id')
    start = pg.eval_on_selector(f'article.card[data-id="{cid}"]', 'e => e.className.replace("card ", "").trim()')
    nxt = {'doing': 'waiting', 'waiting': 'done', 'done': 'doing'}
    seq, toasts = [], []
    for i in range(3):
        pg.click(f'article.card[data-id="{cid}"] .badge')
        pg.wait_for_timeout(900)
        seq.append(pg.eval_on_selector(f'article.card[data-id="{cid}"]', 'e => e.className.replace("card ", "").trim()'))
        t = pg.eval_on_selector('#toast', 'e => e.hidden ? "" : e.textContent')
        if t:
            toasts.append(t)
    expect = [nxt[start], nxt[nxt[start]], start]
    check('배지 탭 = 하는 중 → 대기 → 완료 순환', seq == expect, f"{start} → {' → '.join(seq)}")
    check('바꿀 때마다 토스트', len(toasts) >= 2, str(toasts))
    pg.reload(wait_until='load')
    pg.wait_for_timeout(3500)
    persisted = pg.eval_on_selector(f'article.card[data-id="{cid}"]', 'e => e.className.replace("card ", "").trim()')
    check('한 바퀴 후 상태 그대로(원상복구)', persisted == start, f'{start} → {persisted}')

    # 수정 시트(저장 안 함)
    pg.click(f'article.card[data-id="{cid}"] button[data-act="edit"]')
    pg.wait_for_timeout(500)
    title = pg.input_value('#fTitle')
    check('✏️ 수정 시트 열림', bool(title) and not pg.is_hidden('#sheetWrap'), title)
    tracks = pg.eval_on_selector_all('#fTrack button', 'els => els.map(e => e.textContent.trim())')
    check('구분 버튼 = 사공방 기본 / 사공방 기타', tracks == ['사공방 기본', '사공방 기타'], str(tracks))
    seg_on = pg.eval_on_selector('#fTrack button.on', 'e => e.textContent.trim()')
    card_track = pg.eval_on_selector(f'article.card[data-id="{cid}"] .meta', 'e => e.innerText')
    check('수정 시트 구분 = 카드 구분과 일치', seg_on in card_track, f'{seg_on} / {card_track}')
    pg.click('#sheetWrap .x')
    pg.wait_for_timeout(300)
    check('수정 시트 닫힘(저장 안 함)', pg.is_hidden('#sheetWrap'))

    # 삭제 확인 → 취소
    pg.click(f'article.card[data-id="{cid}"] button[data-act="del"]')
    pg.wait_for_timeout(400)
    check('🗑️ 삭제 확인 열림', not pg.is_hidden('#confirmWrap'), pg.inner_text('#confirmText'))
    pg.click('#confirmWrap .btn.ghost')
    pg.wait_for_timeout(300)
    check('삭제 취소 — 카드 유지', pg.query_selector(f'article.card[data-id="{cid}"]') is not None)

    # 필터·탭 유지
    pg.click('#statusChips button[data-status="done"]')
    pg.wait_for_timeout(400)
    only_done = pg.evaluate('''() => [...document.querySelectorAll('article.card')].every(c => c.classList.contains('done'))''')
    check('상태 필터 동작', only_done)
    pg.click('#statusChips button[data-status="all"]')
    pg.wait_for_timeout(300)
    pg.click('#kidTabs button[data-kid="ijoon"]')
    pg.wait_for_timeout(600)
    ij = pg.eval_on_selector_all('article.card', 'e => e.length')
    check('이준 탭 카드', ij > 0, f'{ij}권')
    pg.click('#kidTabs button[data-kid="minguk"]')
    pg.wait_for_timeout(400)
    pg.click('#viewTabs button[data-view="charts"]')
    pg.wait_for_timeout(600)
    chart = pg.inner_text('#main')
    check('그래프 탭 정상', '완료율' in chart)
    check('그래프 범례 = 사공방 기타', '사공방 기타' in chart and '곁다리' not in chart)
    pg.click('#viewTabs button[data-view="books"]')
    pg.wait_for_timeout(500)

    # PDF 인쇄 문서(화면만)
    pg.evaluate('window.print = function(){}')
    pg.click('#btnPrint')
    pg.wait_for_timeout(500)
    pdoc = pg.inner_text('#printDoc')
    check('PDF에도 "곁다리" 없음', '곁다리' not in pdoc and '사공방' in pdoc)
    check('PDF 표 생성', pg.eval_on_selector_all('#printDoc tbody tr', 'e => e.length') > 0)

    pg.click('#brandHome')
    pg.wait_for_timeout(500)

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
