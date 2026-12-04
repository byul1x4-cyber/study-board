"""원문 전수 대조 — 화면 섹션 텍스트 vs Firestore 원문 (공백·** 제거 후 동일해야 함)
python3 tools/check-edu-text.py https://byul1x4-cyber.github.io/study-board/ <비서실 Firestore 덤프 json>
"""
import json, re, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1]
SRC = sys.argv[2]
IDS = ['m_edu7860960', 'm_edu7860961', 'm_edu7860962', 'm_edu7860963', 'm_edu7860964', 'm_mx6xzfc1y2yo']


def conv(v):
    if 'stringValue' in v: return v['stringValue']
    if 'booleanValue' in v: return v['booleanValue']
    if 'integerValue' in v: return int(v['integerValue'])
    if 'nullValue' in v: return None
    if 'mapValue' in v: return {k: conv(x) for k, x in v['mapValue'].get('fields', {}).items()}
    if 'arrayValue' in v: return [conv(x) for x in v['arrayValue'].get('values', [])]
    return v


doc = json.load(open(SRC))
items = {conv(i).get('id'): conv(i) for i in doc['fields']['items']['arrayValue']['values']}


def norm(t):
    t = t.replace('**', '')
    return re.sub(r'\s+', '', t)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'], env={'LD_LIBRARY_PATH': '/workspace/work/libs/browser/lib', 'HOME': '/workspace', 'PATH': '/usr/bin:/bin'})
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    pg = ctx.new_page()
    pg.goto(URL + '#res/method-gibang', wait_until='load')
    pg.wait_for_timeout(3000)
    got = pg.eval_on_selector_all('.rmsection', 'els => els.map(e => ({ id: e.id, h: e.querySelector("h3").innerText, b: e.querySelector(".rmtext").innerText }))')
    pdfnote = pg.inner_text('.rpdfnote')
    pg.close(); ctx.close(); b.close()

print('섹션', len(got))
allgood = True
for sec, iid in zip(got, IDS):
    orig = items[iid]['text']
    lines = orig.split('\n')
    head = lines[0].strip().strip('*').strip()
    body = '\n'.join(lines[1:])
    page_head = sec['h'].strip()
    same_head = norm(head) == norm(page_head)
    same_body = norm(body) == norm(sec['b'])
    print(f"{iid} {sec['id']}: 제목={'OK' if same_head else 'DIFF'} 본문={'OK' if same_body else 'DIFF'} ({len(norm(sec['b']))}자/{len(norm(body))}자)")
    if not same_body:
        a, bb = norm(body), norm(sec['b'])
        for k in range(min(len(a), len(bb))):
            if a[k] != bb[k]:
                print('   첫 차이:', repr(a[k-30:k+30]), '|', repr(bb[k-30:k+30]))
                break
        allgood = False
    if not same_head:
        print('   제목 원문:', repr(page_head), '| 비서실:', repr(head))
        allgood = False

pdf_orig = items['m_1a23a67ca47']['text'].split('\n')
pdf_note_orig = '\n'.join([x for x in pdf_orig[1:] if x.strip()])
print('PDF 설명:', 'OK' if norm(pdf_note_orig) == norm(pdfnote) else 'DIFF')
if norm(pdf_note_orig) != norm(pdfnote):
    allgood = False
print('전체 원문 일치:', allgood)
