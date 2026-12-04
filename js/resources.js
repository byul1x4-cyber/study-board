/* =========================================================
   📖 교육자료 — 2026-12-04
   A. 엄마표 전집·교재·보드게임 풀 리스트 (사용자가 보낸 원본 그대로 · 요약 없음)
   B. 사월이네공부방 과목별 정리 (2026-12-04 조사본)
   ========================================================= */
window.RESOURCES = {
  updated: '2026-12-04',

  /* ---------- A. 엄마표 전집·교재·보드게임 풀 리스트 ---------- */
  categories: [
    {
      id: 'math', icon: '🔢', name: '수학',
      groups: [
        { label: '돌잡이 → 빅키즈', steps: [
          { id: 'm-doljabi', name: '돌잡이' },
          { id: 'm-bigkids', name: '빅키즈' }
        ] },
        { steps: [{ id: 'm-suddok', name: '수똑똑수학동화(4-8세)' }] },
        { steps: [{ id: 'm-eundeum', name: '으뜸개념수학(8-13)' }] },
        { steps: [{ id: 'm-wang', name: '왕수학' }] }
      ]
    },
    {
      id: 'nature', icon: '🌿', name: '자연 / 백과',
      groups: [
        { label: '자연이랑 → 알사과(겨자씨)', steps: [
          { id: 'n-jayeonirang', name: '자연이랑' },
          { id: 'n-alsagwa', name: '알사과(겨자씨)' }
        ] },
        { label: '오르다첫발견 → 아틀라스백과(6세-)', steps: [
          { id: 'n-orda-first', name: '오르다첫발견' },
          { id: 'n-atlas', name: '아틀라스백과(6세-)' }
        ] },
        { steps: [{ id: 'n-human-science', name: '휴먼어린이 나의 첫 과학책' }] }
      ]
    },
    {
      id: 'english', icon: '🔤', name: '영어 (리딩 / 전집)',
      groups: [
        { steps: [{ id: 'e-pictory', name: '픽토리 118종' }] },
        { steps: [{ id: 'e-wise', name: '와이즈픽처북 81권' }] },
        { steps: [{ id: 'e-babyword', name: '베이비워드월드' }] },
        { steps: [{ id: 'e-wordworld', name: '워드월드벨프' }] },
        { steps: [{ id: 'e-ort-reading', name: 'ORT' }] },
        { steps: [{ id: 'e-runrun', name: '런런 옥스퍼드 4학년까지 가능' }] }
      ]
    },
    {
      id: 'course', icon: '🎒', name: '영유교재 (영유코스북)',
      groups: [
        { steps: [{ id: 'c-shineon', name: '옥스포드 샤인온' }] },
        { steps: [{ id: 'c-palette', name: '러닝파레트' }] },
        { steps: [{ id: 'c-ort', name: 'ORT' }] },
        { steps: [{ id: 'c-readyourself', name: 'read it yourself' }] },
        { steps: [{ id: 'c-splash', name: '스플래쉬' }] }
      ]
    },
    {
      id: 'phonics', icon: '🔡', name: '파닉스',
      groups: [
        { steps: [{ id: 'p-hero', name: '파닉스히어로' }] },
        { steps: [{ id: 'p-block', name: '파닉스블럭' }] }
      ]
    },
    {
      id: 'society', icon: '🏛️', name: '사회 · 한국사',
      groups: [
        { steps: [{ id: 's-hangeoreum', name: '한걸음 사회탐방' }] },
        { steps: [{ id: 's-toktok', name: '웅진똑똑똑 사회(6세-)' }] },
        { steps: [{ id: 's-scholastic', name: '스콜라 꼬마지식인 지식그림책(7세-)' }] },
        { label: '인물그림책', steps: [
          { id: 's-inmul-biryongso', name: '비룡소 새싹인물전' },
          { id: 's-inmul-dearpeople', name: '웅진디어피플' },
          { id: 's-inmul-littlepeople', name: '달리 리틀피플 빅 드림즈' },
          { id: 's-inmul-greatpeople', name: '그레이트피플' }
        ] },
        { label: '나의첫 역사책 → 누리한국사 → 재미만만 한국사(7세)', steps: [
          { id: 's-my-history', name: '나의첫 역사책' },
          { id: 's-nuri', name: '누리한국사' },
          { id: 's-jaemi-history', name: '재미만만 한국사(7세)' }
        ] },
        { steps: [{ id: 's-gaja', name: '가자가자한국사' }] },
        { steps: [{ id: 's-unesco', name: '빛나는 유네스코 우리유산' }] },
        { steps: [{ id: 's-museum', name: '어린이박물관시리즈' }] },
        { label: '계림북스 그림으로보는', steps: [
          { id: 's-gy-korea', name: '그림으로보는 한국사' },
          { id: 's-gy-world', name: '그림으로보는 세계사' },
          { id: 's-gy-bible', name: '그림으로보는 성경' },
          { id: 's-gy-samgukyusa', name: '그림으로보는 삼국유사' },
          { id: 's-gy-grosin', name: '그림으로보는 그로신' },
          { id: 's-gy-samgukji', name: '그림으로보는 삼국지' },
          { id: 's-gy-samguksagi', name: '그림으로보는 삼국사기' },
          { id: 's-gy-aesop', name: '그림으로보는 이솝이야기' },
          { id: 's-gy-talmud', name: '그림으로보는 탈무드' }
        ] }
      ]
    },
    {
      id: 'worldgeo', icon: '🌍', name: '세계지리 · 세계문화',
      groups: [
        { steps: [{ id: 'w-perfect-geo', name: '퍼펙트세계지리' }] },
        { steps: [{ id: 'w-first-worldhistory', name: '나의 첫 세계사' }] },
        { steps: [{ id: 'w-wowworld', name: '와우월드 좋은친구' }] }
      ]
    },
    {
      id: 'myth', icon: '🏺', name: '신화 · 고전 · 전래동화',
      groups: [
        { steps: [{ id: 'y-aesop-talmud', name: '이솝우화 탈무드' }] },
        { label: '그리스로마신화 · 한권으로 읽는 그로신 → 아이세움 그로신 → 재미만만 그로신 / 웅진재미만만', steps: [
          { id: 'y-grosin-one', name: '한권으로 읽는 그로신' },
          { id: 'y-grosin-iseum', name: '아이세움 그로신' },
          { id: 'y-grosin-jaemi', name: '재미만만 그로신 / 웅진재미만만' }
        ] },
        { label: '전래동화 · 발밤듣기 → 재미만만고전(7세)', steps: [
          { id: 'y-folk-bal', name: '발밤듣기' },
          { id: 'y-folk-jaemi', name: '재미만만고전(7세)' }
        ] }
      ]
    },
    {
      id: 'hanjacoding', icon: '🈶', name: '한자 · 코딩',
      groups: [
        { label: '한자', steps: [{ id: 'h-saeal', name: '새알한자' }] },
        { label: '코딩', steps: [
          { id: 'h-jinibot', name: '다즐 지니봇' },
          { id: 'h-codingbook', name: '웅진코딩그림책' }
        ] }
      ]
    },
    {
      id: 'science', icon: '🔬', name: '과학',
      groups: [
        { steps: [{ id: 'k-moola', name: '물아저씨 과학그림책' }] },
        { steps: [{ id: 'k-schoolbus', name: '신기한 스쿨버스' }] },
        { label: '과학공룡 → 겨자씨 과학동화(차니맘) 알사과', steps: [
          { id: 'k-gongryong', name: '과학공룡' },
          { id: 'k-gyeojassi', name: '겨자씨 과학동화(차니맘) 알사과' }
        ] },
        { steps: [{ id: 'k-hwangwoo', name: '황우 똑소리 과학' }] }
      ]
    },
    {
      id: 'creative', icon: '🎨', name: '창작 · 사고력',
      groups: [
        { label: '창작', steps: [{ id: 'v-sagak', name: '사각사각' }] },
        { steps: [{ id: 'v-eq', name: 'EQ의 천재들' }] },
        { steps: [{ id: 'v-philosopher', name: '오르다 작은철학자' }] }
      ]
    },
    {
      id: 'boardgame', icon: '🎲', name: '보드게임',
      groups: [
        { steps: [{ id: 'g-halligalli', name: '할리갈리' }] },
        { steps: [{ id: 'g-ticket', name: '티켓투라이드' }] },
        { steps: [{ id: 'g-rushhour', name: '러시아워' }] }
      ]
    }
  ],

  /* ---------- B. 사월이네공부방 과목별 정리 (2026-12-04 조사본) ---------- */
  library: [
    {
      id: 'l-sci-roadmap', kind: 'roadmap', icon: '🔬',
      title: '과학 로드맵', sub: '22년 개정 · 스텝 원장님 공지',
      rows: [
        { k: '초1·2', v: '통합교과(바생·슬생·즐생) — 감각 기르기·다양한 과학 분야 독서(\u2018환경\u2019·\u2018미래\u2019)·뉴스 보며 가족 토론·논리/창의 글쓰기' },
        { k: '초3·4', v: '과목 분리 → 생명과학 비중↑' },
        { k: '초5·6', v: '물리 등 추상 개념↑ + \u2018과학과 사회\u2019 신설' },
        { k: '중~고등', v: '고1 통합과학1의 70%가 중학교 과학(내신 5등급제)' },
        { k: '주요 추천', v: '오투 과학 / 과학탐구반(별도 카페) / 궤도의 엉뚱한 과학책 / 원소·주기율표 / 생활밀접형 과학도서 / 열 단어 과학 캔디' }
      ],
      links: [{ label: '원문 카페 글', url: 'https://cafe.naver.com/f-e/cafes/29889919/articles/56396' }]
    },
    {
      id: 'l-society', kind: 'subject', icon: '🌍',
      title: '사회 · 한국사 라인업',
      rows: [
        { k: '유아·초저', v: '웅진 똑똑똑 사회그림책 / 하이파이브 사회정서 / 열 단어 한국사 라면' },
        { k: '초등 핵심', v: '키출판사 독해가 먼저다(한국사·사회·과학) / 세상에서 가장 재미있는 수학·과학·세계사 / K탐정의 척척척 대한민국 / 똑똑한 사회 문해력' },
        { k: '사전·토론·역사', v: '비아북 초등 사회 사전시리즈 + 답사노트 / 초등한국사·세계사·사회사전 / 뭉치 뉴사회토론왕 / 카페 \u2018우리나라 역사탐방\u2019 게시판' }
      ]
    },
    {
      id: 'l-korean', kind: 'subject', icon: '📖',
      title: '국어 라인업', sub: '유니 20 서울 님 정리 글 기반',
      rows: [
        { k: '교재', v: '키출판사(한자·사자성어/고사성어·받아쓰기) / 맞춤법 일력 / 상상의 집 속담 보드게임 / 바빠독해 / 문해력 스터디 / 선넘는 문해력 교과서 / 국어나라(체언도시·용언도시) / 오르다 언어사고력·작은철학자 / 초등문해력을 키우는 엄마의 비밀1 / 오디세이 / 초능력 어휘 / 집콕 어휘력 챌린지' }
      ],
      links: [
        { label: '원문 1', url: 'https://cafe.naver.com/f-e/cafes/29889919/articles/62403' },
        { label: '원문 2', url: 'https://cafe.naver.com/f-e/cafes/29889919/articles/59143' }
      ]
    },
    {
      id: 'l-english', kind: 'roadmap', icon: '🔤',
      title: '영어 4단계', sub: '카페지기 사월 글',
      rows: [
        { k: '1단계', v: '소리노출(마더구스·페파피그·컬러블럭스)' },
        { k: '2단계', v: '학습(5세~, 토도영어·샤인온 1~3·스플래쉬)' },
        { k: '3단계', v: '읽기(파닉스·기초 독해·리딩앤 빅캣·ORT)' },
        { k: '4단계', v: '화상영어(초2~, 능률 신문 수업·일기·샤인온 4~6)' }
      ],
      links: [{ label: '원문 카페 글', url: 'https://cafe.naver.com/f-e/cafes/29889919/articles/57868' }]
    },
    {
      id: 'l-math', kind: 'subject', icon: '🔢',
      title: '수학 (사공방 기본 + @ynkkang 참고)',
      rows: [
        { k: '사공방', v: '유아(첫놀이수학·오르다·팩토슐레·매파빌) → 초등(수탐반·왕수학·자이스토리·올림수학)' },
        { k: '@ynkkang', v: '초등연산은 만점왕연산 한 권 2개월 컷 / 민국 3권 병렬(기응2-2 마무리 → 최상위S 1-2 + 만점왕 3-1 + 만점왕 연산 2-1)' }
      ]
    }
  ],

  /* ---------- C. 로드맵 표 이미지 (2026-12-04 비서실에 넣은 표 그대로) ---------- */
  roadmaps: [
    { id: 'rm-workbooks', icon: '📚',
      title: '사월이네+곁다리 전과목 문제집 총정리',
      sub: '수학·영어·국어 × 유아(이준)·초1~2(민국)·초3+ 한 장',
      thumb: 'assets/edu/workbooks-master-thumb.jpg', src: 'assets/edu/workbooks-master.png', ratio: '760 / 558' },
    { id: 'rm-minguk', icon: '👦',
      title: '민국이 수학·학습 로드맵',
      sub: '2026.12 ~ 2027.12 · 초1 → 초2 (사공방 기본 + 곁다리)',
      thumb: 'assets/edu/minguk-roadmap-thumb.jpg', src: 'assets/edu/minguk-roadmap.png', ratio: '760 / 537' },
    { id: 'rm-ijoon', icon: '👶',
      title: '이준이 사공방 로드맵',
      sub: '2021년생 · 5세 → 7세 · 교구·소리노출 중심',
      thumb: 'assets/edu/ijoon-roadmap-thumb.jpg', src: 'assets/edu/ijoon-roadmap.png', ratio: '760 / 438' },
    { id: 'rm-yk2a', icon: '📊',
      title: '@ynkkang 2호 로드맵 ①',
      sub: '초2~5 진도 · 첫 줄 원칙 ‘초등연산은 만점왕연산 한 권 2개월’',
      thumb: 'assets/edu/ynkkang-2nd-1.png', src: 'assets/edu/ynkkang-2nd-1.png', ratio: '663 / 318' },
    { id: 'rm-yk2b', icon: '📊',
      title: '@ynkkang 2호 로드맵 ②',
      sub: '2027~2028 · 초4~5 (6권 병렬 구간)',
      thumb: 'assets/edu/ynkkang-2nd-2.png', src: 'assets/edu/ynkkang-2nd-2.png', ratio: '680 / 339' },
    { id: 'rm-yk1', icon: '📊',
      title: '@ynkkang 1호 로드맵',
      sub: '초5~중1 진도 (중1 병렬)',
      thumb: 'assets/edu/ynkkang-1st.png', src: 'assets/edu/ynkkang-1st.png', ratio: '636 / 383' },
    { id: 'rm-science', icon: '🔬',
      title: '사공방 과학 로드맵 원문',
      sub: '22년 개정 · 초등학교 시기의 과학 (감각·독서·뉴스토론·과학적 사고)',
      thumb: 'assets/edu/science-roadmap-thumb.jpg', src: 'assets/edu/science-roadmap.png', ratio: '760 / 393' }
  ],

  /* ---------- D. 비서실 루틴·메모 (2026-12-04 비서실 교육 탭) ---------- */
  memos: [
    { id: 'mm-minguk', icon: '📌', title: '민국이 루틴 (초1)',
      sub: '비서실 👦 민국 교육 탭',
      rows: [
        { k: '🏃 운동', v: '태권도 주3 · 수영 주2 · 하키 주1 · 방과후 축구 주1 · 체스' },
        { k: '📐 수학', v: '기응2-2 마무리 → 최상위S 1-2 · 만점왕 3-1 · 만점왕연산 2-1 (3권 병렬)' },
        { k: '📖 영어·국어', v: 'ORT 책 읽기 · 국어 문제집 · 독서' },
        { k: '🎨 예체능', v: '자라다 미술학원 · 음악 시작 전' }
      ] },
    { id: 'mm-minguk-week', icon: '🗓️', title: '민국이 요일 시간표',
      sub: '2026-12 기준',
      rows: [
        { k: '하키', v: '주중 18시 · 일요일 10시' },
        { k: '태권도', v: '화 · 목' },
        { k: '수학 방문수업', v: '수요일 · 토 14시' },
        { k: '영어 · 체스', v: '목요일' },
        { k: '수영', v: '토 10:30 · 11:30' }
      ] },
    { id: 'mm-ijoon', icon: '📌', title: '이준이 기본 방향 (2021년생 · 5세)',
      sub: '비서실 👶 이준 교육 탭',
      rows: [
        { k: '수학', v: '매파빌 + 원장님 강의 · 팩토슐레 · 오르다/수큐브 교구 (무리한 선행 X)' },
        { k: '영어', v: '마더구스·페파피그 소리노출 → 토도영어 → 샤인온 1~3 코스북' },
        { k: '국어', v: '그림책·한글 말놀이 · 새알한자/속담 · 똑똑한 유아독해 · 우리말표현력' }
      ] },
    { id: 'mm-ynkkang', icon: '📊', title: '@ynkkang 핵심 메모',
      sub: '로드맵 최신판 블로그 본문',
      rows: [
        { k: '원칙', v: '초등연산은 만점왕연산 한 권 2개월 컷' },
        { k: '2호(초3)', v: '6권 동시 병렬 — 점프왕최상위 4-2 · 최상위쎈 5-1 · 6-2 기유 · 기적특강 입체도형 · 수능까지 이어지는 수학 · 중1 정수와 유리수' },
        { k: '1호(초5)', v: '중1-2 개념+유형 · 중1-1 고쟁이 · 초5·6 심화 오답 병렬' },
        { k: '메모', v: '서브 문제집이 폭발적으로 늘어 5·6학년 교과 속도가 느려졌고 고쟁이도 하루 1쪽씩 늘어져서 스텝3은 뺐다' }
      ],
      links: [{ label: '2호 최신 로드맵 글', url: 'https://m.blog.naver.com/PostView.naver?blogId=innis1212&logNo=224503874565' }] }
  ]
};
