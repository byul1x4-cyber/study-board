/* 초기 데이터 — 2026-12-04 사공방 기본 + 기타 실제 내용만 (샘플 없음) */
window.SEED_BOOKS = [
  /* 👦 민국 (초1) */
  { id: 'mg-01', kid: 'minguk', subject: 'math',    track: 'base', status: 'doing',
    title: '디딤돌 기본+응용 2-2', stage: '초1·2학기', memo: '과외 진행 중' },
  { id: 'mg-02', kid: 'minguk', subject: 'english', track: 'base', status: 'doing',
    title: 'ORT 읽기', stage: '초1·2학기', memo: '파닉스·사이트워드 다음 단계' },
  { id: 'mg-03', kid: 'minguk', subject: 'math',    track: 'base', status: 'waiting',
    title: '최상위S 1-2', stage: '초1·2학기', memo: '과외 예정' },
  { id: 'mg-04', kid: 'minguk', subject: 'math',    track: 'side', status: 'waiting',
    title: 'EBS 만점왕 연산 3단계 (2-1)', stage: '겨울방학', memo: '집에서 하루 5~10분' },
  { id: 'mg-05', kid: 'minguk', subject: 'math',    track: 'side', status: 'waiting',
    title: 'EBS 만점왕 수학 3-1', stage: '겨울방학', memo: '가벼운 선행' },
  { id: 'mg-06', kid: 'minguk', subject: 'english', track: 'base', status: 'waiting',
    title: '리딩앤 빅캣', stage: '초1·2학기', memo: '' },
  { id: 'mg-07', kid: 'minguk', subject: 'korean',  track: 'base', status: 'waiting',
    title: '바빠독해', stage: '초1·2학기', memo: '낭독 + 요약' },
  { id: 'mg-08', kid: 'minguk', subject: 'korean',  track: 'base', status: 'waiting',
    title: '오르다 언어사고력 / 작은철학자', stage: '초1·2학기', memo: '' },
  { id: 'mg-09', kid: 'minguk', subject: 'korean',  track: 'base', status: 'waiting',
    title: '키출판사 한자·사자성어·받아쓰기', stage: '초1·2학기', memo: '' },
  { id: 'mg-10', kid: 'minguk', subject: 'math',    track: 'base', status: 'waiting',
    title: '수학탐구반(수탐) · 왕수학', stage: '초1·2학기', memo: '사공방 수업' },
  { id: 'mg-11', kid: 'minguk', subject: 'korean',  track: 'base', status: 'doing',
    title: '자이스토리 국어', stage: '초1·2학기', memo: '매일 루틴 — 자이스토리 + 국어책 소리내어 읽기' },

  /* 👶 이준 (5세) */
  { id: 'ij-01', kid: 'ijoon', subject: 'math',    track: 'base', status: 'waiting',
    title: '매쓰파워빌더스(매파빌) + 원장님 강의', stage: '유아 5~6세', memo: '' },
  { id: 'ij-02', kid: 'ijoon', subject: 'math',    track: 'base', status: 'waiting',
    title: '팩토슐레', stage: '유아 5~6세', memo: '' },
  { id: 'ij-03', kid: 'ijoon', subject: 'english', track: 'base', status: 'waiting',
    title: '토도영어', stage: '유아 5~6세', memo: '소리노출 다음 단계' },
  { id: 'ij-04', kid: 'ijoon', subject: 'english', track: 'base', status: 'waiting',
    title: '샤인온 1~3 / 스플래쉬', stage: '유아 5~6세', memo: '코스북' },
  { id: 'ij-05', kid: 'ijoon', subject: 'korean',  track: 'base', status: 'waiting',
    title: '아신나 한글 · 똑똑한 유아독해', stage: '유아 5~6세', memo: '' },
  { id: 'ij-06', kid: 'ijoon', subject: 'korean',  track: 'base', status: 'waiting',
    title: '새알한자 · 상상의집 속담 보드게임', stage: '유아 5~6세', memo: '' }
];

/* 🗓️ 시기별 타임라인 — 2026.12 기준 로드맵을 시간순으로 편 것 (아이 속도에 따라 조정) */
window.TIMELINE = {
  minguk: [
    { when: '2026.12', label: '초1 · 2학기', now: true,
      base: '수탐 · 왕수학 (사공방) / 디딤돌 기응 2-2 (과외)',
      side: 'EBS 만점왕 연산 2-1 단계',
      eng: 'ORT 읽기 · 리딩앤 빅캣',
      kor: '바빠독해 · 키출판사 한자·받아쓰기' },
    { when: '2027.01~02', label: '겨울방학',
      base: '디딤돌 기응 3-1 · 최상위S 1-2 마무리',
      side: 'EBS 만점왕 연산 3단계 · 만점왕 수학 3-1',
      eng: '리딩앤 빅캣 · 기초 독해 시작',
      kor: '오르다 언어사고력 → 작은철학자' },
    { when: '2027.03~06', label: '초2 · 1학기',
      base: '왕수학 실력 · 최상위S 2-1',
      side: '만점왕 연산 다음 단계',
      eng: '기초 독해 (리딩튜터 · 리딩바이트)',
      kor: '바빠독해 낭독+요약' },
    { when: '2027.07~08', label: '여름방학',
      base: '최상위S 2-1 마무리 · 2-2 예습',
      side: '만점왕 수학 다음 학기 예습',
      eng: '리딩튜터 · 리딩바이트 이어서',
      kor: '키출판사 사자성어' },
    { when: '2027.09~12', label: '초2 · 2학기',
      base: '최상위S 2-2 · 왕수학 최상위',
      side: '만점왕 기본서 계속',
      eng: '리딩바이트 · 화상영어 준비',
      kor: '초등문해력 엄마의 비밀' },
    { when: '2028~', label: '초3 이후',
      base: '멱수(대수·기하) · 최상위S/최상위 · 에이급/블랙라벨',
      side: '중등 연계 선행',
      eng: '능률 화상영어 · 샤인온 4~6 · 미국교과서 읽는 리딩',
      kor: '오디세이(쓰기) · 초능력 어휘' }
  ],
  ijoon: [
    { when: '지금~6세', label: '유아 5~6세', now: true,
      base: '매쓰파워빌더스(매파빌) + 원장님 강의 · 팩토슐레',
      side: '',
      eng: '토도영어 · 마더구스·페파피그 소리노출',
      kor: '아신나 한글 · 새알한자 · 속담 보드게임' },
    { when: '7세', label: '예비초',
      base: '팩토슐레 심화 · 핀란드수학(7세) · 오르다/수큐브 교구',
      side: '',
      eng: '샤인온 1~3 / 스플래쉬 코스북',
      kor: '똑똑한 유아독해 · 우리말표현력' },
    { when: '초1 이후', label: '초등 입학',
      base: '수탐 · 왕수학 (민국이 라인 합류)',
      side: '만점왕 연산·기본서',
      eng: 'ORT · 리딩앤 빅캣',
      kor: '바빠독해 · 키출판사 한자' }
  ]
};

/* 🗺️ 로드맵 — 사공방 기본 뼈대 + 기타 (2026.12 기준 표 그대로) */
window.ROADMAP = {
  minguk: {
    name: '👦 민국', tag: '초1~2 · 진행 중',
    rows: [
      { subject: '🔢 수학', base: '수학탐구반(수탐) · 왕수학 기본/실력 · (과외) 디딤돌 기응 2-2 → 3-1 · 최상위S 1-2',
        side: 'EBS 만점왕 연산 2-1 → 쭉쭉 빼기 · EBS 만점왕 수학 3-1' },
      { subject: '🔤 영어', base: '파닉스·사이트워드 → ORT · 리딩앤 빅캣 · 기초 독해(리딩튜터/리딩바이트)', side: '' },
      { subject: '📖 국어', base: '오르다 언어사고력 → 작은철학자 · 바빠독해(낭독+요약) · 키출판사 한자·사자성어·받아쓰기', side: '' },
      { subject: '➡️ 초3+', base: '멱수(대수·기하) · 최상위S/최상위 · 에이급/블랙라벨 / 능률 화상영어 · 샤인온 4~6 / 초등문해력 엄마의 비밀 · 오디세이', side: '' }
    ]
  },
  ijoon: {
    name: '👶 이준', tag: '유아 5~7세',
    rows: [
      { subject: '🔢 수학', base: '매쓰파워빌더스(매파빌) + 원장님 강의 · 팩토슐레 · 오르다/수큐브·EDX 교구 · 핀란드수학(7세)', side: '' },
      { subject: '🔤 영어', base: '마더구스·페파피그·컬러블럭스(소리노출) → 토도영어 · 코스북 샤인온 1~3 / 스플래쉬', side: '' },
      { subject: '📖 국어', base: '그림책·말놀이 · 아신나 한글 · 새알한자/보보한자 · 상상의집 속담 보드게임 · 우리말표현력', side: '' }
    ]
  }
};
