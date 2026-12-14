import test from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, isMultiAnswer } from '../js/answer-checker.js';

const single = { answers: [2] };
const multi = { answers: [0, 2] };

test('single answer: exact match only', () => {
  assert.equal(isCorrect(single, [2]), true);
  assert.equal(isCorrect(single, [1]), false);
  assert.equal(isCorrect(single, [1, 2]), false);
  assert.equal(isCorrect(single, []), false);
  assert.equal(isCorrect(single, undefined), false);
});

test('multi answer: set equality, order-independent, no partial credit', () => {
  assert.equal(isMultiAnswer(multi), true);
  assert.equal(isMultiAnswer(single), false);
  assert.equal(isCorrect(multi, [2, 0]), true);
  assert.equal(isCorrect(multi, [0]), false);
  assert.equal(isCorrect(multi, [0, 1, 2]), false);
  assert.equal(isCorrect(multi, [0, 1]), false);
});
