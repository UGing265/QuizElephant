// Overview grid: every question number coloured by status; tap to jump.
import { h, mount, iconButton, clear } from './dom-helpers.js';

const LABEL = { correct: 'đúng', wrong: 'sai', selected: 'đã chọn', unanswered: 'chưa làm' };
const MARK = { correct: '✓', wrong: '✗' };

/** vm: { cells:[{number,status,current}], done, total, mode, submitted, legend:[status] } ; a: { onBack, onJump(i), onSubmit } */
export function renderGridView(root, vm, a) {
  clear(root);
  mount(root,
    h('header', { class: 'topbar' },
      iconButton('arrow_back', 'Quay lại câu hỏi', a.onBack),
      h('h1', { class: 'topbar-title' }, 'Tổng quan')),
    h('p', { class: 'subtitle' }, `Đã làm ${vm.done} / ${vm.total} câu`),
    h('div', { class: 'legend' }, vm.legend.map((s) => h('span', null, h('i', { 'data-status': s }), LABEL[s]))),
    h('div', { class: 'grid' }, vm.cells.map((c, i) =>
      h('button', {
        type: 'button', class: `grid-cell${c.current ? ' is-current' : ''}`, 'data-status': c.status,
        'aria-label': `Câu ${c.number}, ${LABEL[c.status]}${c.current ? ', đang xem' : ''}`,
        'aria-current': c.current ? 'true' : null, onclick: () => a.onJump(i),
      }, String(c.number), MARK[c.status] ? h('span', { class: 'cell-mark', 'aria-hidden': 'true' }, MARK[c.status]) : null))),
    vm.mode === 'exam' && !vm.submitted
      ? h('div', { class: 'actions-row', style: 'margin-top:24px' }, h('button', { type: 'button', class: 'btn', onclick: a.onSubmit }, 'Nộp bài'))
      : null);
}
