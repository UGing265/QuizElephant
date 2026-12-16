"""Convert a Quizlet flash-card PDF print (2 columns) into a question-bank JSON.

Usage (from repo root, needs `pip install pymupdf`):
  python -X utf8 tools/convert-quizlet-pdf-to-questions-json.py
  python -X utf8 tools/convert-quizlet-pdf-to-questions-json.py --check   # validate existing JSON only

Layout of the print: left column (x < 265) = question + options "A. ..".."D. ..";
right column = answer letter(s) on the same line as the question start, sometimes followed by
"(Kiểu hỏi khác: ...)" = an alternate phrasing of the same card. All right-column text after the
answer letters is kept verbatim as the question's `note` (shown after answering). Each card becomes its own question: NO dedupe/merge with
the docx source (sources stay separate, user decision).
"""
import difflib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "docs" / "675 CÂU SOURCE RETAKE HCM202.pdf"
OUT = ROOT / "data" / "hcm202-quizlet-questions.json"
SUBJECT, TITLE = "HCM202", "Tư tưởng Hồ Chí Minh"
SOURCE = "Quizlet 675 câu (Nhung Hoàng)"
EXPECTED_CARDS = 675
# Hand-reviewed problem cards: text is kept as-is, a `warning` field marks them (UI shows "*").
WARNINGS = ROOT / "tools" / "quizlet-question-warnings.json"
WARNINGS_TXT = ROOT / "docs" / "plan" / "hcm202-quizlet-flagged-questions.txt"

COLUMN_SPLIT_X = 265
PARAGRAPH_GAP = 24  # line pitch is ~20pt; a bigger gap means an empty line between paragraphs
HEADER_Y, FOOTER_Y = 30, 760
# right-column line that starts a card: answer letters, optional trailing "(...)" note
ANSWER_RE = re.compile(r"^([A-Ea-e](?:\s*[,;&]?\s*[A-Ea-e])*)\.?\s*(\(.*)?$")
OPTION_RE = re.compile(r"(?:^|\s)([A-Ea-e])[.)]\s")
# fallback for typos in the source: "A.Text" (no space) or "B Text" (no dot); uppercase only
OPTION_LOOSE_RE = re.compile(r"(?:^|\s)([A-E])(?:[.)]\s?|\s)")
CYRILLIC_LOOKALIKES = str.maketrans("АВСЕ", "ABCE")  # source mixes Cyrillic letters into labels
# author watermarks inside question stems: "(NHUNG HOÀNG)" and a phone number "(xxx-xxx-xxxx)"
ALT_PREFIX_RE = re.compile(r"^((Kiểu hỏi khác|Câu hỏi khác)\s*[:;]\s*)+", re.I)
# bold spans in the right column = the answer of a "Kiểu hỏi khác" alternate question
BOLD_ON, BOLD_OFF = "\x02", "\x03"
strip_bold = lambda s: s.replace(BOLD_ON, "").replace(BOLD_OFF, "")  # noqa: E731
SOURCE_TAG_RE = re.compile(r"\(\s*NHUNG\s+HOÀNG\s*\)|\(\s*\d{3}-\s*\d{3}-\s*\d{4}\s*\)", re.I)


def read_lines(pdf_path):
    """All text lines as (page, y, x, text), sorted in reading order per column."""
    import pymupdf  # imported lazily so --check works without it

    lines = []
    with pymupdf.open(pdf_path) as doc:
        for pi, page in enumerate(doc):
            for block in page.get_text("dict")["blocks"]:
                for line in block.get("lines", []):
                    x0, y0 = line["bbox"][0], line["bbox"][1]
                    bold = lambda sp: x0 >= COLUMN_SPLIT_X and sp["flags"] & 16 and sp["text"].strip()  # noqa: E731
                    text = "".join(BOLD_ON + sp["text"] + BOLD_OFF if bold(sp) else sp["text"]
                                   for sp in line["spans"]).strip()
                    if text and HEADER_Y <= y0 <= FOOTER_Y:
                        lines.append((pi, round(y0), round(x0), text))
    lines.sort()
    return lines


def split_cards(lines):
    """Group left-column lines into cards anchored on right-column answer lines."""
    left = [l for l in lines if l[2] < COLUMN_SPLIT_X]
    right = [l for l in lines if l[2] >= COLUMN_SPLIT_X]
    anchors = []
    for pi, y, x, text in lines:
        m = ANSWER_RE.match(strip_bold(text)) if x >= COLUMN_SPLIT_X else None
        if m:
            anchors.append(((pi, y), m.group(1), (m.group(2) or "").strip()))
    # page 0 has title/rating lines above the first card: drop left lines before first anchor
    cards = []
    for i, (pos, letters, extra) in enumerate(anchors):
        end = anchors[i + 1][0] if i + 1 < len(anchors) else (10**9, 0)
        body = [l[3] for l in left if pos <= (l[0], l[1]) < end]
        # right-column text after the answer letters (e.g. "Kiểu hỏi khác") = note
        # a blank line in the print (gap > 1 line) = paragraph break, kept as "\n"
        parts, prev = [extra], pos
        for l in (r for r in right if pos < (r[0], r[1]) < end):
            new_para = l[0] == prev[0] and l[1] - prev[1] > PARAGRAPH_GAP
            bullet = re.match(r"^\W*[-+•]\s", strip_bold(l[3]))  # "- ..." list item starts a new line
            parts.append(("\n" if new_para or bullet else " ") + l[3])
            prev = (l[0], l[1])
        extra = "".join(parts).strip()
        cards.append(dict(pos=pos, letters=letters, extra=extra, body=" ".join(body)))
    return cards


def option_marks(body, regex):
    """Option label matches forming the sequence A, B, C... (other letter hits are ignored)."""
    seq, want = [], "A"
    for m in regex.finditer(body):
        if m.group(1).upper() == want:
            seq.append(m)
            want = chr(ord(want) + 1)
    return seq


def parse_card(card):
    """Return (question dict, None) or (None, reason)."""
    body = re.sub(r"\s+", " ", strip_bold(card["body"])).strip().translate(CYRILLIC_LOOKALIKES)
    seq = option_marks(body, OPTION_RE)
    if len(seq) < 4:  # source typo? retry loosely, keep whichever finds more options
        loose = option_marks(body, OPTION_LOOSE_RE)
        seq = loose if len(loose) > len(seq) else seq
    if len(seq) < 2:
        return None, "cannot find options"
    stem = SOURCE_TAG_RE.sub("", body[: seq[0].start()]).strip()
    options = []
    for i, m in enumerate(seq):
        end = seq[i + 1].start() if i + 1 < len(seq) else len(body)
        options.append(body[m.end():end].strip())
    if not stem or any(not o for o in options):
        return None, "empty question/option"
    letters = sorted({c.upper() for c in card["letters"] if c.isalpha()})
    answers = [ord(c) - ord("A") for c in letters]
    if any(a >= len(options) for a in answers):
        return None, "answer %s not in %d options" % ("".join(letters), len(options))
    note = re.sub(r" *\n *", "\n", re.sub(r"[ \t]+", " ", card["extra"])).strip() or None
    if note and note.startswith("(") and note.endswith(")"):
        note = note[1:-1].strip()
    if note:
        note = format_alternate_question(note, [options[a] for a in answers])
    return dict(chapter=None, text=stem, options=options, answers=answers, note=note), None


def format_alternate_question(note, card_answers):
    """A note holding another phrasing ("Kiểu hỏi khác: ... A. .. B. ..") gets one option per line
    plus its answer = the option(s) printed in bold in the source. No bold -> fall back to the option
    matching the card's own answer text, labelled as inferred. Other notes: plain text."""
    plain = strip_bold(note)
    seq = option_marks(plain, OPTION_RE)
    if len(seq) < 2:  # no options: just put each listed question on its own line
        m = ALT_PREFIX_RE.match(plain)
        return "Kiểu hỏi khác:\n" + plain[m.end():] if m else plain
    # map plain-text offsets back to the marked note to see which option spans contain bold text
    bold_at, on = [], False  # bold_at[k] = is plain[k] bold
    for ch in note:
        if ch in (BOLD_ON, BOLD_OFF):
            on = ch == BOLD_ON
        else:
            bold_at.append(on)
    stem = ALT_PREFIX_RE.sub("", plain[: seq[0].start()].strip())
    opts, hits = [], []
    for i, m in enumerate(seq):
        end = seq[i + 1].start() if i + 1 < len(seq) else len(plain)
        opts.append(plain[m.end():end].replace("\n", " ").strip().rstrip(")"))
        if any(bold_at[m.start():end]):
            hits.append(i)
    lines = ["Kiểu hỏi khác:", stem] + ["%s. %s" % ("ABCDE"[i], o) for i, o in enumerate(opts)]
    label = "→ Đáp án: "
    if not hits:
        norm = lambda t: re.sub(r"\W+", " ", t.lower()).strip()  # noqa: E731
        for ans in card_answers:
            score, idx = max((difflib.SequenceMatcher(None, norm(ans), norm(o)).ratio(), k) for k, o in enumerate(opts))
            if score >= 0.75:
                hits.append(idx)
        hits = sorted(set(hits)) if len(hits) == len(card_answers) else []
        label = "→ Đáp án (nguồn không in đậm, suy theo đáp án câu gốc): "
    if hits:
        lines.append(label + ", ".join("%s. %s" % ("ABCDE"[i], opts[i]) for i in hits))
    else:
        lines.append("→ Nguồn không ghi đáp án cho kiểu hỏi này.")
    return "\n".join(lines)


def apply_warnings(questions):
    """Attach `warning` to flagged cards (card = 1-based order in the PDF = id). Abort on drift."""
    items = json.loads(WARNINGS.read_text(encoding="utf-8")) if WARNINGS.exists() else []
    for w in items:
        q = questions[w["card"] - 1] if 0 < w["card"] <= len(questions) else None
        if not q or w["expect"].lower() not in q["text"].lower():
            sys.exit("ERROR: warning for card %r no longer matches %r" % (w["card"], w["expect"]))
        q["warning"] = w["warning"]
    return items


def write_warnings_txt(questions):
    """Human-readable list of flagged questions for review."""
    out = ["CÂU CÓ VẤN ĐỀ - HCM202 nguồn %s" % SOURCE,
           "Câu vẫn giữ nguyên chữ, web hiện dấu * + ghi chú để người làm cảnh giác.",
           "Sửa danh sách: tools/quizlet-question-warnings.json rồi chạy lại script.", ""]
    for q in (x for x in questions if x.get("warning")):
        out.append("=" * 70)
        out.append("Câu %d *: %s" % (q["id"], q["text"]))
        out += ["   %s. %s" % ("ABCDE"[i], o) for i, o in enumerate(q["options"])]
        out.append("   Đáp án nguồn: %s" % "".join("ABCDE"[a] for a in q["answers"]))
        out.append("   * %s" % q["warning"])
    WARNINGS_TXT.write_text("\n".join(out) + "\n", encoding="utf-8")


def check_file(path=OUT):
    errs = []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        return ["%s: cannot read: %s" % (path, e)]
    if data.get("subject") != SUBJECT or data.get("title") != TITLE:
        errs.append("wrong subject/title")
    for n, q in enumerate(data.get("questions", []), 1):
        if q.get("id") != n:
            errs.append("#%d: id not sequential" % n)
        if len(q["options"]) < 2 or not q["text"].strip() or any(not o.strip() for o in q["options"]):
            errs.append("#%d: empty text/option or <2 options" % n)
        if not q["answers"] or any(not 0 <= a < len(q["options"]) for a in q["answers"]):
            errs.append("#%d: bad answers %r" % (n, q["answers"]))
    return errs


def main():
    if "--check" not in sys.argv:
        try:
            cards = split_cards(read_lines(PDF))
        except ImportError:
            sys.exit("ERROR: pip install pymupdf")
        except Exception as e:  # missing/corrupt pdf -> clear message
            sys.exit("ERROR: cannot read %s: %s" % (PDF, e))
        kept, bad = [], []
        for c in cards:
            q, reason = parse_card(c)
            if q:
                kept.append(q)
            else:
                bad.append((c["pos"], reason, c["body"][:90]))
        questions = [dict(id=i, **q) for i, q in enumerate(kept, 1)]
        if len(questions) == len(cards):  # ids == card order only when nothing was excluded
            warned = apply_warnings(questions)
            write_warnings_txt(questions)
            print("warnings: %d -> %s" % (len(warned), WARNINGS_TXT.relative_to(ROOT)))
        else:
            print("WARNING: some cards excluded, warnings not applied (card numbers would shift)")
        out = dict(subject=SUBJECT, title=TITLE, source=SOURCE, questions=questions)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("cards found: %d (expected %d) | kept: %d | excluded: %d"
              % (len(cards), EXPECTED_CARDS, len(kept), len(bad)))
        for pos, reason, text in bad:
            print("   page %d y=%d: %s | %r" % (pos[0] + 1, pos[1], reason, text))
        print("multi-answer: %d" % sum(len(q["answers"]) > 1 for q in kept))
        print("option counts:", sorted({len(q["options"]) for q in kept}))
    errs = check_file()
    print("\n".join(errs) if errs else "CHECK OK")
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
