// Quiz / grid / result screens: builds view-models from state and wires user actions.
import { app, persist, show, screenEl, stopTimer } from './app-context.js';
import {
  visibleIds, setChapterFilter, goTo, isRevealed, questionStatus, commitAnswer, toggleExamOption,
  submitExam, gradeSession, createPracticeSession,
} from './quiz-session-state.js';
import { isMultiAnswer, isCorrect } from './answer-checker.js';
import { formatElapsed, startElapsedTimer } from './exam-elapsed-timer.js';
import { clearSession } from './session-storage-persistence.js';
import { renderQuestionView } from './views/question-view.js';
import { renderGridView } from './views/overview-grid-view.js';
import { renderResultView } from './views/result-view.js';
import { confirmDialog } from './views/dialog-view.js';
import { bindShortcuts } from './keyboard-shortcuts.js';
import { mascotEvent } from './mascot/elephant-mascot-dock.js';

let hooks = { goHome() {}, startExam() {} };
let screen = 'home';

const CHIPS = [['all', 'Tất cả'], [1, 'Chương 1'], [2, 'Chương 2'], [3, 'Chương 3'], ['none', 'Chưa phân loại']];
const isExam = () => app.session.mode === 'exam';
const ids = () => visibleIds(app.session, app.byId);

function current() {
  const list = ids();
  goTo(app.session, app.session.currentIndex, list.length);
  return { list, index: app.session.currentIndex, question: app.byId.get(list[app.session.currentIndex]) };
}

export function initController(h) {
  hooks = h;
  bindShortcuts(() => (screen === 'quiz' && app.session ? shortcutActions() : null));
}

/** Entry after a session is loaded/created. */
export function enterSession() {
  app.pending = [];
  if (isExam() && app.session.submittedAt != null) renderResult();
  else renderQuiz();
}

function open(index) {
  goTo(app.session, index, ids().length);
  app.pending = [];
  persist();
  renderQuiz();
}

function pick(orig) {
  const { question } = current();
  const s = app.session;
  if (isRevealed(s, question.id)) return;
  if (isExam()) {
    if (toggleExamOption(s, question, orig)) mascotEvent({ type: 'examAnswered' });
  } else if (isMultiAnswer(question)) {
    app.pending = app.pending.includes(orig) ? app.pending.filter((i) => i !== orig) : [...app.pending, orig];
  } else if (commitAnswer(s, question, [orig])) {
    mascotEvent({ type: 'answered', correct: isCorrect(question, [orig]) });
  }
  persist();
  renderQuiz();
}

function check() {
  const { question } = current();
  if (isExam() || !app.pending.length) return;
  if (commitAnswer(app.session, question, app.pending)) {
    mascotEvent({ type: 'answered', correct: isCorrect(question, app.pending) });
    app.pending = [];
    persist();
    renderQuiz();
  }
}

function shortcutActions() {
  const { index, list, question } = current();
  const order = isExam() ? app.session.optionOrder[question.id] : question.options.map((_, i) => i);
  return {
    prev: () => index > 0 && open(index - 1),
    next: () => index < list.length - 1 && open(index + 1),
    pick: (pos) => pos < order.length && pick(order[pos]),
    check,
  };
}

function quizViewModel() {
  const s = app.session;
  const { list, index, question } = current();
  const revealed = isRevealed(s, question.id);
  const multi = isMultiAnswer(question);
  const hasChapters = app.bank.questions.some((q) => q.chapter != null);
  const submitted = isExam() && s.submittedAt != null;
  return {
    mode: s.mode, question, multi, revealed, submitted,
    number: index + 1, total: list.length,
    order: isExam() ? s.optionOrder[question.id] : question.options.map((_, i) => i),
    selected: !isExam() && !revealed ? app.pending : s.responses[question.id] || [],
    locked: revealed,
    canCheck: !isExam() && multi && !revealed,
    canReset: !isExam(),
    chips: !isExam() && hasChapters ? CHIPS.map(([value, label]) => ({ value, label, active: s.chapterFilter === value })) : null,
    timerText: isExam() ? formatElapsed((submitted ? s.submittedAt : Date.now()) - s.startedAt) : null,
  };
}

function renderQuiz() {
  stopTimer();
  screen = 'quiz';
  const s = app.session;
  if (ids().length === 0) { // empty filter: fall back to all
    setChapterFilter(s, 'all');
  }
  renderQuestionView(screenEl('quiz'), quizViewModel(), {
    onPick: pick, onCheck: check,
    onPrev: () => open(s.currentIndex - 1), onNext: () => open(s.currentIndex + 1),
    onGrid: renderGrid, onHome: () => { stopTimer(); persist(); screen = 'home'; hooks.goHome(); },
    onResult: renderResult, onSubmit: submit, onReset: resetPractice,
    onFilter: (f) => { setChapterFilter(s, f); open(0); },
  });
  show('quiz');
  if (isExam() && s.submittedAt == null) {
    app.stopTimer = startElapsedTimer(s.startedAt, (ms) => {
      const el = document.getElementById('exam-timer-text');
      if (el) el.textContent = formatElapsed(ms);
    });
  }
}

function renderGrid() {
  stopTimer();
  screen = 'grid';
  const s = app.session;
  const { list, index } = current();
  const cells = list.map((id, i) => ({ number: i + 1, status: questionStatus(s, app.byId.get(id)), current: i === index }));
  const submitted = isExam() && s.submittedAt != null;
  renderGridView(screenEl('grid'), {
    cells, total: list.length, mode: s.mode, submitted,
    done: cells.filter((c) => c.status !== 'unanswered').length,
    legend: isExam() && !submitted ? ['unanswered', 'selected'] : ['unanswered', 'correct', 'wrong'],
  }, { onBack: () => open(index), onJump: open, onSubmit: submit });
  show('grid');
}

async function submit() {
  const s = app.session;
  const left = s.questionIds.filter((id) => !(s.responses[id] || []).length).length;
  const ok = await confirmDialog({
    title: 'Nộp bài?',
    message: left > 0 ? `Bạn còn ${left} câu chưa làm. Nộp bài bây giờ?` : 'Bạn đã trả lời tất cả các câu. Nộp bài?',
    confirmText: 'Nộp bài', cancelText: 'Tiếp tục làm',
  });
  if (!ok) return;
  submitExam(s);
  persist();
  const g = gradeSession(s, app.byId);
  mascotEvent({ type: 'submitted', ratio: g.total ? g.correct / g.total : 0 });
  renderResult();
}

function renderResult() {
  stopTimer();
  screen = 'result';
  const s = app.session;
  const g = gradeSession(s, app.byId);
  const wrong = g.wrongIds.map((id) => {
    const index = s.questionIds.indexOf(id);
    return { index, number: index + 1, text: app.byId.get(id).text, unanswered: !(s.responses[id] || []).length };
  });
  renderResultView(screenEl('result'), {
    ...g, wrong, elapsed: formatElapsed((s.submittedAt ?? Date.now()) - s.startedAt),
  }, {
    onReview: open, onNewExam: () => hooks.startExam(true), onHome: () => { screen = 'home'; hooks.goHome(); },
  });
  show('result');
}

async function resetPractice() {
  const ok = await confirmDialog({
    title: 'Làm lại từ đầu?', message: 'Toàn bộ câu đã làm của môn này sẽ bị xóa.',
    confirmText: 'Làm lại', cancelText: 'Hủy',
  });
  if (!ok) return;
  clearSession(app.subject, 'practice');
  app.session = createPracticeSession(app.bank);
  app.pending = [];
  persist();
  renderQuiz();
}
