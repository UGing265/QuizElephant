// Fetch + validate a subject's question bank. Relative URLs only (GitHub Pages subpath).

// Each subject can have several independent sources (never merged). A source `key` identifies
// one bank and is also the localStorage namespace; the first source keeps key = subject code
// so progress saved before multi-source support still loads.
export const SUBJECTS = [
  { code: 'VNR202', title: 'Lịch sử Đảng Cộng sản Việt Nam', sources: [
    { key: 'VNR202', label: 'Tổng hợp kì 9', desc: '478 câu · lọc theo chương', file: 'data/vnr202-questions.json' },
    { key: 'VNR202-conflict', label: 'Xung đột (cần tra)', desc: '4 câu nguồn ghi 2 đáp án khác nhau', file: 'data/vnr202-conflict-questions.json' },
  ] },
  { code: 'HCM202', title: 'Tư tưởng Hồ Chí Minh', sources: [
    { key: 'HCM202', label: 'Tổng hợp kì 9', desc: '419 câu', file: 'data/hcm202-questions.json' },
    { key: 'HCM202-conflict', label: 'Xung đột (cần tra)', desc: '4 câu nguồn ghi 2 đáp án khác nhau', file: 'data/hcm202-conflict-questions.json' },
    { key: 'HCM202-quizlet', label: 'Quizlet Nhung Hoàng', desc: '675 câu · 19 câu đánh dấu *', file: 'data/hcm202-quizlet-questions.json' },
  ] },
];

/** Flat list of all sources: { key, label, file, subject }. */
export const SOURCES = SUBJECTS.flatMap((s) => s.sources.map((src) => ({ ...src, subject: s.code })));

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

/** Load one source's bank by source key. */
export async function loadBank(key) {
  if (cache.has(key)) return cache.get(key);
  const source = SOURCES.find((s) => s.key === key);
  if (!source) throw new Error(`Nguồn câu hỏi không tồn tại: ${key}`);
  const res = await fetch(source.file);
  if (!res.ok) throw new Error(`Không tải được ${source.file} (HTTP ${res.status}).`);
  const bank = validateBank(await res.json());
  cache.set(key, bank);
  return bank;
}
