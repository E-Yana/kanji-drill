/**
 * ことばクイズの「もういちど」（本編の最後に×の語だけ答えを隠して出し直す）の純関数（DOM に触れない）。
 * ブラウザでは window.VocabRetry、node では module.exports に公開する。
 * 型の元は都道府県ドリル v20（⑥の再出題）。再出題の結果は SRS（箱・history・wrongCount）にも
 * store.vocabMistakes にも入れず、store.vocabRetryLog（別保存先）にだけ残す。
 * セッション内の形: vocabSession.retry = { ids, index, results }
 */
(function (root) {
  "use strict";

  // ---- 定数 ----
  var VOCAB_RETRY_LOG_MAX = 20; // 保存・バックアップ要約に出す直近の件数
  var RESULT_NG = "x"; // 本編の結果の不正解

  /** プレーンなオブジェクトか（配列・null は除く）。 */
  function isPlainObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  /** 1件が再出題ログの形か（日付・id・語が文字列、ok が真偽値）。 */
  function isRetryLogEntry(e) {
    return (
      isPlainObject(e) &&
      typeof e.date === "string" &&
      typeof e.id === "string" &&
      typeof e.word === "string" &&
      typeof e.ok === "boolean"
    );
  }

  /** 保存値を安全な配列にする（壊れた値は空配列・形の合わない件は捨てる・直近の上限まで）。 */
  function normalizeRetryLog(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(isRetryLogEntry).slice(-VOCAB_RETRY_LOG_MAX);
  }

  /** 再出題の結果を1件足した新しい配列を返す（元は変えない）。p は語彙問題 {id, word}。 */
  function appendRetryLog(list, p, ok, today) {
    var next = normalizeRetryLog(list);
    next.push({ date: today, id: p.id, word: p.word, ok: !!ok });
    return next.slice(-VOCAB_RETRY_LOG_MAX);
  }

  /** 本編の結果（id -> "o"/"x"）から、×の語だけを本編の順に積んだ再出題を作る。×が無ければ null。 */
  function buildRetry(ids, results) {
    var wrong = (ids || []).filter(function (id) {
      return (results || {})[id] === RESULT_NG;
    });
    return wrong.length > 0 ? { ids: wrong, index: 0, results: {} } : null;
  }

  /**
   * 保存された retry を安全な形にする。本編の ids に無い語・isKnown が偽の語は外し、
   * 外した分だけ index も詰める。形が壊れている・残りが無い（index 超過）なら null。
   */
  function sanitizeRetry(session, isKnown) {
    var retry = session && session.retry;
    if (!isPlainObject(retry) || !Array.isArray(retry.ids) || typeof retry.index !== "number") return null;
    var mainIds = Array.isArray(session.ids) ? session.ids : [];
    var keep = function (id) {
      return typeof id === "string" && mainIds.indexOf(id) >= 0 && (!isKnown || isKnown(id));
    };
    var ids = retry.ids.filter(keep);
    var done = retry.ids.slice(0, Math.max(0, Math.floor(retry.index))).filter(keep).length;
    if (done >= ids.length) return null;
    return { ids: ids, index: done, results: isPlainObject(retry.results) ? retry.results : {} };
  }

  /**
   * 今日の途中セッションを続きから再開できる形にする。再開できなければ null。
   * 日付が違う・本編も再出題も終わっている場合は null（呼び出し側が新しく組む）。
   */
  function resumeSession(session, today, isKnown) {
    if (!isPlainObject(session) || session.date !== today || !Array.isArray(session.ids)) return null;
    var retry = sanitizeRetry(session, isKnown);
    if (session.index >= session.ids.length && !retry) return null;
    return {
      ids: session.ids,
      index: session.index,
      results: isPlainObject(session.results) ? session.results : {},
      masteredBefore: session.masteredBefore,
      retry: retry,
    };
  }

  /** 再出題の1問に答えた後の retry を返す（元は変えない）。 */
  function answerRetry(retry, id, ok) {
    var results = Object.assign({}, retry.results);
    results[id] = ok ? "o" : "x";
    return { ids: retry.ids, index: retry.index + 1, results: results };
  }

  var api = {
    VOCAB_RETRY_LOG_MAX: VOCAB_RETRY_LOG_MAX,
    normalizeRetryLog: normalizeRetryLog,
    appendRetryLog: appendRetryLog,
    buildRetry: buildRetry,
    sanitizeRetry: sanitizeRetry,
    resumeSession: resumeSession,
    answerRetry: answerRetry,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.VocabRetry = api;
  }
})(typeof window !== "undefined" ? window : this);
