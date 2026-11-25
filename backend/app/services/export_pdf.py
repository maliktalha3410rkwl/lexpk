import html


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


def generate_pdf_bytes(title: str, content: str, language: str = "en") -> bytes:
    html_str = build_document_html(title, content, language)
    try:
        from weasyprint import HTML

        return bytes(HTML(string=html_str).write_pdf())
    except OSError as exc:
        raise RuntimeError(
            "WeasyPrint system libraries (Pango/Cairo) are not available on this host. "
            "Run via Docker Compose on Linux for full PDF rendering."
        ) from exc
