# /// script
# requires-python = ">=3.10"
# dependencies = ["pymupdf>=1.24", "zxing-cpp>=2.2"]
# ///
"""Preflight the final A4 files, including content that only exists after PDF export."""

from pathlib import Path
import sys

import pymupdf as pdf
import zxingcpp

PUBLICATIONS = Path(__file__).resolve().parents[1] / "public" / "dossiers"
EDITIONS = {"international-en": "cte2", "euskadi-es": "ct2", "euskadi-eu": "ct2", "euskadi-en": "ct2"}
MM = 72 / 25.4


def check(path: Path, edition: str, brief: bool) -> None:
    origin = f"https://{EDITIONS[edition]}.ikutu.app/"
    language = edition.split("-")[1]
    partner_url = f"{origin}?lang={language}#partners"
    minimum = float("inf")
    fonts = set()
    links = set()
    with pdf.open(path) as doc:
        assert len(doc) == (2 if brief else 16), (path, "page count")
        assert doc.get_toc(), (path, "missing bookmarks")
        for page in doc:
            location = (path, page.number + 1)
            w, h = page.rect.width, page.rect.height
            assert abs(w - 210 * MM) < 1.5 and abs(h - 297 * MM) < 1.5, (location, "A4")
            text = page.get_text()
            assert len(text) > 60 and "\ufffd" not in text, (location, "text")
            for x0, y0, x1, y1, *_ in page.get_text("blocks"):
                margin = min(x0, y0, w - x1, h - y1) / MM
                assert margin >= 10, (location, "text inside printer margin", margin)
                minimum = min(minimum, margin)
            for ref, _, kind, *_ in page.get_fonts():
                assert kind != "Type3", (location, "bitmap font")
                fonts.add(ref)
            for link in page.get_links():
                if "uri" in link:
                    assert link["uri"].startswith("https://"), (location, link)
                    links.add(link["uri"])
                else:
                    assert 0 <= link.get("page", -1) < len(doc), (location, link)
        assert fonts and all(doc.extract_font(ref)[-1] for ref in fonts), (path, "font embedding")
        assert partner_url in links, (path, "partner link")
        if brief:
            assert f"{origin}dossiers/{edition}.pdf" in links, (path, "dossier link")
        else:
            assert f"{origin}?lang={language}#yacht-studio" in links, (path, "studio link")
        # Scan the QR after rasterisation in grey, as on a monochrome office printer.
        pix = doc[0 if brief else -1].get_pixmap(dpi=140, colorspace=pdf.csGRAY)
        grey = memoryview(pix.samples).cast("B", shape=(pix.height, pix.width))
        qr = zxingcpp.read_barcode(grey)
        assert qr and qr.text == partner_url, (path, "QR code")
        print(f"{path.name}  {len(doc)} A4 pages  {minimum:.1f} mm minimum text margin  "
              f"{len(fonts)} embedded fonts  links and QR OK")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        # A custom 16-page proposal from the studio can be checked against its base edition.
        selected, *paths = sys.argv[1:]
        if selected not in EDITIONS or not paths:
            raise SystemExit("Pass an edition such as euskadi-es followed by one or more custom PDFs.")
        for name in paths:
            check(Path(name), selected, False)
    else:
        for key in EDITIONS:
            check(PUBLICATIONS / f"{key}.pdf", key, False)
            check(PUBLICATIONS / f"{key}-brief.pdf", key, True)
