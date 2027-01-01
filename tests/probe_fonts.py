import os
import re
import subprocess
import tempfile

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

candidates = [
    ("Inter (Google)", "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap", "'Inter', sans-serif"),
    ("IBM Plex Sans (Google)", "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600;700&display=swap", "'IBM Plex Sans', sans-serif"),
    ("Source Sans 3 (Google)", "https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&display=swap", "'Source Sans 3', sans-serif"),
    ("Source Serif 4 (Google)", "https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@400;600;700&display=swap", "'Source Serif 4', serif"),
    ("Lato (Google)", "https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap", "'Lato', sans-serif"),
    ("Roboto (Google)", "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap", "'Roboto', sans-serif"),
    ("Lora (Google)", "https://fonts.googleapis.com/css2?family=Lora:wght@400;600;700&display=swap", "'Lora', serif"),
    ("PT Serif (Google)", "https://fonts.googleapis.com/css2?family=PT+Serif:wght@400;700&display=swap", "'PT Serif', serif"),
    ("Liberation/Arial", "", "Arial, Helvetica, sans-serif"),
    ("Segoe UI", "", "'Segoe UI', Arial, sans-serif"),
    ("Georgia", "", "Georgia, 'Times New Roman', serif"),
    ("Consolas", "", "Consolas, 'Courier New', monospace"),
]

for name, css_url, family in candidates:
    link = f'<link href="{css_url}" rel="stylesheet">' if css_url else ""
    html = f'<!doctype html><html><head>{link}</head><body style="font-family:{family};font-size:14px"><p style="font-weight:400">Regular {name} 0123456789</p><p style="font-weight:700">Bold {name} 0123456789</p></body></html>'
    h = os.path.join(tempfile.gettempdir(), "fp.html")
    p = os.path.join(tempfile.gettempdir(), "fp.pdf")
    with open(h, "w", encoding="utf-8") as f:
        f.write(html)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", f"--print-to-pdf={p}", "file:///" + h.replace("\\", "/")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    raw = open(p, "rb").read()
    t3 = len(re.findall(rb"/Subtype\s*/Type3", raw))
    t0 = len(re.findall(rb"/Subtype\s*/Type0", raw))
    ff = len(re.findall(rb"/FontFile\d?", raw))
    bfs = sorted(set(x.decode("latin1", "ignore") for x in re.findall(rb"/BaseFont\s*/([^\s/<>\[\]]+)", raw)))
    print(f"{name.ljust(26)} {len(raw)//1024:>3}KB  Type3={t3}  Type0={t0}  FontFile={ff}  {bfs}")
