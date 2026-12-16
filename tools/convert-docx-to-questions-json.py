"""Convert the quiz .docx into data/vnr202-questions.json and data/hcm202-questions.json.

Usage (from repo root):
  python -X utf8 tools/convert-docx-to-questions-json.py            # convert + report
  python -X utf8 tools/convert-docx-to-questions-json.py --check    # validate existing JSON only

Dedupe key = normalized question text + SORTED SET of normalized options.
Copies disagreeing on the correct answer are resolved via tools/answer-overrides.json,
otherwise the question is EXCLUDED with a warning. See docs/plan/data-quality-report.md.

tools/answer-overrides.json schema (JSON array, no comments allowed in JSON so documented here):
  [{"subject": "VNR202" | "HCM202",
    "question": "unique substring of the question text (matched on normalized text)",
    "answer": "C" | "AB" | "A/B",   # letters relative to the FIRST valid copy's option order
    "comment": "optional free text"}]
An override must match exactly 1 question group of its subject, else the script aborts.
"""
import collections
import difflib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from docx_question_parser import normalize, parse_docx  # noqa: E402
from docx_question_warnings import apply_docx_warnings  # noqa: E402
from docx_conflict_questions import build_conflict_question, write_conflict_bank  # noqa: E402

DOCX = ROOT / "docs" / "Bản sao của TỔNG HỢP KÌ 9 (1).docx"
OVERRIDES = ROOT / "tools" / "answer-overrides.json"
SUBJECTS = {
    "VNR202": ("Lịch sử Đảng Cộng sản Việt Nam", ROOT / "data" / "vnr202-questions.json"),
    "HCM202": ("Tư tưởng Hồ Chí Minh", ROOT / "data" / "hcm202-questions.json"),
}
NEAR_DUP_RATIO = 0.98


def invalid_reason(q):
    """Why a raw record is unusable, or None when valid."""
    labels = [l for l, _ in q["options"]]
    if len(labels) < 2:
        return "<2 options"
    if q["answer_letters"] is None:
        return "unparsable answer: %r" % q["answer_raw"]
    if any(l not in labels for l in q["answer_letters"]):
        return "answer letter not in options: %r" % q["answer_raw"]
    return None


def answer_texts(q):
    opts = dict(q["options"])
    return frozenset(normalize(opts[l]) for l in q["answer_letters"])


def group_key(q):
    return (normalize(q["text"]), tuple(sorted(normalize(o) for _, o in q["options"])))


def load_overrides():
    if not OVERRIDES.exists():
        return []
    try:
        data = json.loads(OVERRIDES.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        sys.exit("ERROR: invalid JSON in %s: %s" % (OVERRIDES, e))
    for o in data:
        if not {"subject", "question", "answer"} <= o.keys():
            sys.exit("ERROR: override needs subject/question/answer: %r" % o)
    return data


def build_subject(subject, raw, overrides, rep):
    """Dedupe + resolve answers for one subject; returns list of question dicts."""
    groups = collections.OrderedDict()
    for q in raw:
        groups.setdefault(group_key(q), []).append(q)
    # apply overrides: each must hit exactly one group of this subject
    forced = {}
    for o in (x for x in overrides if x["subject"] == subject):
        needle = normalize(o["question"])
        hits = [k for k in groups if needle in k[0]]
        if len(hits) != 1:
            sys.exit("ERROR: override %r matches %d groups in %s (need exactly 1)" % (o["question"], len(hits), subject))
        forced[hits[0]] = o["answer"]
    rep["raw"] = len(raw)
    rep["excluded"], rep["conflicts_excluded"], rep["conflicts_resolved"] = [], [], []
    kept = []
    for key, copies in groups.items():
        valid = [c for c in copies if invalid_reason(c) is None]
        if not valid:
            rep["excluded"].append((copies[0]["num"], copies[0]["text"][:70], invalid_reason(copies[0])))
            continue
        base = valid[0]
        if len({answer_texts(c) for c in valid}) > 1 and key not in forced:
            rep["conflicts_excluded"].append((base["num"], base["text"][:70], [c["answer_raw"] for c in valid]))
            rep.setdefault("conflict_questions", []).append(build_conflict_question(
                valid, next((c["chapter"] for c in copies if c["chapter"]), None), normalize))
            continue
        if key in forced:
            letters = sorted(set(forced[key].replace("/", "").replace(",", "").upper()))
            if any(l not in dict(base["options"]) for l in letters):
                sys.exit("ERROR: override answer %r not in options of Q%d" % (forced[key], base["num"]))
            rep["conflicts_resolved"].append((base["num"], letters))
        else:
            letters = base["answer_letters"]
        if len(valid) != len(copies):
            rep.setdefault("partially_invalid", []).append((base["num"], base["text"][:60]))
        labels = [l for l, _ in base["options"]]
        kept.append(dict(
            chapter=next((c["chapter"] for c in copies if c["chapter"]), None),
            text=base["text"], options=[o for _, o in base["options"]],
            answers=[labels.index(l) for l in letters],
            note=next((c["note"] for c in valid if c["note"]), None), _key=key))
    return kept


def near_duplicates(kept):
    """Pairs of kept questions with combined question+options similarity >= NEAR_DUP_RATIO."""
    flat = [normalize(q["text"]) + " | " + " ".join(sorted(normalize(o) for o in q["options"])) for q in kept]
    pairs = []
    for i in range(len(flat)):
        for j in range(i + 1, len(flat)):
            sm = difflib.SequenceMatcher(None, flat[i], flat[j], autojunk=False)
            if sm.real_quick_ratio() >= NEAR_DUP_RATIO and sm.quick_ratio() >= NEAR_DUP_RATIO \
                    and sm.ratio() >= NEAR_DUP_RATIO:
                pairs.append((i + 1, j + 1, round(sm.ratio(), 3), kept[i]["text"][:60]))
    return pairs


def check_file(subject, title, path):
    """Assert JSON invariants; return list of error strings."""
    errs = []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        return ["%s: cannot read: %s" % (path, e)]
    if data.get("subject") != subject or data.get("title") != title:
        errs.append("%s: wrong subject/title" % path.name)
    for n, q in enumerate(data.get("questions", []), 1):
        tag = "%s #%d" % (subject, n)
        if q.get("id") != n:
            errs.append("%s: id %r not sequential" % (tag, q.get("id")))
        if not q["answers"] or any(not 0 <= a < len(q["options"]) for a in q["answers"]):
            errs.append("%s: bad answers %r" % (tag, q["answers"]))
        if len(q["options"]) < 2 or not q["text"].strip() or any(not o.strip() for o in q["options"]):
            errs.append("%s: empty text/option or <2 options" % tag)
        if q["chapter"] not in (1, 2, 3, None) or (subject == "HCM202" and q["chapter"] is not None):
            errs.append("%s: bad chapter %r" % (tag, q["chapter"]))
        blob = " ".join([q["text"]] + q["options"])
        if "HCM 202" in blob or "VNR 202" in blob:
            errs.append("%s: heading leaked" % tag)
    return errs


def main():
    if "--check" in sys.argv:
        errs = [e for s, (t, p) in SUBJECTS.items() for e in check_file(s, t, p)]
        print("\n".join(errs) if errs else "CHECK OK")
        sys.exit(1 if errs else 0)
    try:
        raw_all = parse_docx(DOCX)
    except Exception as e:  # missing/corrupt docx -> clear message
        sys.exit("ERROR: cannot read %s: %s" % (DOCX, e))
    overrides = load_overrides()
    for subject, (title, path) in SUBJECTS.items():
        rep = {}
        kept = build_subject(subject, [q for q in raw_all if q["subject"] == subject], overrides, rep)
        for i, q in enumerate(kept, 1):
            q["id"] = i
        warned = apply_docx_warnings(subject, kept)
        write_conflict_bank(subject, title, path.with_name(path.name.replace("-questions", "-conflict-questions")),
                            rep.get("conflict_questions", []))
        out = dict(subject=subject, title=title, questions=[
            {k: q[k] for k in ("id", "chapter", "text", "options", "answers", "note", "warning") if k in q}
            for q in kept])
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("== %s -> %s" % (subject, path.relative_to(ROOT)))
        print("raw Question lines: %d | unique kept: %d | warnings: %d" % (rep["raw"], len(kept), warned))
        print("excluded (no valid copy): %d" % len(rep["excluded"]))
        for e in rep["excluded"]:
            print("   Q%d %r -> %s" % e)
        print("conflicts excluded (no override): %d" % len(rep["conflicts_excluded"]))
        for e in rep["conflicts_excluded"]:
            print("   WARNING Q%d %r answers=%s" % e)
        print("conflicts resolved by override: %s" % rep["conflicts_resolved"])
        print("groups with some invalid copy but kept: %s" % rep.get("partially_invalid", []))
        print("chapters:", dict(collections.Counter(q["chapter"] for q in kept)))
        print("multi-answer: %d" % sum(len(q["answers"]) > 1 for q in kept))
        nd = near_duplicates(kept)
        print("near-dup pairs (>=%.2f): %d" % (NEAR_DUP_RATIO, len(nd)))
        for e in nd:
            print("   ids %d~%d ratio=%s %r" % e)
    errs = [e for s, (t, p) in SUBJECTS.items() for e in check_file(s, t, p)]
    print("\n".join(errs) if errs else "CHECK OK")
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
