"""테스트 책 정리 — Firestore 문서에서 '테스트'가 들어간 책만 제거 (실제 16권 보존)

· 쓰기 직전 updateTime 조건부 PATCH (그 사이 바뀌면 409로 멈춤)
· updateMask=state,updatedAt 로 두 필드만 교체
"""
import json, sys, time, urllib.request
from pathlib import Path

PROJ = 'family-dashboard-44804'
KEY = 'AIzaSyC4xtA0T7FcMzd0SRYykxnpolxCFRZ-bdY'
DOC = 'families/fam_f3beeff6afe2190f5450cad9'
BASE = f'https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/{DOC}'
WORK = Path('/workspace/work/study-board')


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
    (WORK / 'before-cleanup.json').write_text(json.dumps(doc, ensure_ascii=False))
    f = {k: dec(v) for k, v in doc['fields'].items()}
    st = f['state']
    keep = [b for b in st['books'] if '테스트' not in b['title']]
    dropped = [b['title'] for b in st['books'] if '테스트' in b['title']]
    print('제거:', dropped)
    st['books'] = keep
    st['updatedAt'] = int(time.time() * 1000)
    body = json.dumps({'fields': {'state': enc(st), 'updatedAt': enc(st['updatedAt'])}}, ensure_ascii=False).encode()
    url = BASE + '?key=' + KEY + '&updateMask.fieldPaths=state&updateMask.fieldPaths=updatedAt' \
          + '&currentDocument.updateTime=' + urllib.parse.quote(doc['updateTime'])
    req = urllib.request.Request(url, data=body, method='PATCH',
                                headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = json.loads(r.read())
    after = {k: dec(v) for k, v in out['fields'].items()}
    print('남은 책:', len(after['state']['books']))
    (WORK / 'after-cleanup.json').write_text(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    import urllib.parse
    main()
