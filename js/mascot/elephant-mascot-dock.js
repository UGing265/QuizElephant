// DOM side of the elephant mascot: placement (hero / corner), hide toggle, lazy loading, reduced motion.
// Imports nothing heavy: the renderer (three.js) and reactions are loaded with dynamic import() after first paint,
// so a blocked CDN or missing WebGL only hides the mascot and never breaks the app.
import { h } from '../views/dom-helpers.js';

const HIDDEN_KEY = 'quizElephant.mascot.hidden';
const GLB_URL = new URL('../../assets/quiz-elephant-mascot.glb', import.meta.url).href;
const POKE_COOLDOWN_MS = 2000;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let place = 'none';
let wanted = false; // showMascot was called at least once
let hidden = readHidden();
let failed = false;
let loading = false;
let renderer = null;
let reactions = null;
let lastPoke = 0;

const canvas = h('canvas', { class: 'mascot-canvas', 'aria-hidden': 'true' });
const toggle = h('button', { type: 'button', class: 'mascot-toggle', onclick: () => setHidden(!hidden) });
// CC BY-NC 4.0 attribution (full links in index.html comment)
const CREDIT = 'Voi 3D: "Elephant - Stylized 3D Model" của AnimalMesh 3D (Sketchfab), giấy phép CC BY-NC 4.0';
const stage = h('div', { class: 'mascot-stage', title: CREDIT, onpointerenter: poke, onclick: poke }, canvas);
const root = h('div', { class: 'mascot', hidden: true }, stage, toggle);

function readHidden() {
  try { return localStorage.getItem(HIDDEN_KEY) === '1'; } catch { return false; }
}

function warnOnce(e) {
  if (failed) return;
  failed = true;
  console.warn('Mascot disabled:', e);
  root.remove();
  document.body.removeAttribute('data-mascot');
}

function setHidden(value) {
  hidden = value;
  try { localStorage.setItem(HIDDEN_KEY, value ? '1' : '0'); } catch { /* storage blocked: not persisted */ }
  layout();
  if (!value) load();
}

function poke() {
  const now = Date.now();
  if (now - lastPoke < POKE_COOLDOWN_MS) return;
  lastPoke = now;
  mascotEvent({ type: 'poke' });
}

/** Apply place + hidden state to the DOM. */
function layout() {
  if (failed) return;
  const visible = place !== 'none';
  root.hidden = !visible;
  root.className = `mascot mascot--${place === 'hero' ? 'hero' : 'corner'}${hidden ? ' is-off' : ''}`;
  stage.hidden = hidden;
  toggle.textContent = hidden ? 'Hiện voi' : 'Ẩn voi';
  toggle.setAttribute('aria-label', hidden ? 'Hiện chú voi' : 'Ẩn chú voi');
  toggle.setAttribute('aria-pressed', String(!hidden));
  // body flag lets CSS keep the corner box clear of answer options on small screens
  if (visible && place === 'corner') document.body.dataset.mascot = hidden ? 'corner-off' : 'corner';
  else document.body.removeAttribute('data-mascot');
  renderer?.setActive(visible && !hidden && !reducedMotion.matches);
}

/** place: 'hero' (inside #mascot-hero slot) | 'corner' (fixed bottom-right) | 'none'. */
export function showMascot(next) {
  place = next;
  const slot = next === 'hero' ? document.getElementById('mascot-hero') : null;
  if (next === 'hero' && !slot) place = 'corner'; // home level without a hero slot
  if (place === 'hero') slot.append(root);
  else if (place === 'corner' && root.parentNode !== document.body) document.body.append(root);
  layout();
  if (!wanted) { wanted = true; scheduleLoad(); }
}

function scheduleLoad() {
  // after first paint, in idle time
  const go = () => load();
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2000 });
  else setTimeout(go, 300);
}

async function load() {
  if (failed || loading || renderer || hidden) return;
  loading = true;
  try {
    const [rendererMod, reactionsMod] = await Promise.all([
      import('./elephant-mascot-renderer.js'),
      import('./elephant-mascot-reactions.js'),
    ]);
    reactions = reactionsMod.createMascotReactions();
    renderer = await rendererMod.createElephantRenderer(canvas, GLB_URL);
    layout();
    if (reducedMotion.matches) renderer.renderStill();
  } catch (e) {
    warnOnce(e);
  } finally {
    loading = false;
  }
}

/** Forward an app event to the reactions table and play the result. No-op until loaded / hidden / reduced motion. */
export function mascotEvent(event) {
  if (!renderer || !reactions || hidden || place === 'none' || reducedMotion.matches) return;
  try {
    const reaction = reactions.react(event);
    if (reaction) renderer.play(reaction);
  } catch (e) {
    console.warn('Mascot event failed:', e);
  }
}
