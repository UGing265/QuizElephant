// Promise-based confirm dialog on native <dialog> (focus trap + Esc for free).
import { h } from './dom-helpers.js';

export function confirmDialog({ title, message, confirmText = 'Đồng ý', cancelText = 'Hủy' }) {
  return new Promise((resolve) => {
    const finish = (value) => {
      dlg.close();
      dlg.remove();
      resolve(value);
    };
    const dlg = h('dialog', { class: 'md-dialog', 'aria-labelledby': 'dlg-title' },
      h('h2', { id: 'dlg-title' }, title),
      h('p', null, message),
      h('div', { class: 'dialog-actions' },
        h('button', { type: 'button', class: 'btn text', onclick: () => finish(false) }, cancelText),
        h('button', { type: 'button', class: 'btn', onclick: () => finish(true) }, confirmText)));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
