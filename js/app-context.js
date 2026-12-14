// Shared mutable app state + screen switching (single source of truth for the running session).
import { saveSession } from './session-storage-persistence.js';

export const app = {
  subject: null,   // 'VNR202' | 'HCM202'
  bank: null,      // loaded question bank
  byId: null,      // Map id -> question
  session: null,   // current session (see quiz-session-state.js)
  pending: [],     // practice multi-answer selection not yet checked (transient, not saved)
  stopTimer: null, // stop function of the running exam timer
};

export const persist = () => saveSession(app.subject, app.session);

export function stopTimer() {
  if (app.stopTimer) app.stopTimer();
  app.stopTimer = null;
}

export function show(name) {
  for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== `screen-${name}`;
  window.scrollTo(0, 0);
}

export const screenEl = (name) => document.getElementById(`screen-${name}`);
