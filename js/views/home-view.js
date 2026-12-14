// Home screen: subject picker + practice / exam entry points.
import { h, clear } from './dom-helpers.js';

/**
 * vm: { subjects:[{code,title}], subject, practice, exam (saved summary|null), error }
 * a:  { onSubject(code), onPractice(), onExam(), onNewExam() }
 */
export function renderHomeView(root, vm, a) {
  clear(root);
  const practiceLabel = vm.practice ? 'Tiếp tục luyện tập' : 'Luyện tập';
  const practiceSub = vm.practice ? `Đã làm ${vm.practice.answered} / ${vm.practice.total} câu` : null;
  let examLabel = 'Tạo đề 50 câu';
  let examSub = null;
  if (vm.exam) {
    examLabel = vm.exam.submitted ? 'Xem kết quả đề gần nhất' : 'Tiếp tục đề 50 câu';
    examSub = vm.exam.submitted ? null : `Đã chọn ${vm.exam.answered} / ${vm.exam.total} câu`;
  }
  const btn = (label, sub, onclick, tonal) =>
    h('button', { type: 'button', class: `btn block ${tonal ? 'tonal' : ''}`, onclick },
      h('span', null, label, sub ? h('small', null, sub) : null));

  root.append(h('div', { class: 'stack' },
    h('h1', { class: 'headline' }, 'QuizElephant'),
    h('p', { class: 'subtitle' }, 'Ôn trắc nghiệm theo môn. Chọn môn rồi bắt đầu.'),
    h('div', { class: 'segmented', role: 'group', 'aria-label': 'Chọn môn' },
      vm.subjects.map((s) =>
        h('button', { type: 'button', 'aria-pressed': s.code === vm.subject, onclick: () => a.onSubject(s.code) }, s.code))),
    vm.error ? h('div', { class: 'banner', role: 'alert' }, vm.error) : null,
    btn(practiceLabel, practiceSub, a.onPractice, false),
    btn(examLabel, examSub, a.onExam, true),
    vm.exam ? h('button', { type: 'button', class: 'btn text block', onclick: a.onNewExam }, 'Tạo đề mới') : null));
}
