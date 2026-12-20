"""Extract all 273 multiple-choice questions from tong_hop_cau_hoi_attt.docx into questions.js."""

from __future__ import annotations

import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

DOCX_NAME = "tong_hop_cau_hoi_attt.docx"
OUTPUT_NAME = "questions.js"

NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

PART_LABELS = {
    1: "Phần 1 — An toàn & bảo mật thông tin (Câu 1–100)",
    2: "Phần 2 — An toàn & bảo mật thông tin bổ sung (Câu 101–200)",
    3: "Phần 3 — An toàn thông tin trong doanh nghiệp (Câu 201–273)",
}

PART_RE = re.compile(r"^PHẦN\s+(\d+)\.\s*(.+)$")
CHAP_RE = re.compile(r"^(Chương\s+\d+\.\s*.+?)(?:\s*\(\d+\s*câu\))?\s*$")
QUESTION_RE = re.compile(r"^Câu\s+(\d+)(?:\s*\([^)]+\))?\s*[:.]\s*(.+)$")
OPTION_RE = re.compile(r"^([A-D])\.\s*(.+)$")
ANSWER_RE = re.compile(r"^→\s*Đáp án đúng:\s*([A-D])")


def extract_paragraphs(docx_path: Path) -> list[str]:
    with zipfile.ZipFile(docx_path, "r") as zf:
        xml_bytes = zf.read("word/document.xml")

    root = ET.fromstring(xml_bytes)
    body = root.find("w:body", NS)
    if body is None:
        raise ValueError("Missing w:body in word/document.xml")

    paragraphs: list[str] = []
    for child in body:
        if not child.tag.endswith("}p"):
            continue
        text = "".join(
            node.text for node in child.findall(".//w:t", NS) if node.text
        ).strip()
        if text:
            paragraphs.append(text)
    return paragraphs


def parse_questions(paragraphs: list[str]) -> list[dict]:
    questions: list[dict] = []
    current_part = 0
    current_chapter = ""
    current_q: dict | None = None

    for line in paragraphs:
        part_match = PART_RE.match(line)
        if part_match:
            current_part = int(part_match.group(1))
            current_chapter = "Tổng hợp doanh nghiệp" if current_part == 3 else ""
            continue

        chap_match = CHAP_RE.match(line)
        if chap_match:
            current_chapter = chap_match.group(1).strip()
            continue

        q_match = QUESTION_RE.match(line)
        if q_match:
            if current_q is not None:
                questions.append(current_q)
            q_id = int(q_match.group(1))
            part = current_part or (1 if q_id <= 100 else 2 if q_id <= 200 else 3)
            chapter = current_chapter or (
                "Tổng hợp doanh nghiệp" if part == 3 else "Chưa phân chương"
            )
            current_q = {
                "id": q_id,
                "part": part,
                "partLabel": PART_LABELS.get(part, f"Phần {part}"),
                "chapter": chapter,
                "question": q_match.group(2).strip(),
                "options": {},
                "answer": None,
            }
            continue

        if current_q is not None:
            opt_match = OPTION_RE.match(line)
            if opt_match:
                key = opt_match.group(1)
                current_q["options"][key] = opt_match.group(2).strip()
                continue

            ans_match = ANSWER_RE.match(line)
            if ans_match:
                current_q["answer"] = ans_match.group(1)
                continue

    if current_q is not None:
        questions.append(current_q)

    return questions


def validate_questions(questions: list[dict]) -> None:
    if len(questions) != 273:
        raise ValueError(f"Expected 273 questions, got {len(questions)}")

    ids = [q["id"] for q in questions]
    expected_ids = list(range(1, 274))
    if ids != expected_ids:
        missing = sorted(set(expected_ids) - set(ids))
        dups = sorted({i for i in ids if ids.count(i) > 1})
        raise ValueError(f"ID mismatch. Missing={missing}, Duplicates={dups}")

    required_keys = {"A", "B", "C", "D"}
    for q in questions:
        if not q["question"]:
            raise ValueError(f"Question {q['id']} has empty text")
        if set(q["options"].keys()) != required_keys:
            raise ValueError(
                f"Question {q['id']} has invalid option keys: {q['options'].keys()}"
            )
        for key, val in q["options"].items():
            if not val:
                raise ValueError(f"Question {q['id']} option {key} is empty")
        if q["answer"] not in required_keys:
            raise ValueError(f"Question {q['id']} has invalid answer: {q['answer']}")


def write_questions_js(questions: list[dict], out_path: Path) -> None:
    payload = json.dumps(questions, ensure_ascii=False, indent=2)
    content = (
        "// Auto-generated from tong_hop_cau_hoi_attt.docx by extract_questions.py\n"
        "// Do not edit manually; re-run `python extract_questions.py` to regenerate.\n"
        "(function (root) {\n"
        f"  const QUESTION_BANK = {payload};\n"
        "  root.QUESTION_BANK = QUESTION_BANK;\n"
        "  if (typeof module !== \"undefined\" && module.exports) {\n"
        "    module.exports = QUESTION_BANK;\n"
        "  }\n"
        "})(typeof window !== \"undefined\" ? window : globalThis);\n"
    )
    out_path.write_text(content, encoding="utf-8")


def main() -> None:
    base_dir = Path(__file__).resolve().parent
    docx_path = base_dir / DOCX_NAME
    out_path = base_dir / OUTPUT_NAME

    paragraphs = extract_paragraphs(docx_path)
    questions = parse_questions(paragraphs)
    validate_questions(questions)
    write_questions_js(questions, out_path)

    part_counts: dict[int, int] = {}
    chapters: set[tuple[int, str]] = set()
    for q in questions:
        part_counts[q["part"]] = part_counts.get(q["part"], 0) + 1
        chapters.add((q["part"], q["chapter"]))

    print(f"OK: Extracted {len(questions)} questions -> {out_path.name}")
    for part in sorted(part_counts):
        print(f"  Phần {part}: {part_counts[part]} câu")
    print(f"  Distinct (part, chapter) groups: {len(chapters)}")
    print("  Errors: 0")


if __name__ == "__main__":
    main()
