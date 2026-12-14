import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPracticeSession, createExamSession, indexQuestions, visibleIds, setChapterFilter,
  commitAnswer, toggleExamOption, questionStatus, isRevealed, submitExam, gradeSession, restoreSession,
} from '../js/quiz-session-state.js';
import { formatElapsed } from '../js/exam-elapsed-timer.js';
import { validateBank } from '../js/question-bank-loader.js';

const mk = (id, chapter, answers = [0]) => ({ id, chapter, text: `q${id}`, options: ['a', 'b', 'c'], answers, note: null });
const bank = { questions: [mk(1, 1), mk(2, 2), mk(3, null), mk(4, 1, [0, 1])] };
const byId = indexQuestions(bank);

test('practice: commit locks, status correct/wrong', () => {
  const s = createPracticeSession(bank);
  assert.equal(commitAnswer(s, byId.get(1), [0]), true);
  assert.equal(commitAnswer(s, byId.get(1), [1]), false); // locked
  assert.equal(questionStatus(s, byId.get(1)), 'correct');
  commitAnswer(s, byId.get(2), [2]);
  assert.equal(questionStatus(s, byId.get(2)), 'wrong');
  assert.equal(questionStatus(s, byId.get(3)), 'unanswered');
});

test('chapter filter keeps responses', () => {
  const s = createPracticeSession(bank);
  commitAnswer(s, byId.get(1), [0]);
  setChapterFilter(s, 2);
  assert.deepEqual(visibleIds(s, byId), [2]);
  setChapterFilter(s, 'none');
  assert.deepEqual(visibleIds(s, byId), [3]);
  setChapterFilter(s, 'all');
  assert.equal(questionStatus(s, byId.get(1)), 'correct');
});

test('exam: no reveal before submit, changeable, graded after', () => {
  const s = createExamSession(bank, 1000);
  const q1 = byId.get(1);
  toggleExamOption(s, q1, 1);
  toggleExamOption(s, q1, 0); // single => replace
  assert.deepEqual(s.responses[1], [0]);
  assert.equal(questionStatus(s, q1), 'selected');
  assert.equal(isRevealed(s, 1), false);
  const q4 = byId.get(4);
  toggleExamOption(s, q4, 0);
  toggleExamOption(s, q4, 1);
  toggleExamOption(s, q4, 2);
  toggleExamOption(s, q4, 2); // toggle off
  submitExam(s, 5000);
  assert.equal(toggleExamOption(s, q1, 2), false); // locked
  const g = gradeSession(s, byId);
  assert.equal(g.total, 4);
  assert.equal(g.correct, 2);
  assert.equal(g.unanswered, 2);
  assert.equal(g.percent, 50);
  assert.equal(s.submittedAt, 5000);
});

test('restoreSession validates and survives JSON round trip', () => {
  const s = createExamSession(bank, 1000);
  toggleExamOption(s, byId.get(1), 0);
  const back = restoreSession(JSON.parse(JSON.stringify(s)), 'exam', byId);
  assert.deepEqual(back.responses, s.responses);
  assert.equal(back.startedAt, 1000);
  assert.equal(restoreSession({ mode: 'exam' }, 'exam', byId), null);
  assert.equal(restoreSession(null, 'practice', byId), null);
  assert.equal(restoreSession({ ...JSON.parse(JSON.stringify(s)), questionIds: [999] }, 'exam', byId), null);
  const p = createPracticeSession(bank);
  assert.equal(restoreSession(JSON.parse(JSON.stringify(p)), 'exam', byId), null); // mode mismatch
  const bad = JSON.parse(JSON.stringify(p));
  bad.responses = { 1: [9] };
  assert.equal(restoreSession(bad, 'practice', byId), null);
});

test('formatElapsed mm:ss', () => {
  assert.equal(formatElapsed(0), '00:00');
  assert.equal(formatElapsed(65_900), '01:05');
  assert.equal(formatElapsed(75 * 60_000), '75:00');
  assert.equal(formatElapsed(-5), '00:00');
});

test('validateBank rejects malformed data', () => {
  assert.throws(() => validateBank(null));
  assert.throws(() => validateBank({ questions: [] }));
  assert.throws(() => validateBank({ questions: [{ id: 1, text: 'x', options: ['a', 'b'], answers: [5] }] }));
  assert.ok(validateBank(bank));
});
