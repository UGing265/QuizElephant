"""Parse the quiz .docx into raw question records (no dedupe, no filtering of bad answers).

Used by convert-docx-to-questions-json.py. Each record is a dict:
  subject, num, text, chapter, options[list[str]], answer_letters[list[str]] | None,
  answer_raw, note, stray[list[str]]  (stray = unexpected lines before the answer line)
"""
import re
import unicodedata

import docx

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
# Run shading colour -> chapter (compared lowercase; docx stores uppercase).
CHAPTER_FILL = {"4a86e8": 1, "b6d7a8": 2, "c27ba0": 3}
# Fallback subject switch when the "HCM 202" heading is missing.
HCM_MARKER_TEXT = "Hồ Chí Minh yêu cầu"

HEADING_RE = re.compile(r"^(VNR|HCM)\s*202\b", re.IGNORECASE)
QUESTION_RE = re.compile(r"^Question\s+(\d+)\s*:\s*(.*)$")
OPTION_RE = re.compile(r"^([A-F])[\.\)]\s*(.*)$")
ANSWER_RE = re.compile(r"^Đáp án\s*:?\s*(.*)$")
LETTERS_RE = re.compile(r"[A-F](\s*[/,]?\s*[A-F])*")


def normalize(s: str) -> str:
    """NFC, lowercase, non-word chars -> space, collapse spaces (dedupe/override key)."""
    s = unicodedata.normalize("NFC", s).lower()
    return re.sub(r"\s+", " ", re.sub(r"[\W_]+", " ", s)).strip()


def paragraph_chapter(p):
    """Chapter from run shading of a paragraph, or None."""
    for r in p.runs:
        rpr = r._r.rPr
        shd = rpr.find(W + "shd") if rpr is not None else None
        if shd is not None:
            ch = CHAPTER_FILL.get((shd.get(W + "fill") or "").lower())
            if ch:
                return ch
    return None


def parse_answer(raw: str):
    """'AB*(note)' -> (['A','B'], 'note'). Letters None if unparsable."""
    head, star, tail = raw.partition("*")
    head = head.strip()
    letters = sorted(set(re.findall(r"[A-F]", head))) if LETTERS_RE.fullmatch(head) else None
    note = tail.strip()
    if note.startswith("(") and note.endswith(")"):
        note = note[1:-1].strip()
    return letters, (note or None)


def parse_docx(path):
    """Return list of raw question records in document order."""
    doc = docx.Document(path)  # raises on missing/corrupt file; caller handles
    subject, cur, out = "VNR202", None, []
    for p in doc.paragraphs:
        chapter = paragraph_chapter(p)
        for line in p.text.split("\n"):
            t = line.strip()
            if not t:
                continue
            h = HEADING_RE.match(t)
            if h and not QUESTION_RE.match(t):
                subject = "HCM202" if h.group(1).upper() == "HCM" else "VNR202"
                cur = None  # heading never belongs to a question
                continue
            m = QUESTION_RE.match(t)
            if m:
                if m.group(1) == "1" and HCM_MARKER_TEXT in m.group(2):
                    subject = "HCM202"
                cur = dict(subject=subject, num=int(m.group(1)), text=m.group(2).strip(),
                           chapter=chapter if subject == "VNR202" else None,
                           options=[], answer_letters=None, answer_raw=None,
                           note=None, stray=[])
                out.append(cur)
                continue
            if cur is None:
                continue
            if cur["answer_raw"] is not None:
                continue  # junk after the answer line (e.g. "yp")
            a = ANSWER_RE.match(t)
            o = OPTION_RE.match(t)
            if a:
                cur["answer_raw"] = a.group(1).strip()
                cur["answer_letters"], cur["note"] = parse_answer(cur["answer_raw"])
            elif o:
                cur["options"].append((o.group(1), o.group(2).strip()))
            else:
                cur["stray"].append(t)
    return out
