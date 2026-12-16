// Answer comparison (pure). Indices are ORIGINAL option indices (before any shuffle).

/**
 * True when the user must pick several options. `acceptAny` questions (source copies disagree,
 * see data/*-conflict-questions.json) list every disputed answer but are picked as single choice.
 */
export function isMultiAnswer(question) {
  return question.answers.length > 1 && !question.acceptAny;
}

/** Correct only when the selected SET equals the answers SET (no partial credit). */
export function isCorrect(question, selected) {
  const want = new Set(question.answers);
  const got = new Set(selected || []);
  if (question.acceptAny) return got.size === 1 && want.has([...got][0]);
  if (got.size === 0 || got.size !== want.size) return false;
  for (const idx of got) if (!want.has(idx)) return false;
  return true;
}
