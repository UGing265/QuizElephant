// Session state + transitions (pure, no DOM). Shape documented in docs/system-architecture.md.
import { generateExam, EXAM_SIZE } from './exam-generator.js';
import { isCorrect, isMultiAnswer } from './answer-checker.js';

// bankSize: question count of the bank the session was made from. Ids are positions in the bank,
// so when the bank changes (questions added/inserted) old ids may point at other questions:
// restoreSession then drops the saved session.
const base = (mode, questionIds, bankSize) => ({
  mode, questionIds, bankSize, optionOrder: {}, responses: {}, currentIndex: 0,
  chapterFilter: 'all', startedAt: null, submittedAt: null,
});

export const indexQuestions = (bank) => new Map(bank.questions.map((q) => [q.id, q]));

export function createPracticeSession(bank) {
  return base('practice', bank.questions.map((q) => q.id), bank.questions.length);
}

export function createExamSession(bank, now = Date.now(), rand) {
  const { questionIds, optionOrder } = generateExam(bank.questions, EXAM_SIZE, rand);
  return { ...base('exam', questionIds, bank.questions.length), optionOrder, startedAt: now };
}

/** Ids shown on screen (practice honours the chapter filter; responses are untouched). */
export function visibleIds(session, byId) {
  const f = session.chapterFilter;
  if (session.mode !== 'practice' || f === 'all') return session.questionIds;
  return session.questionIds.filter((id) => {
    const c = byId.get(id).chapter;
    return f === 'none' ? c == null : c === f;
  });
}

export function setChapterFilter(session, filter) {
  session.chapterFilter = filter;
  session.currentIndex = 0;
}

export function goTo(session, index, count) {
  session.currentIndex = Math.min(Math.max(0, index), Math.max(0, count - 1));
}

/** Right/wrong may be shown: practice after answering, exam only after submit. */
export function isRevealed(session, id) {
  return session.mode === 'exam' ? session.submittedAt != null : id in session.responses;
}

/** 'unanswered' | 'selected' | 'correct' | 'wrong' ('selected' = exam before submit). */
export function questionStatus(session, question) {
  const r = session.responses[question.id];
  if (!r || r.length === 0) return 'unanswered';
  if (!isRevealed(session, question.id)) return 'selected';
  return isCorrect(question, r) ? 'correct' : 'wrong';
}

/** Practice: lock the answer. Returns false when already locked / empty. */
export function commitAnswer(session, question, selected) {
  if (isRevealed(session, question.id) || selected.length === 0) return false;
  session.responses[question.id] = [...selected].sort((a, b) => a - b);
  return true;
}

/** Exam: toggle (multi) or replace (single) the chosen option; locked after submit. */
export function toggleExamOption(session, question, optionIndex) {
  if (isRevealed(session, question.id)) return false;
  const cur = session.responses[question.id] || [];
  let next;
  if (isMultiAnswer(question)) {
    next = cur.includes(optionIndex) ? cur.filter((i) => i !== optionIndex) : [...cur, optionIndex];
  } else {
    next = [optionIndex];
  }
  if (next.length === 0) delete session.responses[question.id];
  else session.responses[question.id] = next.sort((a, b) => a - b);
  return true;
}

export function submitExam(session, now = Date.now()) {
  if (session.mode === 'exam' && session.submittedAt == null) session.submittedAt = now;
}

/** Score an exam: unanswered counts as not correct. */
export function gradeSession(session, byId) {
  const wrongIds = [];
  let correct = 0;
  let unanswered = 0;
  for (const id of session.questionIds) {
    const r = session.responses[id];
    if (!r || r.length === 0) unanswered++;
    if (r && isCorrect(byId.get(id), r)) correct++;
    else wrongIds.push(id);
  }
  const total = session.questionIds.length;
  return { total, correct, unanswered, wrongIds, percent: total ? Math.round((correct / total) * 100) : 0 };
}

const isPermutation = (order, n) =>
  Array.isArray(order) && order.length === n && new Set(order).size === n && order.every((i) => Number.isInteger(i) && i >= 0 && i < n);

/** Validate a saved session against the bank. Returns a clean session or null (=> start fresh). */
export function restoreSession(raw, mode, byId) {
  try {
    if (!raw || typeof raw !== 'object' || raw.mode !== mode || raw.bankSize !== byId.size) return null;
    if (!Array.isArray(raw.questionIds) || raw.questionIds.length === 0) return null;
    if (!raw.questionIds.every((id) => byId.has(id))) return null;
    if (!raw.responses || typeof raw.responses !== 'object') return null;
    for (const [id, sel] of Object.entries(raw.responses)) {
      const q = byId.get(Number(id));
      if (!q || !Array.isArray(sel) || !sel.every((i) => Number.isInteger(i) && i >= 0 && i < q.options.length)) return null;
    }
    const s = { ...base(mode, raw.questionIds, raw.bankSize), responses: raw.responses };
    if (Number.isInteger(raw.currentIndex) && raw.currentIndex >= 0) s.currentIndex = raw.currentIndex;
    if (mode === 'exam') {
      if (!Number.isFinite(raw.startedAt)) return null;
      for (const id of raw.questionIds) {
        if (!isPermutation(raw.optionOrder && raw.optionOrder[id], byId.get(id).options.length)) return null;
      }
      s.optionOrder = raw.optionOrder;
      s.startedAt = raw.startedAt;
      s.submittedAt = Number.isFinite(raw.submittedAt) ? raw.submittedAt : null;
    } else if (['all', 1, 2, 3, 'none'].includes(raw.chapterFilter)) {
      s.chapterFilter = raw.chapterFilter;
    }
    return s;
  } catch {
    return null;
  }
}
