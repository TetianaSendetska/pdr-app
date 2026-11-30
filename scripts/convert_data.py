import base64
import io
import json
import re
import sys
from pathlib import Path

from PIL import Image


def nice_topic_name(raw):
    s = re.sub(r"\s+", " ", raw).strip()
    if s != s.upper():
        return s
    m = re.search(r"(КАТЕГОРІ[ЙЇ])\s+(.*?)(\s*\(|$)", s)
    keep = None
    if m:
        keep = (m.start(2), m.end(2))
    out = []
    for i, ch in enumerate(s):
        if keep and keep[0] <= i < keep[1]:
            out.append(ch)
        else:
            out.append(ch.lower() if i > 0 else ch)
    return "".join(out)


def main():
    src = Path(sys.argv[1])
    dst = Path(sys.argv[2])
    data = json.loads(src.read_text(encoding="utf-8"))["data"]

    img_dir = dst / "img"
    data_dir = dst / "data"
    img_dir.mkdir(parents=True, exist_ok=True)
    data_dir.mkdir(parents=True, exist_ok=True)

    answers_by_q = {}
    for a in data["answers"]:
        answers_by_q.setdefault(a["questionId"], []).append(a)

    questions = []
    counts = {}
    for q in data["questions"]:
        if q["topicId"] is None:
            continue
        ans = sorted(answers_by_q.get(q["id"], []), key=lambda a: (int(a["order"]), a["id"]))
        correct = [i for i, a in enumerate(ans) if a["correct"] == 1]
        if len(correct) != 1 or len(ans) < 2:
            continue
        item = {
            "id": q["id"],
            "t": int(q["topicId"]),
            "q": q["name"]["uk"].strip(),
            "a": [a["name"]["uk"].strip() for a in ans],
            "c": correct[0],
            "e": (q["explanation"] or {}).get("uk", "").replace("\r\n", "\n").replace("\r", "\n").strip(),
        }
        pic = q["picture"]
        if pic:
            name = f"q{q['id']}.webp"
            img = Image.open(io.BytesIO(base64.b64decode(pic)))
            img = img.convert("RGBA" if img.mode in ("RGBA", "LA", "P") else "RGB")
            if img.width > 900:
                img = img.resize((900, round(img.height * 900 / img.width)), Image.LANCZOS)
            img.save(img_dir / name, "WEBP", quality=78, method=6)
            item["img"] = name
        questions.append(item)
        counts[item["t"]] = counts.get(item["t"], 0) + 1

    topics = []
    for t in sorted(data["topics"], key=lambda t: float(t["number"])):
        if counts.get(t["id"]):
            topics.append({
                "id": t["id"],
                "num": str(t["number"]),
                "name": nice_topic_name(t["name"]["uk"]),
                "count": counts[t["id"]],
            })

    categories = [
        {"name": c["name"], "topics": [int(x) for x in c["topicIds"] if counts.get(int(x))]}
        for c in data["categories"]
    ]

    out = {"topics": topics, "categories": categories, "questions": questions}
    (data_dir / "pdr.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"questions: {len(questions)}, topics: {len(topics)}, images: {sum(1 for q in questions if 'img' in q)}")


if __name__ == "__main__":
    main()
