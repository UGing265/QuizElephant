// Home screen, 2 levels: (1) subject cards  ->  (2) source cards of that subject + practice / exam.
import { h, clear, icon, iconButton } from './dom-helpers.js';

/**
 * vm: { subjects:[{code,title,sources}], openSubject (code|null), source (selected source key),
 *       practice, exam (saved summary of selected source|null), error }
 * a:  { onOpenSubject(code), onBack(), onSource(key), onPractice(), onExam(), onNewExam() }
 */
export function renderHomeView(root, vm, a) {
  clear(root);
  const subject = vm.subjects.find((s) => s.code === vm.openSubject);
  root.append(subject ? subjectLevel(vm, a, subject) : subjectList(vm, a));
}

/** Level 1: one big card per subject. */
function subjectList(vm, a) {
  return h('div', { class: 'stack' },
    h('div', { id: 'mascot-hero' }),
    h('h1', { class: 'headline' }, 'QuizElephant'),
    h('p', { class: 'subtitle' }, 'Chọn môn để ôn.'),
    vm.error ? h('div', { class: 'banner', role: 'alert' }, vm.error) : null,
    h('div', { class: 'pick-list' }, vm.subjects.map((s) =>
      h('button', { type: 'button', class: 'pick-card', onclick: () => a.onOpenSubject(s.code) },
        h('span', { class: 'pick-body' },
          h('span', { class: 'pick-title' }, s.code),
          h('span', { class: 'pick-sub' }, s.title),
          h('span', { class: 'pick-meta' }, `${s.sources.length} nguồn câu hỏi`)),
        icon('chevron_right')))));
}

/** Level 2: source cards (radio-like) + practice / exam for the selected source. */
function subjectLevel(vm, a, subject) {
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

  return h('div', { class: 'stack' },
    h('header', { class: 'topbar' },
      iconButton('arrow_back', 'Chọn môn khác', a.onBack),
      h('h1', { class: 'topbar-title' }, `${subject.code} · ${subject.title}`)),
    h('p', { class: 'subtitle' }, 'Chọn nguồn câu hỏi:'),
    h('div', { class: 'pick-list', role: 'radiogroup', 'aria-label': 'Nguồn câu hỏi' }, subject.sources.map((s) => {
      const on = s.key === vm.source;
      return h('button', { type: 'button', class: 'pick-card', role: 'radio', 'aria-checked': on, onclick: () => a.onSource(s.key) },
        h('span', { class: 'pick-body' },
          h('span', { class: 'pick-title' }, s.label),
          h('span', { class: 'pick-meta' }, s.desc)),
        icon(on ? 'radio_button_checked' : 'radio_button_unchecked'));
    })),
    vm.error ? h('div', { class: 'banner', role: 'alert' }, vm.error) : null,
    btn(practiceLabel, practiceSub, a.onPractice, false),
    btn(examLabel, examSub, a.onExam, true),
    vm.exam ? h('button', { type: 'button', class: 'btn text block', onclick: a.onNewExam }, 'Tạo đề mới') : null);
}
