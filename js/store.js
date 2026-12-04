/* =========================================================
   저장소 — Firestore(family-dashboard-44804) + 이 기기 저장
   문서: families/fam_f3beeff6afe2190f5450cad9  (다모아 가족 문서와 별개)
   · state      : 문제집 16권 + 진행 상태 (기존 그대로)
   · resources  : 📖 교육자료 전집·교재 보유/완료 체크 (별도 필드, books는 건드리지 않음)
   · customResources  : 사용자가 직접 추가한 전집·교재 항목
   · customCategories : 사용자가 만든 새 영역
   · customPosts      : 사용자가 새로 쓴 교육자료 글
   · resourceEdits    : 기본 글·항목의 제목/부제/본문/이름 덮어쓰기
   · routineOverrides : ☀️ 매일 루틴·📌 기본 방향 카드만 따로 고친 내용 { 'mm-minguk-daily': {rows} }
   · schedules        : 🗓️ 주간 시간표 { minguk: {...}, ijoon: {...} } (2026-12-04)
   ========================================================= */
window.BoardStore = (function () {
  'use strict';

  var CFG = {
    apiKey: 'AIzaSyC4xtA0T7FcMzd0SRYykxnpolxCFRZ-bdY',
    authDomain: 'family-dashboard-44804.firebaseapp.com',
    projectId: 'family-dashboard-44804',
    storageBucket: 'family-dashboard-44804.firebasestorage.app',
    messagingSenderId: '469417903545',
    appId: '1:469417903545:web:d8667da78ac3134443e268'
  };
  var COLLECTION = 'families';
  var DOC_ID = 'fam_f3beeff6afe2190f5450cad9';
  var LS_KEY = 'study-board-state-v1';
  var LS_RES = 'study-board-res-checks-v1';
  var LS_X = 'study-board-res-extra-v1';
  var LS_SCHED = 'study-board-schedules-v1';

  var state = null;
  var resources = {};
  var extra = { res: [], cats: [], posts: [], edits: {}, routines: {} };
  var schedules = {};          /* { minguk: { days:{mon..sun}, memo }, ijoon: {...} } */
  var schedRemote = '{}';      /* 마지막으로 서버에서 확인한 schedules (내 저장이 되돌려지지 않게) */
  var schedNeedPush = false;   /* 이 기기에만 있던 시간표를 서버로 올려야 하는 경우 */
  var db = null, docRef = null, fsSet = null;
  var mode = 'local';
  var onRemote = null, onResRemote = null;
  var pushTimer = null, resPushTimer = null, extraTimer = null;
  var lastError = null;

  function readLS() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeLS(v) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(v)); } catch (e) {}
  }
  function readLSRes() {
    try { return JSON.parse(localStorage.getItem(LS_RES) || 'null'); } catch (e) { return null; }
  }
  function writeLSRes(v) {
    try { localStorage.setItem(LS_RES, JSON.stringify(v)); } catch (e) {}
  }
  function readLSX() {
    try { return JSON.parse(localStorage.getItem(LS_X) || 'null'); } catch (e) { return null; }
  }
  function writeLSX(v) {
    try { localStorage.setItem(LS_X, JSON.stringify(v)); } catch (e) {}
  }
  function readLSSched() {
    try { return JSON.parse(localStorage.getItem(LS_SCHED) || 'null'); } catch (e) { return null; }
  }
  function writeLSSched(v) {
    try { localStorage.setItem(LS_SCHED, JSON.stringify(v)); } catch (e) {}
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function errText(e) {
    if (!e) return '알 수 없는 오류';
    return [e.code, e.message].filter(Boolean).join(': ') || String(e);
  }
  function isMap(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function isArr(v) { return Array.isArray(v); }
  function normExtra(d) {
    var o = {
      res: isArr(d.customResources) ? d.customResources : [],
      cats: isArr(d.customCategories) ? d.customCategories : [],
      posts: isArr(d.customPosts) ? d.customPosts : [],
      edits: isMap(d.resourceEdits) ? d.resourceEdits : {},
      routines: isMap(d.routineOverrides) ? d.routineOverrides : {}
    };
    return o;
  }
  function seedState() {
    var now = Date.now();
    var books = (window.SEED_BOOKS || []).map(function (b, i) {
      var o = clone(b);
      o.order = i;
      o.createdAt = now;
      o.updatedAt = now;
      return o;
    });
    return { books: books, updatedAt: now };
  }

  function connect() {
    return import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js').then(function (appMod) {
      return import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js').then(function (fs) {
        var app = (appMod.getApps && appMod.getApps().length) ? appMod.getApp() : appMod.initializeApp(CFG);
        var nextDb;
        try { nextDb = fs.initializeFirestore(app, { experimentalForceLongPolling: true }); }
        catch (e) { nextDb = fs.getFirestore(app); }
        var ref = fs.doc(nextDb, COLLECTION, DOC_ID);
        db = nextDb; docRef = ref; fsSet = fs.setDoc;
        var MERGE = { merge: true };

        return fs.getDoc(ref).then(function (snap) {
          if (snap.exists() && snap.data() && snap.data().state && Array.isArray(snap.data().state.books)) {
            var d0 = snap.data();
            state = clone(d0.state);
            writeLS(state);
            if (isMap(d0.resources)) { resources = clone(d0.resources); writeLSRes(resources); }
            if (isArr(d0.customResources) || isArr(d0.customCategories) ||
                isArr(d0.customPosts) || isMap(d0.resourceEdits) || isMap(d0.routineOverrides)) {
              extra = clone(normExtra(d0));
              writeLSX(extra);
            }
            /* 🗓️ 시간표 — 서버에 있으면 서버 것, 없으면 이 기기 것을 올린다 */
            if (isMap(d0.schedules)) {
              schedules = clone(d0.schedules);
              writeLSSched(schedules);
              schedRemote = JSON.stringify(schedules);
            } else {
              schedRemote = '{}';
              if (Object.keys(schedules).length) schedNeedPush = true;
            }
          } else {
            /* 문서가 비어 있으면 지금 데이터(초기 16권)를 올린다 — merge로 다른 필드 보존 */
            state = state || seedState();
            return fs.setDoc(ref, { state: clone(state), updatedAt: state.updatedAt || Date.now() }, MERGE);
          }
        }).then(function () {
          if (schedNeedPush) { schedNeedPush = false; pushSchedules(); }
          fs.onSnapshot(ref, function (s) {
            if (!s.exists()) return;
            if (s.metadata && s.metadata.hasPendingWrites) return;
            var d = s.data() || {};
            /* 📖 교육자료 체크 — 별도 필드라 문제집 상태와 따로 논다 */
            if (isMap(d.resources) && JSON.stringify(d.resources) !== JSON.stringify(resources)) {
              resources = clone(d.resources);
              writeLSRes(resources);
              if (onResRemote) onResRemote(resources);
            }
            /* 🗓️ 시간표 — 다른 기기에서 고치면 따라온다 */
            if (isMap(d.schedules)) {
              var schedTxt = JSON.stringify(d.schedules);
              if (schedTxt !== schedRemote) {
                schedRemote = schedTxt;
                schedules = clone(d.schedules);
                writeLSSched(schedules);
                if (onResRemote) onResRemote(resources);
              }
            }
            /* 사용자가 추가한 전집·새 영역·새 글·고친 글 — 다른 기기에서 바뀌면 따라온다 */
            if (isArr(d.customResources) || isArr(d.customCategories) ||
                isArr(d.customPosts) || isMap(d.resourceEdits) || isMap(d.routineOverrides)) {
              var nx = normExtra(d);
              if (JSON.stringify(nx) !== JSON.stringify(extra)) {
                extra = clone(nx);
                writeLSX(extra);
                if (onResRemote) onResRemote(resources);
              }
            }
            if (!d.state || !Array.isArray(d.state.books)) return;
            if (state && d.state.updatedAt === state.updatedAt) return;
            state = clone(d.state);
            writeLS(state);
            mode = 'firebase';
            lastError = null;
            if (onRemote) onRemote(state);
          }, function (e) {
            lastError = errText(e);
            mode = 'local';
            if (onRemote) onRemote(null);
          });
          mode = 'firebase';
          lastError = null;
          return mode;
        });
      });
    });
  }

  function push() {
    if (mode !== 'firebase' || !docRef || !fsSet) return;
    fsSet(docRef, { state: clone(state), updatedAt: state.updatedAt }, { merge: true })
      .catch(function (e) { lastError = errText(e); });
  }
  function pushResources() {
    if (mode !== 'firebase' || !docRef || !fsSet) return;
    fsSet(docRef, { resources: clone(resources), resourcesUpdatedAt: Date.now() }, { merge: true })
      .catch(function (e) { lastError = errText(e); });
  }
  function pushExtra() {
    if (mode !== 'firebase' || !docRef || !fsSet) return;
    fsSet(docRef, {
      customResources: clone(extra.res),
      customCategories: clone(extra.cats),
      customPosts: clone(extra.posts),
      resourceEdits: clone(extra.edits),
      routineOverrides: clone(extra.routines),
      customUpdatedAt: Date.now()
    }, { merge: true }).catch(function (e) { lastError = errText(e); });
  }
  /* 🗓️ 시간표 저장 — 바뀐 아이만 merge 로 올린다(다른 아이 시간표는 건드리지 않음) */
  function pushSchedules(kid) {
    if (mode !== 'firebase' || !docRef || !fsSet) return;
    var only = {};
    if (kid && schedules[kid]) only[kid] = clone(schedules[kid]);
    else only = clone(schedules);
    fsSet(docRef, { schedules: only, schedulesUpdatedAt: Date.now() }, { merge: true })
      .catch(function (e) { lastError = errText(e); });
  }
  function queueExtra() {
    writeLSX(extra);
    clearTimeout(extraTimer);
    extraTimer = setTimeout(pushExtra, 350);
  }
  function upsert(list, obj, key) {
    var found = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i][key] === obj[key]) { list[i] = obj; found = true; break; }
    }
    if (!found) list.push(obj);
    return list;
  }

  /* 모듈이 열릴 때 이 기기 저장값(없으면 초기 16권)을 먼저 잡아 둔다 */
  state = readLS();
  if (!state || !Array.isArray(state.books)) state = seedState();
  var savedRes = readLSRes();
  if (isMap(savedRes)) resources = savedRes;
  var savedX = readLSX();
  if (isMap(savedX)) extra = clone(normExtra(savedX));
  var savedSched = readLSSched();
  if (isMap(savedSched)) schedules = clone(savedSched);

  return {
    init: function (onRemoteChange, onResourcesChange) {
      onRemote = onRemoteChange || null;
      onResRemote = onResourcesChange || null;
      if (!state || !Array.isArray(state.books)) state = seedState();
      return connect().then(function () {
        return { mode: mode, state: state, error: null };
      }).catch(function (e) {
        lastError = errText(e);
        mode = 'local';
        return { mode: 'local', state: state, error: lastError };
      });
    },
    get: function () { return state; },
    get mode() { return mode; },
    get error() { return lastError; },
    /* fn(stateClone) 로 고친 뒤 저장. immediate=true면 바로 서버 저장 */
    mutate: function (fn, immediate) {
      var next = clone(state || seedState());
      fn(next);
      next.updatedAt = Date.now();
      state = next;
      writeLS(state);
      if (immediate) { clearTimeout(pushTimer); push(); }
      else {
        clearTimeout(pushTimer);
        pushTimer = setTimeout(push, 500);
      }
      return state;
    },
    /* ---------- 📖 교육자료 체크 (미체크 · 보유 · 완료) ---------- */
    getResources: function () { return resources; },
    setResource: function (id, val) {
      if (!id) return resources;
      var next = clone(resources);
      if (val === 'own' || val === 'done') next[id] = val;
      else delete next[id];
      resources = next;
      writeLSRes(resources);
      clearTimeout(resPushTimer);
      resPushTimer = setTimeout(pushResources, 400);
      return resources;
    },
    resetLocal: function () { state = seedState(); writeLS(state); return state; },

    /* ---------- 📖 사용자가 추가·수정한 교육자료 ---------- */
    getCustomResources: function () { return extra.res; },
    getCustomCategories: function () { return extra.cats; },
    getCustomPosts: function () { return extra.posts; },
    getEdits: function () { return extra.edits; },
    getRoutineOverrides: function () { return extra.routines; },

    /* ☀️ 매일 루틴·📌 기본 방향 카드만 따로 고치기 (null이면 원본 복구) */
    setRoutine: function (id, obj) {
      if (!id) return extra.routines;
      var next = clone(extra.routines);
      if (obj) { var o = clone(obj); o.updatedAt = Date.now(); next[id] = o; }
      else delete next[id];
      extra.routines = next;
      queueExtra();
      return extra.routines;
    },

    /* 전집 항목 추가·수정 (id로 같은 항목을 찾아 교체) */
    saveCustomResource: function (item) {
      if (!item || !item.id) return extra.res;
      upsert(extra.res, clone(item), 'id');
      queueExtra();
      return extra.res;
    },
    removeCustomResource: function (id) {
      extra.res = extra.res.filter(function (x) { return x.id !== id; });
      queueExtra();
      return extra.res;
    },
    saveCustomCategory: function (cat) {
      if (!cat || !cat.id) return extra.cats;
      upsert(extra.cats, clone(cat), 'id');
      queueExtra();
      return extra.cats;
    },
    removeCustomCategory: function (id) {
      extra.cats = extra.cats.filter(function (x) { return x.id !== id; });
      queueExtra();
      return extra.cats;
    },

    /* 새 교육자료 글 */
    saveCustomPost: function (post) {
      if (!post || !post.id) return extra.posts;
      upsert(extra.posts, clone(post), 'id');
      queueExtra();
      return extra.posts;
    },
    removeCustomPost: function (id) {
      extra.posts = extra.posts.filter(function (x) { return x.id !== id; });
      queueExtra();
      return extra.posts;
    },

    /* ---------- 🗓️ 주간 시간표 (민국·이준) ---------- */
    getSchedules: function () { return schedules; },
    getSchedule: function (kid) { return (kid && isMap(schedules[kid])) ? schedules[kid] : {}; },
    saveSchedule: function (kid, obj) {
      if (!kid) return schedules;
      var next = clone(obj || {});
      next.updatedAt = Date.now();
      var all = clone(schedules);
      all[kid] = next;
      schedules = all;
      writeLSSched(schedules);
      /* 내가 방금 쓴 값으로 기준을 옮겨 — 저장 중에 들어온 옛 스냅샷이 되돌리지 않게 */
      schedRemote = JSON.stringify(schedules);
      pushSchedules(kid);
      return schedules;
    },

    /* 기본 글·항목 덮어쓰기 (null이면 원본으로 복구) */
    setEdit: function (id, obj) {
      if (!id) return extra.edits;
      var next = clone(extra.edits);
      if (obj) next[id] = obj; else delete next[id];
      extra.edits = next;
      queueExtra();
      return extra.edits;
    }
  };
})();
