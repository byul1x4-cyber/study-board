/* =========================================================
   저장소 — Firestore(family-dashboard-44804) + 이 기기 저장
   문서: families/fam_f3beeff6afe2190f5450cad9  (다모아 가족 문서와 별개)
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

  var state = null;
  var db = null, docRef = null, fsSet = null;
  var mode = 'local';
  var onRemote = null;
  var pushTimer = null;
  var lastError = null;

  function readLS() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeLS(v) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(v)); } catch (e) {}
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function errText(e) {
    if (!e) return '알 수 없는 오류';
    return [e.code, e.message].filter(Boolean).join(': ') || String(e);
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

        return fs.getDoc(ref).then(function (snap) {
          if (snap.exists() && snap.data() && snap.data().state && Array.isArray(snap.data().state.books)) {
            var remote = snap.data().state;
            state = clone(remote);
            writeLS(state);
          } else {
            /* 문서가 비어 있으면 지금 데이터(초기 16권)를 올린다 */
            state = state || seedState();
            return fs.setDoc(ref, { state: clone(state), updatedAt: state.updatedAt || Date.now() });
          }
        }).then(function () {
          fs.onSnapshot(ref, function (s) {
            if (!s.exists()) return;
            if (s.metadata && s.metadata.hasPendingWrites) return;
            var d = s.data();
            if (!d || !d.state || !Array.isArray(d.state.books)) return;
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
    fsSet(docRef, { state: clone(state), updatedAt: state.updatedAt })
      .catch(function (e) { lastError = errText(e); });
  }

  /* 모듈이 열릴 때 이 기기 저장값(없으면 초기 16권)을 먼저 잡아 둔다 */
  state = readLS();
  if (!state || !Array.isArray(state.books)) state = seedState();

  return {
    init: function (onRemoteChange) {
      onRemote = onRemoteChange || null;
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
    resetLocal: function () { state = seedState(); writeLS(state); return state; }
  };
})();
