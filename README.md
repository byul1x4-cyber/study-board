# 📚 우리집 교육 보드

사공방 기본 + 기타 — 민국(초1)·이준(5세) 문제집·교구를 폰에서 바로 관리하는 웹앱.

- 주소: **https://byul1x4-cyber.github.io/study-board/**
- 만든 날: 2026-12-04

## 상단 구조 (2026-12-04 v2)

1. **1단** — 아이 선택 `👦 민국 초1` / `👶 이준 5세` (2분할, 기본 민국). 예전의 `📊 전체` 탭은 없앴습니다.
2. **2단** — 화면 전환 `📚 문제집` / `📊 그래프` / `🗓️ 타임라인` / `📖 교육자료`

두 줄 모두 스크롤해도 위에 붙어 있습니다.

## 화면 4개

| 탭 | 내용 |
|---|---|
| 📚 문제집 | 아이 탭(민국·이준) → 과목 칩(전체·수학·영어·국어·기타/교구) → 상태 칩(전체·하는 중·책장 대기·완료). 카드는 콤팩트형 — 제목 옆 상태 배지(`🟢 하는 중`/`🟡 책장 대기`/`✅ 완료`)를 **누를 때마다 하는 중 → 책장 대기 → 완료 → 하는 중**으로 순환하고 바로 Firestore에 저장됩니다. 같은 카드 둘째 줄 오른쪽에 `✏️ 수정`, `🗑️ 삭제`, 화면 오른쪽 아래 `+ 책 추가`. |
| 📊 그래프 | 전체·하는 중·대기·완료 권수와 완료율 링, 과목별 진행률 스택 바, 구분(사공방 기본 vs 사공방 기타) 비중. 문제집 탭에서 상태를 바꾸면 즉시 따라옵니다. |
| 🗓️ 타임라인 | 민국 `2026.12 → 2027.01~02 겨울방학 → 초2-1 → 여름방학 → 초2-2 → 초3+`, 이준 `지금~6세 → 7세 예비초 → 초1 이후`. 시기마다 사공방 기본(초록)·사공방 기타(주황)·영어(파랑)·국어(자주) 트랙, 현재 시기에 `📍 지금 여기`. |

| 📖 교육자료 | 엄마표 전집·교재·보드게임 풀 리스트(12개 영역 68개 항목) + 사공방 과학·사회·국어·영어·수학 정리 + **📚 지방아줌마 · 에이스준태 공부법 총정리**(A4 20쪽 PDF 링크 + ①~⑤편·초중등 수학 원문 전체, 목차 점프) + 로드맵 표 이미지 7장 + 비서실 루틴 메모. `👦 민국 사공방 로드맵 표 · 루틴` 을 열면 맨 위에 **☀️ 민국이 매일 루틴**(한자 1장 · 자이스토리+국어책 소리내어 읽기 · 기응 숙제→3-1 개념 · ORT 읽기, 2026-12-04 확정) 이 먼저 나옵니다. **제목 카드를 누르면 카페 글처럼 한 페이지로** 열리고(`#res/<id>`), 항목을 눌러 `미체크 → 📚 보유·보는중 → ✅ 완료` 체크, 표는 눌러서 크게 봅니다. |

`📄 PDF` 버튼은 아이별 표를 A4로 뽑습니다 — 사파리/크롬에서 **인쇄 → PDF로 저장** 하면 굿노트로 바로 넣을 수 있습니다.

## 저장 구조

- Firebase Firestore 프로젝트 `family-dashboard-44804`의 **`families/fam_f3beeff6afe2190f5450cad9`** 문서 하나만 씁니다.
  (`우리집 다모아`의 가족 문서, `샛별 비서실` 생각 서랍 문서와는 **별개**입니다. 기존 문서는 건드리지 않습니다.)
- 문서 모양: `{ state: { books: [...], updatedAt }, resources: { <항목id>: 'own' | 'done' }, updatedAt, resourcesUpdatedAt }`
  (`resources`는 📖 교육자료 체크 전용 **별도 필드** — `books`는 건드리지 않고 `setDoc(..., { merge: true })`로 씁니다.)
- 책 한 권: `{ id, kid(minguk|ijoon), subject(math|english|korean|etc), track(base|side), title, stage, status(doing|waiting|done), memo, order, createdAt, updatedAt }`
- 2026-12-04 추가: `mg-11 자이스토리 국어` (민국 · korean · base · doing) — 교육자료의 매일 루틴과 같은 날 확정. `tools/add-book-jaisutor.py` 로 1권만 덧붙였고(updateMask `state.books`·`state.updatedAt`), `tools/reset-baseline.py` 기준값에도 mg-11 을 넣어 두었습니다.
- `onSnapshot`으로 폰·태블릿이 실시간으로 같은 목록을 봅니다. 인터넷이 끊기면 이 기기(localStorage)에 먼저 저장하고, 연결되면 서버로 올립니다.

## 보안

- 문서 ID가 96bit 무작위 해시라 주소를 모르면 접근할 수 없습니다. Firestore 규칙도 `families/fam_<24hex>` 형태만 허용합니다.
- 이름·연락처 같은 개인정보는 저장하지 않습니다(아이 이름·문제집 이름뿐).
- 비밀번호 잠금은 일부러 넣지 않았습니다(가족만 쓰는 링크 + 폰에서 매번 입력하는 불편). 필요해지면 `다모아`의 가족 입장 코드 방식으로 붙일 수 있습니다.

## 파일

```
index.html        화면 뼈대(4탭·시트·이미지 크게 보기·인쇄 영역)
css/app.css       모바일 우선(390px) 스타일 + @media print
js/data.js        초기 문제집 16권 · 로드맵 · 타임라인 데이터
js/resources.js   📖 교육자료 — 전집 12개 영역·사공방 정리·로드맵 표·비서실 메모·공부법 정리 원문(6편)
js/store.js       Firestore 연결 / 이 기기 저장 / 저장 함수
js/app.js         화면 그리기, 카드 상태 배지 순환, 추가·수정·삭제, 그래프, 타임라인, 인쇄
assets/edu/       로드맵 표 이미지(원본 png + 목록용 썸네일 jpg)
tools/            검증 스크립트(390×844 Playwright), Firestore 정리·복구 스크립트
```

## 검증

```bash
python3 tools/test-board.py                       # 로컬(http://127.0.0.1:8899)
python3 tools/test-board.py https://byul1x4-cyber.github.io/study-board/   # 라이브
python3 tools/verify-res-local.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-resources.png   # 📖 교육자료 포함 전체
python3 tools/verify-edu-method.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-edu-method.png   # 📚 공부법 정리 카드·PDF·원문 6섹션
```
