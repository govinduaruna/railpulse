#!/usr/bin/env python3
"""Builds the project documents as PDF, DOCX and DOC from the Markdown sources.

    python report/build/build.py            # all documents
    python report/build/build.py full main  # selected documents

Documents (see DOCS below):
  full      report/src/*.md           -> RailPulse_Project_Report_Full.{pdf,docx,doc}
  main      report/src-main/*.md      -> RailPulse_Project_Report.{pdf,docx,doc}  (under 35,000 characters)
  abstract  report/src-abstract/*.md  -> RailPulse_Extended_Abstract.{pdf,docx,doc}

Placeholders like {{STUDENT}} are filled from build/details.json.
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

from docx import Document
from pypdf import PdfReader

BUILD = Path(__file__).resolve().parent
ROOT = BUILD.parent
OUT = ROOT / "output"
OUT.mkdir(exist_ok=True)
details = json.loads((BUILD / "details.json").read_text())

DOCS = {
    "full": {"src": ROOT / "src", "name": "RailPulse_Project_Report_Full", "toc": True, "max_chars": None},
    "main": {"src": ROOT / "src-main", "name": "RailPulse_Project_Report", "toc": True, "max_chars": 35000},
    "abstract": {"src": ROOT / "src-abstract", "name": "RailPulse_Extended_Abstract", "toc": False, "max_chars": None},
}
MAX_BYTES = 2 * 1024 * 1024


def fill(text: str) -> str:
    for key, value in details.items():
        text = text.replace("{{" + key + "}}", value)
    leftover = re.findall(r"\{\{[A-Z_]+\}\}", text)
    if leftover:
        raise SystemExit(f"Unfilled placeholders: {sorted(set(leftover))}")
    return text


def wrap_references(md: str) -> str:
    """Give every reference entry the hanging-indent Bibliography style."""
    match = re.search(r"^# References[^\n]*\n(.*?)(?=^# |\Z)", md, re.S | re.M)
    if not match:
        return md
    body = match.group(1).strip()
    wrapped = f'\n::: {{custom-style="Bibliography"}}\n{body}\n:::\n\n'
    return md[: match.start(1)] + wrapped + md[match.end(1):]


def pandoc(args, text):
    return subprocess.run(
        ["pandoc", "--columns=100000", *args], input=text, text=True, capture_output=True, check=True, cwd=ROOT
    ).stdout


def norm(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def compress(pdf: Path) -> None:
    """Losslessly recompress page streams and merge duplicate objects to stay under 2 MB."""
    from pypdf import PdfWriter

    writer = PdfWriter(clone_from=str(pdf))
    for page in writer.pages:
        page.compress_content_streams(level=9)
    writer.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
    with open(pdf, "wb") as f:
        writer.write(f)


def build(key: str) -> None:
    spec = DOCS[key]
    files = sorted(spec["src"].glob("*.md"))
    if not files:
        print(f"[{key}] no sources in {spec['src']}, skipped")
        return
    front = fill(files[0].read_text())
    rest = wrap_references("\n\n".join(fill(f.read_text()) for f in files[1:]))
    all_md = front + "\n\n" + rest
    figures = re.findall(r"^!\[(Figure [^\]]+)\]", all_md, re.M)
    tables = re.findall(r"^: (Table [^\n]+)", all_md, re.M)
    name = spec["name"]

    # ------------------------------------------------------------ PDF
    front_html = pandoc(["-f", "markdown", "-t", "html5", "--wrap=none"], front)
    if spec["toc"]:
        front_html += '\n<div data-custom-style="Front Heading"><p>Table of Contents</p></div>\n<div id="toc-slot"></div>\n'
    body_html = front_html + pandoc(["-f", "markdown", "-t", "html5", "--wrap=none"], rest)
    body_html = re.sub(r"<p><em>Note\.</em>", '<p class="note"><em>Note.</em>', body_html)
    css = (BUILD / "report.css").read_text().replace("__RUNNING_HEAD__", details["RUNNING_HEAD"])
    headings = [
        (int(m.group(1)), html.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip())
        for m in re.finditer(r"<h([12]) id=\"[^\"]+\">(.*?)</h\1>", body_html, re.S)
    ]

    def row(level, text, page):
        return (f'<div class="toc-row lvl{level}"><span>{html.escape(text)}</span>'
                f'<span class="dots"></span><span class="pg">{page}</span></div>')

    def toc_html(pages):
        rows = [row(level, text, pages.get(text, "")) for level, text in headings]
        if figures:
            rows.append('<div class="list-heading">List of Figures</div>')
            rows += [row(2, text, pages.get(text, "")) for text in figures]
        if tables:
            rows.append('<div class="list-heading">List of Tables</div>')
            rows += [row(2, text, pages.get(text, "")) for text in tables]
        return "\n".join(rows)

    def make_pdf(pages, target, measure=True):
        doc = (
            '<!doctype html><html lang="en"><head><meta charset="utf-8">'
            f"<title>{html.escape(details['TITLE'])}</title>"
            f'<base href="file://{ROOT}/"><style>{css}</style></head><body>'
            + body_html.replace('<div id="toc-slot"></div>', toc_html(pages))
            + "</body></html>"
        )
        path = BUILD / f"{key}.html"
        path.write_text(doc)
        subprocess.run(["node", str(BUILD / "print-pdf.mjs"), str(path), str(target), "measure" if measure else "final"], check=True, capture_output=True)

    def read_pages(pdf):
        reader = PdfReader(str(pdf))
        pages = {}

        def walk(items):
            for item in items:
                if isinstance(item, list):
                    walk(item)
                else:
                    pages.setdefault(item.title.strip(), reader.get_destination_page_number(item) + 1)

        walk(reader.outline)
        texts = [norm(p.extract_text() or "") for p in reader.pages]
        first_chapter = min((p for t, p in pages.items() if t.startswith("Chapter")), default=1)
        for caption in figures + tables:
            needle = norm(caption)[:45]
            for index in range(first_chapter - 1, len(texts)):
                if needle in texts[index]:
                    pages[caption] = index + 1
                    break
        return pages, texts

    final_pdf = OUT / f"{name}.pdf"
    tmp = BUILD / f"{key}-measure.pdf"
    pages = {}
    if spec["toc"]:
        make_pdf({}, tmp)
        pages, _ = read_pages(tmp)
        for _ in range(3):
            make_pdf(pages, tmp)
            check, _ = read_pages(tmp)
            if check == pages:
                break
            pages = check
        missing = [t for _, t in headings if t not in pages] + [c for c in figures + tables if c not in pages]
        if missing:
            print(f"[{key}] WARNING no page number for: {missing}")
        tmp.unlink()
    make_pdf(pages, final_pdf, measure=False)
    texts = [norm(p.extract_text() or "") for p in PdfReader(str(final_pdf)).pages]
    compress(final_pdf)
    chars = len(" ".join(texts))
    words = len(" ".join(texts).split())
    size = final_pdf.stat().st_size
    print(f"[{key}] PDF {len(texts)} pages, {words:,} words, {chars:,} characters, {size / 1024:,.0f} KB -> {final_pdf.name}")
    if spec["max_chars"] and chars > spec["max_chars"]:
        print(f"[{key}] WARNING: {chars:,} characters exceeds the {spec['max_chars']:,} limit")
    if size > MAX_BYTES:
        print(f"[{key}] WARNING: PDF is larger than 2 MB")
    (OUT / f"{name}.txt").write_text("\n".join(texts))

    # ------------------------------------------------------------ DOCX / DOC
    docx_md = front
    if spec["toc"]:
        toc_field = (
            "```{=openxml}\n"
            '<w:p><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>'
            '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-2" \\h \\z \\u </w:instrText></w:r>'
            '<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
            "<w:r><w:t>Right-click here and choose Update Field to build the table of contents.</w:t></w:r>"
            '<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>\n'
            "```\n"
        )
        lists = ""
        if figures:
            lists += "**List of Figures**\n\n" + "\n".join(f"- {c}" for c in figures) + "\n\n"
        if tables:
            lists += "**List of Tables**\n\n" + "\n".join(f"- {c}" for c in tables) + "\n"
        docx_md += '\n\n::: {custom-style="Front Heading"}\nTable of Contents\n:::\n\n' + toc_field + "\n" + lists
    docx_md += "\n" + rest
    docx_path = OUT / f"{name}.docx"
    subprocess.run(
        ["pandoc", "--columns=100000", "-f", "markdown", "-t", "docx",
         f"--reference-doc={BUILD / 'reference.docx'}", f"--resource-path={ROOT}", "-o", str(docx_path)],
        input=docx_md, text=True, check=True, cwd=ROOT,
    )
    document = Document(str(docx_path))
    document.core_properties.title = details["TITLE"]
    document.core_properties.author = details["STUDENT"]
    document.save(str(docx_path))
    doc_path = OUT / f"{name}.doc"
    subprocess.run(["textutil", "-convert", "doc", str(docx_path), "-output", str(doc_path)], check=True)
    print(f"[{key}] DOCX {docx_path.stat().st_size / 1024:,.0f} KB, DOC {doc_path.stat().st_size / 1024:,.0f} KB")


if __name__ == "__main__":
    subprocess.run([sys.executable, str(BUILD / "make-reference.py")], check=True, capture_output=True)
    for key in sys.argv[1:] or list(DOCS):
        build(key)
