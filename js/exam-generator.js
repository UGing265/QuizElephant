// 50-question exam generator (pure): stratified by chapter, Fisher-Yates, shuffled options.
import { randomInt, shuffle } from './random-utils.js';

export const EXAM_SIZE = 50;

/**
 * Largest-remainder allocation: how many of `size` picks each group gets.
 * Integer maths only. Result sums to `size` and counts[i] <= groupSizes[i].
 */
export function allocateByGroup(groupSizes, size) {
  const total = groupSizes.reduce((a, b) => a + b, 0);
  if (total <= size) return groupSizes.slice();
  const base = groupSizes.map((g) => Math.floor((size * g) / total));
  const rem = groupSizes.map((g) => (size * g) % total);
  let left = size - base.reduce((a, b) => a + b, 0);
  const order = groupSizes
    .map((g, i) => i)
    .sort((a, b) => rem[b] - rem[a] || groupSizes[b] - groupSizes[a] || a - b);
  for (const i of order) {
    if (left <= 0) break;
    base[i] += 1;
    left -= 1;
  }
  return base;
}

/**
 * Build an exam from a question bank.
 * Returns { questionIds, optionOrder } where optionOrder[id][pos] = original option index shown at `pos`.
 */
export function generateExam(questions, size = EXAM_SIZE, rand = randomInt) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('Ngân hàng câu hỏi trống');
  }
  let picked;
  if (questions.length <= size) {
    picked = questions.slice();
  } else {
    const groups = new Map(); // chapter (or "none") -> questions
    for (const q of questions) {
      const key = q.chapter == null ? 'none' : String(q.chapter);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(q);
    }
    const lists = [...groups.values()];
    const counts = allocateByGroup(lists.map((l) => l.length), size);
    picked = lists.flatMap((list, i) => shuffle(list, rand).slice(0, counts[i]));
  }
  picked = shuffle(picked, rand);
  const optionOrder = {};
  for (const q of picked) {
    optionOrder[q.id] = shuffle(q.options.map((_, i) => i), rand);
  }
  return { questionIds: picked.map((q) => q.id), optionOrder };
}
