"""민국 국어 '자이스토리 국어' 1권 추가 — 2026-12-04

· 먼저 GET 해서 books 에 '자이스토리' 가 이미 있으면 아무것도 쓰지 않는다.
· 있으면 books 배열 끝에 1권만 붙여 PATCH. updateMask 는 state.books · state.updatedAt 두 필드뿐이라
  resources · customPosts · customResources · resourceEdits 등 다른 필드는 손대지 않는다.
· currentDocument.updateTime 조건부 PATCH — 그 사이 다른 기기가 저장했으면 409 로 멈춘다.
"""
import json, sys, time, urllib.parse, urllib.request
from pathlib import Path

PROJ = 'family-dashboard-44804'
KEY = 'AIzaSyC4xtA0T7FcMzd0SRYykxnpolxCFRZ-bdY'
DOC = 'families/fam_f3beeff6afe2190f5450cad9'
BASE = f'https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/{DOC}'
WORK = Path('/workspace/work/study-board')

NEW_BOOK = {
    'id': 'mg-11',
    'kid': 'minguk',
    'subject': 'korean',
    'track': 'base',
    'title': '자이스토리 국어',
    'stage': '초1·2학기',
    'memo': '매일 루틴 — 자이스토리 + 국어책 소리내어 읽기',
    'status': 'doing',
}


def dec(v):
    if 'stringValue' in v: return v['stringValue']
    if 'integerValue' in v: return int(v['integerValue'])
    if 'doubleValue' in v: return v['doubleValue']
    if 'booleanValue' in v: return v['booleanValue']
    if 'nullValue' in v: return None
    if 'arrayValue' in v: return [dec(x) for x in v['arrayValue'].get('values', [])]
    if 'mapValue' in v: return {k: dec(x) for k, x in v['mapValue'].get('fields', {}).items()}
    return v


def enc(v):
    if v is None: return {'nullValue': None}
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, int): return {'integerValue': str(v)}
    if isinstance(v, float): return {'doubleValue': v}
    if isinstance(v, list): return {'arrayValue': {'values': [enc(x) for x in v]}}
    if isinstance(v, dict): return {'mapValue': {'fields': {k: enc(x) for k, x in v.items() if x is not None}}}
    return {'stringValue': str(v)}


def get():
    req = urllib.request.Request(BASE + f'?key={KEY}', headers={'cache-control': 'no-store'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())


def main():
    doc = get()
    (WORK / 'tools' / 'before-jaisutor.json').write_text(json.dumps(doc, ensure_ascii=False))
    f = {k: dec(v) for k, v in doc['fields'].items()}
    st = f['state']
    books = st['books']
    hit = [b for b in books if '자이스토리' in (b.get('title') or '')]
    if hit:
        print('이미 있음 — 쓰지 않음:', [(b['id'], b['title']) for b in hit])
        return 0
    ids = {b.get('id') for b in books}
    bid = NEW_BOOK['id']
    n = 11
    while bid in ids:
        n += 1
        bid = f'mg-{n}'
    now = int(time.time() * 1000)
    book = dict(NEW_BOOK)
    book['id'] = bid
    book['createdAt'] = now
    book['updatedAt'] = now
    book['order'] = (max([b.get('order', 0) for b in books]) + 1) if books else 0

    books.append(book)
    st['updatedAt'] = now
    body = json.dumps({'fields': {
        'state': {'mapValue': {'fields': {
            'books': enc(books),
            'updatedAt': enc(now),
        }}},
    }}, ensure_ascii=False).encode()
    url = (BASE + '?key=' + KEY
           + '&updateMask.fieldPaths=state.books&updateMask.fieldPaths=state.updatedAt'
           + '&currentDocument.updateTime=' + urllib.parse.quote(doc['updateTime']))
    req = urllib.request.Request(url, data=body, method='PATCH',
                                 headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = json.loads(r.read())
    (WORK / 'tools' / 'after-jaisutor.json').write_text(json.dumps(out, ensure_ascii=False))
    g = {k: dec(v) for k, v in out['fields'].items()}
    print('추가:', book['id'], book['title'], book['subject'], book['track'], book['status'], 'order', book['order'])
    print('books:', len(g['state']['books']))
    # 다른 필드가 그대로인지
    for k in ['resources', 'customResources', 'customCategories', 'customPosts', 'resourceEdits',
              'resourcesUpdatedAt', 'customUpdatedAt']:
        same = json.dumps(f.get(k), sort_keys=True, ensure_ascii=False) == \
               json.dumps(g.get(k), sort_keys=True, ensure_ascii=False)
        print(f'{k}: {"그대로" if same else "달라짐!"}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
