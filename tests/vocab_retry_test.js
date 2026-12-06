/**
 * vocab_retry.js の試験。実行: node tests/vocab_retry_test.js
 */
"use strict";
const assert = require("assert");
const R = require("../vocab_retry.js");
const W = require("../week.js");

const TODAY = "2026-12-06";
const IDS = ["v-0038", "v-0001", "v-0002", "v-0003", "v-0004"];

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("ok   " + name);
  } catch (e) {
    failed += 1;
    console.log("FAIL " + name + "\n" + e.stack);
  }
}

test("×の語だけが本編の順で再出題に積まれる", () => {
  const results = { "v-0038": "x", "v-0001": "o", "v-0002": "x", "v-0003": "o", "v-0004": "o" };
  assert.deepStrictEqual(R.buildRetry(IDS, results), { ids: ["v-0038", "v-0002"], index: 0, results: {} });
});
test("×が無ければ再出題は作らない", () => {
  assert.strictEqual(R.buildRetry(IDS, { "v-0038": "o" }), null);
  assert.strictEqual(R.buildRetry(IDS, {}), null);
});
test("再出題の答えは retry だけを進め、元は変えない（SRS・本編の結果には触れない）", () => {
  const retry = { ids: ["v-0038", "v-0002"], index: 0, results: {} };
  const next = R.answerRetry(retry, "v-0038", true);
  assert.deepStrictEqual(next, { ids: ["v-0038", "v-0002"], index: 1, results: { "v-0038": "o" } });
  assert.strictEqual(retry.index, 0);
  assert.ok(!("recordAnswer" in R));
});
test("再出題の途中から再開できる", () => {
  const session = {
    date: TODAY, ids: IDS, index: 5, results: { "v-0038": "x", "v-0002": "x" }, masteredBefore: 3,
    retry: { ids: ["v-0038", "v-0002"], index: 1, results: { "v-0038": "o" } },
  };
  const r = R.resumeSession(session, TODAY);
  assert.deepStrictEqual(r.retry, { ids: ["v-0038", "v-0002"], index: 1, results: { "v-0038": "o" } });
  assert.strictEqual(r.index, 5);
});
test("ids に無い語・知らない語は飛ばし、index も詰める", () => {
  const session = {
    date: TODAY, ids: IDS, index: 5, results: {},
    retry: { ids: ["v-9999", "v-0038", "v-0002"], index: 2, results: {} },
  };
  const r = R.sanitizeRetry(session);
  assert.deepStrictEqual(r.ids, ["v-0038", "v-0002"]);
  assert.strictEqual(r.index, 1);
  const r2 = R.sanitizeRetry({ ...session, retry: { ...session.retry, index: 1 } }, (id) => id !== "v-0002");
  assert.deepStrictEqual(r2.ids, ["v-0038"]);
});
test("index 超過・形の壊れた retry は null（飛ばして終わる）", () => {
  const base = { date: TODAY, ids: IDS, index: 5, results: {} };
  assert.strictEqual(R.sanitizeRetry({ ...base, retry: { ids: ["v-0038"], index: 1, results: {} } }), null);
  assert.strictEqual(R.sanitizeRetry({ ...base, retry: { ids: ["v-0038"], index: 9, results: {} } }), null);
  assert.strictEqual(R.sanitizeRetry({ ...base, retry: { ids: ["x"], index: 0 } }), null);
  assert.strictEqual(R.sanitizeRetry({ ...base, retry: "x" }), null);
  assert.strictEqual(R.sanitizeRetry({ ...base, retry: { ids: "x", index: 0 } }), null);
  assert.strictEqual(R.sanitizeRetry({ ...base }), null);
  // 本編も再出題も終わっていれば再開しない
  assert.strictEqual(R.resumeSession({ ...base, retry: { ids: ["v-0038"], index: 9, results: {} } }, TODAY), null);
});
test("日付をまたいだセッション（retry ごと）は捨てる", () => {
  const session = {
    date: "2026-12-05", ids: IDS, index: 5, results: {},
    retry: { ids: ["v-0038"], index: 0, results: {} },
  };
  assert.strictEqual(R.resumeSession(session, TODAY), null);
  assert.strictEqual(R.resumeSession(null, TODAY), null);
});
test("本編の途中は retry が無くても再開できる", () => {
  const r = R.resumeSession({ date: TODAY, ids: IDS, index: 2, results: {} }, TODAY);
  assert.strictEqual(r.index, 2);
  assert.strictEqual(r.retry, null);
});
test("本編終了・再出題中は「できた」にならず、再出題を終えたら「できた」", () => {
  const done5 = { date: TODAY, ids: IDS, index: 5 };
  assert.strictEqual(W.sessionFinished(done5), true);
  assert.strictEqual(W.sessionFinished({ ...done5, index: 4 }), false);
  assert.strictEqual(W.sessionFinished({ ...done5, retry: { ids: ["v-0038"], index: 0, results: {} } }), false);
  assert.strictEqual(W.sessionFinished({ ...done5, retry: { ids: ["v-0038"], index: 1, results: {} } }), true);
  assert.strictEqual(W.stepRestKind({ ...done5, retry: { ids: ["v-0038"], index: 0, results: {} } }, TODAY), "rest");
  assert.strictEqual(W.stepRestKind({ ...done5, retry: { ids: ["v-0038"], index: 1, results: {} } }, TODAY), "done");
  assert.strictEqual(W.stepRestKind({ ...done5, retry: "壊れ" }, TODAY), "done");
});
test("vocabRetryLog の整形：壊れた値は空・形の合わない件は捨てる", () => {
  assert.deepStrictEqual(R.normalizeRetryLog(undefined), []);
  assert.deepStrictEqual(R.normalizeRetryLog("x"), []);
  const good = { date: TODAY, id: "v-0038", word: "必要", ok: false };
  assert.deepStrictEqual(R.normalizeRetryLog([null, 1, { id: "v-1" }, { ...good, ok: "x" }, good]), [good]);
});
test("vocabRetryLog は直近20件まで・元の配列は変えない", () => {
  let list = [];
  for (let i = 0; i < R.VOCAB_RETRY_LOG_MAX + 5; i++) {
    list = R.appendRetryLog(list, { id: "v-" + i, word: "w" }, i % 2 === 0, TODAY);
  }
  assert.strictEqual(R.VOCAB_RETRY_LOG_MAX, 20);
  assert.strictEqual(list.length, 20);
  assert.strictEqual(list[0].id, "v-5");
  assert.strictEqual(list[19].id, "v-24");
  const src = [];
  R.appendRetryLog(src, { id: "v-1", word: "w" }, true, TODAY);
  assert.strictEqual(src.length, 0);
  assert.deepStrictEqual(R.appendRetryLog([], { id: "v-0038", word: "必要" }, false, TODAY), [
    { date: TODAY, id: "v-0038", word: "必要", ok: false },
  ]);
});

if (failed > 0) {
  console.log(failed + " 件失敗");
  process.exit(1);
}
console.log("すべて合格");
