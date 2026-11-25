import json
import re
from pathlib import Path
from typing import Any

from jinja2 import BaseLoader, Environment

from app.services.formatting_pk import format_date_pk, format_pkr

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "data" / "templates"

DISCLAIMER_EN = (
    "DISCLAIMER: This document was generated using LexPK for general informational and drafting "
    "purposes only. LexPK is not a law firm. Please have this document reviewed by a licensed "
    "Pakistani advocate before signing or filing."
)
DISCLAIMER_UR = (
    "دستبرداری: یہ دستاویز لیکس پی کے (LexPK) کے ذریعے صرف عمومی معلومات اور مسودہ سازی کے لیے "
    "تیار کی گئی ہے۔ لیکس پی کے کوئی لاء فرم نہیں ہے۔ دستخط یا قانونی کارروائی سے قبل لائسنس یافتہ "
    "پاکستانی ایڈووکیٹ سے اس کی جانچ ضرور کروائیں۔"
)

_jinja = Environment(loader=BaseLoader(), autoescape=False)


def load_template_definitions() -> list[dict[str, Any]]:
    definitions: list[dict[str, Any]] = []
    if not TEMPLATES_DIR.exists():
        return definitions
    for path in sorted(TEMPLATES_DIR.glob("*.json")):
        with path.open("r", encoding="utf-8") as f:
            definitions.append(json.load(f))
    return definitions


def validate_form_data(
    definition: dict[str, Any], form_data: dict[str, Any], language: str = "en"
) -> dict[str, str]:
    errors: dict[str, str] = {}
    for field in definition.get("fields", []):
        key = field["key"]
        label = field.get(f"label_{language}") or field.get("label_en") or key
        val = form_data.get(key)
        required = field.get("required", False)

        if required and (val is None or (isinstance(val, str) and not val.strip())):
            errors[key] = (
                f"{label} ضروری ہے" if language == "ur" else f"{label} is required"
            )
            continue

        if val is None or val == "":
            continue

        ftype = field.get("type", "text")
        rules = field.get("validation", {})

        if ftype in ("number", "currency_pkr"):
            try:
                num = float(val)
                if "min" in rules and num < float(rules["min"]):
                    errors[key] = f"{label} must be at least {rules['min']}"
                if "max" in rules and num > float(rules["max"]):
                    errors[key] = f"{label} must be at most {rules['max']}"
            except (TypeError, ValueError):
                errors[key] = f"{label} must be a valid number"

        if ftype == "cnic" and isinstance(val, str):
            if not re.match(r"^\d{5}-\d{7}-\d{1}$", val.strip()):
                errors[key] = (
                    "شناختی کارڈ نمبر 12345-1234567-1 فارمیٹ میں درج کریں"
                    if language == "ur"
                    else "CNIC must match 12345-1234567-1"
                )

        if "pattern" in rules and isinstance(val, str):
            if not re.match(rules["pattern"], val):
                errors[key] = f"{label} format is invalid"

    return errors


def _evaluate_condition(cond: dict[str, Any] | None, form_data: dict[str, Any]) -> bool:
    if not cond:
        return True
    field = str(cond.get("field") or "")
    op = cond.get("op", "==")
    expected = cond.get("value")
    actual = form_data.get(field)

    if op == "==":
        return actual == expected
    if op == "!=":
        return actual != expected
    if op == ">":
        try:
            return float(actual or 0) > float(expected or 0)
        except (TypeError, ValueError):
            return False
    if op == "truthy":
        return bool(actual)
    return True


def _build_render_context(
    definition: dict[str, Any], form_data: dict[str, Any], language: str
) -> dict[str, Any]:
    ctx: dict[str, Any] = dict(form_data)
    for field in definition.get("fields", []):
        key = field["key"]
        ftype = field.get("type", "text")
        raw_val = form_data.get(key)
        if raw_val in (None, ""):
            ctx[key] = field.get("default", f"[{field.get(f'label_{language}', key)}]")
            continue

        if ftype == "currency_pkr":
            try:
                ctx[key] = format_pkr(float(str(raw_val)), language)
            except (TypeError, ValueError):
                ctx[key] = str(raw_val)
        elif ftype == "date":
            ctx[key] = format_date_pk(str(raw_val), language)
        else:
            ctx[key] = raw_val
    return ctx


def render_template_document(
    definition: dict[str, Any], form_data: dict[str, Any], language: str = "en"
) -> str:
    lang = "ur" if language == "ur" else "en"
    ctx = _build_render_context(definition, form_data, lang)

    title = definition.get(f"title_{lang}") or definition.get("title_en", "Legal Document")
    lines: list[str] = [title, "=" * len(title), ""]

    preamble = definition.get(f"preamble_{lang}", "")
    if preamble:
        lines.append(_jinja.from_string(preamble).render(**ctx))
        lines.append("")

    clause_idx = 1
    for clause in definition.get("clauses", []):
        if not _evaluate_condition(clause.get("condition"), form_data):
            continue
        heading = clause.get(f"heading_{lang}", "")
        body = clause.get(f"body_{lang}", "")
        rendered_body = _jinja.from_string(body).render(**ctx)
        lines.append(f"{clause_idx}. {heading}")
        lines.append(rendered_body)
        lines.append("")
        clause_idx += 1

    reminder_label = (
        "اسٹامپ ڈیوٹی اور رجسٹریشن کی یاد دہانی"
        if lang == "ur"
        else "STAMP DUTY & REGISTRATION REMINDER"
    )
    reminder_text = definition.get(f"stamp_duty_reminder_{lang}", "")
    if reminder_text:
        lines.append(f"--- {reminder_label} ---")
        lines.append(reminder_text)
        lines.append("")

    sig_section = (
        "فریقین کے دستخط اور گواہان:\nفریق اول: ____________________    تاریخ: ____________\nفریق دوم: ____________________    تاریخ: ____________\nگواہ 1: ______________________    گواہ 2: ______________________"
        if lang == "ur"
        else "IN WITNESS WHEREOF, the parties have executed this document:\nParty 1 Signature: ____________________    Date: ____________\nParty 2 Signature: ____________________    Date: ____________\nWitness 1: ___________________________    Witness 2: ___________________________"
    )
    lines.append(sig_section)
    lines.append("")
    lines.append(DISCLAIMER_UR if lang == "ur" else DISCLAIMER_EN)

    return "\n".join(lines)
