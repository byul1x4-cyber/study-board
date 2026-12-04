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
    doing:   { label: '푸는 중', icon: '🟢' },
    waiting: { label: '책장 대기', icon: '🟡' },
    done:    { label: '완료', icon: '✅' }
  };
  var TRACK = { base: '사공방 기본', side: '곁다리' };

  var ui = { view: 'books', kid: 'minguk', subject: 'all', status: 'all' };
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
  function inKid(b) { return ui.kid === 'all' || b.kid === ui.kid; }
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
    html += '<button data-status="doing" class="s-doing ' + (ui.status === 'doing' ? 'on' : '') + '"><b>' + c.doing + '</b>푸는 중</button>';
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
    if (ui.kid === 'all') meta.push(KID[b.kid] ? KID[b.kid].icon + ' ' + KID[b.kid].label : '');
    meta.push(sj.icon + ' ' + sj.label);
    meta.push(TRACK[b.track] || TRACK.base);
    if (b.stage) meta.push(b.stage);
    return '' +
      '<article class="card ' + esc(b.status) + '" data-id="' + esc(b.id) + '">' +
        '<div class="card-top">' +
          '<h3>' + esc(b.title) + '</h3>' +
          '<button class="badge ' + esc(b.status) + '" data-act="cycle" data-id="' + esc(b.id) + '" ' +
            'aria-label="상태 바꾸기 (누를 때마다 푸는 중 → 대기 → 완료)">' + s.icon + ' ' + s.label + '</button>' +
        '</div>' +
        '<p class="meta">' + meta.filter(Boolean).map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</p>' +
        (b.memo ? '<p class="memo">' + esc(b.memo) + '</p>' : '') +
        '<div class="card-foot">' +
          '<button data-act="edit" data-id="' + esc(b.id) + '">✏️ 수정</button>' +
          '<button data-act="del" data-id="' + esc(b.id) + '" class="del">🗑️ 삭제</button>' +
        '</div>' +
      '</article>';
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
        '<circle class="fg" cx="60" cy="60" r="52" stroke-linecap="' + (pct > 0 ? 'round' : 'butt') +
          '" stroke-dasharray="' + dash + '"></circle>' +
      '</svg>' +
      '<div class="ringtxt"><b>' + pct + '%</b><span>완료율</span></div></div>';
    html += '<div class="sumstats">' +
      '<div><span>전체</span><b>' + c.total + '권</b></div>' +
      '<div class="c-doing"><span>🟢 푸는 중</span><b>' + c.doing + '</b></div>' +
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
          '<em>' + cc.total + '권 · 완료 ' + cc.done + ' · 푸는 중 ' + cc.doing + '</em></div>' +
        '<div class="sbar">' +
          (cc.done ? '<span class="done" style="width:' + p(cc.done) + '"></span>' : '') +
          (cc.doing ? '<span class="doing" style="width:' + p(cc.doing) + '"></span>' : '') +
          (cc.waiting ? '<span class="waiting" style="width:' + p(cc.waiting) + '"></span>' : '') +
        '</div></div>';
    });
    if (!anySubj) html += '<div class="empty">아직 책이 없어요.</div>';
    html += '</div><div class="legend">' +
      '<span><i style="background:#2F6A3E"></i>푸는 중</span>' +
      '<span><i style="background:#D9861F"></i>책장 대기</span>' +
      '<span><i style="background:#A9A196"></i>완료</span></div></div></div>';

    /* 구분별 */
    var base = sc.filter(function (b) { return b.track === 'base'; }).length;
    var side = sc.filter(function (b) { return b.track === 'side'; }).length;
    var tot = base + side || 1;
    html += '<div class="section"><h2>구분별 비중</h2><div class="panel"><div class="track">';
    html += '<div class="trow"><div class="tl"><span>🟩 사공방 기본</span><em>' + base + '권 · ' + Math.round(base / tot * 100) + '%</em></div>' +
      '<div class="tbar"><span class="base" style="width:' + (base / tot * 100).toFixed(2) + '%"></span></div></div>';
    html += '<div class="trow"><div class="tl"><span>🟧 곁다리</span><em>' + side + '권 · ' + Math.round(side / tot * 100) + '%</em></div>' +
      '<div class="tbar"><span class="side" style="width:' + (side / tot * 100).toFixed(2) + '%"></span></div></div>';
    html += '</div></div></div>';

    /* 아이별 (전체일 때) */
    if (ui.kid === 'all') {
      html += '<div class="section"><h2>아이별</h2><div class="panel"><div class="split">';
      ['minguk', 'ijoon'].forEach(function (k) {
        var cc = counts(books.filter(function (b) { return b.kid === k; }));
        var p2 = cc.total ? Math.round(cc.done / cc.total * 100) : 0;
        html += '<div><span>' + KID[k].icon + ' ' + KID[k].label + ' (' + KID[k].age + ')</span>' +
          '<b>' + cc.total + '권 · ' + p2 + '%</b><br>' +
          '<span>🟢 ' + cc.doing + ' · 🟡 ' + cc.waiting + ' · ✅ ' + cc.done + '</span></div>';
      });
      html += '</div></div></div>';
    }
    html += '<p class="tl-note">문제집 탭에서 상태를 바꾸면 이 그래프도 바로 따라와요.</p>';
    main.innerHTML = html;
  }

  /* ---------- 타임라인 탭 ---------- */
  function renderTimeline() {
    var kids = ui.kid === 'all' ? ['minguk', 'ijoon'] : [ui.kid];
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
  var CYCLE = { doing: 'waiting', waiting: 'done', done: 'doing' };
  function cycle(id) {
    var b = findBook(id);
    if (!b) return;
    var next = CYCLE[b.status] || 'doing';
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
    segPick($('fKid'), b ? safeKid(b.kid) : (ui.kid === 'all' ? 'minguk' : ui.kid));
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
    var h = '<h1>📚 우리집 교육 보드</h1><p class="psub">사월이네 기본 + 곁다리 · ' + today() + ' 기준 · 상태: 🟢 푸는 중 / 🟡 책장 대기 / ✅ 완료</p>';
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
      render();
      window.scrollTo({ top: 0 });
      return;
    }
    if (e.target.closest('#kidTabs button')) {
      ui.kid = e.target.closest('button').dataset.kid;
      render();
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
    if (t.dataset.act === 'cycle') { cycle(t.dataset.id); return; }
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

  /* ---------- 시작 ---------- */
  function boot() {
    setBooks(BoardStore.get().books);
    render();
    syncText();
    BoardStore.init(function (state) {
      if (state) { setBooks(state.books); render(); }
      syncText();
    }).then(function (res) {
      setBooks((res.state || BoardStore.get()).books);
      render();
      syncText();
    });
  }
  boot();
})();
