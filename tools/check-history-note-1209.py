"""로컬 검증(2026-12-09): 교육자료 탭에 '기적의 역사 논술' 카드가 붙고 상세가 열리는지, 콘솔 에러 0건인지 (390x844)"""
import functools, threading, time, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/study-board"
OUT = "/workspace/work/study-board/shots"
PORT = 8817
Handler = functools.partial(SimpleHTTPRequestHandler, directory=ROOT)
server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch(env={"LD_LIBRARY_PATH": "/workspace/work/libs/browser/lib", "HOME": "/workspace", "PATH": "/usr/bin:/bin"})
    page = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="load", timeout=60000)
    time.sleep(2.0)
    page.click('#viewTabs button[data-view="resources"]')
    time.sleep(0.8)
    cards = page.eval_on_selector_all('[data-resopen]', "els=>els.map(e=>e.textContent.trim().replace(/\\s+/g,' ').slice(0,60))")
    print("resource cards:", len(cards))
    for c in cards:
        print("  -", c)
    el = page.query_selector('#resList :text("기적의 역사 논술")') or page.query_selector('text=기적의 역사 논술')
    print("card found:", bool(el))
    if el:
        el.scroll_into_view_if_needed()
        time.sleep(0.4)
        page.screenshot(path=f"{OUT}/history-essay-local-list-390.png")
        el.click()
        time.sleep(0.8)
        h = page.eval_on_selector_all('h2, .rhero h2', "els=>els.map(e=>e.textContent.trim())")
        print("detail titles:", h[:4])
        secs = page.eval_on_selector_all('.nsec h3, .rblock.memo h3', "els=>els.map(e=>e.textContent.trim())")
        print("sections:", secs)
        body = page.inner_text('#resDetail') if page.query_selector('#resDetail') else page.inner_text('body')
        for key in ["선사 ~ 남북국", "65,000원", "줄줄이 한국사 연표", "초등 3~6학년", "역사가 술술", "@gong_sister"]:
            print(f"  text '{key}':", key in body)
        page.screenshot(path=f"{OUT}/history-essay-local-detail-390.png")
        page.evaluate("window.scrollTo(0, 1100)")
        time.sleep(0.4)
        page.screenshot(path=f"{OUT}/history-essay-local-detail2-390.png")
        print("console errors:", len(errs))
        for e in errs[:5]:
            print("  !", e)
    b.close()
server.shutdown()
