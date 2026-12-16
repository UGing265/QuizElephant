import test from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, isMultiAnswer } from '../js/answer-checker.js';

const q = { answers: [0, 2], acceptAny: true };

test('acceptAny question is single choice', () => {
  assert.equal(isMultiAnswer(q), false);
});

test('acceptAny: any one disputed answer is correct', () => {
  assert.equal(isCorrect(q, [0]), true);
  assert.equal(isCorrect(q, [2]), true);
  assert.equal(isCorrect(q, [1]), false);
  assert.equal(isCorrect(q, [0, 2]), false);
  assert.equal(isCorrect(q, []), false);
});
