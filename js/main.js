// App bootstrap + home screen + starting sessions. Navigation between quiz screens lives in quiz-controller.js.
import { app, persist, show, screenEl, stopTimer } from './app-context.js';
import { SUBJECTS, loadBank } from './question-bank-loader.js';
import {
  createPracticeSession, createExamSession, indexQuestions, restoreSession,
} from './quiz-session-state.js';
import {
  loadRawSession, summarizeSaved, loadLastSubject, saveLastSubject,
} from './session-storage-persistence.js';
import { renderHomeView } from './views/home-view.js';
import { confirmDialog } from './views/dialog-view.js';
import { initController, enterSession } from './quiz-controller.js';

const codes = SUBJECTS.map((s) => s.code);
let subject = loadLastSubject(codes);
let error = null;

// Practice with no answers yet is not worth a "continue" state.
const nonEmpty = (sum) => (sum && sum.answered > 0 ? sum : null);

function renderHome() {
  stopTimer();
  renderHomeView(screenEl('home'), {
    subjects: SUBJECTS, subject, error,
    practice: nonEmpty(summarizeSaved(subject, 'practice')),
    exam: summarizeSaved(subject, 'exam'),
  }, {
    onSubject: (code) => { subject = code; error = null; saveLastSubject(code); renderHome(); },
    onPractice: () => start('practice', false),
    onExam: () => start('exam', false),
    onNewExam: () => start('exam', true),
  });
  show('home');
}

/** Load the bank, then restore the saved session or create a new one, then open it. */
async function start(mode, fresh) {
  error = null;
  try {
    const bank = await loadBank(subject);
    const byId = indexQuestions(bank);
    const raw = loadRawSession(subject, mode);
    if (fresh && mode === 'exam' && raw && raw.submittedAt == null) {
      const ok = await confirmDialog({
        title: 'Tạo đề mới?', message: 'Đề đang làm dở chưa nộp sẽ bị thay thế.',
        confirmText: 'Tạo đề mới', cancelText: 'Hủy',
      });
      if (!ok) return;
    }
    let session = fresh ? null : restoreSession(raw, mode, byId);
    if (!session) session = mode === 'exam' ? createExamSession(bank) : createPracticeSession(bank);
    Object.assign(app, { subject, bank, byId, session, pending: [] });
    persist();
    enterSession();
  } catch (e) {
    console.error(e);
    error = `Không tải được dữ liệu câu hỏi. ${e.message} Nếu bạn mở file index.html trực tiếp (file://), trình duyệt sẽ chặn tải JSON: hãy chạy server cục bộ (vd. "npx serve ." hoặc "python -m http.server") rồi mở địa chỉ localhost.`;
    renderHome();
  }
}

initController({ goHome: renderHome, startExam: (fresh) => start('exam', fresh) });
renderHome();
