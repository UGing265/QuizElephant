// Fetch + validate a subject's question bank. Relative URLs only (GitHub Pages subpath).

export const SUBJECTS = [
  { code: 'VNR202', file: 'data/vnr202-questions.json' },
  { code: 'HCM202', file: 'data/hcm202-questions.json' },
];

const cache = new Map();

/** Throws Error(message) when the JSON does not match the documented schema. */
export function validateBank(data) {
  if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error('File dữ liệu không có danh sách câu hỏi.');
  }
  const seen = new Set();
  for (const q of data.questions) {
    const ok =
      Number.isInteger(q.id) && !seen.has(q.id) &&
      typeof q.text === 'string' &&
      Array.isArray(q.options) && q.options.length >= 2 &&
      Array.isArray(q.answers) && q.answers.length > 0 &&
      q.answers.every((a) => Number.isInteger(a) && a >= 0 && a < q.options.length);
    if (!ok) throw new Error(`Câu hỏi không hợp lệ (id ${q && q.id}).`);
    seen.add(q.id);
  }
  return data;
}

export async function loadBank(code) {
  if (cache.has(code)) return cache.get(code);
  const subject = SUBJECTS.find((s) => s.code === code);
  if (!subject) throw new Error(`Môn không tồn tại: ${code}`);
  const res = await fetch(subject.file);
  if (!res.ok) throw new Error(`Không tải được ${subject.file} (HTTP ${res.status}).`);
  const bank = validateBank(await res.json());
  cache.set(code, bank);
  return bank;
}
