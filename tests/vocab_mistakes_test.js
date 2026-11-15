/**
 * vocab_mistakes.js の試験。実行: node tests/vocab_mistakes_test.js
 */
"use strict";
const assert = require("assert");
const V = require("../vocab_mistakes.js");

const TODAY = "2026-11-15";
const P = { id: "v-0038", word: "必要", answer: "どうしても いること" };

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

test("×で選んだ選択肢を1件足す", () => {
  const r = V.appendVocabMistake([], P, "使い終わったもの", TODAY);
  assert.deepStrictEqual(r, [
    { date: TODAY, id: "v-0038", prompt: "必要", given: "使い終わったもの", answer: "どうしても いること" },
  ]);
});
test("元の配列は変えない", () => {
  const src = [];
  V.appendVocabMistake(src, P, "x", TODAY);
  assert.strictEqual(src.length, 0);
});
test("古いデータ（未定義・null・配列でない）でも壊れない", () => {
  assert.deepStrictEqual(V.normalizeVocabMistakes(undefined), []);
  assert.deepStrictEqual(V.normalizeVocabMistakes(null), []);
  assert.deepStrictEqual(V.normalizeVocabMistakes("x"), []);
  assert.strictEqual(V.appendVocabMistake(undefined, P, "x", TODAY).length, 1);
});
test("形の合わない件は捨てる", () => {
  const r = V.normalizeVocabMistakes([null, 1, { id: "v-1" }, { date: TODAY, id: "v-1", given: "a", answer: "b" }]);
  assert.strictEqual(r.length, 1);
});
test("上限を超えたら古い件から捨てる", () => {
  let list = [];
  for (let i = 0; i < V.VOCAB_MISTAKE_MAX + 5; i++) {
    list = V.appendVocabMistake(list, { id: "v-" + i, word: "w", answer: "a" }, "g", TODAY);
  }
  assert.strictEqual(list.length, V.VOCAB_MISTAKE_MAX);
  assert.strictEqual(list[list.length - 1].id, "v-" + (V.VOCAB_MISTAKE_MAX + 4));
  assert.strictEqual(list[0].id, "v-5");
});

if (failed > 0) {
  console.log(failed + " 件失敗");
  process.exit(1);
}
console.log("すべて合格");
