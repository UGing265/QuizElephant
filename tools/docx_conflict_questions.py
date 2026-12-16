"""Questions whose docx copies disagree on the answer ("Xung đột (cần tra)").

They are excluded from the main bank and written to data/<subject>-conflict-questions.json instead:
`answers` = every option any copy marked as correct, `acceptAny: true` (picking ANY of them counts
as correct, see js/answer-checker.js), `warning` = which copies chose what, so the reader looks it up.
"""
import collections
import json
from pathlib import Path


def build_conflict_question(copies, chapter, normalize):
    """copies: valid raw records of one question group (first = base option order)."""
    base = copies[0]
    by_text = {normalize(o): i for i, (_, o) in enumerate(base["options"])}
    votes = collections.Counter()
    for c in copies:
        opts = dict(c["options"])
        idx = tuple(sorted(by_text[normalize(opts[l])] for l in c["answer_letters"]))
        votes[idx] += 1
    # option TEXT, not letters: the exam shuffles options so letters would not match the screen
    short = lambda i: base["options"][i][1] if len(base["options"][i][1]) <= 50 else base["options"][i][1][:47] + "…"  # noqa: E731
    picks = "; ".join("%s bản chọn \"%s\"" % (n, " + ".join(short(i) for i in idx)) for idx, n in votes.most_common())
    note = next((c["note"] for c in copies if c["note"]), None)
    return dict(
        chapter=chapter, text=base["text"], options=[o for _, o in base["options"]],
        answers=sorted({i for idx in votes for i in idx}), note=note, acceptAny=True,
        warning="Đáp án chưa thống nhất: %s. Chọn một trong các đáp án đó đều tính đúng, nên tra lại." % picks)


def write_conflict_bank(subject, title, path: Path, questions):
    for i, q in enumerate(questions, 1):
        q["id"] = i
    keys = ("id", "chapter", "text", "options", "answers", "note", "acceptAny", "warning")
    out = dict(subject=subject, title=title, questions=[{k: q[k] for k in keys} for q in questions])
    path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
