from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import HRFlowable, PageBreak, Paragraph, SimpleDocTemplate, Spacer


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "PRESENTATION_SCRIPT.md"
OUTPUT = ROOT / "output" / "pdf" / "Clearing-the-Air-Presentation-Script.pdf"


def escape(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def add_page_number(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#D9E2F0"))
    canvas.line(doc.leftMargin, 0.56 * inch, letter[0] - doc.rightMargin, 0.56 * inch)
    canvas.setFillColor(colors.HexColor("#52657A"))
    canvas.setFont("Helvetica", 8)
    canvas.drawString(doc.leftMargin, 0.36 * inch, "Clearing the Air | Presentation speaking guide")
    canvas.drawRightString(letter[0] - doc.rightMargin, 0.36 * inch, f"Page {doc.page}")
    canvas.restoreState()


def build_pdf():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    styles = getSampleStyleSheet()
    title = ParagraphStyle(
        "CoverTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=25,
        leading=30,
        textColor=colors.HexColor("#101B39"),
        alignment=TA_CENTER,
        spaceAfter=10,
    )
    subtitle = ParagraphStyle(
        "CoverSubtitle",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=11,
        leading=16,
        textColor=colors.HexColor("#52657A"),
        alignment=TA_CENTER,
    )
    section = ParagraphStyle(
        "Section",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#245A75"),
        spaceBefore=16,
        spaceAfter=7,
        keepWithNext=True,
    )
    body = ParagraphStyle(
        "Body",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=10.5,
        leading=15,
        textColor=colors.HexColor("#172033"),
        spaceAfter=9,
    )
    cue = ParagraphStyle(
        "ShowCue",
        parent=body,
        fontName="Helvetica-Oblique",
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#52657A"),
        leftIndent=12,
        borderColor=colors.HexColor("#8EC5D5"),
        borderWidth=1.5,
        borderPadding=7,
        borderRadius=4,
        spaceBefore=2,
        spaceAfter=10,
    )
    action = ParagraphStyle(
        "ActionCue",
        parent=cue,
        borderColor=colors.HexColor("#F0B93B"),
        textColor=colors.HexColor("#5B4517"),
    )

    story = [Spacer(1, 1.1 * inch), Paragraph("Clearing the Air", title)]
    story.append(Paragraph("Presentation script and dashboard demonstration guide", subtitle))
    story.append(Spacer(1, 0.18 * inch))
    story.append(HRFlowable(width="44%", thickness=2, color=colors.HexColor("#4B8CFF"), hAlign="CENTER"))
    story.append(Spacer(1, 0.22 * inch))
    story.append(Paragraph("Estimated time: 5 to 7 minutes", subtitle))
    story.append(Spacer(1, 0.5 * inch))
    story.append(Paragraph("A clear speaking guide with exact on screen actions for a 5 to 7 minute presentation.", subtitle))
    story.append(PageBreak())

    for raw_line in SOURCE.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("# Presentation Script") or line.startswith("Estimated presentation time:"):
            continue
        if line.startswith("## "):
            story.append(Paragraph(escape(line[3:]), section))
        elif line.startswith("**Show on screen:**"):
            value = escape(line.removeprefix("**Show on screen:**").strip()).replace("**", "")
            story.append(Paragraph(f"<b>Show on screen:</b> {value}", cue))
        elif line.startswith("**Action:**"):
            value = escape(line.removeprefix("**Action:**").strip()).replace("**", "")
            story.append(Paragraph(f"<b>Action:</b> {value}", action))
        elif line.startswith("**Say:**"):
            value = escape(line.removeprefix("**Say:**").strip()).replace("*Clearing the Air*", "<i>Clearing the Air</i>")
            story.append(Paragraph(f"<b>Say:</b> {value}", body))
        else:
            safe_line = escape(line).replace("*Clearing the Air*", "<i>Clearing the Air</i>")
            story.append(Paragraph(safe_line, body))

    document = SimpleDocTemplate(
        str(OUTPUT),
        pagesize=letter,
        leftMargin=0.8 * inch,
        rightMargin=0.8 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.68 * inch,
        title="Clearing the Air Presentation Script",
        author="Information Visualization Final Project",
    )
    document.build(story, onFirstPage=add_page_number, onLaterPages=add_page_number)


if __name__ == "__main__":
    build_pdf()
