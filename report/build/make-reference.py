"""Builds the DOCX reference template used by pandoc.

Amity / APA 6th formatting: A4, Times New Roman 12 pt, double-spaced body, 1-inch
margins, running head at the top of every page with the page number on the right.
"""
import json
import sys
import subprocess
from pathlib import Path

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Cm, Pt, RGBColor

BUILD = Path(__file__).resolve().parent
REF = BUILD / "reference.docx"
DETAILS = json.loads((BUILD / "details.json").read_text())
RUNNING_HEAD = DETAILS["RUNNING_HEAD"]

REF.write_bytes(subprocess.run(["pandoc", "--print-default-data-file", "reference.docx"], capture_output=True, check=True).stdout)
doc = Document(str(REF))
FONT = "Times New Roman"


def style(name):
    try:
        return doc.styles[name]
    except KeyError:
        return None


def fmt(name, size=None, bold=None, italic=None, align=None, before=None, after=None, spacing=None, keep_next=None, page_break=None, font=FONT):
    st = style(name)
    if st is None:
        st = doc.styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
        st.base_style = doc.styles["Normal"]
    f = st.font
    f.name = font
    st.element.get_or_add_rPr()
    rfonts = st.element.rPr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        st.element.rPr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), font)
    for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"):
        if rfonts.get(qn(attr)) is not None:
            del rfonts.attrib[qn(attr)]
    if size:
        f.size = Pt(size)
    if bold is not None:
        f.bold = bold
    if italic is not None:
        f.italic = italic
    f.color.rgb = RGBColor(0, 0, 0)
    p = st.paragraph_format
    if align is not None:
        p.alignment = align
    if before is not None:
        p.space_before = Pt(before)
    if after is not None:
        p.space_after = Pt(after)
    if spacing is not None:
        p.line_spacing = spacing
    if keep_next is not None:
        p.keep_with_next = keep_next
    if page_break is not None:
        p.page_break_before = page_break
    return st


J, C, L = WD_ALIGN_PARAGRAPH.JUSTIFY, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT

fmt("Normal", size=12, align=J, spacing=2.0, after=0)
fmt("Body Text", size=12, align=J, spacing=2.0, before=0, after=0)
fmt("First Paragraph", size=12, align=J, spacing=2.0, before=0, after=0)
fmt("Compact", size=11, align=L, spacing=1.15, before=0, after=2)
fmt("Block Text", size=12, align=J, spacing=2.0, before=0, after=0)
bib = fmt("Bibliography", size=12, align=L, spacing=2.0, before=0, after=0)
bib.paragraph_format.left_indent = Cm(1.27)
bib.paragraph_format.first_line_indent = Cm(-1.27)
for name in ("Body Text", "First Paragraph"):
    doc.styles[name].paragraph_format.first_line_indent = Cm(1.27)
fmt("Heading 1", size=14, bold=True, align=C, before=0, after=12, spacing=2.0, keep_next=True, page_break=True)
fmt("Heading 2", size=12, bold=True, align=L, before=12, after=0, spacing=2.0, keep_next=True)
fmt("Heading 3", size=12, bold=True, italic=True, align=L, before=6, after=0, spacing=2.0, keep_next=True)
fmt("Table Caption", size=10.5, bold=True, align=C, before=8, after=4, spacing=1.0, keep_next=True)
fmt("Image Caption", size=10.5, italic=True, align=C, before=4, after=10, spacing=1.0)
fmt("Captioned Figure", align=C, spacing=1.0, keep_next=True)
fmt("Figure", align=C, spacing=1.0, keep_next=True)
fmt("Source Code", size=9, align=L, spacing=1.0, font="Courier New")
fmt("Cover Text", size=13, align=C, before=8, after=8, spacing=1.15)
fmt("Cover Title", size=36, bold=True, align=C, before=36, after=4, spacing=1.0)
fmt("Cover Subtitle", size=18, italic=True, align=C, before=6, after=40, spacing=1.2)
fmt("Cover Bold", size=15, bold=True, align=C, before=4, after=22, spacing=1.15)
fmt("Front Heading", size=14, bold=True, align=C, before=0, after=12, spacing=2.0, keep_next=True, page_break=True)

vc = style("Verbatim Char")
if vc is not None:
    vc.font.name = "Courier New"
    vc.font.size = Pt(9.5)

# Table borders and shaded header row
tbl = next((s for s in doc.styles if s.type == WD_STYLE_TYPE.TABLE and s.name == "Table"), None)
if tbl is not None:
    el = tbl.element
    tblPr = el.find(qn("w:tblPr"))
    if tblPr is None:
        tblPr = OxmlElement("w:tblPr")
        el.append(tblPr)
    for old in tblPr.findall(qn("w:tblBorders")):
        tblPr.remove(old)
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        + "".join(f'<w:{side} w:val="single" w:sz="4" w:space="0" w:color="333333"/>' for side in ("top", "left", "bottom", "right", "insideH", "insideV"))
        + "</w:tblBorders>"
    )
    tblPr.append(borders)
    for old in el.findall(qn("w:tblStylePr")):
        el.remove(old)
    el.append(parse_xml(
        f'<w:tblStylePr {nsdecls("w")} w:type="firstRow"><w:rPr><w:b/></w:rPr>'
        '<w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="E4E4E4"/></w:tcPr></w:tblStylePr>'
    ))

# A4 page, 1-inch margins, APA running head with page number (title page says "Running head:")
section = doc.sections[0]
section.page_width, section.page_height = Cm(21.0), Cm(29.7)
section.left_margin = section.right_margin = Cm(2.54)
section.top_margin = section.bottom_margin = Cm(2.54)
section.header_distance = Cm(1.27)
section.different_first_page_header_footer = True


def page_field(run):
    for kind, text in (("begin", None), (None, "PAGE"), ("end", None)):
        if kind:
            fld = OxmlElement("w:fldChar")
            fld.set(qn("w:fldCharType"), kind)
            run._r.append(fld)
        else:
            instr = OxmlElement("w:instrText")
            instr.set(qn("xml:space"), "preserve")
            instr.text = text
            run._r.append(instr)


def running_head(header, text):
    para = header.paragraphs[0] if header.paragraphs else header.add_paragraph()
    para.text = ""
    # Right-aligned tab stop at the text width puts the page number flush right.
    para.paragraph_format.tab_stops.add_tab_stop(Cm(21.0 - 2 * 2.54), alignment=2)
    para.paragraph_format.line_spacing = 1.0
    label = para.add_run(text + "\t")
    number = para.add_run()
    page_field(number)
    for r in (label, number):
        r.font.name = FONT
        r.font.size = Pt(12)


running_head(section.first_page_header, f"Running head: {RUNNING_HEAD}")
running_head(section.header, RUNNING_HEAD)

doc.save(str(REF))
print("wrote", REF)
