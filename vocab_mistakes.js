/**
 * ことばクイズ（3択）で×だった時の「選んだ選択肢」の記録（DOM に触れない純関数だけ）。
 * ブラウザでは window.VocabMistakes、node では module.exports に公開する。
 * 参照実装は tani_drill/logic.js の recordMistake（単位ドリルの summary.mistakes）。
 * 保存先は store.vocabMistakes（新キー。既存キーの意味は変えない）。
 */
(function (root) {
  "use strict";

  // ---- 定数 ----
  var VOCAB_MISTAKE_MAX = 50; // 保存・バックアップ要約に出す直近の件数

  /** プレーンなオブジェクトか（配列・null は除く）。 */
  function isPlainObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  /** 1件が「まちがえた答え」の形か（日付・id・選んだ答え・正解が文字列）。 */
  function isVocabMistake(m) {
    return (
      isPlainObject(m) &&
      typeof m.date === "string" &&
      typeof m.id === "string" &&
      typeof m.given === "string" &&
      typeof m.answer === "string"
    );
  }

  /** 保存値を安全な配列にする（古いデータ・壊れた値は空配列・形の合わない件は捨てる）。 */
  function normalizeVocabMistakes(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(isVocabMistake).slice(-VOCAB_MISTAKE_MAX);
  }

  /**
   * 間違いを1件足した新しい配列を返す（元の配列は変えない・上限を超えた古い件は捨てる）。
   * p は語彙問題 {id, word, answer}。
   */
  function appendVocabMistake(list, p, given, today) {
    var next = normalizeVocabMistakes(list);
    next.push({ date: today, id: p.id, prompt: p.word, given: String(given), answer: p.answer });
    return next.slice(-VOCAB_MISTAKE_MAX);
  }

  var api = {
    VOCAB_MISTAKE_MAX: VOCAB_MISTAKE_MAX,
    normalizeVocabMistakes: normalizeVocabMistakes,
    appendVocabMistake: appendVocabMistake,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.VocabMistakes = api;
  }
})(typeof window !== "undefined" ? window : this);
