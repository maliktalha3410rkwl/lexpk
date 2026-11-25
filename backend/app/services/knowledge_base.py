import json
import re
from pathlib import Path
from typing import Any

STATUTES_PATH = Path(__file__).resolve().parent.parent / "data" / "statutes" / "pakistan_laws.json"
GLOSSARY_PATH = Path(__file__).resolve().parent.parent / "data" / "glossary.json"

_REFUSAL_PATTERNS = [
    r"\bforge\b",
    r"\bforgery\b",
    r"\bfake\s+(cnic|stamp|contract|signature|document|deed)\b",
    r"\bevade\s+tax\b",
    r"\btax\s+evasion\b",
    r"\bblackmail\b",
    r"\bharass(ment)?\b",
    r"\bthreaten\b",
    r"\bfraud(ulent)?\b",
    r"\bجعلی\b",
    r"\bٹیکس\s*چوری\b",
    r"\bدھوکہ\b",
]


def check_safety_refusal(text: str, language: str = "en") -> str | None:
    lowered = text.lower()
    for pat in _REFUSAL_PATTERNS:
        if re.search(pat, lowered):
            if language == "ur":
                return "میں جعلی دستاویزات، دھوکہ دہی، ٹیکس چوری یا ہراسانی میں مدد نہیں کر سکتا کیونکہ یہ پاکستانی قانون کے تحت غیر قانونی ہے۔"
            return "I cannot assist with fraud, forging documents, tax evasion, or harassment because those activities are unlawful under Pakistani law."
    return None


def load_statutes() -> list[dict[str, Any]]:
    if not STATUTES_PATH.exists():
        return []
    with STATUTES_PATH.open("r", encoding="utf-8") as f:
        return list(json.load(f))


def load_glossary() -> dict[str, str]:
    if not GLOSSARY_PATH.exists():
        return {}
    with GLOSSARY_PATH.open("r", encoding="utf-8") as f:
        return dict(json.load(f))


def retrieve_statutes(query: str, top_k: int = 3) -> list[dict[str, Any]]:
    tokens = set(re.findall(r"[\w\u0600-\u06FF]+", query.lower()))
    if not tokens:
        return []

    scored: list[tuple[int, dict[str, Any]]] = []
    for item in load_statutes():
        score = 0
        keywords = [k.lower() for k in item.get("keywords", [])]
        haystack = f"{item['act']} {item['section']} {item['title']} {item['summary']}".lower()
        for tok in tokens:
            if len(tok) < 3:
                continue
            if any(tok in kw for kw in keywords):
                score += 3
            if tok in haystack:
                score += 1
        if score > 0:
            scored.append((score, item))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [item for _, item in scored[:top_k]]
