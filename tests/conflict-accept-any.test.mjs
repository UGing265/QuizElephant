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

test('saved session is dropped when the bank size changed', async () => {
  const { restoreSession } = await import('../js/quiz-session-state.js');
  const byId = new Map([1, 2, 3].map((id) => [id, { id, options: ['a', 'b'], answers: [0] }]));
  const raw = { mode: 'practice', questionIds: [1, 2], responses: { 1: [0] } };
  assert.equal(restoreSession({ ...raw, bankSize: 2 }, 'practice', byId), null);
  assert.equal(restoreSession(raw, 'practice', byId), null);
  assert.notEqual(restoreSession({ ...raw, bankSize: 3 }, 'practice', byId), null);
});
