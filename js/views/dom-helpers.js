// Tiny DOM helpers. Text is always inserted as text nodes (never innerHTML) => no injection.

/** h('div', {class:'x', onclick: fn}, child, [children], 'text') */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || (v === false && !k.startsWith('aria-'))) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

/** Material Symbols ligature icon. */
export const icon = (name) => h('span', { class: 'material-symbols-outlined', 'aria-hidden': 'true' }, name);

export const iconButton = (name, label, onclick, extra = {}) =>
  h('button', { type: 'button', class: `icon-btn ${extra.tonal ? 'tonal' : ''}`, 'aria-label': label, title: label, onclick, disabled: extra.disabled }, icon(name));

export const clear = (el) => el.replaceChildren();

/** Append children to root, skipping null/false (Element.append would render them as the text "null"). */
export const mount = (root, ...nodes) => root.append(...nodes.flat(Infinity).filter((n) => n != null && n !== false));
