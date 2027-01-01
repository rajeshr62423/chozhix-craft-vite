import json
import os
import re
import sys
import zlib

PHASE = sys.argv[1] if len(sys.argv) > 1 else "baseline"
BASE_DIR = os.path.join("tests", "artifacts", PHASE)
PDF_DIR = os.path.join(BASE_DIR, "pdfs")
DOM_REPORT_PATH = os.path.join(BASE_DIR, "dom-audit.json")


def decode_pdf_streams(raw: bytes):
    texts = []
    # Find FlateDecode streams
    for m in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", raw, re.S):
        blob = m.group(1)
        try:
            dec = zlib.decompress(blob)
        except Exception:
            continue
        texts.append(dec)
    return texts


def extract_cmaps(streams):
    """Parse minimal ToUnicode CMaps so we verify real Unicode selectable text."""
    cid_to_uni = {}
    for dec in streams:
        if b"beginbfchar" not in dec and b"beginbfrange" not in dec:
            continue
        s = dec.decode("latin-1", errors="ignore")
        for block in re.findall(r"beginbfchar(.*?)endbfchar", s, re.S):
            for src, dst in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", block):
                try:
                    cid_to_uni[src.upper().zfill(4)] = bytes.fromhex(dst).decode("utf-16-be", errors="ignore")
                except Exception:
                    pass
        for block in re.findall(r"beginbfrange(.*?)endbfrange", s, re.S):
            for start, end, dst in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", block):
                try:
                    st = int(start, 16)
                    en = int(end, 16)
                    d = int(dst, 16)
                    if en - st < 512:
                        for i in range(en - st + 1):
                            cid_to_uni[f"{st + i:04X}"] = chr(d + i)
                except Exception:
                    pass
    return cid_to_uni


def extract_pdf_text_sample(streams, cmap):
    chunks = []
    for dec in streams:
        if b"BT" not in dec or b"ET" not in dec:
            continue
        s = dec.decode("latin-1", errors="ignore")
        # Hex strings inside TJ / Tj (support any 4-hex CID chunk)
        for hex_str in re.findall(r"<([0-9A-Fa-f]{4,})>", s):
            if len(hex_str) % 4 == 0:
                word = []
                for i in range(0, len(hex_str), 4):
                    code = hex_str[i:i+4].upper()
                    word.append(cmap.get(code, ""))
                joined = "".join(word)
                if joined.strip():
                    chunks.append(joined)
        # Literal strings in Tj
        for lit in re.findall(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj", s):
            if lit.strip():
                chunks.append(lit)
        # Arrays in TJ (with kerning numbers)
        for arr in re.findall(r"\[(.*?)\]\s*TJ", s, re.S):
            for hex_str in re.findall(r"<([0-9A-Fa-f]{4,})>", arr):
                if len(hex_str) % 4 == 0:
                    chunks.append("".join(cmap.get(hex_str[i:i+4].upper(), "") for i in range(0, len(hex_str), 4)))
            for lit in re.findall(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)", arr):
                chunks.append(lit)
    return " ".join(chunks)


def inspect_pdf(pdf_path):
    with open(pdf_path, "rb") as f:
        raw = f.read()

    # Accurate /Type /Page count (exclude /Type /Pages)
    page_count = len(re.findall(rb"/Type\s*/Page(?![sA-Za-z])", raw))
    mediaboxes = re.findall(rb"/MediaBox\s*\[\s*([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s*\]", raw)
    dims = []
    for mb in mediaboxes:
        w_pt = float(mb[2]) - float(mb[0])
        h_pt = float(mb[3]) - float(mb[1])
        dims.append((round(w_pt, 1), round(h_pt, 1), round(w_pt * 25.4 / 72, 1), round(h_pt * 25.4 / 72, 1)))

    basefonts = sorted(set(x.decode("latin-1", errors="ignore") for x in re.findall(rb"/BaseFont\s*/([^\s/<>\[\]]+)", raw)))
    type3_count = len(re.findall(rb"/Subtype\s*/Type3", raw))
    type0_count = len(re.findall(rb"/Subtype\s*/Type0", raw))
    has_tounicode = b"/ToUnicode" in raw
    has_fontfile = b"/FontFile" in raw or b"/FontFile2" in raw or b"/FontFile3" in raw
    has_images = b"/Subtype /Image" in raw or b"/Subtype/Image" in raw

    streams = decode_pdf_streams(raw)
    cmap = extract_cmaps(streams)
    text_sample = extract_pdf_text_sample(streams, cmap)

    return {
        "pdfPageCount": page_count,
        "mediaBoxes": dims[:2],
        "embeddedFonts": basefonts,
        "type3Count": type3_count,
        "type0Count": type0_count,
        "hasToUnicode": has_tounicode,
        "hasEmbeddedFontStreams": has_fontfile,
        "hasRasterImages": has_images,
        "cmapEntries": len(cmap),
        "extractedCharCount": len(text_sample),
        "extractedSample": text_sample[:240],
    }


def main():
    with open(DOM_REPORT_PATH, "r", encoding="utf-8") as f:
        dom_report = json.load(f)

    scenario_checks = {
        "A": ["Priya Nair", "priya.nair@example.com", "CampusEvent Hub", "University of Texas"],
        "B": ["Daniel Carter", "daniel.carter@example.com", "Meridian Billing Corp", "Senior Product Manager"],
        "C": ["Elena Rostova", "elena.rostova@example.com", "Stratosphere Data Cloud", "Vice President"],
        "D": ["Rohan Kulkarni", "rohan.kulkarni@example.com", "TraceCanvas", "VectorGrid"],
        "E": ["Bartholomew Maximilian", "EnterpriseSkill_1_Extended", "Imperial College London", "International Consolidated"],
    }

    combined = []
    mismatches = 0
    for entry in dom_report:
        pdf_info = inspect_pdf(entry["pdfPath"])
        dom_pages = entry["domAudit"]["sheetCount"]
        page_mismatch = pdf_info["pdfPageCount"] != dom_pages
        if page_mismatch:
            mismatches += 1

        # Verify expected key strings appear in DOM extracted text & selectable PDF CMap exists
        full_pdf = inspect_pdf(entry["pdfPath"])
        # Re-read full extracted text for substring matching
        with open(entry["pdfPath"], "rb") as f:
            raw = f.read()
        streams = decode_pdf_streams(raw)
        cmap = extract_cmaps(streams)
        extracted = extract_pdf_text_sample(streams, cmap).replace("  ", " ")
        # Also remove spaces for font-kerning split tolerance
        extracted_norm = re.sub(r"\s+", "", extracted).lower()

        checks = scenario_checks.get(entry["scenario"], [])
        missing_in_pdf = [c for c in checks if re.sub(r"\s+", "", c).lower() not in extracted_norm]

        # Expected MediaBox check
        expected_w, expected_h = (210.0, 297.0) if entry["pageSize"] == "A4" else (215.9, 279.4)
        mb_ok = False
        if pdf_info["mediaBoxes"]:
            _, _, w_mm, h_mm = pdf_info["mediaBoxes"][0]
            mb_ok = abs(w_mm - expected_w) <= 1.5 and abs(h_mm - expected_h) <= 1.5

        combined.append({
            "tag": entry["tag"],
            "tpl": entry["tpl"],
            "scenario": entry["scenario"],
            "pageSize": entry["pageSize"],
            "domPages": dom_pages,
            "pdfPages": pdf_info["pdfPageCount"],
            "pageMismatch": page_mismatch,
            "mediaBoxOk": mb_ok,
            "mediaBoxMm": pdf_info["mediaBoxes"][0][2:] if pdf_info["mediaBoxes"] else None,
            "hasToUnicode": pdf_info["hasToUnicode"],
            "hasEmbeddedFontStreams": pdf_info["hasEmbeddedFontStreams"],
            "hasRasterImages": pdf_info["hasRasterImages"],
            "fontCount": len(pdf_info["embeddedFonts"]),
            "type3Count": pdf_info["type3Count"],
            "type0Count": pdf_info["type0Count"],
            "embeddedFonts": pdf_info["embeddedFonts"],
            "extractedCharCount": pdf_info["extractedCharCount"],
            "missingInPdfText": missing_in_pdf,
        })

        flag = "!! PAGE MISMATCH" if page_mismatch else "OK"
        miss_flag = f"MISSING={missing_in_pdf}" if missing_in_pdf else "TEXT_OK"
        print(
            f"[{PHASE}] {entry['tag'].ljust(42)} DOM={dom_pages} PDF={pdf_info['pdfPageCount']} "
            f"{flag} MB={'OK' if mb_ok else 'BAD'}({combined[-1]['mediaBoxMm']}) "
            f"T3={pdf_info['type3Count']} T0={pdf_info['type0Count']} {miss_flag}"
        )

    out_path = os.path.join(BASE_DIR, "pdf-audit.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(combined, f, indent=2)
    print(f"\nSaved PDF audit to {out_path} (page mismatches: {mismatches})")


if __name__ == "__main__":
    main()
