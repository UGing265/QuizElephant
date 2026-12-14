// Global keyboard shortcuts for the question screen: ←/→, 1-6 or A-F, Enter.

/** getActions() returns { prev, next, pick(position), check } or null when the question screen is not active. */
export function bindShortcuts(getActions) {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    const a = getActions();
    if (!a) return;
    const onButton = e.target instanceof HTMLElement && e.target.closest('button');
    if (e.key === 'ArrowLeft') a.prev();
    else if (e.key === 'ArrowRight') a.next();
    else if (e.key === 'Enter' && !onButton) a.check();
    else if (/^[1-6]$/.test(e.key)) a.pick(Number(e.key) - 1);
    else if (/^[a-fA-F]$/.test(e.key)) a.pick(e.key.toUpperCase().charCodeAt(0) - 65);
    else return;
    e.preventDefault();
  });
}
