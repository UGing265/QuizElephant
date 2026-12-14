// Exam result screen: score, %, elapsed time, list of questions not answered correctly.
import { h, clear } from './dom-helpers.js';

/**
 * vm: { correct, total, percent, elapsed, wrong:[{index,number,text,unanswered}] }
 * a:  { onReview(index), onNewExam(), onHome() }
 */
export function renderResultView(root, vm, a) {
  clear(root);
  root.append(h('div', { class: 'stack' },
    h('h1', { class: 'headline' }, 'Kết quả đề 50 câu'),
    h('section', { class: 'card score', 'aria-live': 'polite' },
      h('div', { class: 'score-big' }, `${vm.correct}/${vm.total}`),
      h('div', { class: 'score-meta' }, h('span', null, `${vm.percent}%`), h('span', null, `Thời gian ${vm.elapsed}`))),
    h('div', { class: 'actions-row' },
      h('button', { type: 'button', class: 'btn tonal', onclick: () => a.onReview(0) }, 'Xem lại bài'),
      h('button', { type: 'button', class: 'btn', onclick: a.onNewExam }, 'Tạo đề mới'),
      h('button', { type: 'button', class: 'btn text', onclick: a.onHome }, 'Trang chủ')),
    h('h2', { class: 'title-medium' }, vm.wrong.length ? `Câu chưa đúng (${vm.wrong.length})` : 'Bạn trả lời đúng tất cả!'),
    h('ul', { class: 'wrong-list' }, vm.wrong.map((w) =>
      h('li', null, h('button', { type: 'button', class: 'wrong-item', onclick: () => a.onReview(w.index) },
        h('b', null, `Câu ${w.number}`),
        h('span', null, w.unanswered ? '(chưa làm) ' : '', w.text)))))));
}
