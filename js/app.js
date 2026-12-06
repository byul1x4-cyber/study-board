/* ===== 우리집 교육 보드 — 화면 ===== */
(function () {
  'use strict';

  var KID = {
    minguk: { label: '민국', icon: '👦', age: '초1' },
    ijoon:  { label: '이준', icon: '👶', age: '5세' }
  };
  var SUBJ = {
    math:    { label: '수학', icon: '🔢' },
    english: { label: '영어', icon: '🔤' },
    korean:  { label: '국어', icon: '📖' },
    etc:     { label: '기타/교구', icon: '🎨' }
  };
  var STAT = {
    doing:   { label: '하는 중', icon: '🟢' },
    waiting: { label: '책장 대기', icon: '🟡' },
    done:    { label: '완료', icon: '✅' }
  };
  var TRACK = { base: '사공방 기본', side: '사공방 기타' };
  var RES = window.RESOURCES || { categories: [], library: [], roadmaps: [], memos: [], methods: [], notes: [] };
  var RES_STATE = { '': { label: '미체크', icon: '' }, own: { label: '📚 보유', icon: '📚' }, done: { label: '✅ 완료', icon: '✅' } };

  var ui = { view: 'books', kid: 'minguk', subject: 'all', status: 'all', res: 'all', q: '', resMode: false };
  var books = [];
  var editingId = null;
  var deletingId = null;
  var deletingKind = 'book';
  var toastTimer = null;

  var $ = function (id) { return document.getElementById(id); };
  var main = $('main');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 1800);
  }

  /* ---------- 데이터 ---------- */
  function inKid(b) { return b.kid === ui.kid; }
  function inSubject(b) { return ui.subject === 'all' || b.subject === ui.subject; }
  function scope() { return books.filter(function (b) { return inKid(b) && inSubject(b); }); }
  function visible() {
    var order = { doing: 0, waiting: 1, done: 2 };
    return scope()
      .filter(function (b) { return ui.status === 'all' || b.status === ui.status; })
      .sort(function (a, b) {
        var d = (order[a.status] || 0) - (order[b.status] || 0);
        if (d) return d;
        var k = String(a.kid).localeCompare(String(b.kid));
        if (k) return k;
        return (a.order || 0) - (b.order || 0);
      });
  }
  function counts(list) {
    var c = { total: list.length, doing: 0, waiting: 0, done: 0 };
    list.forEach(function (b) { if (c[b.status] != null) c[b.status]++; });
    return c;
  }

  /* ---------- 문제집 탭 ---------- */
  function renderBooks() {
    var sc = scope();
    var c = counts(sc);
    var html = '';

    html += '<div class="filters">';
    html += '<div class="chips" id="subjectChips">';
    html += chip('all', '전체', ui.subject === 'all');
    ['math', 'english', 'korean', 'etc'].forEach(function (k) {
      html += chip(k, SUBJ[k].icon + ' ' + SUBJ[k].label, ui.subject === k);
    });
    html += '</div>';
    html += '<div class="statrow" id="statusChips">';
    html += '<button data-status="all" class="' + (ui.status === 'all' ? 'on' : '') + '"><b>' + c.total + '</b>전체</button>';
    html += '<button data-status="doing" class="s-doing ' + (ui.status === 'doing' ? 'on' : '') + '"><b>' + c.doing + '</b>하는 중</button>';
    html += '<button data-status="waiting" class="s-waiting ' + (ui.status === 'waiting' ? 'on' : '') + '"><b>' + c.waiting + '</b>책장 대기</button>';
    html += '<button data-status="done" class="s-done ' + (ui.status === 'done' ? 'on' : '') + '"><b>' + c.done + '</b>완료</button>';
    html += '</div>';
    html += '</div>';

    var list = visible();
    html += '<div class="list">';
    if (!list.length) {
      html += '<div class="empty">조건에 맞는 문제집이 없어요.<br>과목·상태 필터를 풀거나 <b>+ 책 추가</b>로 넣어 주세요.</div>';
    } else {
      list.forEach(function (b) { html += cardHtml(b); });
    }
    html += '</div>';
    main.innerHTML = html;
  }
  function chip(v, label, on) {
    return '<button data-subject="' + v + '" class="' + (on ? 'on' : '') + '">' + label + '</button>';
  }
  function cardHtml(b) {
    var s = STAT[b.status] || STAT.waiting;
    var sj = SUBJ[b.subject] || SUBJ.etc;
    var meta = [];
    meta.push(sj.icon + ' ' + sj.label);
    meta.push(TRACK[b.track] || TRACK.base);
    if (b.stage) meta.push(b.stage);
    return '' +
      '<article class="card ' + esc(b.status) + '" data-id="' + esc(b.id) + '">' +
        '<div class="card-top">' +
          '<h3>' + esc(b.title) + '</h3>' +
          '<button class="badge ' + esc(b.status) + '" data-act="cycle" data-id="' + esc(b.id) + '" ' +
            'aria-label="상태 바꾸기 — 누를 때마다 하는 중, 책장 대기, 완료 순서로 바뀝니다" ' +
            'title="누르면 상태가 바뀌어요">' + s.icon + ' ' + s.label + '</button>' +
        '</div>' +
        '<div class="card-sub">' +
          '<p class="meta">' + meta.filter(Boolean).map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</p>' +
          '<div class="card-acts">' +
            '<button data-act="edit" data-id="' + esc(b.id) + '" aria-label="' + esc(b.title) + ' 수정" title="수정">✏️</button>' +
            '<button data-act="del" data-id="' + esc(b.id) + '" class="del" aria-label="' + esc(b.title) + ' 삭제" title="삭제">🗑️</button>' +
          '</div>' +
        '</div>' +
        (b.memo ? '<p class="memo">' + esc(b.memo) + '</p>' : '') +
      '</article>';
  }
  /* 카드 안 상태 배지 — 누를 때마다 하는 중 → 책장 대기 → 완료 → 하는 중 */
  var CYCLE = { doing: 'waiting', waiting: 'done', done: 'doing' };

  /* ---------- 📖 교육자료 탭 ---------- */
  function nrm(s) { if (!s) return ''; try { return String(s).toLowerCase().replace(/\s+/g, ''); } catch (e) { return ''; } }
  function resChecks() { return BoardStore.getResources() || {}; }

  /* ---------- 사용자가 추가·수정한 교육자료 ---------- */
  var resClosed = {};
  function custRes() { return (BoardStore.getCustomResources && BoardStore.getCustomResources()) || []; }
  function custCats() { return (BoardStore.getCustomCategories && BoardStore.getCustomCategories()) || []; }
  function custPosts() { return (BoardStore.getCustomPosts && BoardStore.getCustomPosts()) || []; }
  function editsMap() { return (BoardStore.getEdits && BoardStore.getEdits()) || {}; }
  function itemName(it) {
    var e = editsMap()[it.id];
    return (e && e.name) ? e.name : (it.name || '');
  }
  function hasSome(arr, fn) {
    for (var i = 0; i < arr.length; i++) if (fn(arr[i])) return true;
    return false;
  }
  function allCats() {
    var out = (RES.categories || []).slice();
    custCats().forEach(function (cc) {
      if (!hasSome(out, function (c) { return c.id === cc.id; })) {
        out.push({ id: cc.id, icon: cc.icon || '📎', name: cc.name, groups: [] });
      }
    });
    custRes().forEach(function (it) {
      if (!hasSome(out, function (c) { return c.id === it.cat; })) {
        out.push({ id: it.cat, icon: '📎', name: '내가 추가', groups: [] });
      }
    });
    return out;
  }
  function custOfCat(id) {
    return custRes().filter(function (x) { return x.cat === id; })
      .sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  }
  function findCust(id) {
    var out = null;
    custRes().forEach(function (x) { if (x.id === id) out = x; });
    return out;
  }

  function resItems() {
    var out = [];
    allCats().forEach(function (c) {
      (c.groups || []).forEach(function (g) {
        (g.steps || []).forEach(function (s) { out.push({ it: s, cat: c, group: g }); });
      });
      custOfCat(c.id).forEach(function (it) { out.push({ it: it, cat: c, group: null, custom: true }); });
    });
    return out;
  }
  function resFind(list, id) {
    list = list || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function resBlock(id) { return resFind(RES.library, id); }
  function resMemo(id) { return resFind(RES.memos, id); }
  function resMap(id) { return resFind(RES.roadmaps, id); }
  function resMethod(id) { return resFind(RES.methods, id); }
  function resNote(id) { return resFind(RES.notes, id); }
  function resCounts() {
    var rc = resChecks();
    var all = { total: 0, own: 0, done: 0 };
    var per = {};
    resItems().forEach(function (x) {
      var st = rc[x.it.id];
      all.total++;
      if (st === 'own') all.own++; else if (st === 'done') all.done++;
      var p = per[x.cat.id] || (per[x.cat.id] = { total: 0, own: 0, done: 0 });
      p.total++;
      if (st === 'own') p.own++; else if (st === 'done') p.done++;
    });
    return { all: all, per: per };
  }
  function resStatHtml() {
    var c = resCounts().all;
    var pct = c.total ? Math.round((c.own + c.done) / c.total * 100) : 0;
    return '<div class="resprog"><i style="width:' + pct + '%"></i></div>' +
      '<div class="resstatline"><b>' + c.total + '개</b> 중 ' +
        '<span class="own">📚 보유 ' + c.own + '</span>' +
        '<span class="done">✅ 완료 ' + c.done + '</span>' +
        '<span class="left">미체크 ' + (c.total - c.own - c.done) + '</span></div>';
  }
  function resPill(st) {
    var v = RES_STATE[st] ? st : '';
    return '<span class="rpil">' + RES_STATE[v].label + '</span>';
  }

  /* 목록 카드 — 누르면 글 페이지로 (기본 글 + 내가 쓴 글) */
  function baseEntries() {
    var c = resCounts().all;
    var done = c.own + c.done;
    var catN = allCats().length;
    var list = [
      { id: 'books', cats: ['books'], icon: '📚', title: '엄마표 전집 · 독서 풀 리스트',
        sub: catN + '개 영역 연령순 · 보유/완료 체크 가능', kind: 'books',
        badge: (done ? '✔ ' + done + '/' : '') + c.total + '개' },
      { id: 'method-gibang', cats: ['method'], icon: '📚', title: '지방아줌마 · 에이스준태 공부법 총정리',
        sub: 'A4 20쪽 PDF + ①~⑤편·초중등 수학 원문 전체', kind: 'method', ref: 'method-gibang' },
      { id: 'lib-sci-roadmap', cats: ['subject', 'roadmap'], icon: '🔬', title: '사공방 과학 로드맵 (22년 개정)',
        sub: '스텝 원장님 공지 · 초1~고등 방향', kind: 'lib', ref: 'l-sci-roadmap', imgs: ['rm-science'] },
      { id: 'lib-society', cats: ['subject'], icon: '🌍', title: '사공방 사회 · 한국사 라인업',
        sub: '유아 그림책 → 초등 독해·사전·토론', kind: 'lib', ref: 'l-society' },
      { id: 'lib-korean', cats: ['subject'], icon: '📖', title: '사공방 국어 라인업',
        sub: '유니 20 서울 님 정리 · 한자·어휘·독해', kind: 'lib', ref: 'l-korean' },
      { id: 'lib-english', cats: ['subject', 'roadmap'], icon: '🔤', title: '사공방 영어 4단계',
        sub: '카페지기 사월 · 소리노출 → 화상영어', kind: 'lib', ref: 'l-english' },
      { id: 'lib-math', cats: ['subject', 'roadmap'], icon: '🔢', title: '사공방 + @ynkkang 수학 로드맵',
        sub: '사공방 기본 + 민국 3권 병렬 계획', kind: 'lib', ref: 'l-math' },
      { id: 'kid-minguk', cats: ['roadmap'], icon: '👦', title: '민국 학습표',
        sub: '시간표 · 매일 루틴 · 로드맵', kind: 'kid', pin: true, imgs: ['rm-minguk'], memos: ['mm-minguk-daily'] },
      { id: 'kid-ijoon', cats: ['roadmap'], icon: '👶', title: '이준 학습표',
        sub: '시간표 · 기본 방향 · 로드맵', kind: 'kid', pin: true, imgs: ['rm-ijoon'], memos: ['mm-ijoon'] },
      { id: 'ynkkang', cats: ['roadmap'], icon: '📊', title: '@ynkkang 수학 로드맵 최신판 (12/4)',
        sub: '1호·2호 최신 표 3장 + 핵심 원칙', kind: 'kid', imgs: ['rm-yk2a', 'rm-yk2b', 'rm-yk1'], memos: ['mm-ynkkang'] },
      { id: 'workbooks', cats: ['roadmap'], icon: '📋', title: '전과목 문제집 총정리 표',
        sub: '수학·영어·국어 × 유아·초1~2·초3+', kind: 'kid', imgs: ['rm-workbooks'] }
    ];
    /* resources.js 의 notes 배열 — 글 한 편이 그대로 목록에 붙는다 (2026-12-05)
       사회·한국사 라인업 바로 밑에 놓는다 */
    var noteEntries = (RES.notes || []).map(function (n) {
      return {
        id: n.id, cats: n.cats || ['method'], icon: n.icon || '📝', tag: n.tag || '',
        title: n.title || '(제목 없음)', sub: n.sub || '', kind: 'note', ref: n.id
      };
    });
    if (noteEntries.length) {
      var at = -1;
      list.forEach(function (x, i) { if (x.id === 'lib-society') at = i; });
      list.splice.apply(list, [at + 1, 0].concat(noteEntries));
    }
    custPosts().forEach(function (p) {
      list.push({
        id: p.id, cats: [p.cat || 'memo'], icon: p.icon || '📝',
        title: p.title || '(제목 없음)', sub: p.sub || '내가 쓴 교육자료 글',
        kind: 'post', ref: p.id, body: p.body || ''
      });
    });
    return list;
  }
  /* 기본 글에 사용자가 고친 제목·부제·본문을 덮어쓴다 */
  function resEntries() {
    var list = baseEntries();
    var ed = editsMap();
    list.forEach(function (e) {
      if (e.kind === 'post') return;
      var o = ed[e.id];
      if (!o) return;
      if (o.title) e.title = o.title;
      if (o.subtitle) e.sub = o.subtitle;
      if (typeof o.body === 'string' && o.body.trim()) e.body = o.body;
      e.edited = true;
    });
    return list;
  }
  /* 기본 글의 텍스트 블록을 편집용 글자로 — 편집 시트 '본문'에 미리 채운다 (2026-12-04) */
  function blockText(b) {
    if (!b) return '';
    var lines = [((b.icon ? b.icon + ' ' : '') + (b.title || '')).trim()];
    (b.rows || []).forEach(function (r) { lines.push(r.k + ': ' + r.v); });
    (b.links || []).forEach(function (l) { lines.push('🔗 ' + l.label + ' ' + l.url); });
    return lines.join('\n');
  }
  function entrySeedText(e) {
    if (!e) return '';
    var base = null;
    baseEntries().forEach(function (x) { if (x.id === e.id) base = x; });
    base = base || e;
    var parts = [];
    if (base.kind === 'kid') {
      (base.memos || []).forEach(function (id) {
        var m = routineMemo(id);
        if (m) parts.push(blockText(m));
      });
    } else if (base.kind === 'lib') {
      var b = resBlock(base.ref);
      if (b) parts.push(blockText(b));
    }
    return parts.join('\n\n');
  }

  function resEntryHay(e, q) {
    if (!q) return true;
    var txt = [e.title, e.sub].join(' ');
    if (e.body) txt += ' ' + e.body;
    if (e.kind === 'books') {
      resItems().forEach(function (x) { txt += ' ' + x.it.name + ' ' + x.cat.name; });
    }
    if (e.kind === 'lib') {
      var b = resBlock(e.ref);
      if (b) txt += ' ' + [b.title, b.sub || '', (b.rows || []).map(function (r) { return r.k + ' ' + r.v; }).join(' ')].join(' ');
    }
    if (e.kind === 'note') {
      var nt = resNote(e.ref);
      if (nt) {
        txt += ' ' + [nt.title, nt.sub || '', nt.tag || '', nt.headline || ''].join(' ');
        (nt.sections || []).forEach(function (s) { txt += ' ' + (s.title || '') + ' ' + (s.sub || '') + ' ' + (s.body || ''); });
        (nt.links || []).forEach(function (l) { txt += ' ' + l.label; });
      }
    }
    if (e.kind === 'method') {
      var mm = resMethod(e.ref);
      if (mm) {
        txt += ' ' + [mm.title, mm.sub || '', mm.pdfTitle || '', mm.pdfNote || ''].join(' ');
        (mm.sections || []).forEach(function (s) { txt += ' ' + s.label + ' ' + s.title + ' ' + (s.body || ''); });
      }
    }
    if (e.kind === 'kid') {
      (e.imgs || []).forEach(function (id) { var m = resMap(id); if (m) txt += ' ' + m.title + ' ' + m.sub; });
      (e.memos || []).forEach(function (id) {
        var m = resMemo(id);
        if (m) txt += ' ' + [m.title, m.sub || '', (m.rows || []).map(function (r) { return r.k + ' ' + r.v; }).join(' ')].join(' ');
      });
      /* 🗓️ 시간표에 적힌 내용도 검색에 걸리게 */
      if (SCHED_KID[e.id]) {
        var sc = schedOf(SCHED_KID[e.id]);
        txt += ' 시간표 ' + String(sc.memo || '');
        schedRows(sc).forEach(function (r) { txt += ' ' + r[0] + ' ' + r[1]; });
      }
    }
    return nrm(txt).indexOf(q) >= 0;
  }

  function renderResources() {
    if (ui.detail) { renderResDetail(); return; }
    var chips = [['all', '전체'], ['books', '📚 전집·독서'], ['subject', '🏫 사공방 과목별'], ['method', '📝 공부법 정리'], ['roadmap', '🖼️ 로드맵 표'], ['memo', '📝 우리집 메모']];
    var h = '<div class="res-top">';
    h += '<div class="chips" id="resChips">';
    chips.forEach(function (c) {
      h += '<button data-rescat="' + c[0] + '" class="' + (ui.res === c[0] ? 'on' : '') + '">' + c[1] + '</button>';
    });
    h += '</div>';
    h += '<div class="res-tools">';
    h += '<div class="res-search"><span class="ico">🔍</span>' +
      '<input id="resSearch" type="search" inputmode="search" autocomplete="off" ' +
      'placeholder="전집·교재·로드맵 찾기" value="' + esc(ui.q) + '" aria-label="교육자료 검색">' +
      '<button type="button" id="resClear" class="clr"' + (ui.q ? '' : ' hidden') + '>✕</button></div>';
    h += '<button type="button" class="resaddpost" data-postadd="1">＋ 글 추가</button>';
    h += '</div>';
    h += '</div>';
    h += '<div id="resList">' + resListHtml() + '</div>';
    main.innerHTML = h;
  }

  function resListHtml() {
    var q = nrm(ui.q);
    var list = resEntries().filter(function (e) {
      if (ui.res !== 'all' && e.cats.indexOf(ui.res) < 0) return false;
      return resEntryHay(e, q);
    });
    /* 📌 고정한 글(민국·이준 로드맵 표 · 루틴)은 어느 탭에서든 맨 앞 1·2번째 */
    list = list.filter(function (e) { return e.pin; }).concat(list.filter(function (e) { return !e.pin; }));
    if (!list.length) {
      return '<div class="empty">‘' + esc(ui.q) + '’ 검색 결과가 없어요.<br>다른 낱말로 찾아보세요.</div>';
    }
    var h = '';
    if (q) h += '<p class="rhit">‘' + esc(ui.q) + '’ — ' + list.length + '곳에서 찾았어요</p>';
    h += '<div class="rlist">';
    list.forEach(function (e) {
      h += '<button type="button" class="rentry' + (e.pin ? ' pinned' : '') + '" data-resopen="' + esc(e.id) + '">' +
        '<span class="reicon">' + e.icon + '</span>' +
        '<span class="retext"><b>' + esc(e.title) + '</b><em>' + esc(e.sub) + '</em></span>' +
        (e.pin ? '<span class="repin">📌 고정</span>' : '') +
        (e.badge ? '<span class="rebadge">' + esc(e.badge) + '</span>' : '') +
        '<span class="rechev">›</span></button>';
    });
    h += '</div>';
    h += '<p class="rfoot">제목을 누르면 카페 글처럼 한 페이지로 열려요 · 체크는 폰·태블릿에 바로 저장돼요</p>';
    return h;
  }

  /* ---------- 🗓️ 주간 시간표 · ☀️ 루틴 (민국·이준 학습표) ---------- */
  var SCHED_KID = { 'kid-minguk': 'minguk', 'kid-ijoon': 'ijoon' };
  var ROUTINE_MEMO = { 'mm-minguk-daily': true, 'mm-ijoon': true };
  var SCHED_DAYS = [['mon', '월'], ['tue', '화'], ['wed', '수'], ['thu', '목'], ['fri', '금'], ['sat', '토'], ['sun', '일']];
  var SCHED_FID = { mon: 'sMon', tue: 'sTue', wed: 'sWed', thu: 'sThu', fri: 'sFri', sat: 'sSat', sun: 'sSun' };
  function schedOf(kid) {
    return (BoardStore.getSchedule && BoardStore.getSchedule(kid)) || {};
  }
  function schedRows(sc) {
    var days = (sc && sc.days) || {};
    var out = [];
    SCHED_DAYS.forEach(function (d) {
      var v = String(days[d[0]] == null ? '' : days[d[0]]).trim();
      if (v) out.push([d[1], v]);
    });
    return out;
  }
  function resSchedHtml(kid) {
    var sc = schedOf(kid);
    var rows = schedRows(sc);
    var memo = String(sc.memo == null ? '' : sc.memo).trim();
    var empty = !rows.length && !memo;
    var h = '<section class="rsched" id="rsched">';
    h += '<header class="rschedhead"><h3>🗓️ 주간 시간표</h3>' +
      '<button type="button" class="rschedtop" data-schededit="' + esc(kid) + '">' +
      (empty ? '✏️ 적기' : '✏️ 수정') + '</button></header>';
    if (empty) {
      h += '<p class="rschedempty">아직 등록된 시간표가 없어요. <b>✏️ 시간표 적기</b> 버튼을 누르거나 피클에게 알려주시면 채워져요!</p>';
      h += '<button type="button" class="rschedbtn" data-schededit="' + esc(kid) + '">✏️ 시간표 적기</button>';
    } else {
      h += '<div class="wk">';
      rows.forEach(function (r) {
        h += '<div class="wkrow"><span class="wd">' + r[0] + '</span>' +
          '<p>' + esc(r[1]).replace(/\n/g, '<br>') + '</p></div>';
      });
      h += '</div>';
      if (memo) h += '<p class="wkmemo"><b>메모</b>' + esc(memo).replace(/\n/g, '<br>') + '</p>';
    }
    h += '</section>';
    return h;
  }

  /* ☀️ 매일 루틴·📌 기본 방향 — 사용자가 따로 고친 내용이 있으면 그걸로 */
  function routineOverrides() {
    return (BoardStore.getRoutineOverrides && BoardStore.getRoutineOverrides()) || {};
  }
  function routineMemo(id) {
    var m = resMemo(id);
    if (!m) return null;
    var ov = routineOverrides()[id];
    if (!ov || !ov.rows) return m;
    var copy = {};
    Object.keys(m).forEach(function (k) { copy[k] = m[k]; });
    copy.rows = ov.rows;
    copy.edited = true;
    return copy;
  }
  function routineSeedText(id) {
    var m = resMemo(id);
    if (!m) return '';
    return (m.rows || []).map(function (r) { return r.k ? (r.k + ': ' + r.v) : r.v; }).join('\n');
  }
  function routineCurrentText(id) {
    var ov = routineOverrides()[id];
    if (ov && ov.rows) {
      return ov.rows.map(function (r) { return r.k ? (r.k + ': ' + r.v) : r.v; }).join('\n');
    }
    return routineSeedText(id);
  }
  function parseRoutine(text) {
    var out = [];
    String(text || '').split('\n').forEach(function (line) {
      var l = line.replace(/\s+$/, '');
      if (!l.trim()) return;
      var m = l.match(/^([^:：]{1,16})[:：]\s*(.+)$/);
      if (m) out.push({ k: m[1].trim(), v: m[2].trim() });
      else out.push({ k: '', v: l.trim() });
    });
    return out;
  }

  /* ---------- 상세(글 페이지) ---------- */
  function renderResDetail() {
    var e = null;
    resEntries().forEach(function (x) { if (x.id === ui.detail) e = x; });
    if (!e) { ui.detail = null; renderResources(); return; }
    var q = nrm(ui.q);
    var h = '<div class="rdetail">';
    h += '<div class="rbar"><button type="button" class="rback" data-resback="1">← 목록으로</button>' +
      '<b>' + e.icon + ' ' + esc(e.title) + '</b>' +
      '<button type="button" class="redit" data-postedit="' + esc(e.id) + '">✏️ 편집</button></div>';
    h += '<article class="rarticle">';
    h += '<header class="rdhead"><p class="rkicker">📖 교육자료</p><h1>' + e.icon + ' ' + esc(e.title) + '</h1><p class="rsub">' + esc(e.sub) + '</p>' +
      (e.edited ? '<span class="redited">✏️ 내가 고친 글</span>' : '') + '</header>';

    /* 내가 쓴 글 본문 / 기본 글에 덧붙인 메모 */
    if (e.kind === 'post') {
      if (e.body) h += bodyBlockHtml(e.body, '');
    } else if (e.body && e.kind !== 'kid' && e.kind !== 'lib') {
      h += bodyBlockHtml(e.body, '✏️ 내가 적은 메모');
    }

    if (e.kind === 'books') h += resBooksDetail(q);
    if (e.kind === 'lib') {
      if (e.body) {
        /* 사용자가 고친 본문 — 이미지 표는 그대로 두고 글만 바꾼다 */
        h += bodyBlockHtml(e.body, '✏️ 내가 고친 본문');
      } else {
        var b = resBlock(e.ref);
        if (b) h += resBlockHtml(b);
      }
      if (e.imgs && e.imgs.length) h += '<div class="rgrid">' + e.imgs.map(resImgHtml).join('') + '</div>';
    }
    if (e.kind === 'method') {
      var mth = resMethod(e.ref);
      if (mth) h += resMethodHtml(mth);
    }
    if (e.kind === 'note') {
      var nt = resNote(e.ref);
      if (nt) h += resNoteHtml(nt);
    }
    if (e.kind === 'kid') {
      var schedKid = SCHED_KID[e.id] || null;
      /* 1) 🗓️ 주간 시간표 → 2) ☀️ 매일 루틴(또는 📌 기본 방향) → 3) 📊 로드맵 표 */
      if (schedKid) h += resSchedHtml(schedKid);
      /* 사용자가 고친 본문이 있으면 글 카드 대신 그 본문 — 이미지 표는 그대로 */
      if (e.body) {
        h += bodyBlockHtml(e.body, '✏️ 내가 고친 본문');
      } else {
        /* 매일 루틴(top: true)은 표 이미지보다 위 — 폰에서 열면 제일 먼저 보이게 */
        (e.memos || []).forEach(function (id) {
          var m = routineMemo(id);
          if (m && m.top) h += resBlockHtml(m, true, ROUTINE_MEMO[id] ? id : null);
        });
        /* 이준처럼 top 이 아닌 기본 방향 메모도 표 이미지보다 위 */
        if (schedKid) (e.memos || []).forEach(function (id) {
          var m = routineMemo(id);
          if (m && !m.top) h += resBlockHtml(m, true, ROUTINE_MEMO[id] ? id : null);
        });
      }
      if (e.imgs && e.imgs.length) h += '<div class="rgrid big">' + e.imgs.map(resImgHtml).join('') + '</div>';
      if (!e.body && !schedKid) (e.memos || []).forEach(function (id) {
        var m = routineMemo(id);
        if (m && !m.top) h += resBlockHtml(m, true, ROUTINE_MEMO[id] ? id : null);
      });
    }
    h += '<footer class="rend"><button type="button" class="rback wide" data-resback="1">← 목록으로</button></footer>';
    h += '</article></div>';
    main.innerHTML = h;
  }
  function bodyBlockHtml(body, title) {
    var parts = String(body).split(/\n{2,}/);
    return '<section class="rblock memo rbody">' +
      (title ? '<header><h3>' + esc(title) + '</h3></header>' : '') +
      '<div class="rbodytext">' + parts.map(function (p) {
        return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>';
      }).join('') + '</div></section>';
  }

  function resBooksDetail(q) {
    var rc = resChecks();
    var counts = resCounts().per;
    var cats = allCats();
    var h = '<div class="rsec">';
    /* 진행 바는 이 상세 페이지 안에서만 (목록 화면은 깔끔하게) */
    h += '<div class="res-stat rstat" id="resStat">' + resStatHtml() + '</div>';
    h += '<div class="raddbar">' +
      '<button type="button" class="raddbtn" data-addcat="">＋ 전집 추가</button>' +
      '<button type="button" class="rmode' + (ui.resMode ? ' on' : '') + '" data-resmode="1">' +
        (ui.resMode ? '✔ 이름 수정 끝' : '✏️ 이름 수정') + '</button></div>';
    h += '<p class="rhint">항목을 누를 때마다 <b>미체크 → 📚 보유 · 보는중 → ✅ 완료</b> 로 바뀌고 바로 저장돼요.' +
      (ui.resMode ? ' 지금은 <b>이름 수정</b> 상태 — 항목 옆 ✏️ 로 이름을 고칠 수 있어요.' : '') + '</p>';
    h += '<div class="rsechead"><h2>' + cats.length + '개 영역</h2><span>보낸 목록 그대로 · 요약 없음</span></div>';

    cats.forEach(function (c) {
      var rows = '';
      (c.groups || []).forEach(function (g) {
        var steps = g.steps || [];
        var glabel = g.label || '';
        var groupHit = q && (nrm(glabel).indexOf(q) >= 0 || nrm(c.name).indexOf(q) >= 0);
        var pick = steps.filter(function (s) { return !q || groupHit || nrm(itemName(s)).indexOf(q) >= 0; });
        if (!pick.length) return;
        rows += '<div class="rgrp' + (steps.length > 1 ? ' flow' : '') + '">';
        if (glabel && steps.length > 1) rows += '<p class="rglabel">' + esc(glabel) + '</p>';
        pick.forEach(function (s) { rows += baseItemHtml(s, steps, rc); });
        rows += '</div>';
      });

      var cust = custOfCat(c.id).filter(function (it) {
        return !q || nrm(c.name).indexOf(q) >= 0 || nrm(it.name + ' ' + (it.note || '')).indexOf(q) >= 0;
      });
      if (cust.length) {
        rows += '<div class="rgrp cust"><p class="rglabel cust">✏️ 내가 추가한 항목</p>' +
          cust.map(function (it) { return custItemHtml(it, rc); }).join('') + '</div>';
      }
      if (!rows) return;

      var p = counts[c.id] || { total: 0, own: 0, done: 0 };
      var pct = p.total ? Math.round((p.own + p.done) / p.total * 100) : 0;
      var closed = !!resClosed[c.id];
      h += '<section class="rcat' + (closed ? ' closed' : '') + '" data-catx="' + esc(c.id) + '">';
      h += '<div class="rcathead">' +
        '<button type="button" class="rctog" data-cattog="' + esc(c.id) + '" aria-expanded="' + (closed ? 'false' : 'true') + '">' +
          '<span class="rci">' + (c.icon || '📎') + '</span><b>' + esc(c.name) + '</b></button>' +
        '<em data-catcount="' + esc(c.id) + '">' + (p.own + p.done) + '/' + p.total + '</em>' +
        '<button type="button" class="rcadd" data-addcat="' + esc(c.id) + '" aria-label="' + esc(c.name) + '에 추가">＋</button>' +
        '</div>';
      h += '<i class="rcbar"><u style="width:' + pct + '%"></u></i>';
      h += '<div class="rrows">' + rows + '</div></section>';
    });
    h += '</div>';
    return h;
  }

  function baseItemHtml(s, steps, rc) {
    var idx = steps.indexOf(s) + 1;
    var st = rc[s.id] || '';
    var btn = '<button type="button" class="ritem ' + st + '" data-resitem="' + esc(s.id) + '" data-state="' + st + '" aria-pressed="' + (st ? 'true' : 'false') + '">' +
      (steps.length > 1 ? '<span class="rstep">' + idx + '</span>' : '') +
      '<span class="rname">' + esc(itemName(s)) + '</span>' + resPill(st) + '</button>';
    if (!ui.resMode) return btn;
    return '<div class="rrow-cust">' + btn +
      '<button type="button" class="iact" data-resedit="' + esc(s.id) + '" aria-label="이름 수정">✏️</button></div>';
  }
  function custItemHtml(it, rc) {
    var st = rc[it.id] || '';
    return '<div class="rrow-cust">' +
      '<button type="button" class="ritem ' + st + '" data-resitem="' + esc(it.id) + '" data-state="' + st + '" aria-pressed="' + (st ? 'true' : 'false') + '">' +
        '<span class="rname">' + esc(it.name) +
          (it.note ? '<em class="rnote">' + esc(it.note) + '</em>' : '') + '</span>' +
        resPill(st) + '</button>' +
      '<button type="button" class="iact" data-resedit="' + esc(it.id) + '" aria-label="수정">✏️</button>' +
      '<button type="button" class="iact del" data-resdel="' + esc(it.id) + '" aria-label="삭제">🗑️</button></div>';
  }

  function resImgHtml(id) {
    var r = resMap(id);
    if (!r) return '';
    return '<button type="button" class="rimg" data-lb="' + esc(r.src) + '" data-lbtitle="' + esc(r.icon + ' ' + r.title) + '" data-lbsub="' + esc(r.sub) + '">' +
      '<span class="rthumb" style="aspect-ratio:' + r.ratio + '"><img src="' + esc(r.thumb) + '" alt="' + esc(r.title) + ' 표" loading="lazy"></span>' +
      '<span class="rcap"><b>' + r.icon + ' ' + esc(r.title) + '</b><em>' + esc(r.sub) + '</em></span></button>';
  }

  function resBlockHtml(b, isMemo, editId) {
    var h = '<article class="rblock' + (isMemo ? ' memo' : '') + (b.top ? ' daily' : '') + '">';
    h += '<header' + (editId ? ' class="withedit"' : '') + '><h3>' + (b.icon || '') + ' ' + esc(b.title) + '</h3>' +
      (editId ? '<button type="button" class="rbedit" data-routineedit="' + esc(editId) + '">✏️ 수정</button>' : '') +
      (b.sub ? '<span>' + esc(b.sub) + '</span>' : '') + '</header>';
    h += '<div class="rrows">';
    (b.rows || []).forEach(function (r) {
      h += '<div class="rrow">' + (r.k ? '<span class="rk">' + esc(r.k) + '</span>' : '') +
        '<p>' + esc(r.v) + '</p></div>';
    });
    h += '</div>';
    if (b.links && b.links.length) {
      h += '<div class="rlinks">';
      b.links.forEach(function (l) { h += '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>'; });
      h += '</div>';
    }
    h += '</article>';
    return h;
  }

  /* 공부법 정리 — PDF + 원문 섹션 전체 (요약 없음) */
  function rmText(t) {
    return esc(t)
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/\n/g, '<br>');
  }
  function resMethodHtml(m) {
    var h = '';
    h += '<section class="rpdf">' +
      '<p class="rpdfk">📄 정리본 PDF 먼저 보기</p>' +
      '<h3>' + esc(m.pdfTitle) + '</h3>' +
      '<a class="rpdfbtn" href="' + esc(m.pdfUrl) + '" target="_blank" rel="noopener">' + esc(m.pdfLabel) + ' ↗</a>' +
      '<p class="rpdfnote">' + rmText(m.pdfNote || '') + '</p>' +
      '</section>';

    if (m.sections && m.sections.length) {
      h += '<nav class="rtoc" aria-label="목차"><p>바로 보기</p><div class="rtocgrid">';
      m.sections.forEach(function (s) {
        h += '<button type="button" data-jump="' + esc(s.id) + '">' + esc(s.label) + '</button>';
      });
      h += '</div></nav>';
      m.sections.forEach(function (s) {
        h += '<article class="rmsection" id="' + esc(s.id) + '">' +
          '<header><h3>' + esc(s.title) + '</h3>' +
          (s.sub ? '<span>' + esc(s.sub) + '</span>' : '') + '</header>' +
          '<div class="rmtext">' + rmText(s.body || '') + '</div>' +
          '</article>';
      });
    }
    return h;
  }

  /* ---------- 📝 교육자료 글 (resources.js notes) ----------
     본문 규칙: '### ' 소제목 · '- ' 목록 · '| ' 표 · '**굵게**' 인라인 */
  function nIn(t) {
    return esc(t).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
  }
  function nTableHtml(rows) {
    if (!rows.length) return '';
    var head = rows[0], body = rows.slice(1);
    var h = '<div class="ntablewrap"><table class="ntable"><thead><tr>';
    head.forEach(function (c) { h += '<th>' + nIn(c) + '</th>'; });
    h += '</tr></thead><tbody>';
    body.forEach(function (r) {
      h += '<tr>';
      r.forEach(function (c) { h += '<td>' + nIn(c) + '</td>'; });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function nBodyHtml(body) {
    var lines = String(body || '').split('\n');
    var h = '', list = [], table = [];
    function flushList() {
      if (!list.length) return;
      h += '<ul class="nlist">' + list.map(function (x) { return '<li>' + nIn(x) + '</li>'; }).join('') + '</ul>';
      list = [];
    }
    function flushTable() {
      if (!table.length) return;
      var rows = table.map(function (ln) {
        return ln.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map(function (c) { return c.trim(); });
      });
      h += nTableHtml(rows);
      table = [];
    }
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, '');
      var t = line.trim();
      if (!t) { flushList(); flushTable(); return; }
      if (t.charAt(0) === '|') { flushList(); table.push(t); return; }
      flushTable();
      var m = t.match(/^#{2,3}\s+(.+)$/);
      if (m) { flushList(); h += '<p class="nh3">' + nIn(m[1]) + '</p>'; return; }
      var b = t.match(/^[-·•]\s+(.+)$/);
      if (b) { list.push(b[1]); return; }
      flushList();
      h += '<p class="npar">' + nIn(t) + '</p>';
    });
    flushList();
    flushTable();
    return h;
  }
  function resNoteHtml(n) {
    var h = '';
    if (n.tag) h += '<div class="ntags"><span class="ntag">' + esc(n.tag) + '</span></div>';
    if (n.headline) h += '<section class="nhead"><p>' + nIn(n.headline) + '</p></section>';
    (n.sections || []).forEach(function (s) {
      h += '<article class="rblock memo nsec" id="' + esc(s.id) + '">' +
        '<header><h3>' + esc(s.title) + '</h3>' +
        (s.sub ? '<span>' + esc(s.sub) + '</span>' : '') + '</header>' +
        '<div class="nbody">' + nBodyHtml(s.body) + '</div>' +
        '</article>';
    });
    if (n.links && n.links.length) {
      h += '<section class="rblock nlinks"><header><h3>🔗 바로 열기</h3></header><div class="rlinks">';
      n.links.forEach(function (l) { h += '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>'; });
      h += '</div></section>';
    }
    if (n.checked) h += '<p class="ncheck">' + esc(n.checked) + '</p>';
    return h;
  }

  /* 체크 토글 — 누른 버튼만 다시 칠하고 합계 갱신 */
  function paintResItem(btn, st) {
    var v = RES_STATE[st] ? st : '';
    btn.dataset.state = v;
    btn.className = 'ritem ' + v;
    btn.setAttribute('aria-pressed', v ? 'true' : 'false');
    var pil = btn.querySelector('.rpil');
    if (pil) pil.textContent = RES_STATE[v].label;
  }
  function refreshResCounts() {
    var per = resCounts().per;
    var els = main.querySelectorAll('[data-catcount]');
    for (var i = 0; i < els.length; i++) {
      var id = els[i].dataset.catcount;
      var p = per[id];
      if (!p) continue;
      els[i].textContent = (p.own + p.done) + '/' + p.total;
      var box = els[i].closest('.rcat');
      var bar = box ? box.querySelector('.rcbar u') : null;
      if (bar) bar.style.width = (p.total ? Math.round((p.own + p.done) / p.total * 100) : 0) + '%';
    }
    var stat = $('resStat');
    if (stat) stat.innerHTML = resStatHtml();
  }
  function toggleResItem(btn) {
    var id = btn.dataset.resitem;
    var cur = resChecks()[id] || '';
    var next = cur === '' ? 'own' : (cur === 'own' ? 'done' : '');
    BoardStore.setResource(id, next);
    paintResItem(btn, next);
    refreshResCounts();
    toast(next === 'own' ? '📚 보유 · 보는중으로 표시' : (next === 'done' ? '✅ 완료로 표시' : '체크를 지웠어요'));
  }
  function refreshResList() {
    var box = $('resList');
    if (box) box.innerHTML = resListHtml();
  }

  /* =========================================================
     전집 항목 추가·수정·삭제 시트
     ========================================================= */
  var resEditingId = null;
  var resBaseMode = false;

  function fillCatSelect(chosen) {
    var sel = $('rCat');
    var cats = allCats();
    var h = '';
    cats.forEach(function (c) {
      h += '<option value="' + esc(c.id) + '">' + (c.icon || '📎') + ' ' + esc(c.name) + '</option>';
    });
    h += '<option value="__new">＋ 새 영역 직접 입력</option>';
    sel.innerHTML = h;
    var pick = chosen || (cats[0] ? cats[0].id : '__new');
    sel.value = pick;
    if (sel.value !== pick) sel.value = '__new';
  }

  function openResSheet(itemId, catId) {
    resEditingId = itemId || null;
    resBaseMode = false;
    var custom = itemId ? findCust(itemId) : null;
    var base = null;
    if (itemId && !custom) {
      resItems().forEach(function (x) { if (x.it.id === itemId) base = x; });
      resBaseMode = !!base;
      if (base) catId = base.cat.id;
    }
    $('resSheetTitle').textContent = resBaseMode ? '이름 수정' : (custom ? '전집 수정' : '전집 추가');
    fillCatSelect(custom ? custom.cat : catId);
    $('rCatFld').hidden = resBaseMode;
    $('rNoteFld').hidden = resBaseMode;
    $('rStateFld').hidden = resBaseMode;
    $('rNewCatFld').hidden = true;
    $('rNewCat').value = '';
    $('rName').value = custom ? custom.name : (base ? itemName(base.it) : '');
    $('rNote').value = custom ? (custom.note || '') : '';
    segPick($('rState'), custom ? (resChecks()[custom.id] || '') : '');
    $('rStateLabel').textContent = custom ? '상태' : '초기 상태';
    $('btnDeleteRes').hidden = !custom;
    $('resSheetWrap').hidden = false;
    setTimeout(function () { $('rName').focus(); }, 70);
  }
  function closeResForm() {
    $('resSheetWrap').hidden = true;
    resEditingId = null;
    resBaseMode = false;
  }

  function saveResItem(ev) {
    ev.preventDefault();
    var name = $('rName').value.trim();
    if (!name) { $('rName').focus(); toast('이름을 적어 주세요'); return; }
    var now = Date.now();

    /* 기본 항목은 이름만 바꿀 수 있다 (원래 이름으로 되돌리면 덮어쓰기 삭제) */
    if (resBaseMode) {
      var b = null;
      resItems().forEach(function (x) { if (x.it.id === resEditingId) b = x; });
      if (!b) { closeResForm(); return; }
      var orig = b.it.name || '';
      var ed = editsMap()[resEditingId] || {};
      var next = {
        title: ed.title, subtitle: ed.subtitle, body: ed.body,
        name: (name === orig ? null : name), updatedAt: now
      };
      var keep = false;
      Object.keys(next).forEach(function (k) { if (k !== 'updatedAt' && next[k]) keep = true; });
      BoardStore.setEdit(resEditingId, keep ? next : null);
      closeResForm();
      toast(name === orig ? '원래 이름으로 되돌렸어요' : '이름을 바꿨어요');
      render();
      return;
    }

    var catId = $('rCat').value;
    if (catId === '__new') {
      var cn = $('rNewCat').value.trim();
      if (!cn) { $('rNewCat').focus(); toast('새 영역 이름을 적어 주세요'); return; }
      catId = 'cc' + now.toString(36);
      BoardStore.saveCustomCategory({ id: catId, name: cn, icon: '📎', createdAt: now });
    }
    var existing = resEditingId ? findCust(resEditingId) : null;
    var item = {
      id: existing ? existing.id : ('cr' + now.toString(36) + Math.floor(Math.random() * 100)),
      cat: catId,
      name: name,
      note: $('rNote').value.trim(),
      createdAt: existing ? (existing.createdAt || now) : now,
      updatedAt: now
    };
    BoardStore.saveCustomResource(item);
    BoardStore.setResource(item.id, segValue($('rState')));
    resClosed[catId] = false;
    closeResForm();
    toast(existing ? '수정했어요' : '전집을 추가했어요');
    render();
  }

  function askDeleteRes(id) {
    var it = findCust(id);
    if (!it) return;
    deletingKind = 'res';
    deletingId = id;
    $('confirmText').textContent = '"' + it.name + '"을(를) 목록에서 지울까요?';
    $('confirmWrap').hidden = false;
  }

  /* =========================================================
     교육자료 글 쓰기·편집 시트
     ========================================================= */
  var postEditingId = null;   /* 내가 쓴 글 id */
  var postEntryId = null;     /* 고치는 중인 글 id (기본 글 포함) */
  var postSeed = '';          /* 기본 글의 원래 본문(미리 채운 글자) — 그대로면 덮어쓰지 않는다 */
  var POST_ICON = { subject: '🏫', roadmap: '🖼️', memo: '📝' };

  function openPostSheet(entryId) {
    postEditingId = null;
    postEntryId = null;
    var e = null;
    if (entryId) resEntries().forEach(function (x) { if (x.id === entryId) e = x; });
    var post = (e && e.kind === 'post') ? (custPosts().filter(function (p) { return p.id === e.id; })[0] || null) : null;
    var isNew = !e;

    $('postSheetTitle').textContent = isNew ? '글 추가' : (post ? '글 수정' : '글 편집');
    $('pCatFld').hidden = !(isNew || post);
    segPick($('pCat'), (post && post.cat) || 'memo');
    $('pTitle').value = e ? e.title : '';
    $('pSub').value = e ? (e.sub || '') : '';
    /* 기본 글은 원래 텍스트 블록을 본문에 미리 채워 — 바로 고쳐서 저장 */
    postSeed = (e && e.kind !== 'post') ? entrySeedText(e) : '';
    $('pBody').value = e ? (e.body || postSeed) : '';
    $('pBody').placeholder = (isNew || post)
      ? '자유롭게 적어 주세요. 줄바꿈 그대로 보여요.'
      : '이 글의 본문이에요. 고쳐서 저장하면 이미지 표는 그대로 두고 글만 바뀌어요. 비워 두면 원래 내용 그대로.';
    $('btnDeletePost').hidden = !post;
    $('btnResetPost').hidden = !(e && !isNew && e.kind !== 'post' && e.edited);
    postEditingId = post ? post.id : null;
    postEntryId = e ? e.id : null;
    $('postSheetWrap').hidden = false;
    setTimeout(function () { $('pTitle').focus(); }, 70);
  }
  function closePostForm() {
    $('postSheetWrap').hidden = true;
    postEditingId = null;
    postEntryId = null;
    postSeed = '';
  }

  function savePost(ev) {
    ev.preventDefault();
    var title = $('pTitle').value.trim();
    if (!title) { $('pTitle').focus(); toast('제목을 적어 주세요'); return; }
    var sub = $('pSub').value.trim();
    var body = $('pBody').value;
    var now = Date.now();

    /* 내가 쓴 글 수정 */
    if (postEditingId) {
      var p = custPosts().filter(function (x) { return x.id === postEditingId; })[0];
      BoardStore.saveCustomPost({
        id: postEditingId,
        cat: segValue($('pCat')) || (p && p.cat) || 'memo',
        icon: (p && p.icon) || POST_ICON[segValue($('pCat'))] || '📝',
        title: title, sub: sub, body: body,
        createdAt: (p && p.createdAt) || now, updatedAt: now
      });
      closePostForm();
      toast('글을 고쳤어요');
      render();
      return;
    }

    /* 기본 글 덮어쓰기 */
    if (postEntryId) {
      var ob = null;
      baseEntries().forEach(function (x) { if (x.id === postEntryId) ob = x; });
      var patch = { updatedAt: now };
      var any = false;
      if (ob && title !== (ob.title || '')) { patch.title = title; any = true; }
      if (ob && sub !== (ob.sub || '')) { patch.subtitle = sub; any = true; }
      /* 원래 글자 그대로면 덮어쓰지 않고 원래 카드 그대로 보여 준다 */
      if (body.trim() && body.trim() !== String(postSeed || '').trim()) { patch.body = body; any = true; }
      BoardStore.setEdit(postEntryId, any ? patch : null);
      var pid = postEntryId;
      closePostForm();
      toast('글을 고쳤어요');
      render();
      if (pid && ui.detail) { /* 상세 미리보기 유지 */ }
      return;
    }

    /* 새 글 */
    var cat = segValue($('pCat')) || 'memo';
    var id = 'post' + now.toString(36) + Math.floor(Math.random() * 1000);
    BoardStore.saveCustomPost({
      id: id, cat: cat, icon: POST_ICON[cat] || '📝',
      title: title, sub: sub, body: body, createdAt: now, updatedAt: now
    });
    closePostForm();
    toast('글을 추가했어요');
    openResEntry(id);
  }

  function askDeletePost(id) {
    var p = custPosts().filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    deletingKind = 'post';
    deletingId = id;
    $('confirmText').textContent = '"' + (p.title || '글') + '"을(를) 지울까요?';
    $('confirmWrap').hidden = false;
  }

  /* =========================================================
     🗓️ 주간 시간표 적기 시트 (민국·이준)
     ========================================================= */
  var schedEditingKid = null;
  function openSchedSheet(kid) {
    if (!KID[kid]) return;
    schedEditingKid = kid;
    var sc = schedOf(kid);
    var days = sc.days || {};
    SCHED_DAYS.forEach(function (d) {
      var el = $(SCHED_FID[d[0]]);
      if (el) el.value = String(days[d[0]] == null ? '' : days[d[0]]);
    });
    $('sMemo').value = String(sc.memo == null ? '' : sc.memo);
    $('schedSheetTitle').textContent = '🗓️ ' + (KID[kid] ? KID[kid].label : '') + ' 주간 시간표';
    $('btnClearSched').hidden = !(schedRows(sc).length || String(sc.memo || '').trim());
    $('schedSheetWrap').hidden = false;
    setTimeout(function () { var f = $(SCHED_FID.mon); if (f) f.focus(); }, 70);
  }
  function closeSchedForm() {
    $('schedSheetWrap').hidden = true;
    schedEditingKid = null;
  }
  function saveSched(ev) {
    ev.preventDefault();
    var kid = schedEditingKid;
    if (!kid) { closeSchedForm(); return; }
    var days = {};
    var any = false;
    SCHED_DAYS.forEach(function (d) {
      var el = $(SCHED_FID[d[0]]);
      var v = el ? String(el.value).replace(/[ \t]+$/g, '') : '';
      if (v.trim()) any = true;
      days[d[0]] = v;
    });
    var memo = String($('sMemo').value || '').replace(/[ \t]+$/g, '');
    if (memo.trim()) any = true;
    BoardStore.saveSchedule(kid, { days: days, memo: memo });
    closeSchedForm();
    toast(any ? '🗓️ 시간표를 저장했어요' : '시간표를 비웠어요');
    render();
  }

  /* =========================================================
     ☀️ 매일 루틴 · 📌 기본 방향 따로 고치기 시트
     ========================================================= */
  var routineEditingId = null;
  function openRoutineSheet(id) {
    if (!resMemo(id)) return;
    routineEditingId = id;
    var m = resMemo(id);
    $('routineSheetTitle').textContent = (m.icon || '') + ' ' + m.title;
    $('routBody').value = routineCurrentText(id);
    $('btnResetRoutine').hidden = !routineOverrides()[id];
    $('routineSheetWrap').hidden = false;
    setTimeout(function () { $('routBody').focus(); }, 70);
  }
  function closeRoutineForm() {
    $('routineSheetWrap').hidden = true;
    routineEditingId = null;
  }
  function saveRoutine(ev) {
    ev.preventDefault();
    var id = routineEditingId;
    if (!id) { closeRoutineForm(); return; }
    var raw = $('routBody').value;
    var seed = routineSeedText(id);
    var rows = parseRoutine(raw);
    var clearOut = !raw.trim() || raw.trim() === seed.trim();
    BoardStore.setRoutine(id, clearOut ? null : { rows: rows });
    closeRoutineForm();
    toast(clearOut ? '원래 루틴 그대로 보여요' : '루틴을 저장했어요');
    render();
  }

  /* ---------- 처음 화면으로 (헤더 누르면) ---------- */
  function goHome() {
    ui.view = 'books';
    ui.kid = 'minguk';
    ui.subject = 'all';
    ui.status = 'all';
    ui.res = 'all';
    ui.q = '';
    ui.detail = null;
    ui.resMode = false;
    document.body.classList.remove('detail-open');
    document.body.classList.remove('lb-open');
    $('sheetWrap').hidden = true;
    $('confirmWrap').hidden = true;
    $('resSheetWrap').hidden = true;
    $('postSheetWrap').hidden = true;
    $('schedSheetWrap').hidden = true;
    $('routineSheetWrap').hidden = true;
    schedEditingKid = null;
    routineEditingId = null;
    var lb = $('lightbox');
    if (lb) { lb.hidden = true; $('lbImg').src = ''; }
    resEditingId = null; resBaseMode = false; postEditingId = null; postEntryId = null;
    try { history.pushState({}, '', location.pathname + location.search); } catch (e) {}
    render();
    window.scrollTo({ top: 0 });
  }
  /* 글 페이지 라우팅 — 해시로 뒤로가기 연동 */
  function resHash(id) { return id ? '#res/' + id : '#res'; }
  function openResEntry(id) {
    ui.detail = id;
    document.body.classList.add('detail-open');
    render();
    window.scrollTo({ top: 0 });
    try { history.pushState({ res: id }, '', resHash(id)); } catch (e) { location.hash = resHash(id); }
  }
  function closeResEntry(keepHistory) {
    ui.detail = null;
    document.body.classList.remove('detail-open');
    render();
    window.scrollTo({ top: 0 });
    if (!keepHistory) {
      try { history.pushState({ res: null }, '', location.pathname + location.search); } catch (e) {}
    }
  }
  function resFromLocation() {
    var m = (location.hash || '').match(/^#res\/(.+)$/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function syncResFromLocation() {
    var id = resFromLocation();
    if (id && ui.view === 'resources') {
      ui.detail = id;
      document.body.classList.add('detail-open');
    } else {
      ui.detail = null;
      document.body.classList.remove('detail-open');
    }
    render();
    window.scrollTo({ top: 0 });
  }

  /* ---------- 그래프 탭 ---------- */
  function renderCharts() {
    var sc = scope();
    var c = counts(sc);
    var pct = c.total ? Math.round(c.done / c.total * 100) : 0;
    var C = 2 * Math.PI * 52;
    var dash = (pct / 100 * C).toFixed(1) + ' ' + C.toFixed(1);

    var html = '';
    html += '<div class="section"><h2>한눈에</h2><div class="panel summary">';
    html += '<div class="ringwrap">' +
      '<svg class="ring" width="104" height="104" viewBox="0 0 120 120">' +
        '<circle class="bg" cx="60" cy="60" r="52"></circle>' +
        (pct > 0 ? '<circle class="fg" cx="60" cy="60" r="52" stroke-dasharray="' + dash + '"></circle>' : '') +
      '</svg>' +
      '<div class="ringtxt"><b>' + pct + '%</b><span>완료율</span></div></div>';
    html += '<div class="sumstats">' +
      '<div><span>전체</span><b>' + c.total + '권</b></div>' +
      '<div class="c-doing"><span>🟢 하는 중</span><b>' + c.doing + '</b></div>' +
      '<div class="c-waiting"><span>🟡 책장 대기</span><b>' + c.waiting + '</b></div>' +
      '<div class="c-done"><span>✅ 완료</span><b>' + c.done + '</b></div>' +
      '</div></div></div>';

    /* 과목별 */
    html += '<div class="section"><h2>과목별 진행률</h2><div class="panel"><div class="bars">';
    var anySubj = false;
    ['math', 'english', 'korean', 'etc'].forEach(function (k) {
      var arr = sc.filter(function (b) { return b.subject === k; });
      if (!arr.length) return;
      anySubj = true;
      var cc = counts(arr);
      var p = function (n) { return (n / cc.total * 100).toFixed(2) + '%'; };
      html += '<div class="barrow">' +
        '<div class="bl"><span>' + SUBJ[k].icon + ' ' + SUBJ[k].label + '</span>' +
          '<em>' + cc.total + '권 · 완료 ' + cc.done + ' · 하는 중 ' + cc.doing + '</em></div>' +
        '<div class="sbar">' +
          (cc.done ? '<span class="done" style="width:' + p(cc.done) + '"></span>' : '') +
          (cc.doing ? '<span class="doing" style="width:' + p(cc.doing) + '"></span>' : '') +
          (cc.waiting ? '<span class="waiting" style="width:' + p(cc.waiting) + '"></span>' : '') +
        '</div></div>';
    });
    if (!anySubj) html += '<div class="empty">아직 책이 없어요.</div>';
    html += '</div><div class="legend">' +
      '<span><i style="background:#2F6A3E"></i>하는 중</span>' +
      '<span><i style="background:#D9861F"></i>책장 대기</span>' +
      '<span><i style="background:#A9A196"></i>완료</span></div></div></div>';

    /* 구분별 */
    var base = sc.filter(function (b) { return b.track === 'base'; }).length;
    var side = sc.filter(function (b) { return b.track === 'side'; }).length;
    var tot = base + side || 1;
    var basePct = Math.round(base / tot * 100), sidePct = 100 - basePct;
    html += '<div class="section"><h2>구분별 비중</h2><div class="panel"><div class="track">';
    html += '<div class="trow"><div class="tl"><span>🟩 사공방 기본</span><em>' + base + '권 · ' + basePct + '%</em></div>' +
      '<div class="tbar"><span class="base" style="width:' + (base / tot * 100).toFixed(2) + '%"></span></div></div>';
    html += '<div class="trow"><div class="tl"><span>🟧 사공방 기타</span><em>' + side + '권 · ' + sidePct + '%</em></div>' +
      '<div class="tbar"><span class="side" style="width:' + (side / tot * 100).toFixed(2) + '%"></span></div></div>';
    html += '</div></div></div>';

    html += '<p class="tl-note">문제집 탭에서 상태를 바꾸면 이 그래프도 바로 따라와요.</p>';
    main.innerHTML = html;
  }

  /* ---------- 타임라인 탭 ---------- */
  function renderTimeline() {
    var kids = [ui.kid];
    var html = '';
    kids.forEach(function (k) {
      var rows = (window.TIMELINE && window.TIMELINE[k]) || [];
      html += '<div class="tl-kid"><div class="tl-kidhead">' +
        '<h2>' + KID[k].icon + ' ' + KID[k].label + '</h2>' +
        '<span>' + (k === 'minguk' ? '초1~2 · 사공방 기본 + 기타' : '유아 5~7세 · 교구·소리 중심') + '</span></div><ol class="tl">';
      rows.forEach(function (r) {
        html += '<li class="tl-item ' + (r.now ? 'now' : '') + '">' +
          '<div class="tl-card">' +
            '<div class="tl-head"><b>' + esc(r.when) + '</b><span class="lb">' + esc(r.label) + '</span>' +
              (r.now ? '<em class="here">📍 지금 여기</em>' : '') + '</div>' +
            '<div class="tl-rows">' +
              (r.base ? row('base', '사공방 기본', r.base) : '') +
              (r.side ? row('side', '사공방 기타', r.side) : '') +
              (r.eng ? row('eng', '영어', r.eng) : '') +
              (r.kor ? row('kor', '국어', r.kor) : '') +
            '</div></div></li>';
      });
      html += '</ol></div>';
    });
    /* 접이식 로드맵 표 (사공방 기본 뼈대 + 기타) */
    html += '<details class="roadmap"><summary>🗺️ 로드맵 표로 보기</summary>';
    kids.forEach(function (k) {
      var rm = (window.ROADMAP && window.ROADMAP[k]) || null;
      if (!rm) return;
      html += '<h3>' + rm.name + ' <small>' + esc(rm.tag) + '</small></h3>';
      html += '<table class="rmtable"><tbody>';
      rm.rows.forEach(function (r) {
        html += '<tr><th>' + esc(r.subject) + '</th><td>' + esc(r.base) +
          (r.side ? '<span class="rmside">사공방 기타 · ' + esc(r.side) + '</span>' : '') + '</td></tr>';
      });
      html += '</tbody></table>';
    });
    html += '</details>';
    html += '<p class="tl-note">2026.12 로드맵 기준 · 아이 진도·속도에 따라 순서와 시점은 조정돼요.</p>';
    main.innerHTML = html;
  }
  function row(cls, tag, text) {
    return '<div class="tl-row"><span class="tag ' + cls + '">' + tag + '</span><p>' + esc(text) + '</p></div>';
  }

  /* ---------- 렌더 ---------- */
  function render() {
    if (ui.view === 'books') renderBooks();
    else if (ui.view === 'charts') renderCharts();
    else if (ui.view === 'resources') renderResources();
    else renderTimeline();
    $('fab').hidden = ui.view !== 'books';
    /* 태블릿 넓은 화면에서 화면별 배치를 잡을 수 있게 표시 (2026-12-06 v15) */
    if (main) main.setAttribute('data-view', ui.view);
    var vt = $('viewTabs').querySelectorAll('button');
    for (var i = 0; i < vt.length; i++) vt[i].classList.toggle('on', vt[i].dataset.view === ui.view);
    var kt = $('kidTabs').querySelectorAll('button');
    for (var j = 0; j < kt.length; j++) kt[j].classList.toggle('on', kt[j].dataset.kid === ui.kid);
  }

  /* ---------- 상태 ---------- */
  function setBooks(list) {
    books = (list || []).slice();
  }
  function findBook(id) {
    for (var i = 0; i < books.length; i++) if (books[i].id === id) return books[i];
    return null;
  }
  /* 받침에 맞춰 '로 / 으로' */
  function withRo(word) {
    var c = word.charCodeAt(word.length - 1);
    var batchim = (c - 0xAC00) % 28 !== 0;
    return word + (batchim ? '으로' : '로');
  }
  /* 상태를 원하는 값으로 바로 — 한 번 누르면 즉시 저장 */
  function setStatus(id, next) {
    var b = findBook(id);
    if (!b || !STAT[next] || b.status === next) return;
    BoardStore.mutate(function (s) {
      s.books.forEach(function (x) { if (x.id === id) { x.status = next; x.updatedAt = Date.now(); } });
    }, true);
    setBooks(BoardStore.get().books);
    toast(STAT[next].icon + ' ' + withRo(STAT[next].label) + ' 바꿨어요');
    render();
  }

  /* ---------- 시트 ---------- */
  function segPick(container, value) {
    var btns = container.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].dataset.v === value);
  }
  function segValue(container) {
    var on = container.querySelector('button.on');
    return on ? on.dataset.v : '';
  }
  function openSheet(id) {
    editingId = id || null;
    var b = id ? findBook(id) : null;
    $('sheetTitle').textContent = b ? '책 수정' : '책 추가';
    $('fTitle').value = b ? b.title : '';
    $('fStage').value = b ? (b.stage || '') : '';
    $('fMemo').value = b ? (b.memo || '') : '';
    segPick($('fKid'), b ? safeKid(b.kid) : safeKid(ui.kid));
    segPick($('fSubject'), b ? b.subject : (ui.subject === 'all' ? 'math' : ui.subject));
    segPick($('fTrack'), b ? b.track : 'base');
    segPick($('fStatus'), b ? b.status : (ui.status === 'all' ? 'waiting' : ui.status));
    $('btnDeleteBook').hidden = !b;
    $('sheetWrap').hidden = false;
    setTimeout(function () { if (!b) $('fTitle').focus(); }, 60);
  }
  function safeKid(k) { return KID[k] ? k : 'minguk'; }
  function closeSheet() {
    $('sheetWrap').hidden = true;
    editingId = null;
  }
  function saveBook(e) {
    e.preventDefault();
    var title = $('fTitle').value.trim();
    if (!title) { $('fTitle').focus(); return; }
    var data = {
      title: title,
      kid: segValue($('fKid')) || 'minguk',
      subject: segValue($('fSubject')) || 'math',
      track: segValue($('fTrack')) || 'base',
      stage: $('fStage').value.trim(),
      status: segValue($('fStatus')) || 'waiting',
      memo: $('fMemo').value.trim()
    };
    var id = editingId;
    BoardStore.mutate(function (s) {
      if (id) {
        s.books.forEach(function (x) {
          if (x.id === id) { Object.keys(data).forEach(function (k) { x[k] = data[k]; }); x.updatedAt = Date.now(); }
        });
      } else {
        var maxOrder = 0;
        s.books.forEach(function (x) { maxOrder = Math.max(maxOrder, x.order || 0); });
        data.id = 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
        data.order = maxOrder + 1;
        data.createdAt = Date.now();
        data.updatedAt = Date.now();
        s.books.push(data);
      }
    }, true);
    setBooks(BoardStore.get().books);
    closeSheet();
    toast(id ? '수정했어요' : '추가했어요');
    render();
  }
  function askDelete(id) {
    var b = findBook(id);
    if (!b) return;
    deletingKind = 'book';
    deletingId = id;
    $('confirmText').textContent = '"' + b.title + '"을(를) 삭제할까요?';
    $('confirmWrap').hidden = false;
  }
  function doDelete() {
    var id = deletingId;
    if (!id) return;
    var kind = deletingKind;

    if (kind === 'res') {
      var it = findCust(id);
      var catId = it ? it.cat : null;
      BoardStore.removeCustomResource(id);
      BoardStore.setResource(id, '');
      /* 새로 만든 영역에 남은 항목이 없으면 영역도 같이 정리 */
      if (catId) {
        var isCustCat = hasSome(custCats(), function (c) { return c.id === catId; });
        if (isCustCat && !custRes().filter(function (x) { return x.cat === catId; }).length) {
          BoardStore.removeCustomCategory(catId);
        }
      }
      $('confirmWrap').hidden = true;
      deletingId = null; deletingKind = 'book';
      toast('목록에서 지웠어요');
      render();
      return;
    }

    if (kind === 'post') {
      BoardStore.removeCustomPost(id);
      if (ui.detail === id) { ui.detail = null; document.body.classList.remove('detail-open'); }
      $('confirmWrap').hidden = true;
      deletingId = null; deletingKind = 'book';
      toast('글을 지웠어요');
      render();
      return;
    }

    BoardStore.mutate(function (s) {
      s.books = s.books.filter(function (x) { return x.id !== id; });
    }, true);
    setBooks(BoardStore.get().books);
    $('confirmWrap').hidden = true;
    deletingId = null;
    toast('삭제했어요');
    render();
  }

  /* ---------- 인쇄 / PDF ---------- */
  function buildPrint() {
    var h = '<h1>📚 우리집 교육 보드</h1><p class="psub">사공방 기본 + 기타 · ' + today() + ' 기준 · 상태: 🟢 하는 중 / 🟡 책장 대기 / ✅ 완료</p>';
    ['minguk', 'ijoon'].forEach(function (k, idx) {
      var arr = books.filter(function (b) { return b.kid === k; });
      arr.sort(function (a, b) {
        var so = { doing: 0, waiting: 1, done: 2 };
        return (so[a.status] - so[b.status]) || ((a.order || 0) - (b.order || 0));
      });
      /* 아이별 표는 한 장에 이어서 — 굿노트에서 넘기기 편하게 */
      h += '<h2>' + KID[k].icon + ' ' + KID[k].label + ' (' + KID[k].age + ') · ' + arr.length + '권</h2>';
      if (!arr.length) { h += '<p>아직 등록된 책이 없습니다.</p>'; return; }
      h += '<table><colgroup><col style="width:11%"><col style="width:30%"><col style="width:14%"><col style="width:13%"><col style="width:12%"><col></colgroup>' +
           '<thead><tr><th>과목</th><th>교재</th><th>구분</th><th>단계</th><th>상태</th><th>메모</th></tr></thead><tbody>';
      arr.forEach(function (b) {
        var sj = SUBJ[b.subject] || SUBJ.etc;
        h += '<tr><td>' + sj.label + '</td><td><b>' + esc(b.title) + '</b></td><td>' +
          (TRACK[b.track] || '') + '</td><td>' + esc(b.stage || '') + '</td><td class="st">' +
          STAT[b.status].label + '</td><td>' + esc(b.memo || '') + '</td></tr>';
      });
      h += '</tbody></table>';
    });
    h += '<p class="pfoot">굿노트·인쇄용 · 우리집 교육 보드</p>';

    /* 📖 교육자료 — 엄마표 전집·교재 목록 + 사공방 정리 */
    var rc = BoardStore.getResources ? (BoardStore.getResources() || {}) : {};
    var stTxt = { own: '📚 보유', done: '✅ 완료' };
    h += '<p class="pgbreak"></p>';
    h += '<h2>📖 교육자료 · 엄마표 전집·교재·보드게임</h2>';
    (allCats()).forEach(function (c) {
      var body = '';
      (c.groups || []).forEach(function (g) {
        (g.steps || []).forEach(function (s, i) {
          body += '<tr><td>' + (i === 0 ? esc(g.label || '') : '') + '</td><td>' + esc(itemName(s)) + '</td><td class="st">' +
            (stTxt[rc[s.id]] || '미체크') + '</td></tr>';
        });
      });
      custOfCat(c.id).forEach(function (it) {
        body += '<tr><td>내가 추가</td><td>' + esc(it.name) +
          (it.note ? ' <span style="color:#777">· ' + esc(it.note) + '</span>' : '') + '</td><td class="st">' +
          (stTxt[rc[it.id]] || '미체크') + '</td></tr>';
      });
      if (!body) return;
      h += '<table><colgroup><col style="width:22%"><col><col style="width:16%"></colgroup>' +
        '<thead><tr><th>' + (c.icon || '📎') + ' ' + esc(c.name) + '</th><th>전집·교재</th><th>내 체크</th></tr></thead><tbody>' +
        body + '</tbody></table>';
    });
    h += '<p class="pgbreak"></p>';
    h += '<h2>📝 내가 쓴 글</h2>';
    if (!custPosts().length) h += '<p>아직 내가 쓴 글이 없습니다.</p>';
    custPosts().forEach(function (p) {
      h += '<h3>' + (p.icon || '📝') + ' ' + esc(p.title) + (p.sub ? ' <small>(' + esc(p.sub) + ')</small>' : '') + '</h3>';
      String(p.body || '').split(/\n{2,}/).forEach(function (para) {
        if (para.trim()) h += '<p>' + esc(para).replace(/\n/g, '<br>') + '</p>';
      });
    });
    h += '<p class="pgbreak"></p>';
    h += '<h2>🏫 사공방 정리 · 로드맵</h2>';
    (RES.library || []).forEach(function (b) {
      h += '<h3>' + b.icon + ' ' + esc(b.title) + (b.sub ? ' <small>(' + esc(b.sub) + ')</small>' : '') + '</h3>';
      (b.rows || []).forEach(function (r) { h += '<p><b>' + esc(r.k) + '</b> ' + esc(r.v) + '</p>'; });
    });
    (RES.memos || []).forEach(function (base) {
      var m = routineMemo(base.id) || base;
      h += '<h3>' + m.icon + ' ' + esc(m.title) + '</h3>';
      (m.rows || []).forEach(function (r) {
        h += '<p>' + (r.k ? '<b>' + esc(r.k) + '</b> ' : '') + esc(r.v) + '</p>';
      });
    });
    $('printDoc').innerHTML = h;
  }

  /* ---------- 📄 A4 PDF — 아이폰에서 '진짜 파일'로 만들기 ---------- */
  /* A4 210×297mm, 여백 12mm → 내용 186×273mm. 96dpi에서 1mm = 3.7795px */
  var PDF_W = 703;       /* 186mm */
  var PDF_H = 1032;      /* 273mm */
  var PDF_SCALE = 2;     /* 폰 화면(레티나)에서도 글자가 또렷하게 */
  var PDF_MARGIN = 12;   /* mm */
  var pdfState = { busy: false, blob: null, file: null, pages: 0 };
  var pdfLibs = null;
  var pdfRunId = 0;

  function loadScript(src, timeout) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('시간 초과: ' + src));
      }, timeout || 10000);
      s.src = src;
      s.async = true;
      s.onload = function () { if (!done) { done = true; clearTimeout(timer); resolve(); } };
      s.onerror = function () {
        if (done) return;
        done = true; clearTimeout(timer);
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error('불러오지 못함: ' + src));
      };
      document.head.appendChild(s);
    });
  }

  /* 앱에 넣어 둔 vendor/ 파일을 먼저 쓰고, 없으면 CDN에서 받아 옵니다 */
  function ensurePdfLibs() {
    if (window.html2canvas && window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
    if (pdfLibs) return pdfLibs;
    var h2c = ['vendor/html2canvas.min.js?v=12', 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'];
    var jsp = ['vendor/jspdf.umd.min.js?v=12', 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js'];
    function pick(list) { return loadScript(list[0]).catch(function () { return loadScript(list[1], 15000); }); }
    pdfLibs = pick(h2c).then(function () { return pick(jsp); }).then(function () {
      if (!window.html2canvas) throw new Error('PDF 도구(html2canvas)를 불러오지 못했어요');
      if (!(window.jspdf && window.jspdf.jsPDF)) throw new Error('PDF 도구(jsPDF)를 불러오지 못했어요');
    }).catch(function (e) { pdfLibs = null; throw e; });
    return pdfLibs;
  }

  function pdfFileName() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return '우리집-교육보드-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.pdf';
  }

  function pdfStatus(msg, kind) {
    var el = $('pdfStatus');
    if (!el) return;
    el.textContent = msg;
    el.className = 'pdfstatus' + (kind ? ' ' + kind : '');
  }

  /* 긴 표는 행 단위로 나눠서 다음 장에 이어 붙입니다 (thead 는 장마다 반복) */
  function pdfSplitTable(table, availFirst) {
    var thead = table.tHead;
    var headH = thead ? thead.getBoundingClientRect().height : 0;
    var body = table.tBodies[0];
    if (!body) return null;
    var cg = table.querySelector('colgroup');
    var rows = Array.prototype.slice.call(body.rows);
    if (!rows.length) return null;
    var chunks = [], buf = [], curH = headH, avail = availFirst || PDF_H;
    rows.forEach(function (tr) {
      var rh = tr.getBoundingClientRect().height;
      if (buf.length && curH + rh > avail) {
        chunks.push({ html: buf, h: curH });
        buf = []; curH = headH; avail = PDF_H;
      }
      buf.push(tr.outerHTML);
      curH += rh;
    });
    if (buf.length) chunks.push({ html: buf, h: curH });
    return chunks.map(function (c) {
      var t = document.createElement('table');
      if (table.className) t.className = table.className;
      if (cg) t.appendChild(cg.cloneNode(true));
      if (thead) {
        var th = document.createElement('thead');
        th.innerHTML = thead.innerHTML;
        t.appendChild(th);
      }
      var tb = document.createElement('tbody');
      tb.innerHTML = c.html.join('');
      t.appendChild(tb);
      return { el: t, h: c.h };
    });
  }

  /* 화면 밖 스테이지에서 실제 높이를 재서 A4 한 장씩 잘라 담습니다 */
  function pdfPaginate(docEl) {
    var pages = [[]], used = 0;
    function last() { return pages[pages.length - 1]; }
    function fresh() { pages.push([]); used = 0; }
    function put(el, h) { last().push(el); used += h; }

    Array.prototype.slice.call(docEl.childNodes).forEach(function (node) {
      if (node.nodeType !== 1) {
        if (node.nodeType === 3 && node.nodeValue.replace(/\s/g, '')) {
          var wrap = document.createElement('p');
          wrap.textContent = node.nodeValue;
          node = wrap;
        } else { return; }
      }
      var el = node;
      if (el.classList && el.classList.contains('pgbreak')) { if (last().length) fresh(); return; }

      var cs = getComputedStyle(el);
      var mt = parseFloat(cs.marginTop) || 0;
      var mb = parseFloat(cs.marginBottom) || 0;
      var hgt = el.getBoundingClientRect().height;

      if (el.tagName === 'TABLE' && hgt + mt + mb > PDF_H) {
        var avail = PDF_H - used;
        if (avail < 150) { fresh(); avail = PDF_H; }
        var parts = pdfSplitTable(el, avail);
        if (parts && parts.length) {
          parts.forEach(function (p, i) {
            var ph = p.h + mb + (used > 0 ? mt : 0);
            if (used > 0 && used + ph > PDF_H) { fresh(); ph = p.h + mb; }
            put(p.el, ph);
            if (i < parts.length - 1) fresh();
          });
          return;
        }
      }

      var h = hgt + mb + (used > 0 ? mt : 0);
      if (used > 0 && used + h > PDF_H) { fresh(); h = hgt + mb; }
      put(el.cloneNode(true), h);
    });

    return pages.filter(function (p) { return p.length; });
  }

  /* buildPrint() → 오프스크린 렌더 → 페이지별 캔버스 */
  function pdfBuildPages(onStep, onPage) {
    buildPrint();
    var stage = document.createElement('div');
    stage.className = 'pdfstage';
    var holder = document.createElement('div');
    holder.className = 'printdoc pdfdoc';
    stage.appendChild(holder);
    document.body.appendChild(stage);

    function cleanup() { if (stage.parentNode) stage.parentNode.removeChild(stage); }

    var pages;
    try {
      holder.innerHTML = $('printDoc').innerHTML;
      holder.offsetHeight; /* 강제 레이아웃 */
      pages = pdfPaginate(holder);
      while (holder.firstChild) holder.removeChild(holder.firstChild);
    } catch (e) { cleanup(); return Promise.reject(e); }

    if (!pages.length) { cleanup(); return Promise.reject(new Error('PDF로 만들 내용이 없어요')); }

    var rendered = 0, i = 0, movedOn = false;
    function capture(el) {
      return window.html2canvas(el, {
        backgroundColor: '#ffffff',
        scale: PDF_SCALE,
        logging: false,
        useCORS: true,
        imageTimeout: 12000
      });
    }
    function next() {
      if (i >= pages.length) { cleanup(); return Promise.resolve(rendered); }
      var pageEl = document.createElement('div');
      pageEl.className = 'pdfpage';
      pages[i].forEach(function (n) { pageEl.appendChild(n); });
      holder.appendChild(pageEl);
      if (onStep) onStep(i + 1, pages.length);
      return capture(pageEl).then(function (cv) {
        /* 화면 밖 캡처가 빈 장으로 나오는 브라우저가 있어요 — 그럴 때만 화면 안에서 한 번 더 */
        if (i === 0 && !movedOn && pdfInk(cv) < 0.002) {
          movedOn = true;
          stage.style.left = '0px';
          stage.style.top = '0px';
          stage.style.zIndex = '1';
          return capture(pageEl).then(function (cv2) {
            stage.style.left = '-10000px';
            stage.style.top = '0px';
            stage.style.zIndex = '-1';
            if (pdfInk(cv2) < 0.002) throw new Error('PDF 내용을 그려내지 못했어요');
            return cv2;
          });
        }
        return cv;
      }).then(function (cv) {
        if (pageEl.parentNode) holder.removeChild(pageEl);
        /* 한 장씩 바로 PDF에 넣고 캔버스는 버립니다 — 아이폰 메모리 때문에 */
        if (onPage) onPage(cv, i, pages.length);
        rendered = i + 1;
        cv.width = 0;
        cv.height = 0;
        i += 1;
        return next();
      });
    }
    return next().catch(function (e) { cleanup(); throw e; });
  }

  /* 캔버스에 글씨가 있는지 (빈 장 감지) */
  function pdfInk(cv) {
    try {
      var w = 60, h = Math.max(1, Math.round(cv.height * w / cv.width));
      var c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      var g = c.getContext('2d');
      g.drawImage(cv, 0, 0, w, h);
      var d = g.getImageData(0, 0, w, h).data;
      var dark = 0;
      for (var k = 0; k < d.length; k += 4) {
        if (d[k] < 240 || d[k + 1] < 240 || d[k + 2] < 240) dark += 1;
      }
      return dark / (w * h);
    } catch (e) { return 1; }
  }

  function pdfNewDoc() {
    var jsPDF = window.jspdf.jsPDF;
    return new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  }

  function pdfAddPage(pdf, canvas, index) {
    var w = 210 - PDF_MARGIN * 2;
    var maxH = 297 - PDF_MARGIN * 2;
    if (index) pdf.addPage('a4', 'portrait');
    var h = Math.min(canvas.height * w / canvas.width, maxH);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', PDF_MARGIN, PDF_MARGIN, w, h);
  }

  function pdfThumb(cv) {
    var w = 132, h = Math.max(1, Math.round(cv.height * w / cv.width));
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.drawImage(cv, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.82);
  }

  function pdfIsIOS() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return /Macintosh/.test(ua) && 'ontouchend' in document; /* iPadOS 13+ */
  }

  function pdfCanShare() {
    try {
      return !!(navigator.canShare && pdfState.file && navigator.canShare({ files: [pdfState.file] }));
    } catch (e) { return false; }
  }

  function pdfMakeFile(blob) {
    try { return new File([blob], pdfFileName(), { type: 'application/pdf' }); }
    catch (e) { blob.name = pdfFileName(); return blob; }
  }

  function pdfDownload() {
    if (!pdfState.blob) return;
    var name = pdfFileName();
    var url = URL.createObjectURL(pdfState.blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 8000);
    pdfStatus('⬇️ ' + name + ' 로 저장했어요 · 아이폰은 [파일 → 다운로드]에 들어 있어요', 'ok');
  }

  function pdfShare(auto) {
    var file = pdfState.file;
    if (!file) return;
    if (!navigator.share || !pdfCanShare()) { pdfDownload(); return; }
    navigator.share({
      files: [file],
      title: '우리집 교육 보드',
      text: '우리집 교육 보드 A4 PDF — ' + pdfFileName()
    }).then(function () {
      pdfStatus('✅ 공유 창에서 저장했어요. 굿노트에 넣으려면 공유 창에서 노트 앱을 골라 주세요.', 'ok');
    }).catch(function (err) {
      var name = (err && err.name) || '';
      if (name === 'AbortError') { pdfStatus('저장을 취소했어요. 다시 하려면 아래 버튼을 눌러 주세요.'); return; }
      if (auto && name === 'NotAllowedError') {
        /* 아이폰은 버튼을 누른 흐름에서만 공유를 열어 줍니다 */
        pdfStatus('👉 아래 [📥 PDF 저장 / 굿노트로 보내기] 버튼을 한 번 눌러 주세요', 'ok');
        return;
      }
      pdfDownload();
    });
  }

  function pdfSaveOrShare() {
    if (!pdfState.file) { toast('아직 PDF를 만드는 중이에요'); return; }
    if (pdfCanShare()) pdfShare(false); else pdfDownload();
  }

  function closePdfSheet() {
    $('pdfWrap').hidden = true;
    pdfRunId += 1; /* 진행 중이던 만들기는 결과를 버립니다 */
  }

  function pdfReset() {
    pdfState = { busy: false, blob: null, file: null, pages: 0 };
    var th = $('pdfThumbs');
    if (th) th.innerHTML = '';
    var sv = $('pdfSave');
    if (sv) sv.disabled = true;
  }

  function openPdfSheet() {
    if (pdfState.busy) return;
    var run = ++pdfRunId;
    pdfReset();
    pdfState.busy = true;
    $('pdfWrap').hidden = false;
    pdfStatus('PDF 도구를 불러오는 중…');
    $('pdfSave').disabled = true;

    var pdf = null;
    var thumbs = [];

    ensurePdfLibs().then(function () {
      if (run !== pdfRunId) return null;
      pdfStatus('A4 PDF를 만드는 중… (1쪽 그리는 중)');
      return (document.fonts && document.fonts.ready) ? document.fonts.ready : null;
    }).then(function () {
      if (run !== pdfRunId) return null;
      pdf = pdfNewDoc();
      return pdfBuildPages(function (n, total) {
        if (run !== pdfRunId) return;
        pdfStatus('A4 PDF를 만드는 중… (' + n + '/' + total + '쪽)');
      }, function (cv, idx) {
        if (run !== pdfRunId) return;
        pdfAddPage(pdf, cv, idx);
        thumbs.push(pdfThumb(cv));
      });
    }).then(function (pageCount) {
      if (run !== pdfRunId || !pageCount) return;
      var blob = pdf.output('blob');
      var kb = Math.max(1, Math.round(blob.size / 1024));
      pdfState.blob = blob;
      pdfState.file = pdfMakeFile(blob);
      pdfState.pages = pageCount;
      $('pdfThumbs').innerHTML = thumbs.map(function (src) {
        return '<img alt="PDF 미리보기" src="' + src + '">';
      }).join('');
      pdfStatus('✅ ' + pageCount + '쪽 PDF가 준비됐어요 · ' + (kb >= 1024 ? (kb / 1024).toFixed(1) + 'MB' : kb + 'KB'), 'ok');
      $('pdfSave').disabled = false;
      pdfState.busy = false;
      if (pdfIsIOS() && pdfCanShare()) pdfShare(true);
    }).catch(function (err) {
      if (run !== pdfRunId) return;
      pdfState.busy = false;
      $('pdfSave').disabled = true;
      pdfStatus('⚠️ PDF를 만들지 못했어요 — ' + ((err && (err.message || err.name)) || '알 수 없는 오류') + '\n[🖨️ 인쇄하기]로 저장해 보세요.', 'err');
    });
  }

  /* ---------- 동기화 표시 ---------- */
  var syncTimer = null;
  function syncText() {
    var el = $('syncbar');
    if (BoardStore.mode === 'firebase') {
      el.className = 'syncbar';
      el.textContent = '☁️ 실시간 저장 중 · 폰·태블릿 함께';
    } else {
      el.className = 'syncbar warn';
      el.textContent = '📱 이 기기에만 저장 중 (연결되면 자동으로 올라가요)';
    }
    /* 4초 뒤에는 화면을 가리지 않게 숨긴다 (연결이 끊긴 경고는 계속 남김) */
    clearTimeout(syncTimer);
    if (BoardStore.mode === 'firebase') {
      syncTimer = setTimeout(function () { el.className = 'syncbar off'; }, 4000);
    }
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-status],[data-subject],[data-close]') : null;

    if (e.target.closest('#viewTabs button')) {
      ui.view = e.target.closest('button').dataset.view;
      if (ui.detail) {
        ui.detail = null;
        document.body.classList.remove('detail-open');
        try { history.pushState({ res: null }, '', location.pathname + location.search); } catch (err) {}
      }
      render();
      window.scrollTo({ top: 0 });
      return;
    }
    if (e.target.closest('#kidTabs button')) {
      ui.kid = e.target.closest('button').dataset.kid;
      render();
      return;
    }
    if (e.target.closest('#brandHome')) {
      goHome();
      return;
    }
    if (e.target.closest('[data-postadd]')) {
      openPostSheet(null);
      return;
    }
    if (e.target.closest('[data-schededit]')) {
      openSchedSheet(e.target.closest('[data-schededit]').dataset.schededit);
      return;
    }
    if (e.target.closest('[data-routineedit]')) {
      openRoutineSheet(e.target.closest('[data-routineedit]').dataset.routineedit);
      return;
    }
    if (e.target.closest('[data-postedit]')) {
      openPostSheet(e.target.closest('[data-postedit]').dataset.postedit);
      return;
    }
    if (e.target.closest('[data-addcat]')) {
      openResSheet(null, e.target.closest('[data-addcat]').dataset.addcat || null);
      return;
    }
    if (e.target.closest('[data-cattog]')) {
      var tg = e.target.closest('[data-cattog]');
      var cbox = tg.closest('.rcat');
      var cls = cbox ? cbox.classList.toggle('closed') : false;
      resClosed[tg.dataset.cattog] = cls;
      tg.setAttribute('aria-expanded', cls ? 'false' : 'true');
      return;
    }
    if (e.target.closest('[data-resmode]')) {
      ui.resMode = !ui.resMode;
      render();
      return;
    }
    if (e.target.closest('[data-resedit]')) {
      openResSheet(e.target.closest('[data-resedit]').dataset.resedit);
      return;
    }
    if (e.target.closest('[data-resdel]')) {
      askDeleteRes(e.target.closest('[data-resdel]').dataset.resdel);
      return;
    }
    if (e.target.closest('[data-resopen]')) {
      openResEntry(e.target.closest('[data-resopen]').dataset.resopen);
      return;
    }
    if (e.target.closest('[data-resback]')) {
      closeResEntry(false);
      return;
    }
    if (e.target.closest('[data-jump]')) {
      var jsec = document.getElementById(e.target.closest('[data-jump]').dataset.jump);
      if (jsec) jsec.scrollIntoView({ block: 'start' });
      var jbar = document.querySelector('.rbar');
      if (jsec && jbar) window.scrollBy(0, -jbar.offsetHeight - 4);
      return;
    }
    if (e.target.closest('[data-rescat]')) {
      ui.res = e.target.closest('[data-rescat]').dataset.rescat;
      var chipsBox = $('resChips');
      if (chipsBox) {
        var cb = chipsBox.querySelectorAll('button');
        for (var ci = 0; ci < cb.length; ci++) cb[ci].classList.toggle('on', cb[ci].dataset.rescat === ui.res);
      }
      refreshResList();
      return;
    }
    if (e.target.closest('#resClear')) {
      ui.q = '';
      var inp0 = $('resSearch');
      if (inp0) { inp0.value = ''; inp0.focus(); }
      var clr0 = $('resClear');
      if (clr0) clr0.hidden = true;
      refreshResList();
      return;
    }
    if (e.target.closest('[data-resitem]')) {
      toggleResItem(e.target.closest('[data-resitem]'));
      return;
    }
    if (e.target.closest('[data-lb]')) {
      var lbBtn = e.target.closest('[data-lb]');
      openLightbox(lbBtn.dataset.lb, lbBtn.dataset.lbtitle || '', lbBtn.dataset.lbsub || '');
      return;
    }
    if (e.target.closest('[data-lbclose]')) {
      closeLightbox();
      return;
    }
    if (e.target.closest('#lbImg')) {
      var lbIm = $('lbImg');
      lbIm.classList.toggle('zoomed');
      var lbStage = lbIm.parentNode;
      if (lbStage) lbStage.classList.toggle('zoomed', lbIm.classList.contains('zoomed'));
      var lbHint = $('lbHint');
      if (lbHint) lbHint.hidden = false;
      return;
    }
    if (!t) return;

    if (t.dataset.close) {
      var wrap = t.closest('.sheet-wrap');
      if (wrap) wrap.hidden = true;
      if (wrap && wrap.id === 'sheetWrap') editingId = null;
      if (wrap && wrap.id === 'confirmWrap') { deletingId = null; deletingKind = 'book'; }
      if (wrap && wrap.id === 'resSheetWrap') { resEditingId = null; resBaseMode = false; }
      if (wrap && wrap.id === 'postSheetWrap') { postEditingId = null; postEntryId = null; }
      if (wrap && wrap.id === 'schedSheetWrap') { schedEditingKid = null; }
      if (wrap && wrap.id === 'routineSheetWrap') { routineEditingId = null; }
      if (wrap && wrap.id === 'pdfWrap') { pdfRunId += 1; pdfReset(); }
      return;
    }
    if (t.dataset.subject) { ui.subject = t.dataset.subject; render(); return; }
    if (t.dataset.status) { ui.status = t.dataset.status; render(); return; }
    if (t.dataset.act === 'cycle') {
      var cb = findBook(t.dataset.id);
      if (cb) setStatus(cb.id, CYCLE[cb.status] || 'doing');
      return;
    }
    if (t.dataset.act === 'set') { setStatus(t.dataset.id, t.dataset.setstatus); return; }
    if (t.dataset.act === 'edit') { openSheet(t.dataset.id); return; }
    if (t.dataset.act === 'del') { askDelete(t.dataset.id); return; }
  });

  $('fab').addEventListener('click', function () { openSheet(null); });
  $('bookForm').addEventListener('submit', saveBook);
  $('resForm').addEventListener('submit', saveResItem);
  $('postForm').addEventListener('submit', savePost);
  $('schedForm').addEventListener('submit', saveSched);
  $('routineForm').addEventListener('submit', saveRoutine);
  $('btnResetRoutine').addEventListener('click', function () {
    var id = routineEditingId;
    closeRoutineForm();
    if (id) { BoardStore.setRoutine(id, null); toast('원본으로 되돌렸어요'); render(); }
  });
  $('btnClearSched').addEventListener('click', function () {
    SCHED_DAYS.forEach(function (d) { var el = $(SCHED_FID[d[0]]); if (el) el.value = ''; });
    $('sMemo').value = '';
    var f = $(SCHED_FID.mon); if (f) f.focus();
  });
  $('btnDeleteRes').addEventListener('click', function () {
    var id = resEditingId;
    closeResForm();
    if (id) askDeleteRes(id);
  });
  $('btnDeletePost').addEventListener('click', function () {
    var id = postEditingId;
    closePostForm();
    if (id) askDeletePost(id);
  });
  $('btnResetPost').addEventListener('click', function () {
    var id = postEntryId;
    closePostForm();
    if (id) { BoardStore.setEdit(id, null); toast('원본으로 되돌렸어요'); render(); }
  });
  $('rCat').addEventListener('change', function () {
    $('rNewCatFld').hidden = $('rCat').value !== '__new';
    if ($('rCat').value === '__new') setTimeout(function () { $('rNewCat').focus(); }, 40);
  });
  $('brandHome').addEventListener('click', goHome);
  $('btnDeleteBook').addEventListener('click', function () {
    var id = editingId;
    closeSheet();
    if (id) askDelete(id);
  });
  $('confirmYes').addEventListener('click', doDelete);
  $('btnPrint').addEventListener('click', openPdfSheet);
  $('pdfSave').addEventListener('click', pdfSaveOrShare);
  $('pdfPrint').addEventListener('click', function () {
    buildPrint();
    closePdfSheet();
    setTimeout(function () { window.print(); }, 150);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      $('sheetWrap').hidden = true;
      $('confirmWrap').hidden = true;
      $('resSheetWrap').hidden = true;
      $('postSheetWrap').hidden = true;
      $('schedSheetWrap').hidden = true;
      $('routineSheetWrap').hidden = true;
      if (!$('pdfWrap').hidden) { closePdfSheet(); }
      schedEditingKid = null;
      routineEditingId = null;
    }
  });
  ['fKid', 'fSubject', 'fTrack', 'fStatus', 'rState', 'pCat'].forEach(function (id) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]');
      if (b) segPick($(id), b.dataset.v);
    });
  });

  /* ---------- 이미지 크게 보기 ---------- */
  function openLightbox(src, title, sub) {
    var box = $('lightbox');
    if (!box) return;
    $('lbImg').src = src;
    $('lbImg').className = '';
    var lbStage0 = $('lbImg').parentNode;
    if (lbStage0) lbStage0.classList.remove('zoomed');
    $('lbCapTitle').textContent = title;
    $('lbCapSub').textContent = sub;
    $('lbHint').hidden = true;
    box.hidden = false;
    document.body.classList.add('lb-open');
    try { history.pushState({ lb: 1, res: ui.detail || null }, '', location.href); } catch (e) {}
  }
  function closeLightbox(keepHistory) {
    var box = $('lightbox');
    if (!box) return;
    box.hidden = true;
    $('lbImg').src = '';
    $('lbImg').className = '';
    document.body.classList.remove('lb-open');
    if (!keepHistory) {
      try { if (history.state && history.state.lb) history.back(); } catch (e) {}
    }
  }

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'resSearch') {
      ui.q = e.target.value;
      var clr = $('resClear');
      if (clr) clr.hidden = !ui.q;
      refreshResList();
    }
  });
  window.addEventListener('popstate', function () {
    var box = $('lightbox');
    if (box && !box.hidden) { closeLightbox(true); return; }
    if (ui.view === 'resources') syncResFromLocation();
  });

  /* ---------- 시작 ---------- */
  function boot() {
    setBooks(BoardStore.get().books);
    var deep = resFromLocation();
    if (deep) { ui.view = 'resources'; ui.detail = deep; document.body.classList.add('detail-open'); }
    else if (location.hash === '#res') ui.view = 'resources';
    render();
    syncText();
    BoardStore.init(function (state) {
      if (state) { setBooks(state.books); render(); }
      syncText();
    }, function () {
      if (ui.view === 'resources') render();
    }).then(function (res) {
      setBooks((res.state || BoardStore.get()).books);
      render();
      syncText();
    });
  }
  boot();
})();
