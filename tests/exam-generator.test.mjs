// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateExam, allocateByGroup, EXAM_SIZE } from '../js/exam-generator.js';
import { randomInt, shuffle } from '../js/random-utils.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const vnr = load('vnr202-questions.json');
const hcm = load('hcm202-questions.json');

const synthetic = (n, chapters = [null]) =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1, chapter: chapters[i % chapters.length], text: `q${i}`,
    options: ['a', 'b', 'c', 'd'], answers: [i % 4], note: null,
  }));

test('randomInt stays in range and rejects bad bounds', () => {
  for (let i = 0; i < 2000; i++) {
    const v = randomInt(7);
    assert.ok(Number.isInteger(v) && v >= 0 && v < 7);
  }
  assert.throws(() => randomInt(0), RangeError);
});

test('shuffle returns a permutation and does not mutate input', () => {
  const src = [1, 2, 3, 4, 5, 6];
  const out = shuffle(src);
  assert.deepEqual([...out].sort(), src);
  assert.deepEqual(src, [1, 2, 3, 4, 5, 6]);
});

test('allocateByGroup: sums to size, proportional, largest remainder', () => {
  assert.deepEqual(allocateByGroup([100, 50, 30, 20], 50), [25, 13, 7, 5]);
  for (const sizes of [[478], [10, 200, 3, 265], [1, 1, 1, 400], [33, 33, 34]]) {
    const out = allocateByGroup(sizes, 50);
    const total = sizes.reduce((a, b) => a + b, 0);
    assert.equal(out.reduce((a, b) => a + b, 0), 50);
    out.forEach((c, i) => {
      const quota = (50 * sizes[i]) / total;
      assert.ok(c === Math.floor(quota) || c === Math.ceil(quota), `${c} vs ${quota}`);
      assert.ok(c <= sizes[i]);
    });
  }
});

test('allocateByGroup: takes everything when bank <= size', () => {
  assert.deepEqual(allocateByGroup([10, 5], 50), [10, 5]);
});

for (const [name, bank] of [['VNR202', vnr], ['HCM202', hcm]]) {
  test(`${name}: exactly 50 unique ids, all from bank, repeatable`, () => {
    const ids = new Set(bank.questions.map((q) => q.id));
    for (let run = 0; run < 50; run++) {
      const { questionIds } = generateExam(bank.questions);
      assert.equal(questionIds.length, EXAM_SIZE);
      assert.equal(new Set(questionIds).size, EXAM_SIZE);
      assert.ok(questionIds.every((id) => ids.has(id)));
    }
  });
}

test('VNR202: chapter counts in exam match proportional allocation', () => {
  const byId = new Map(vnr.questions.map((q) => [q.id, q]));
  const groups = new Map();
  for (const q of vnr.questions) groups.set(String(q.chapter), (groups.get(String(q.chapter)) || 0) + 1);
  const keys = [...groups.keys()];
  const expected = allocateByGroup(keys.map((k) => groups.get(k)), EXAM_SIZE);
  const { questionIds } = generateExam(vnr.questions);
  const got = {};
  for (const id of questionIds) got[String(byId.get(id).chapter)] = (got[String(byId.get(id).chapter)] || 0) + 1;
  keys.forEach((k, i) => assert.equal(got[k] || 0, expected[i], `chapter ${k}`));
  assert.equal(expected.reduce((a, b) => a + b, 0), 50);
});

test('option shuffle is a permutation and maps answers back to the same text', () => {
  const { questionIds, optionOrder } = generateExam(vnr.questions);
  const byId = new Map(vnr.questions.map((q) => [q.id, q]));
  for (const id of questionIds) {
    const q = byId.get(id);
    const order = optionOrder[id];
    assert.deepEqual([...order].sort((a, b) => a - b), q.options.map((_, i) => i));
    const shown = order.map((orig) => q.options[orig]); // what the user sees
    const correctPositions = order.map((o, pos) => (q.answers.includes(o) ? pos : -1)).filter((p) => p >= 0);
    assert.deepEqual(correctPositions.map((p) => shown[p]).sort(), q.answers.map((a) => q.options[a]).sort());
  }
});

test('bank smaller than 50 returns all questions', () => {
  const bank = synthetic(12);
  const { questionIds, optionOrder } = generateExam(bank);
  assert.deepEqual([...questionIds].sort((a, b) => a - b), bank.map((q) => q.id));
  assert.equal(Object.keys(optionOrder).length, 12);
});

test('bank of exactly 50 and 51 both yield 50 unique', () => {
  for (const n of [50, 51]) {
    const { questionIds } = generateExam(synthetic(n, [1, 2, 3]));
    assert.equal(new Set(questionIds).size, 50);
  }
});

test('empty bank throws', () => {
  assert.throws(() => generateExam([]));
});
