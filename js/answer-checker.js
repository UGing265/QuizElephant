// Answer comparison (pure). Indices are ORIGINAL option indices (before any shuffle).

/** True when the question has more than one correct answer. */
export function isMultiAnswer(question) {
  return question.answers.length > 1;
}

/** Correct only when the selected SET equals the answers SET (no partial credit). */
export function isCorrect(question, selected) {
  const want = new Set(question.answers);
  const got = new Set(selected || []);
  if (got.size === 0 || got.size !== want.size) return false;
  for (const idx of got) if (!want.has(idx)) return false;
  return true;
}
