# 📚 우리집 교육 보드

사월이네공부방 기본 + 곁다리 — 민국(초1)·이준(5세) 문제집·교구를 폰에서 바로 관리하는 웹앱.

- 주소: **https://byul1x4-cyber.github.io/study-board/**
- 만든 날: 2026-12-04

## 화면 3개

| 탭 | 내용 |
|---|---|
| 📚 문제집 | 아이 탭(민국·이준·전체) → 과목 칩(전체·수학·영어·국어·기타/교구) → 상태 칩(푸는 중·책장 대기·완료). 카드의 상태 배지를 **한 번 누르면** `푸는 중 → 책장 대기 → 완료`로 바뀌고 바로 저장됩니다. `+ 책 추가`, `✏️ 수정`, `🗑️ 삭제`. |
| 📊 그래프 | 전체·푸는 중·대기·완료 권수와 완료율 링, 과목별 진행률 스택 바, 구분(사공방 기본 vs 곁다리) 비중. 문제집 탭에서 상태를 바꾸면 즉시 따라옵니다. |
| 🗓️ 타임라인 | 민국 `2026.12 → 2027.01~02 겨울방학 → 초2-1 → 여름방학 → 초2-2 → 초3+`, 이준 `지금~6세 → 7세 예비초 → 초1 이후`. 시기마다 사공방 기본(초록)·곁다리(주황)·영어(파랑)·국어(자주) 트랙, 현재 시기에 `📍 지금 여기`. |

`📄 PDF` 버튼은 아이별 표를 A4로 뽑습니다 — 사파리/크롬에서 **인쇄 → PDF로 저장** 하면 굿노트로 바로 넣을 수 있습니다.

## 저장 구조

- Firebase Firestore 프로젝트 `family-dashboard-44804`의 **`families/fam_f3beeff6afe2190f5450cad9`** 문서 하나만 씁니다.
  (`우리집 다모아`의 가족 문서, `샛별 비서실` 생각 서랍 문서와는 **별개**입니다. 기존 문서는 건드리지 않습니다.)
- 문서 모양: `{ state: { books: [...], updatedAt }, updatedAt }`
- 책 한 권: `{ id, kid(minguk|ijoon), subject(math|english|korean|etc), track(base|side), title, stage, status(doing|waiting|done), memo, order, createdAt, updatedAt }`
- `onSnapshot`으로 폰·태블릿이 실시간으로 같은 목록을 봅니다. 인터넷이 끊기면 이 기기(localStorage)에 먼저 저장하고, 연결되면 서버로 올립니다.

## 보안

- 문서 ID가 96bit 무작위 해시라 주소를 모르면 접근할 수 없습니다. Firestore 규칙도 `families/fam_<24hex>` 형태만 허용합니다.
- 이름·연락처 같은 개인정보는 저장하지 않습니다(아이 이름·문제집 이름뿐).
- 비밀번호 잠금은 일부러 넣지 않았습니다(가족만 쓰는 링크 + 폰에서 매번 입력하는 불편). 필요해지면 `다모아`의 가족 입장 코드 방식으로 붙일 수 있습니다.

## 파일

```
index.html        화면 뼈대(3탭·시트·인쇄 영역)
css/app.css       모바일 우선(390px) 스타일 + @media print
js/data.js        초기 문제집 16권 · 로드맵 · 타임라인 데이터
js/store.js       Firestore 연결 / 이 기기 저장 / 저장 함수
js/app.js         화면 그리기, 상태 순환, 추가·수정·삭제, 그래프, 타임라인, 인쇄
tools/            검증 스크립트(390×844 Playwright), Firestore 정리·복구 스크립트
```

## 검증

```bash
python3 tools/test-board.py                       # 로컬(http://127.0.0.1:8899)
python3 tools/test-board.py https://byul1x4-cyber.github.io/study-board/   # 라이브
```
