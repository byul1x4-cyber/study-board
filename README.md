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

| 📖 교육자료 | 엄마표 전집·교재·보드게임 풀 리스트(12개 영역 68개 항목) + 사공방 과학·사회·국어·영어·수학 정리 + **📚 지방아줌마 · 에이스준태 공부법 총정리**(A4 20쪽 PDF 링크 + ①~⑤편·초중등 수학 원문 전체, 목차 점프) + 로드맵 표 이미지 + **🏛️ 2027 한능검 일정 · 무료 기출 · 초2 입문** · **📺 민국이 EBS 초등 무료 강의 추천**(2026-12-05, 사공방 사회·한국사 바로 밑). 목록 맨 앞 1·2번째는 **📌 고정**한 `👦 민국 학습표` / `👶 이준 학습표`(전체·로드맵 표 탭 모두). 글을 열면 **① 🗓️ 주간 시간표 → ② ☀️ 민국이 매일 루틴(이준은 📌 이준이 기본 방향) → ③ 📊 로드맵 표** 순서로 나옵니다. **제목 카드를 누르면 카페 글처럼 한 페이지로** 열리고(`#res/<id>`), 항목을 눌러 `미체크 → 📚 보유·보는중 → ✅ 완료` 체크, 표는 눌러서 크게 봅니다. |

`📄 PDF` 버튼은 아이별 표를 A4로 뽑습니다 — 사파리/크롬에서 **인쇄 → PDF로 저장** 하면 굿노트로 바로 넣을 수 있습니다.

### 📄 PDF 버튼 = 진짜 PDF 파일 (2026-12-05 v11)

아이폰 사파리에서는 `window.print()`가 저장으로 이어지지 않아, 버튼을 누르면 **A4 PDF를 실제로 만들어 주는 시트**가 열립니다.

1. `📄 PDF` → **A4 PDF 만들기** 시트가 열리고 `1/7쪽` 처럼 진행 상황이 보입니다.
2. `html2canvas` + `jsPDF`로 `#printDoc` 내용을 **A4 세로(210×297mm, 여백 12mm)** 로 캡처해 `우리집-교육보드-YYYY-MM-DD.pdf` 파일을 만듭니다. 라이브러리는 `vendor/`에 넣어 두고(없으면 CDN에서 받아 옵니다) 오프라인에서도 뜨게 했습니다.
3. `#printDoc`는 화면에 없으므로, **화면 밖 스테이지**(`.pdfstage` — `position:fixed; left:-10000px; width:703px`)에 옮겨 그린 뒤 페이지별로 캡처합니다(한 장씩 PDF에 넣고 캔버스는 바로 버립니다 — 아이폰 메모리).
4. 긴 표는 **행 단위로 나눠** 다음 장에 이어 붙이고 `thead`를 장마다 반복합니다. `p.pgbreak`는 강제 페이지 나눔으로 씁니다.
5. `📥 PDF 저장 / 굿노트로 보내기` — 아이폰은 `navigator.share({files})` 공유 시트(파일에 저장·굿노트 바로 열기), 미지원(PC 등)은 `a.download`로 저장. 아이폰에서는 시트가 열리자마자 공유를 한 번 자동으로 띄우고, iOS가 막으면(NotAllowedError) 버튼을 누르라고 안내합니다.
6. `🖨️ 인쇄하기 (사파리·PC)` — 예전처럼 `window.print()`.

검증: `LD_LIBRARY_PATH=... python3 tools/verify-pdf.py <URL> <SHOT_DIR>` — 시트 열림·7쪽 생성·공유·다운로드·인쇄·콘솔 에러 0을 확인합니다.

## 교육자료 글 추가 — `notes` (2026-12-05 v13)

`js/resources.js` 의 `notes: [ ... ]` 에 글 한 편을 넣으면 📖 교육자료 목록에 자동으로 붙습니다(`app.js` `baseEntries()` 가 `lib-society` 바로 밑에 넣음). 한 글의 모양:

- `id` · `icon` · `title` · `sub` · `tag`(예: `한국사 · 한능검`) · `cats`(목록 칩: `subject`·`method` 등) · `headline`(맨 위 강조 한 줄) · `checked`(맨 아래 확인 문구)
- `sections: [{ id, title, sub, body }]` — 본문 규칙은 `### ` 소제목 / `- ` 목록 / `| ` 표(첫 줄이 머리행) / `**굵게**`
- `links: [{ label, url }]` — 글 끝 '🔗 바로 열기'

## 글 편집 (2026-12-04 v9)

- **🗓️ 주간 시간표 · ☀️ 루틴을 따로 고칩니다** — `👦 민국 학습표` / `👶 이준 학습표` 안에서 시간표 카드 헤더의 `✏️ 적기`(비었을 때)/`✏️ 수정`, 루틴 카드 헤더의 `✏️ 수정`을 각각 누릅니다. 시간표는 월~일 7칸 + 자유 메모, 루틴은 한 줄에 하나(`이름: 내용` 으로 쓰면 왼쪽에 이름표) 형식입니다. 한쪽을 고쳐도 다른 쪽·로드맵 표 이미지는 그대로입니다. 입력칸은 모두 **16px**.
- 시간표는 `schedules: { minguk: { days: { mon…sun }, memo, updatedAt }, ijoon: {...} }`, 루틴은 `routineOverrides: { 'mm-minguk-daily': { rows: [{k,v}], updatedAt }, … }` 로 저장합니다(`setDoc(..., { merge: true })`).
- 기본 글에서 `✏️ 편집` 을 누르면 그 글의 **텍스트 블록(루틴 항목·표 행)이 `본문` 칸에 미리 채워져** 있습니다. `🈶 한자: 1장` → `🈶 한자: 2장` 처럼 바로 고쳐 저장하면 **이미지 표는 그대로 두고 글만** 사용자가 쓴 본문으로 바뀝니다(제목 위 `✏️ 내가 고친 글` 표시).
- 본문을 원래 글자 그대로 두고 저장하면 덮어쓰지 않고 원래 카드 모양 그대로 보여 줍니다. `↩ 원본으로 복구` 로 언제든 되돌립니다.
- iOS Safari 입력창 자동 확대를 막으려고 `input · textarea · select` 글자는 **항상 16px 이상**입니다.

## 저장 구조

- Firebase Firestore 프로젝트 `family-dashboard-44804`의 **`families/fam_f3beeff6afe2190f5450cad9`** 문서 하나만 씁니다.
  (`우리집 다모아`의 가족 문서, `샛별 비서실` 생각 서랍 문서와는 **별개**입니다. 기존 문서는 건드리지 않습니다.)
- 문서 모양: `{ state: { books: [...], updatedAt }, resources: { <항목id>: 'own' | 'done' }, updatedAt, resourcesUpdatedAt }`
  (`resources`는 📖 교육자료 체크 전용 **별도 필드** — `books`는 건드리지 않고 `setDoc(..., { merge: true })`로 씁니다.)
- 책 한 권: `{ id, kid(minguk|ijoon), subject(math|english|korean|etc), track(base|side), title, stage, status(doing|waiting|done), memo, order, createdAt, updatedAt }`
- 2026-12-04 추가: `mg-11 자이스토리 국어` (민국 · korean · base · doing) — 교육자료의 매일 루틴과 같은 날 확정. `tools/add-book-jaisutor.py` 로 1권만 덧붙였고(updateMask `state.books`·`state.updatedAt`), `tools/reset-baseline.py` 기준값에도 mg-11 을 넣어 두었습니다.
- 2026-12-05 집 보유 교재 24권 일괄 추가 — 민국 `mg-12`~`mg-22` 11권, 이준 `ij-07`~`ij-19` 13권(처음 22권 + 영어 2권 `노부영 사이트워드`·`알파벳리더`). 17권 → 39권 → 41권. `tools/add-books-batch-1205.py`(같은 조건부 PATCH, 제목 중복은 건너뜀), 검증 `tools/verify-books-1205.py` — 기존 41권·다른 필드 전부 그대로, 콘솔 에러 0.
- 2026-12-05 저녁 추가 3건(같은 조건부 PATCH) — ① 형제 공용 영어를 민국·이준 양쪽에: 민국 `mg-23`~`mg-25`(샤인온 1~3 / 스플래쉬 · 노부영 사이트워드 · 알파벳리더), 이준 `ij-20`~`ij-22`(퍼플머핀 (코스북) · 리드잇유어셀프 (리더스북) · ORT 읽기 — 사용자 요청으로 `ORT 읽기`만 status `doing`). ② 묶음 카드 9개를 낱권 23장으로 분리: 왕수학 실력 1-2·2-1, 왕수학 최상위 1-2·2-1, 꼭알 1·2학년, 핀란드수학 1-1 2권·1-2 1권·1-2 2권, 창의력마당수학 5장(쌓기나무·펜토미노·칠교·거울과 알파벳·시계놀이·거울과 도형놀이), 초등국어 문해력 충전 1·2단계, 기탄 급수한자 7급 1(doing)·7급 2, 생각속수학 스텝 1·2·3, 브레인파워빌더 2·3단계. 분리할 때 `order`만 0..N-1로 다시 매기고 상태·제목·메모·단계는 그대로. 스크립트 `tools/add-books-eng-both-1205.py`·`tools/split-books-1205.py`, 검증 `tools/verify-eng-both-1205.py`(Playwright는 이 작업환경에서 시스템 라이브러리 부재로 실행 불가 — 라이브는 브라우저 툴로 확인). 41권 → 46권 → 57권.
- `onSnapshot`으로 폰·태블릿이 실시간으로 같은 목록을 봅니다. 인터넷이 끊기면 이 기기(localStorage)에 먼저 저장하고, 연결되면 서버로 올립니다.

## 보안

- 문서 ID가 96bit 무작위 해시라 주소를 모르면 접근할 수 없습니다. Firestore 규칙도 `families/fam_<24hex>` 형태만 허용합니다.
- 이름·연락처 같은 개인정보는 저장하지 않습니다(아이 이름·문제집 이름뿐).
- 비밀번호 잠금은 일부러 넣지 않았습니다(가족만 쓰는 링크 + 폰에서 매번 입력하는 불편). 필요해지면 `다모아`의 가족 입장 코드 방식으로 붙일 수 있습니다.

## 파일

```
index.html        화면 뼈대(4탭·시트·이미지 크게 보기·인쇄 영역)
css/app.css       모바일 우선(390px) 스타일 + @media print + PDF 스테이지·시트
js/data.js        초기 문제집 16권 · 로드맵 · 타임라인 데이터
js/resources.js   📖 교육자료 — 전집 12개 영역·사공방 정리·로드맵 표·비서실 메모·공부법 정리 원문(6편)·notes 글(한능검·EBS 초등)
js/store.js       Firestore 연결 / 이 기기 저장 / 저장 함수
js/app.js         화면 그리기, 카드 상태 배지 순환, 추가·수정·삭제, 그래프, 타임라인, 인쇄·A4 PDF
vendor/           html2canvas 1.4.1 · jsPDF 2.5.2 (PDF 만들 때만 불러옴)
assets/edu/       로드맵 표 이미지(원본 png + 목록용 썸네일 jpg)
tools/            검증 스크립트(390×844 Playwright), Firestore 정리·복구 스크립트
```

## 검증

```bash
python3 tools/test-board.py                       # 로컬(http://127.0.0.1:8899)
python3 tools/test-board.py https://byul1x4-cyber.github.io/study-board/   # 라이브
python3 tools/verify-res-local.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-resources.png   # 📖 교육자료 포함 전체
python3 tools/verify-edu-method.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-edu-method.png   # 📚 공부법 정리 카드·PDF·원문 6섹션
python3 tools/verify-hanneung.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/hanneung-live.png   # 🏛️ 한능검 글(일정 표·3섹션·링크 6개·콘솔 0)
python3 tools/verify-ebs.py https://byul1x4-cyber.github.io/study-board/ /workspace/work/study-board-ebs.png        # 📺 EBS 초등 글(3섹션·링크 3개·콘솔 0)
```
