"""Attach hand-written `warning` texts to questions of the docx banks ("Tổng hợp kì 9").

tools/docx-question-warnings.json: [{"subject": "HCM202", "question": "unique substring of the
question text", "warning": "short plain text, shown before answering (optional)", "note": "extra
text appended to the note shown after answering (optional)"}]. Each entry must match exactly 1 question of its
subject, else the converter aborts. Question text is never changed; the web shows a red "!" badge.
"""
import json
import sys
from pathlib import Path

WARNINGS = Path(__file__).resolve().parent / "docx-question-warnings.json"


def apply_docx_warnings(subject, questions):
    """Set q["warning"] for flagged questions of `subject`; returns how many were flagged."""
    if not WARNINGS.exists():
        return 0
    try:
        items = json.loads(WARNINGS.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        sys.exit("ERROR: invalid JSON in %s: %s" % (WARNINGS, e))
    count = 0
    for w in (x for x in items if x["subject"] == subject):
        hits = [q for q in questions if w["question"].lower() in q["text"].lower()]
        if len(hits) != 1:
            sys.exit("ERROR: warning %r matches %d questions in %s (need exactly 1)"
                     % (w["question"], len(hits), subject))
        if w.get("warning"):
            hits[0]["warning"] = w["warning"]
        if w.get("note"):
            hits[0]["note"] = "\n".join(x for x in (hits[0].get("note"), w["note"]) if x)
        count += 1
    return count
