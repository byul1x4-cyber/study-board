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
  var TRACK = { base: '사공방 기본', side: '곁다리' };
  var RES = window.RESOURCES || { categories: [], library: [], roadmaps: [], memos: [] };
  var RES_STATE = { '': { label: '미체크', icon: '' }, own: { label: '📚 보유', icon: '📚' }, done: { label: '✅ 완료', icon: '✅' } };

  var ui = { view: 'books', kid: 'minguk', subject: 'all', status: 'all', res: 'all', q: '' };
  var books = [];
  var editingId = null;
  var deletingId = null;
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
    var sj = SUBJ[b.subject] || SUBJ.etc;
    var meta = [];
    meta.push(sj.icon + ' ' + sj.label);
    meta.push(TRACK[b.track] || TRACK.base);
    if (b.stage) meta.push(b.stage);
    return '' +
      '<article class="card ' + esc(b.status) + '" data-id="' + esc(b.id) + '">' +
        '<div class="card-top">' +
          '<h3>' + esc(b.title) + '</h3>' +
        '</div>' +
        '<p class="meta">' + meta.filter(Boolean).map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</p>' +
        (b.memo ? '<p class="memo">' + esc(b.memo) + '</p>' : '') +
        statusSeg(b) +
        '<div class="card-foot">' +
          '<button data-act="edit" data-id="' + esc(b.id) + '">✏️ 수정</button>' +
          '<button data-act="del" data-id="' + esc(b.id) + '" class="del">🗑️ 삭제</button>' +
        '</div>' +
      '</article>';
  }
  /* 카드 안 3단 상태 버튼 — 한 번 누르면 바로 저장 */
  function statusSeg(b) {
    var h = '<div class="stseg" role="group" aria-label="상태 바꾸기">';
    ['doing', 'waiting', 'done'].forEach(function (k) {
      var on = b.status === k;
      h += '<button data-act="set" data-id="' + esc(b.id) + '" data-setstatus="' + k + '" ' +
        'class="' + k + (on ? ' on' : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        STAT[k].icon + ' ' + STAT[k].label + '</button>';
    });
    return h + '</div>';
  }

  /* ---------- 📖 교육자료 탭 ---------- */
  function nrm(s) { if (!s) return ''; try { return String(s).toLowerCase().replace(/\s+/g, ''); } catch (e) { return ''; } }
  function resChecks() { return BoardStore.getResources() || {}; }
  function resItems() {
    var out = [];
    (RES.categories || []).forEach(function (c) {
      (c.groups || []).forEach(function (g) {
        (g.steps || []).forEach(function (s) { out.push({ it: s, cat: c, group: g }); });
      });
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

  /* 목록 카드 10장 — 누르면 글 페이지로 */
  function resEntries() {
    var c = resCounts().all;
    var done = c.own + c.done;
    return [
      { id: 'books', cats: ['books'], icon: '📚', title: '엄마표 전집 · 독서 풀 리스트',
        sub: '12개 영역 연령순 · 보유/완료 체크 가능', kind: 'books',
        badge: (done ? '✔ ' + done + '/' : '') + c.total + '개' },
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
      { id: 'kid-minguk', cats: ['roadmap'], icon: '👦', title: '민국 사공방 로드맵 표 · 루틴',
        sub: '이미지 표 + 주간 루틴 메모', kind: 'kid', imgs: ['rm-minguk'], memos: ['mm-minguk', 'mm-minguk-week'] },
      { id: 'kid-ijoon', cats: ['roadmap'], icon: '👶', title: '이준 사공방 로드맵 표 · 루틴',
        sub: '이미지 표 + 5세 방향', kind: 'kid', imgs: ['rm-ijoon'], memos: ['mm-ijoon'] },
      { id: 'ynkkang', cats: ['roadmap'], icon: '📊', title: '@ynkkang 수학 로드맵 최신판 (12/4)',
        sub: '1호·2호 최신 표 3장 + 핵심 원칙', kind: 'kid', imgs: ['rm-yk2a', 'rm-yk2b', 'rm-yk1'], memos: ['mm-ynkkang'] },
      { id: 'workbooks', cats: ['roadmap'], icon: '📋', title: '전과목 문제집 총정리 표',
        sub: '수학·영어·국어 × 유아·초1~2·초3+', kind: 'kid', imgs: ['rm-workbooks'] }
    ];
  }
  function resEntryHay(e, q) {
    if (!q) return true;
    var txt = [e.title, e.sub].join(' ');
    if (e.kind === 'books') {
      resItems().forEach(function (x) { txt += ' ' + x.it.name + ' ' + x.cat.name; });
    }
    if (e.kind === 'lib') {
      var b = resBlock(e.ref);
      if (b) txt += ' ' + [b.title, b.sub || '', (b.rows || []).map(function (r) { return r.k + ' ' + r.v; }).join(' ')].join(' ');
    }
    if (e.kind === 'kid') {
      (e.imgs || []).forEach(function (id) { var m = resMap(id); if (m) txt += ' ' + m.title + ' ' + m.sub; });
      (e.memos || []).forEach(function (id) {
        var m = resMemo(id);
        if (m) txt += ' ' + [m.title, m.sub || '', (m.rows || []).map(function (r) { return r.k + ' ' + r.v; }).join(' ')].join(' ');
      });
    }
    return nrm(txt).indexOf(q) >= 0;
  }

  function renderResources() {
    if (ui.detail) { renderResDetail(); return; }
    var chips = [['all', '전체'], ['books', '📚 전집·독서'], ['subject', '🏫 사공방 과목별'], ['roadmap', '🖼️ 로드맵 표']];
    var h = '<div class="res-top">';
    h += '<div class="chips" id="resChips">';
    chips.forEach(function (c) {
      h += '<button data-rescat="' + c[0] + '" class="' + (ui.res === c[0] ? 'on' : '') + '">' + c[1] + '</button>';
    });
    h += '</div>';
    h += '<div class="res-search"><span class="ico">🔍</span>' +
      '<input id="resSearch" type="search" inputmode="search" autocomplete="off" ' +
      'placeholder="전집·교재·로드맵 찾기" value="' + esc(ui.q) + '" aria-label="교육자료 검색">' +
      '<button type="button" id="resClear" class="clr"' + (ui.q ? '' : ' hidden') + '>✕</button></div>';
    h += '<div class="res-stat" id="resStat">' + resStatHtml() + '</div>';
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
    if (!list.length) {
      return '<div class="empty">‘' + esc(ui.q) + '’ 검색 결과가 없어요.<br>다른 낱말로 찾아보세요.</div>';
    }
    var h = '';
    if (q) h += '<p class="rhit">‘' + esc(ui.q) + '’ — ' + list.length + '곳에서 찾았어요</p>';
    h += '<div class="rlist">';
    list.forEach(function (e) {
      h += '<button type="button" class="rentry" data-resopen="' + esc(e.id) + '">' +
        '<span class="reicon">' + e.icon + '</span>' +
        '<span class="retext"><b>' + esc(e.title) + '</b><em>' + esc(e.sub) + '</em></span>' +
        (e.badge ? '<span class="rebadge">' + esc(e.badge) + '</span>' : '') +
        '<span class="rechev">›</span></button>';
    });
    h += '</div>';
    h += '<p class="rfoot">제목을 누르면 카페 글처럼 한 페이지로 열려요 · 체크는 폰·태블릿에 바로 저장돼요</p>';
    return h;
  }

  /* ---------- 상세(글 페이지) ---------- */
  function renderResDetail() {
    var e = null;
    resEntries().forEach(function (x) { if (x.id === ui.detail) e = x; });
    if (!e) { ui.detail = null; renderResources(); return; }
    var q = nrm(ui.q);
    var h = '<div class="rdetail">';
    h += '<div class="rbar"><button type="button" class="rback" data-resback="1">← 목록으로</button>' +
      '<b>' + e.icon + ' ' + esc(e.title) + '</b></div>';
    h += '<article class="rarticle">';
    h += '<header class="rdhead"><p class="rkicker">📖 교육자료</p><h1>' + e.icon + ' ' + esc(e.title) + '</h1><p class="rsub">' + esc(e.sub) + '</p></header>';

    if (e.kind === 'books') h += resBooksDetail(q);
    if (e.kind === 'lib') {
      var b = resBlock(e.ref);
      if (b) h += resBlockHtml(b);
      if (e.imgs && e.imgs.length) h += '<div class="rgrid">' + e.imgs.map(resImgHtml).join('') + '</div>';
    }
    if (e.kind === 'kid') {
      if (e.imgs && e.imgs.length) h += '<div class="rgrid big">' + e.imgs.map(resImgHtml).join('') + '</div>';
      (e.memos || []).forEach(function (id) {
        var m = resMemo(id);
        if (m) h += resBlockHtml(m, true);
      });
    }
    h += '<footer class="rend"><button type="button" class="rback wide" data-resback="1">← 목록으로</button></footer>';
    h += '</article></div>';
    main.innerHTML = h;
  }

  function resBooksDetail(q) {
    var rc = resChecks();
    var counts = resCounts().per;
    var h = '<div class="rsec">';
    h += '<div class="rsechead"><h2>12개 영역</h2><span>보낸 목록 그대로 · 요약 없음</span></div>';
    h += '<p class="rhint">항목을 누를 때마다 <b>미체크 → 📚 보유 · 보는중 → ✅ 완료</b> 로 바뀌고 바로 저장돼요.</p>';
    (RES.categories || []).forEach(function (c) {
      var rows = '';
      (c.groups || []).forEach(function (g) {
        var steps = g.steps || [];
        var glabel = g.label || '';
        var groupHit = q && (nrm(glabel).indexOf(q) >= 0 || nrm(c.name).indexOf(q) >= 0);
        var pick = steps.filter(function (s) { return !q || groupHit || nrm(s.name).indexOf(q) >= 0; });
        if (!pick.length) return;
        rows += '<div class="rgrp' + (steps.length > 1 ? ' flow' : '') + '">';
        if (glabel && steps.length > 1) rows += '<p class="rglabel">' + esc(glabel) + '</p>';
        pick.forEach(function (s) {
          var idx = steps.indexOf(s) + 1;
          var st = rc[s.id] || '';
          rows += '<button type="button" class="ritem ' + st + '" data-resitem="' + esc(s.id) + '" data-state="' + st + '" aria-pressed="' + (st ? 'true' : 'false') + '">' +
            (steps.length > 1 ? '<span class="rstep">' + idx + '</span>' : '') +
            '<span class="rname">' + esc(s.name) + '</span>' + resPill(st) + '</button>';
        });
        rows += '</div>';
      });
      if (!rows) return;
      var p = counts[c.id] || { total: 0, own: 0, done: 0 };
      var pct = p.total ? Math.round((p.own + p.done) / p.total * 100) : 0;
      h += '<details class="rcat" open data-catx="' + esc(c.id) + '">';
      h += '<summary><span class="rci">' + c.icon + '</span><b>' + esc(c.name) + '</b>' +
        '<em data-catcount="' + esc(c.id) + '">' + (p.own + p.done) + '/' + p.total + '</em>' +
        '<i class="rcbar"><u style="width:' + pct + '%"></u></i></summary>';
      h += '<div class="rrows">' + rows + '</div></details>';
    });
    h += '</div>';
    return h;
  }

  function resImgHtml(id) {
    var r = resMap(id);
    if (!r) return '';
    return '<button type="button" class="rimg" data-lb="' + esc(r.src) + '" data-lbtitle="' + esc(r.icon + ' ' + r.title) + '" data-lbsub="' + esc(r.sub) + '">' +
      '<span class="rthumb" style="aspect-ratio:' + r.ratio + '"><img src="' + esc(r.thumb) + '" alt="' + esc(r.title) + ' 표" loading="lazy"></span>' +
      '<span class="rcap"><b>' + r.icon + ' ' + esc(r.title) + '</b><em>' + esc(r.sub) + '</em></span></button>';
  }

  function resBlockHtml(b, isMemo) {
    var h = '<article class="rblock' + (isMemo ? ' memo' : '') + '">';
    h += '<header><h3>' + (b.icon || '') + ' ' + esc(b.title) + '</h3>' + (b.sub ? '<span>' + esc(b.sub) + '</span>' : '') + '</header>';
    h += '<div class="rrows">';
    (b.rows || []).forEach(function (r) {
      h += '<div class="rrow"><span class="rk">' + esc(r.k) + '</span><p>' + esc(r.v) + '</p></div>';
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
      var bar = els[i].parentNode.querySelector('.rcbar u');
      if (bar) bar.style.width = (p.total ? Math.round((p.own + p.done) / p.total * 100) : 0) + '%';
    }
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
    html += '<div class="trow"><div class="tl"><span>🟧 곁다리</span><em>' + side + '권 · ' + sidePct + '%</em></div>' +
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
        '<span>' + (k === 'minguk' ? '초1~2 · 사월이네공방 기본 + 곁다리' : '유아 5~7세 · 교구·소리 중심') + '</span></div><ol class="tl">';
      rows.forEach(function (r) {
        html += '<li class="tl-item ' + (r.now ? 'now' : '') + '">' +
          '<div class="tl-card">' +
            '<div class="tl-head"><b>' + esc(r.when) + '</b><span class="lb">' + esc(r.label) + '</span>' +
              (r.now ? '<em class="here">📍 지금 여기</em>' : '') + '</div>' +
            '<div class="tl-rows">' +
              (r.base ? row('base', '사공방 기본', r.base) : '') +
              (r.side ? row('side', '곁다리', r.side) : '') +
              (r.eng ? row('eng', '영어', r.eng) : '') +
              (r.kor ? row('kor', '국어', r.kor) : '') +
            '</div></div></li>';
      });
      html += '</ol></div>';
    });
    /* 접이식 로드맵 표 (사월이네 기본 뼈대 + 곁다리) */
    html += '<details class="roadmap"><summary>🗺️ 로드맵 표로 보기</summary>';
    kids.forEach(function (k) {
      var rm = (window.ROADMAP && window.ROADMAP[k]) || null;
      if (!rm) return;
      html += '<h3>' + rm.name + ' <small>' + esc(rm.tag) + '</small></h3>';
      html += '<table class="rmtable"><tbody>';
      rm.rows.forEach(function (r) {
        html += '<tr><th>' + esc(r.subject) + '</th><td>' + esc(r.base) +
          (r.side ? '<span class="rmside">곁다리 · ' + esc(r.side) + '</span>' : '') + '</td></tr>';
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
  /* 상태를 원하는 값으로 바로 — 한 번 누르면 즉시 저장 */
  function setStatus(id, next) {
    var b = findBook(id);
    if (!b || !STAT[next] || b.status === next) return;
    BoardStore.mutate(function (s) {
      s.books.forEach(function (x) { if (x.id === id) { x.status = next; x.updatedAt = Date.now(); } });
    }, true);
    setBooks(BoardStore.get().books);
    toast(STAT[next].icon + ' ' + STAT[next].label + '로 바꿨어요');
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
    deletingId = id;
    $('confirmText').textContent = '"' + b.title + '"을(를) 삭제할까요?';
    $('confirmWrap').hidden = false;
  }
  function doDelete() {
    var id = deletingId;
    if (!id) return;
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
    var h = '<h1>📚 우리집 교육 보드</h1><p class="psub">사월이네 기본 + 곁다리 · ' + today() + ' 기준 · 상태: 🟢 하는 중 / 🟡 책장 대기 / ✅ 완료</p>';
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
    (RES.categories || []).forEach(function (c) {
      h += '<table><colgroup><col style="width:22%"><col><col style="width:16%"></colgroup>' +
        '<thead><tr><th>' + c.icon + ' ' + c.name + '</th><th>전집·교재</th><th>내 체크</th></tr></thead><tbody>';
      (c.groups || []).forEach(function (g) {
        (g.steps || []).forEach(function (s, i) {
          h += '<tr><td>' + (i === 0 ? esc(g.label || '') : '') + '</td><td>' + esc(s.name) + '</td><td class="st">' +
            (stTxt[rc[s.id]] || '미체크') + '</td></tr>';
        });
      });
      h += '</tbody></table>';
    });
    h += '<p class="pgbreak"></p>';
    h += '<h2>🏫 사공방 정리 · 로드맵</h2>';
    (RES.library || []).forEach(function (b) {
      h += '<h3>' + b.icon + ' ' + esc(b.title) + (b.sub ? ' <small>(' + esc(b.sub) + ')</small>' : '') + '</h3>';
      (b.rows || []).forEach(function (r) { h += '<p><b>' + esc(r.k) + '</b> ' + esc(r.v) + '</p>'; });
    });
    (RES.memos || []).forEach(function (m) {
      h += '<h3>' + m.icon + ' ' + esc(m.title) + '</h3>';
      (m.rows || []).forEach(function (r) { h += '<p><b>' + esc(r.k) + '</b> ' + esc(r.v) + '</p>'; });
    });
    $('printDoc').innerHTML = h;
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
    if (e.target.closest('[data-resopen]')) {
      openResEntry(e.target.closest('[data-resopen]').dataset.resopen);
      return;
    }
    if (e.target.closest('[data-resback]')) {
      closeResEntry(false);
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
      if (wrap && wrap.id === 'confirmWrap') deletingId = null;
      return;
    }
    if (t.dataset.subject) { ui.subject = t.dataset.subject; render(); return; }
    if (t.dataset.status) { ui.status = t.dataset.status; render(); return; }
    if (t.dataset.act === 'set') { setStatus(t.dataset.id, t.dataset.setstatus); return; }
    if (t.dataset.act === 'edit') { openSheet(t.dataset.id); return; }
    if (t.dataset.act === 'del') { askDelete(t.dataset.id); return; }
  });

  $('fab').addEventListener('click', function () { openSheet(null); });
  $('bookForm').addEventListener('submit', saveBook);
  $('btnDeleteBook').addEventListener('click', function () {
    var id = editingId;
    closeSheet();
    if (id) askDelete(id);
  });
  $('confirmYes').addEventListener('click', doDelete);
  $('btnPrint').addEventListener('click', function () {
    buildPrint();
    window.print();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      $('sheetWrap').hidden = true;
      $('confirmWrap').hidden = true;
    }
  });
  ['fKid', 'fSubject', 'fTrack', 'fStatus'].forEach(function (id) {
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
