// localStorage persistence. Every access is try/catch'd: private mode / quota / corrupt JSON => start fresh.
const keyOf = (subject, mode) => `quizElephant.${subject}.${mode}`;
const LAST_SUBJECT_KEY = 'quizElephant.lastSubject';

export function loadRawSession(subject, mode) {
  try {
    const text = localStorage.getItem(keyOf(subject, mode));
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

export function saveSession(subject, session) {
  try {
    localStorage.setItem(keyOf(subject, session.mode), JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function clearSession(subject, mode) {
  try {
    localStorage.removeItem(keyOf(subject, mode));
  } catch {
    /* ignore */
  }
}

/** Light summary for the home screen (no bank needed). Null when nothing usable is saved. */
export function summarizeSaved(subject, mode) {
  const raw = loadRawSession(subject, mode);
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.questionIds)) return null;
  const responses = raw.responses && typeof raw.responses === 'object' ? raw.responses : {};
  return {
    answered: Object.keys(responses).length,
    total: raw.questionIds.length,
    submitted: raw.submittedAt != null,
  };
}

export function loadLastSubject(validCodes) {
  try {
    const v = localStorage.getItem(LAST_SUBJECT_KEY);
    return validCodes.includes(v) ? v : validCodes[0];
  } catch {
    return validCodes[0];
  }
}

export function saveLastSubject(code) {
  try {
    localStorage.setItem(LAST_SUBJECT_KEY, code);
  } catch {
    /* ignore */
  }
}
