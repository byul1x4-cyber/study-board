"""📖 교육자료 목록 — 공부법 카드가 보이는 화면 캡처 (390x844)
python3 tools/shot-edu-list.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-edu-complete.png
"""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1]
SHOT = sys.argv[2]

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'], env={'LD_LIBRARY_PATH': '/workspace/work/libs/browser/lib', 'HOME': '/workspace', 'PATH': '/usr/bin:/bin'})
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    pg = ctx.new_page()
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(3000)
    pg.click('#viewTabs button[data-view="resources"]')
    pg.wait_for_timeout(800)
    pg.screenshot(path=SHOT)

    # 공부법 정리 칩만 눌렀을 때도 한 장
    pg.click('#resChips button[data-rescat="method"]')
    pg.wait_for_timeout(500)
    pg.screenshot(path=SHOT.replace('.png', '-chip.png'))
    cards = pg.eval_on_selector_all('.rentry', 'els => els.map(e => e.querySelector(".retext b").textContent.trim())')
    print('chip cards:', cards)
    pg.close(); ctx.close(); b.close()
