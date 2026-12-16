// Question screen (practice + exam). Pure render from a view-model; no state kept here.
import { h, mount, icon, iconButton, clear } from './dom-helpers.js';

const LETTERS = 'ABCDEF';

function optionState(vm, orig) {
  const picked = vm.selected.includes(orig);
  if (vm.revealed) return vm.question.answers.includes(orig) ? 'correct' : picked ? 'wrong' : 'idle';
  return picked ? 'selected' : 'idle';
}

function optionButton(vm, a, orig, pos) {
  const state = optionState(vm, orig);
  const mark = state === 'correct' ? 'check' : state === 'wrong' ? 'close' : null;
  const spoken = state === 'correct' ? ' (đáp án đúng)' : state === 'wrong' ? ' (chọn sai)' : '';
  return h('button', {
    type: 'button', class: 'option', 'data-state': state,
    'aria-pressed': vm.selected.includes(orig), 'aria-disabled': vm.locked,
    onclick: () => a.onPick(orig),
  },
    h('span', { class: 'option-letter' }, `${LETTERS[pos]}.`),
    h('span', { class: 'option-text' }, vm.question.options[orig], h('span', { class: 'sr-only' }, spoken)),
    mark ? h('span', { class: 'option-mark' }, icon(mark)) : null);
}

/** "!" badge for a flagged source problem (question text unchanged). Red note shows on hover,
 *  keyboard focus or tap (a tap focuses the button on touch screens). */
function warningBadge(text) {
  return h('button', { type: 'button', class: 'q-flag', 'aria-label': `Lưu ý: ${text}` },
    '!', h('span', { class: 'q-tip', role: 'tooltip' }, `Lưu ý: ${text}`));
}

function chipRow(chips, onFilter) {
  return h('div', { class: 'chips', role: 'group', 'aria-label': 'Lọc theo chương' },
    chips.map((c) => h('button', { type: 'button', class: 'chip', 'aria-pressed': c.active, onclick: () => onFilter(c.value) }, c.label)));
}

function header(vm, a) {
  return h('header', { class: 'topbar' },
    iconButton('arrow_back', 'Về trang chủ', a.onHome),
    h('h1', { class: 'topbar-title' }, `Câu ${vm.number} / ${vm.total}`),
    vm.timerText != null ? h('span', { class: 'timer', 'aria-label': 'Thời gian làm bài' }, icon('timer'), h('span', { id: 'exam-timer-text' }, vm.timerText)) : null,
    iconButton('grid_view', 'Lưới câu hỏi', a.onGrid),
    vm.canReset ? iconButton('restart_alt', 'Làm lại từ đầu', a.onReset) : null);
}

function centerAction(vm, a) {
  if (vm.mode !== 'exam') return null;
  return vm.submitted
    ? h('button', { type: 'button', class: 'btn tonal', onclick: a.onResult }, 'Xem kết quả')
    : h('button', { type: 'button', class: 'btn', onclick: a.onSubmit }, 'Nộp bài');
}

export function renderQuestionView(root, vm, a) {
  clear(root);
  const q = vm.question;
  mount(root,
    header(vm, a),
    h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 1, 'aria-valuemax': vm.total, 'aria-valuenow': vm.number },
      h('div', { class: 'progress-bar', style: `width:${(vm.number / vm.total) * 100}%` })),
    vm.chips ? chipRow(vm.chips, a.onFilter) : null,
    h('article', { class: 'card' },
      h('p', { class: 'q-text' }, q.warning ? warningBadge(q.warning) : null, q.text),
      vm.multi ? h('p', { class: 'hint' }, 'Câu có nhiều đáp án đúng: chọn tất cả đáp án đúng.') : null,
      h('div', { class: 'options', role: 'group', 'aria-label': 'Phương án' }, vm.order.map((orig, pos) => optionButton(vm, a, orig, pos))),
      vm.canCheck ? h('div', { class: 'card-actions' },
        h('button', { type: 'button', class: 'btn', disabled: vm.selected.length === 0, onclick: a.onCheck }, 'Kiểm tra')) : null,
      vm.revealed && q.note ? h('p', { class: 'note' }, `Ghi chú: ${q.note}`) : null),
    h('nav', { class: 'nav-row', 'aria-label': 'Chuyển câu' },
      iconButton('arrow_back', 'Câu trước', a.onPrev, { tonal: true, disabled: vm.number <= 1 }),
      h('div', { class: 'center' }, centerAction(vm, a)),
      iconButton('arrow_forward', 'Câu sau', a.onNext, { tonal: true, disabled: vm.number >= vm.total })));
}
