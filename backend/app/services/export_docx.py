from io import BytesIO

from docx import Document as DocxDocument
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt


def _set_rtl(paragraph) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    bidi = OxmlElement("w:bidi")
    bidi.set(qn("w:val"), "1")
    p_pr.append(bidi)
    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT


def generate_docx_bytes(title: str, content: str, language: str = "en") -> bytes:
    doc = DocxDocument()
    is_urdu = language == "ur"

    heading = doc.add_heading(title, level=1)
    if is_urdu:
        _set_rtl(heading)

    for block in content.split("\n"):
        p = doc.add_paragraph()
        run = p.add_run(block)
        run.font.size = Pt(12 if is_urdu else 11)
        run.font.name = "Noto Nastaliq Urdu" if is_urdu else "Calibri"
        if is_urdu:
            _set_rtl(p)

    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()
