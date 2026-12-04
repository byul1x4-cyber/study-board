"""기준 상태 복구 — 초기 16권의 상태를 data.js 시드 값으로 되돌린다 (테스트 뒤 정리용)

· 책 목록/제목/메모는 건드리지 않고 status 만 기준값과 다를 때 고친다
· updateTime 조건부 PATCH
"""
import json, time, urllib.parse, urllib.request
from pathlib import Path

PROJ = 'family-dashboard-44804'
KEY = 'AIzaSyC4xtA0T7FcMzd0SRYykxnpolxCFRZ-bdY'
DOC = 'families/fam_f3beeff6afe2190f5450cad9'
BASE = f'https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/{DOC}'
WORK = Path('/workspace/work/study-board')

BASE_STATUS = {
    'mg-01': 'doing', 'mg-02': 'doing', 'mg-03': 'waiting', 'mg-04': 'waiting', 'mg-05': 'waiting',
    'mg-06': 'waiting', 'mg-07': 'waiting', 'mg-08': 'waiting', 'mg-09': 'waiting', 'mg-10': 'waiting',
    'mg-11': 'doing',
    'ij-01': 'waiting', 'ij-02': 'waiting', 'ij-03': 'waiting', 'ij-04': 'waiting',
    'ij-05': 'waiting', 'ij-06': 'waiting',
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


doc = json.loads(urllib.request.urlopen(
    urllib.request.Request(BASE + f'?key={KEY}', headers={'cache-control': 'no-store'}), timeout=30).read())
f = {k: dec(v) for k, v in doc['fields'].items()}
st = f['state']
stray = [b for b in st['books'] if b['id'] not in BASE_STATUS]
if stray:
    st['books'] = [b for b in st['books'] if b['id'] in BASE_STATUS]
    print('기준에 없는 책 제거:', [b['title'] for b in stray])

changed = []
for b in st['books']:
    want = BASE_STATUS[b['id']]
    if b['status'] != want:
        changed.append(f"{b['id']} {b['status']}→{want}")
        b['status'] = want
        b['updatedAt'] = int(time.time() * 1000)

print('바뀐 상태:', changed or '없음', '| 현재', len(st['books']), '권')
if not changed and not stray:
    raise SystemExit(0)

st['updatedAt'] = int(time.time() * 1000)
body = json.dumps({'fields': {'state': enc(st), 'updatedAt': enc(st['updatedAt'])}}, ensure_ascii=False).encode()
url = BASE + '?key=' + KEY + '&updateMask.fieldPaths=state&updateMask.fieldPaths=updatedAt' \
      + '&currentDocument.updateTime=' + urllib.parse.quote(doc['updateTime'])
req = urllib.request.Request(url, data=body, method='PATCH', headers={'Content-Type': 'application/json'})
out = json.loads(urllib.request.urlopen(req, timeout=30).read())
after = {k: dec(v) for k, v in out['fields'].items()}
print('복구 완료 —', len(after['state']['books']), '권',
      {b['id']: b['status'] for b in after['state']['books'] if b['status'] != 'waiting'})
(WORK / 'after-reset.json').write_text(json.dumps(out, ensure_ascii=False))
