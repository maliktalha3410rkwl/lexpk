import html
from io import BytesIO


def build_document_html(title: str, content: str, language: str = "en") -> str:
    is_urdu = language == "ur"
    direction = "rtl" if is_urdu else "ltr"
    font_family = "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif" if is_urdu else "'Inter', sans-serif"
    line_height = "2.1" if is_urdu else "1.6"

    paragraphs = []
    for line in content.split("\n"):
        escaped = html.escape(line)
        if not escaped.strip():
            paragraphs.append("<div class='spacer'></div>")
        else:
            paragraphs.append(f"<p>{escaped}</p>")

    body_html = "\n".join(paragraphs)
    return f"""<!DOCTYPE html>
<html lang="{language}" dir="{direction}">
<head>
  <meta charset="utf-8" />
  <title>{html.escape(title)}</title>
  <style>
    @page {{
      size: A4;
      margin: 22mm 20mm;
      @bottom-center {{
        content: "LexPK — Draft for review by a licensed Pakistani advocate";
        font-size: 8pt;
        color: #555;
      }}
    }}
    body {{
      font-family: {font_family};
      font-size: {"12pt" if is_urdu else "10.5pt"};
      line-height: {line_height};
      color: #121c18;
      direction: {direction};
    }}
    h1 {{
      font-size: 16pt;
      color: #0e4d3a;
      border-bottom: 1.5px solid #0e4d3a;
      padding-bottom: 6px;
      margin-bottom: 14px;
    }}
    p {{
      margin: 0 0 6px 0;
    }}
    .spacer {{
      height: 8px;
    }}
  </style>
</head>
<body>
  <h1>{html.escape(title)}</h1>
  {body_html}
</body>
</html>"""


def _generate_pdf_reportlab(title: str, content: str, language: str = "en") -> bytes:
    from pathlib import Path

    from reportlab.lib.colors import HexColor
    from reportlab.lib.enums import TA_RIGHT
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

    font_name = "Helvetica"
    if language == "ur":
        for candidate in [
            Path("C:/Windows/Fonts/tahoma.ttf"),
            Path("C:/Windows/Fonts/arial.ttf"),
            Path("/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"),
        ]:
            if candidate.exists():
                pdfmetrics.registerFont(TTFont("LexUnicode", str(candidate)))
                font_name = "LexUnicode"
                break

    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        rightMargin=45,
        leftMargin=45,
        topMargin=45,
        bottomMargin=45,
    )
    styles = getSampleStyleSheet()
    extra_align = {"alignment": TA_RIGHT} if language == "ur" else {}

    title_style = ParagraphStyle(
        "LexTitle",
        parent=styles["Heading1"],
        fontName=font_name,
        fontSize=16,
        leading=22,
        textColor=HexColor("#0e4d3a"),
        spaceAfter=12,
        **extra_align,
    )
    body_style = ParagraphStyle(
        "LexBody",
        parent=styles["Normal"],
        fontName=font_name,
        fontSize=10,
        leading=15,
        textColor=HexColor("#121c18"),
        spaceAfter=6,
        **extra_align,
    )

    story = [Paragraph(html.escape(title), title_style), Spacer(1, 10)]
    for line in content.split("\n"):
        text = line.strip()
        if not text:
            story.append(Spacer(1, 6))
        else:
            story.append(Paragraph(html.escape(text), body_style))

    doc.build(story)
    return buf.getvalue()


def generate_pdf_bytes(title: str, content: str, language: str = "en") -> bytes:
    try:
        from weasyprint import HTML

        html_str = build_document_html(title, content, language)
        return bytes(HTML(string=html_str).write_pdf())
    except Exception:
        # Fallback to pure-Python ReportLab when WeasyPrint native libraries (Pango/Cairo) are missing on Windows
        return _generate_pdf_reportlab(title, content, language)

